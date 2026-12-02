function calcularPorcentaje(restante, limite) {
  if (!Number.isFinite(restante) || !Number.isFinite(limite) || limite <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((restante / limite) * 100)));
}

function proyectarCuentaApi(cuenta) {
  const ahora = Date.now();
  const enfriamientoActivo =
    cuenta.estado === 'ENFRIAMIENTO' &&
    cuenta.enfriamientoHasta &&
    new Date(cuenta.enfriamientoHasta).getTime() > ahora;

  const estadoEfectivo =
    cuenta.estado === 'ENFRIAMIENTO' && !enfriamientoActivo ? 'ACTIVA' : cuenta.estado;

  // Si existe presupuesto mensual manual y no hay header en vivo todavía, proyectar restante estimado
  const restanteTokensEfectivo =
    cuenta.restanteTokens !== null && cuenta.restanteTokens !== undefined
      ? cuenta.restanteTokens
      : cuenta.presupuestoTokensMensual
      ? Math.max(0, cuenta.presupuestoTokensMensual - (cuenta.tokensUsadosTotal || 0))
      : null;

  const limiteTokensEfectivo = cuenta.limiteTokens ?? cuenta.presupuestoTokensMensual ?? null;

  const restanteAudioEfectivo =
    cuenta.restanteAudioSegundos !== null && cuenta.restanteAudioSegundos !== undefined
      ? cuenta.restanteAudioSegundos
      : cuenta.presupuestoAudioSegundosMensual
      ? Math.max(0, cuenta.presupuestoAudioSegundosMensual - (cuenta.audioSegundosUsadosTotal || 0))
      : null;

  const limiteAudioEfectivo =
    cuenta.limiteAudioSegundos ?? cuenta.presupuestoAudioSegundosMensual ?? null;

  return {
    id: cuenta.id,
    etiqueta: cuenta.etiqueta,
    correo: cuenta.correo || null,
    proveedor: cuenta.proveedor,
    claveEnmascarada: cuenta.claveEnmascarada,
    prioridad: cuenta.prioridad,
    activa: cuenta.activa,
    estado: estadoEfectivo,
    enfriamientoHasta: enfriamientoActivo ? cuenta.enfriamientoHasta : null,

    limiteAudioSegundos: limiteAudioEfectivo,
    restanteAudioSegundos: restanteAudioEfectivo,
    porcentajeAudioRestante: calcularPorcentaje(restanteAudioEfectivo, limiteAudioEfectivo),
    reinicioAudioEn: cuenta.reinicioAudioEn,

    limiteTokens: limiteTokensEfectivo,
    restanteTokens: restanteTokensEfectivo,
    porcentajeTokensRestante: calcularPorcentaje(restanteTokensEfectivo, limiteTokensEfectivo),
    reinicioTokensEn: cuenta.reinicioTokensEn,

    limitePeticiones: cuenta.limitePeticiones,
    restantePeticiones: cuenta.restantePeticiones,
    reinicioPeticionesEn: cuenta.reinicioPeticionesEn,

    presupuestoTokensMensual: cuenta.presupuestoTokensMensual,
    presupuestoAudioSegundosMensual: cuenta.presupuestoAudioSegundosMensual,

    tokensUsadosTotal: cuenta.tokensUsadosTotal || 0,
    audioSegundosUsadosTotal: cuenta.audioSegundosUsadosTotal || 0,
    peticionesUsadasTotal: cuenta.peticionesUsadasTotal || 0,

    ultimoError: cuenta.ultimoError || null,
    ultimaVerificacionEn: cuenta.ultimaVerificacionEn,
    creadoEn: cuenta.creadoEn,
    actualizadoEn: cuenta.actualizadoEn,
  };
}

function proyectarResumenGlobal(cuentasProyectadas) {
  const resumen = {
    totalCuentas: cuentasProyectadas.length,
    cuentasActivas: 0,
    cuentasEnfriamiento: 0,
    cuentasAgotadas: 0,
    cuentasInvalidas: 0,
    cuentasDesactivadas: 0,

    totalTokensRestantes: 0,
    totalTokensLimite: 0,
    totalTokensUsados: 0,

    totalAudioSegundosRestantes: 0,
    totalAudioSegundosLimite: 0,
    totalAudioSegundosUsados: 0,

    totalPeticionesRestantes: 0,
    totalPeticionesUsadas: 0,
  };

  for (const c of cuentasProyectadas) {
    resumen.totalTokensUsados += c.tokensUsadosTotal || 0;
    resumen.totalAudioSegundosUsados += c.audioSegundosUsadosTotal || 0;
    resumen.totalPeticionesUsadas += c.peticionesUsadasTotal || 0;

    if (!c.activa) {
      resumen.cuentasDesactivadas++;
      continue;
    }

    if (c.estado === 'ACTIVA') resumen.cuentasActivas++;
    else if (c.estado === 'ENFRIAMIENTO') resumen.cuentasEnfriamiento++;
    else if (c.estado === 'AGOTADA') resumen.cuentasAgotadas++;
    else if (c.estado === 'INVALIDA') resumen.cuentasInvalidas++;

    if (c.estado !== 'INVALIDA') {
      if (Number.isFinite(c.restanteTokens)) resumen.totalTokensRestantes += c.restanteTokens;
      if (Number.isFinite(c.limiteTokens)) resumen.totalTokensLimite += c.limiteTokens;
      if (Number.isFinite(c.restanteAudioSegundos)) resumen.totalAudioSegundosRestantes += c.restanteAudioSegundos;
      if (Number.isFinite(c.limiteAudioSegundos)) resumen.totalAudioSegundosLimite += c.limiteAudioSegundos;
      if (Number.isFinite(c.restantePeticiones)) resumen.totalPeticionesRestantes += c.restantePeticiones;
    }
  }

  return resumen;
}

module.exports = {
  proyectarCuentaApi,
  proyectarResumenGlobal,
};
