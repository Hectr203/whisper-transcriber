const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { upload } = require('../middleware/uploadMiddleware');
const azureBlobService = require('../services/azureBlobService');
const { historyService } = require('../modules/history');
const {
  AUDIO_FORMATS,
  getSupportedFormats,
  detectAudioFormat,
  convertAudio,
} = require('../services/audioConverterService');

const safeFileName = (name = 'audio') => path.basename(name).replace(/[^a-zA-Z0-9._-]+/g, '_');

/**
 * GET /api/converter/formats
 * Lista los formatos de audio soportados para conversión
 */
router.get('/formats', (req, res) => {
  res.json({ formats: getSupportedFormats() });
});

/**
 * POST /api/converter/detect
 * Detecta automáticamente el formato original y metadatos técnicos de un archivo de audio
 */
router.post('/detect', (req, res, next) => {
  upload.single('audio')(req, res, async (err) => {
    if (err) return next(err);

    if (!req.file) {
      return res.status(400).json({
        error: 'No se recibió archivo',
        message: 'Envía un archivo de audio en el campo "audio".',
      });
    }

    if (req.file.size === 0) {
      fs.rm(req.file.path, { force: true }, () => {});
      return res.status(400).json({
        error: 'Archivo vacío',
        message: 'El archivo enviado está vacío (0 bytes).',
      });
    }

    try {
      const detected = await detectAudioFormat(req.file.path, req.file.originalname);
      res.json({
        fileName: req.file.originalname,
        ...detected,
      });
    } catch (error) {
      console.error('[Converter/Detect] Error:', error.message);
      res.status(422).json({
        error: 'No se pudo detectar el formato',
        message: error.message,
      });
    } finally {
      fs.rm(req.file.path, { force: true }, () => {});
    }
  });
});

/**
 * POST /api/converter/convert
 * Convierte el archivo de audio subido al formato de destino elegido
 */
router.post('/convert', (req, res, next) => {
  upload.single('audio')(req, res, async (err) => {
    if (err) return next(err);

    if (!req.file) {
      return res.status(400).json({
        error: 'No se recibió archivo',
        message: 'Envía un archivo de audio en el campo "audio".',
      });
    }

    if (req.file.size === 0) {
      fs.rm(req.file.path, { force: true }, () => {});
      return res.status(400).json({
        error: 'Archivo vacío',
        message: 'El archivo enviado está vacío (0 bytes).',
      });
    }

    const targetFormat = String(req.body.targetFormat || '').toLowerCase().trim();
    const bitrate = req.body.bitrate ? String(req.body.bitrate).trim() : undefined;

    if (!AUDIO_FORMATS[targetFormat]) {
      fs.rm(req.file.path, { force: true }, () => {});
      return res.status(400).json({
        error: 'Formato de destino inválido',
        message: `El formato "${targetFormat || 'vacío'}" no es válido. Formatos disponibles: ${Object.keys(AUDIO_FORMATS).join(', ').toUpperCase()}.`,
      });
    }

    const sessionId = uuidv4();
    let convertedPath = null;

    try {
      const detected = await detectAudioFormat(req.file.path, req.file.originalname);
      const converted = await convertAudio(req.file.path, targetFormat, {
        sessionId,
        bitrate,
      });
      convertedPath = converted.outputPath;

      const originalBase = safeFileName(req.file.originalname).replace(/\.[^.]+$/, '') || 'audio';
      const downloadName = `${originalBase}.${converted.ext}`;
      const blobPath = `temporales/converter/${sessionId}/converted.${converted.ext}`;

      await azureBlobService.subirArchivo(converted.outputPath, blobPath, {
        mimetype: converted.mime,
        jobId: sessionId,
        metadata: {
          source: 'audio-converter',
          originalName: req.file.originalname,
          originalFormat: detected.format,
          targetFormat: converted.format,
        },
      });

      await historyService.guardarConversion({
        id: sessionId,
        nombreOriginal: req.file.originalname,
        nombreConvertido: downloadName,
        formatoOriginal: detected.format,
        formatoDestino: converted.format,
        bitrate: converted.bitrate,
        sinPerdida: converted.lossless,
        tamanoOriginalBytes: req.file.size,
        tamanoConvertidoBytes: converted.sizeBytes,
        duracionSegundos: detected.duration,
        rutaBlob: blobPath,
      });

      const encodedName = encodeURIComponent(downloadName);
      res.json({
        sessionId,
        fileName: downloadName,
        originalFileName: req.file.originalname,
        originalFormat: detected.format,
        originalFormatLabel: detected.formatLabel,
        originalSizeBytes: req.file.size,
        targetFormat: converted.format,
        targetFormatLabel: converted.formatLabel,
        bitrate: converted.bitrate,
        lossless: converted.lossless,
        sizeBytes: converted.sizeBytes,
        duration: detected.duration,
        downloadUrl: `/api/converter/download/${sessionId}/${converted.ext}?name=${encodedName}`,
        previewUrl: `/api/converter/download/${sessionId}/${converted.ext}?inline=true&name=${encodedName}`,
      });
    } catch (error) {
      console.error('[Converter/Convert] Error:', error.message);
      res.status(500).json({
        error: 'Error al convertir el audio',
        message: error.message,
      });
    } finally {
      fs.rm(req.file.path, { force: true }, () => {});
      if (convertedPath) {
        fs.rm(convertedPath, { force: true }, () => {});
      }
    }
  });
});

/**
 * GET /api/converter/download/:sessionId/:ext
 * Descarga o reproduce (inline=true) el audio convertido
 */
router.get('/download/:sessionId/:ext', async (req, res) => {
  const { sessionId, ext } = req.params;
  const normalizedExt = String(ext || '').toLowerCase();
  const formatConfig = AUDIO_FORMATS[normalizedExt];

  if (!/^[a-zA-Z0-9-]+$/.test(sessionId) || !formatConfig) {
    return res.status(400).json({ error: 'Parámetros de descarga inválidos' });
  }

  const blobPath = `temporales/converter/${sessionId}/converted.${formatConfig.ext}`;

  try {
    if (!(await azureBlobService.existeArchivo(blobPath))) {
      return res.status(404).json({ error: 'Archivo convertido no encontrado o expirado' });
    }

    const isInline = req.query.inline === 'true' || req.query.inline === '1';
    const dispositionType = isInline ? 'inline' : 'attachment';
    const requestedName = req.query.name ? safeFileName(String(req.query.name)) : `converted_${sessionId}.${formatConfig.ext}`;
    const finalName = requestedName.toLowerCase().endsWith(`.${formatConfig.ext}`)
      ? requestedName
      : `${requestedName}.${formatConfig.ext}`;

    res.setHeader('Content-Type', formatConfig.mime);
    res.setHeader('Content-Disposition', `${dispositionType}; filename="${finalName}"`);

    const stream = await azureBlobService.obtenerFlujoArchivo(blobPath);
    stream.on('error', (error) => {
      console.error('[Converter/Download] Error:', error.message);
      if (!res.headersSent) res.status(500).end();
    });
    stream.pipe(res);
  } catch (error) {
    console.error('[Converter/Download] Error:', error.message);
    res.status(500).json({ error: 'Error descargando archivo convertido', message: error.message });
  }
});

module.exports = router;
