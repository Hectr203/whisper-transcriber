function proyectarTranscripcion(t) {
  return {
    id: t.id,
    timestamp: new Date(t.creadoEn).getTime(),
    fileName: t.nombreArchivo,
    transcription: t.texto,
    status: t.estado,
    errorMessage: t.mensajeError || null,
    metadata: {
      transcription: t.texto,
      fileName: t.nombreArchivo,
      fileType: t.tipoArchivo,
      fileSizeMB: t.tamanoMb,
      duration: t.duracionSegundos,
      wordCount: t.conteoPalabras,
      charCount: t.conteoCaracteres,
      improved: t.mejorado,
    },
    origen: 'postgresql',
  };
}

function proyectarSesionFragmentos(s) {
  return {
    id: s.id,
    timestamp: new Date(s.creadoEn).getTime(),
    fileName: s.nombreArchivo,
    mediaType: s.tipoMedio,
    totalDuration: s.duracionTotal,
    chunks: (s.fragmentos || []).map((f) => ({
      id: String(f.indice),
      dbId: f.id,
      sessionId: s.id,
      index: f.indice,
      name: f.nombre,
      fileName: f.nombreArchivo,
      mediaType: f.tipo,
      ext: f.ext,
      duration: f.duracion,
      start: f.inicio,
      transcription: f.transcripcion || null,
      downloadUrl: `/api/transcription/chunks/${s.id}/${f.indice}/download`,
    })),
  };
}

function proyectarConversion(c) {
  const encodedName = encodeURIComponent(c.nombreConvertido);
  const ext = (c.formatoDestino || '').toLowerCase();
  return {
    id: c.id,
    timestamp: new Date(c.creadoEn).getTime(),
    originalFileName: c.nombreOriginal,
    fileName: c.nombreConvertido,
    originalFormat: c.formatoOriginal,
    targetFormat: c.formatoDestino,
    bitrate: c.bitrate,
    lossless: c.sinPerdida,
    originalSizeBytes: c.tamanoOriginalBytes,
    sizeBytes: c.tamanoConvertidoBytes,
    duration: c.duracionSegundos,
    downloadUrl: `/api/converter/download/${c.id}/${ext}?name=${encodedName}`,
    previewUrl: `/api/converter/download/${c.id}/${ext}?inline=true&name=${encodedName}`,
  };
}

function crearHistoryService({ repositorio }) {
  return {
    async obtenerTodo({ limite = 50 } = {}) {
      const [transcripciones, sesiones, conversiones] = await Promise.all([
        repositorio.listarTranscripciones(limite),
        repositorio.listarSesionesFragmentos(30),
        repositorio.listarConversiones(40),
      ]);

      return {
        transcripciones: transcripciones.map(proyectarTranscripcion),
        sesionesFragmentos: sesiones.map(proyectarSesionFragmentos),
        conversiones: conversiones.map(proyectarConversion),
      };
    },

    async guardarTranscripcion(datos) {
      try {
        return await repositorio.guardarTranscripcion(datos);
      } catch (err) {
        console.warn('[History] No se pudo persistir transcripción en PostgreSQL:', err.message);
        return null;
      }
    },

    async guardarSesionFragmentos(datos) {
      try {
        return await repositorio.guardarSesionFragmentos(datos);
      } catch (err) {
        console.warn('[History] No se pudo persistir sesión de fragmentos:', err.message);
        return null;
      }
    },

    async obtenerFragmento(sesionId, fragmentoId) {
      try {
        return await repositorio.obtenerFragmento(sesionId, fragmentoId);
      } catch (err) {
        console.warn('[History] Error leyendo fragmento de PostgreSQL:', err.message);
        return null;
      }
    },

    async actualizarTranscripcionFragmento(fragmentoId, texto) {
      try {
        return await repositorio.actualizarTranscripcionFragmento(fragmentoId, texto);
      } catch (err) {
        console.warn('[History] Error actualizando transcripción de fragmento:', err.message);
        return null;
      }
    },

    async guardarConversion(datos) {
      try {
        return await repositorio.guardarConversion(datos);
      } catch (err) {
        console.warn('[History] No se pudo persistir conversión en PostgreSQL:', err.message);
        return null;
      }
    },

    async eliminarTranscripcion(id) {
      await repositorio.eliminarTranscripcion(id);
      return { id, eliminada: true };
    },

    async limpiarTranscripciones() {
      const eliminados = await repositorio.limpiarTranscripciones();
      return { eliminados };
    },

    async limpiarSesionesFragmentos() {
      const eliminados = await repositorio.limpiarSesionesFragmentos();
      return { eliminados };
    },

    async limpiarConversiones() {
      const eliminados = await repositorio.limpiarConversiones();
      return { eliminados };
    },
  };
}

module.exports = { crearHistoryService };
