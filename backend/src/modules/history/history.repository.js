function crearHistoryRepository({ prisma }) {
  return {
    // --- Transcripciones ---
    async guardarTranscripcion(datos) {
      return prisma.transcripcion.create({
        data: {
          nombreArchivo: datos.nombreArchivo,
          tipoArchivo: datos.tipoArchivo || 'audio',
          tamanoMb: Number(datos.tamanoMb) || 0,
          duracionSegundos: Number(datos.duracionSegundos) || 0,
          texto: datos.texto || '',
          mejorado: Boolean(datos.mejorado),
          modoMejora: datos.modoMejora || null,
          proveedorIa: datos.proveedorIa || null,
          conteoPalabras: Number(datos.conteoPalabras) || 0,
          conteoCaracteres: Number(datos.conteoCaracteres) || 0,
          estado: datos.estado || 'complete',
          mensajeError: datos.mensajeError || null,
        },
      });
    },

    async listarTranscripciones(limite = 50) {
      return prisma.transcripcion.findMany({
        orderBy: { creadoEn: 'desc' },
        take: Math.min(Math.max(limite, 1), 200),
      });
    },

    async eliminarTranscripcion(id) {
      return prisma.transcripcion.delete({ where: { id } });
    },

    async limpiarTranscripciones() {
      const res = await prisma.transcripcion.deleteMany({});
      return res.count;
    },

    // --- Sesiones de Fragmentos (Splitter) ---
    async guardarSesionFragmentos({ id, nombreArchivo, tipoMedio, duracionTotal, fragmentos }) {
      return prisma.sesionFragmento.create({
        data: {
          id,
          nombreArchivo,
          tipoMedio: tipoMedio || 'audio',
          duracionTotal: Number(duracionTotal) || 0,
          fragmentos: {
            create: fragmentos.map((f) => ({
              id: f.id,
              indice: f.indice,
              nombre: f.nombre,
              nombreArchivo: f.nombreArchivo,
              tipo: f.tipo || tipoMedio || 'audio',
              ext: f.ext || 'mp3',
              duracion: Number(f.duracion) || 0,
              inicio: Number(f.inicio) || 0,
              rutaBlob: f.rutaBlob,
            })),
          },
        },
        include: {
          fragmentos: { orderBy: { indice: 'asc' } },
        },
      });
    },

    async obtenerFragmento(sesionId, fragmentoId) {
      return prisma.fragmentoMedia.findFirst({
        where: { id: fragmentoId, sesionId },
        include: { sesion: true },
      });
    },

    async actualizarTranscripcionFragmento(fragmentoId, texto) {
      return prisma.fragmentoMedia.update({
        where: { id: fragmentoId },
        data: { transcripcion: texto },
      });
    },

    async listarSesionesFragmentos(limite = 30) {
      return prisma.sesionFragmento.findMany({
        orderBy: { creadoEn: 'desc' },
        take: Math.min(Math.max(limite, 1), 100),
        include: {
          fragmentos: { orderBy: { indice: 'asc' } },
        },
      });
    },

    async limpiarSesionesFragmentos() {
      const res = await prisma.sesionFragmento.deleteMany({});
      return res.count;
    },

    // --- Conversiones de Audio ---
    async guardarConversion(datos) {
      return prisma.conversionAudio.create({
        data: {
          id: datos.id,
          nombreOriginal: datos.nombreOriginal,
          nombreConvertido: datos.nombreConvertido,
          formatoOriginal: datos.formatoOriginal,
          formatoDestino: datos.formatoDestino,
          bitrate: datos.bitrate || null,
          sinPerdida: Boolean(datos.sinPerdida),
          tamanoOriginalBytes: Number(datos.tamanoOriginalBytes) || 0,
          tamanoConvertidoBytes: Number(datos.tamanoConvertidoBytes) || 0,
          duracionSegundos: Number(datos.duracionSegundos) || 0,
          rutaBlob: datos.rutaBlob,
        },
      });
    },

    async listarConversiones(limite = 40) {
      return prisma.conversionAudio.findMany({
        orderBy: { creadoEn: 'desc' },
        take: Math.min(Math.max(limite, 1), 150),
      });
    },

    async limpiarConversiones() {
      const res = await prisma.conversionAudio.deleteMany({});
      return res.count;
    },
  };
}

module.exports = { crearHistoryRepository };
