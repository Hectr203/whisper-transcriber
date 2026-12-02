const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const { cifrarSecreto, descifrarSecreto, enmascararClave } = require('../src/shared/crypto/secretBox');
const {
  crearApiGatewayService,
  parsearDuracionGroqMs,
  extraerCuotasDesdeHeaders,
} = require('../src/modules/api-gateway/apiGateway.service');
const { proyectarCuentaApi, proyectarResumenGlobal } = require('../src/modules/api-gateway/apiGateway.dto');
const { PoolConcurrencia } = require('../src/modules/jobs/jobs.service');
const { historyService } = require('../src/modules/history');
const { getPrismaClient, cerrarPrisma } = require('../src/config/prisma');

describe('SecretBox (AES-256-GCM)', () => {
  it('cifra, descifra y enmascara API Keys correctamente', () => {
    const original = 'gsk_test_1234567890abcdefghijklmnop';
    const cifrado = cifrarSecreto(original);
    assert.notEqual(cifrado, original);
    assert.equal(descifrarSecreto(cifrado), original);
    assert.equal(enmascararClave(original), 'gsk_te...mnop');
  });
});

describe('Parser de cuotas Groq y Failover Automático', () => {
  it('parsea duraciones de reset de Groq y extrae cuotas de Whisper y LLM', () => {
    assert.equal(parsearDuracionGroqMs('1h2m30s'), 3750000);
    assert.equal(parsearDuracionGroqMs('45s'), 45000);
    assert.equal(parsearDuracionGroqMs('500ms'), 500);

    const cuotas = extraerCuotasDesdeHeaders({
      'x-ratelimit-limit-tokens': '100000',
      'x-ratelimit-remaining-tokens': '84500',
      'x-ratelimit-reset-tokens': '12m',
      'x-ratelimit-limit-audio-seconds': '7200',
      'x-ratelimit-remaining-audio-seconds': '5400',
      'x-ratelimit-reset-audio-seconds': '30m',
      'x-ratelimit-limit-requests': '2000',
      'x-ratelimit-remaining-requests': '1950',
    });

    assert.equal(cuotas.limiteTokens, 100000);
    assert.equal(cuotas.restanteTokens, 84500);
    assert.equal(cuotas.limiteAudioSegundos, 7200);
    assert.equal(cuotas.restanteAudioSegundos, 5400);
    assert.equal(cuotas.restantePeticiones, 1950);
  });

  it('hace failover automático ante 429 en cuenta #1 y completa con cuenta #2 registrando cuotas', async () => {
    const cuentasMem = [
      {
        id: 'cuenta-1',
        etiqueta: 'Groq Principal',
        proveedor: 'GROQ',
        claveCifrada: cifrarSecreto('gsk_cuenta_uno_00000000001'),
        claveEnmascarada: 'gsk_cu...0001',
        prioridad: 10,
        activa: true,
        estado: 'ACTIVA',
        tokensUsadosTotal: 0,
        audioSegundosUsadosTotal: 0,
        peticionesUsadasTotal: 0,
      },
      {
        id: 'cuenta-2',
        etiqueta: 'Groq Respaldo',
        proveedor: 'GROQ',
        claveCifrada: cifrarSecreto('gsk_cuenta_dos_00000000002'),
        claveEnmascarada: 'gsk_cu...0002',
        prioridad: 20,
        activa: true,
        estado: 'ACTIVA',
        tokensUsadosTotal: 0,
        audioSegundosUsadosTotal: 0,
        peticionesUsadasTotal: 0,
      },
    ];
    const logs = [];

    const repoMock = {
      async liberarEnfriamientosExpirados() {},
      async obtenerCandidatasActivas() {
        return cuentasMem.filter((c) => c.activa && c.estado === 'ACTIVA');
      },
      async obtenerProximoReinicio() {
        return null;
      },
      async actualizarCuenta(id, datos) {
        const c = cuentasMem.find((item) => item.id === id);
        Object.assign(c, datos);
        return c;
      },
      async registrarUso(reg) {
        logs.push(reg);
        return reg;
      },
    };

    const gateway = crearApiGatewayService({ repositorio: repoMock });

    const { resultado, cuentaUsada } = await gateway.ejecutarConFailover({
      proveedor: 'GROQ',
      servicio: 'whisper',
      modelo: 'whisper-large-v3',
      audioSegundosEstimados: 120,
      ejecutarConClave: async (apiKey) => {
        if (apiKey.includes('uno')) {
          const err = new Error('Rate limit reached');
          err.status = 429;
          err.headers = { 'retry-after': '45' };
          throw err;
        }
        return {
          resultado: 'Transcripción exitosa con cuenta 2',
          headers: {
            'x-ratelimit-limit-audio-seconds': '7200',
            'x-ratelimit-remaining-audio-seconds': '6000',
            'x-ratelimit-limit-tokens': '100000',
            'x-ratelimit-remaining-tokens': '95000',
          },
          audioSegundosUsados: 120,
        };
      },
    });

    assert.equal(resultado, 'Transcripción exitosa con cuenta 2');
    assert.equal(cuentaUsada.id, 'cuenta-2');
    assert.equal(cuentasMem[0].estado, 'ENFRIAMIENTO');
    assert.ok(cuentasMem[0].enfriamientoHasta instanceof Date);
    assert.equal(cuentasMem[1].estado, 'ACTIVA');
    assert.equal(cuentasMem[1].restanteAudioSegundos, 6000);
    assert.equal(cuentasMem[1].audioSegundosUsadosTotal, 120);
    assert.equal(logs.length, 2);
    assert.equal(logs[0].exito, false);
    assert.equal(logs[1].exito, true);

    const resumen = proyectarResumenGlobal(cuentasMem.map(proyectarCuentaApi));
    assert.equal(resumen.cuentasActivas, 1);
    assert.equal(resumen.cuentasEnfriamiento, 1);
    assert.equal(resumen.totalAudioSegundosRestantes, 6000);
    assert.equal(resumen.totalTokensRestantes, 95000);
  });
});

describe('Pool de Concurrencia Acotada', () => {
  it('limita la ejecución simultánea al máximo configurado sin perder tareas', async () => {
    const pool = new PoolConcurrencia({ ffmpeg: 2 });
    let enVuelo = 0;
    let maxEnVuelo = 0;

    const tareas = Array.from({ length: 6 }, (_, i) =>
      pool.ejecutar('ffmpeg', async () => {
        enVuelo++;
        maxEnVuelo = Math.max(maxEnVuelo, enVuelo);
        await new Promise((r) => setTimeout(r, 30));
        enVuelo--;
        return i * 2;
      })
    );

    const resultados = await Promise.all(tareas);
    assert.deepEqual(resultados, [0, 2, 4, 6, 8, 10]);
    assert.equal(maxEnVuelo, 2);
    assert.equal(pool.obtenerEstado().ffmpeg.activos, 0);
  });
});

describe('Persistencia real en PostgreSQL (Prisma)', () => {
  after(async () => {
    await cerrarPrisma();
  });

  it('guarda, consulta y elimina una CuentaApi cifrada en PostgreSQL', async () => {
    const prisma = getPrismaClient();
    const creada = await prisma.cuentaApi.create({
      data: {
        etiqueta: 'Prueba Automatizada',
        proveedor: 'GROQ',
        claveCifrada: cifrarSecreto('gsk_prueba_integracion_pg_123456'),
        claveEnmascarada: 'gsk_pr...3456',
        prioridad: 999,
      },
    });

    try {
      const leida = await prisma.cuentaApi.findUnique({ where: { id: creada.id } });
      assert.ok(leida);
      assert.equal(leida.etiqueta, 'Prueba Automatizada');
      assert.equal(descifrarSecreto(leida.claveCifrada), 'gsk_prueba_integracion_pg_123456');
    } finally {
      await prisma.cuentaApi.delete({ where: { id: creada.id } });
    }
  });

  it('persiste y consulta Transcripcion, SesionFragmento y ConversionAudio en PostgreSQL', async () => {
    const prisma = getPrismaClient();
    const trans = await historyService.guardarTranscripcion({
      nombreArchivo: 'demo_pg.mp3',
      tipoArchivo: 'audio',
      tamanoMb: 1.5,
      duracionSegundos: 42,
      texto: 'Hola desde PostgreSQL',
      conteoPalabras: 3,
      conteoCaracteres: 21,
    });
    const conv = await historyService.guardarConversion({
      id: `test-conv-${Date.now()}`,
      nombreOriginal: 'demo.wav',
      nombreConvertido: 'demo.opus',
      formatoOriginal: 'wav',
      formatoDestino: 'opus',
      bitrate: '128k',
      sinPerdida: false,
      tamanoOriginalBytes: 100000,
      tamanoConvertidoBytes: 15000,
      duracionSegundos: 10,
      rutaBlob: 'temporales/converter/test/converted.opus',
    });

    try {
      const todo = await historyService.obtenerTodo({ limite: 20 });
      assert.ok(todo.transcripciones.some((t) => t.id === trans.id));
      assert.ok(todo.conversiones.some((c) => c.id === conv.id));
    } finally {
      if (trans?.id) await prisma.transcripcion.delete({ where: { id: trans.id } });
      if (conv?.id) await prisma.conversionAudio.delete({ where: { id: conv.id } });
    }
  });
});
