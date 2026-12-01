const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const ffprobeInstaller = require('@ffprobe-installer/ffprobe');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

try {
  execSync('ffprobe -version', { stdio: 'ignore' });
} catch (_) {
  ffmpeg.setFfmpegPath(ffmpegInstaller.path);
  ffmpeg.setFfprobePath(ffprobeInstaller.path);
}

const tempDir = process.env.TEMP_DIR || path.join(__dirname, '..', '..', 'temp');
fs.mkdirSync(tempDir, { recursive: true });

const AUDIO_FORMATS = {
  mp3: {
    id: 'mp3',
    label: 'MP3',
    name: 'MPEG Audio Layer III',
    ext: 'mp3',
    mime: 'audio/mpeg',
    codec: 'libmp3lame',
    ffmpegFormat: 'mp3',
    lossless: false,
    defaultBitrate: '192k',
    bitrates: ['128k', '192k', '256k', '320k'],
    description: 'Universal, ligero y compatible con casi cualquier dispositivo.',
  },
  opus: {
    id: 'opus',
    label: 'OPUS',
    name: 'Ogg Opus',
    ext: 'opus',
    mime: 'audio/opus',
    codec: 'libopus',
    ffmpegFormat: 'opus',
    lossless: false,
    defaultBitrate: '128k',
    bitrates: ['64k', '96k', '128k', '192k', '256k'],
    outputOptions: ['-vbr', 'on'],
    description: 'Alta eficiencia y gran calidad a bajo peso (ideal para voz y web).',
  },
  wav: {
    id: 'wav',
    label: 'WAV',
    name: 'Waveform Audio (PCM)',
    ext: 'wav',
    mime: 'audio/wav',
    codec: 'pcm_s16le',
    ffmpegFormat: 'wav',
    lossless: true,
    defaultBitrate: null,
    bitrates: [],
    description: 'Audio sin compresión y sin pérdida, ideal para edición profesional.',
  },
  flac: {
    id: 'flac',
    label: 'FLAC',
    name: 'Free Lossless Audio Codec',
    ext: 'flac',
    mime: 'audio/flac',
    codec: 'flac',
    ffmpegFormat: 'flac',
    lossless: true,
    defaultBitrate: null,
    bitrates: [],
    description: 'Compresión sin pérdida con máxima fidelidad de sonido.',
  },
  ogg: {
    id: 'ogg',
    label: 'OGG',
    name: 'Ogg Vorbis',
    ext: 'ogg',
    mime: 'audio/ogg',
    codec: 'libvorbis',
    ffmpegFormat: 'ogg',
    lossless: false,
    defaultBitrate: '192k',
    bitrates: ['96k', '128k', '192k', '256k'],
    description: 'Formato libre de buena compresión para web y aplicaciones.',
  },
  m4a: {
    id: 'm4a',
    label: 'M4A',
    name: 'MPEG-4 Audio (AAC)',
    ext: 'm4a',
    mime: 'audio/mp4',
    codec: 'aac',
    ffmpegFormat: 'ipod',
    lossless: false,
    defaultBitrate: '192k',
    bitrates: ['128k', '192k', '256k', '320k'],
    outputOptions: ['-movflags', '+faststart'],
    description: 'Estándar moderno de Apple y plataformas móviles.',
  },
  aac: {
    id: 'aac',
    label: 'AAC',
    name: 'Advanced Audio Coding',
    ext: 'aac',
    mime: 'audio/aac',
    codec: 'aac',
    ffmpegFormat: 'adts',
    lossless: false,
    defaultBitrate: '192k',
    bitrates: ['128k', '192k', '256k', '320k'],
    description: 'Flujo AAC puro de alta eficiencia y calidad.',
  },
  aiff: {
    id: 'aiff',
    label: 'AIFF',
    name: 'Audio Interchange File Format',
    ext: 'aiff',
    mime: 'audio/aiff',
    codec: 'pcm_s16be',
    ffmpegFormat: 'aiff',
    lossless: true,
    defaultBitrate: null,
    bitrates: [],
    description: 'Audio sin pérdida estándar de macOS y estudios de sonido.',
  },
  wma: {
    id: 'wma',
    label: 'WMA',
    name: 'Windows Media Audio',
    ext: 'wma',
    mime: 'audio/x-ms-wma',
    codec: 'wmav2',
    ffmpegFormat: 'asf',
    lossless: false,
    defaultBitrate: '192k',
    bitrates: ['128k', '192k', '256k'],
    description: 'Formato clásico compatible con reproductores de Windows.',
  },
};

function getSupportedFormats() {
  return Object.values(AUDIO_FORMATS).map((fmt) => ({
    id: fmt.id,
    label: fmt.label,
    name: fmt.name,
    ext: fmt.ext,
    mime: fmt.mime,
    lossless: fmt.lossless,
    defaultBitrate: fmt.defaultBitrate,
    bitrates: fmt.bitrates,
    description: fmt.description,
  }));
}

/**
 * Infiere el formato canónico a partir de los metadatos de ffprobe (codec + contenedor)
 */
function inferCanonicalFormat(metadata, originalName = '') {
  const formatName = (metadata.format?.format_name || '').toLowerCase();
  const formatNames = formatName.split(',').map((s) => s.trim());
  const audioStream = (metadata.streams || []).find((s) => s.codec_type === 'audio');
  const codecName = (audioStream?.codec_name || '').toLowerCase();
  const ext = path.extname(originalName || '').replace('.', '').toLowerCase();

  if (codecName === 'opus') {
    if (formatNames.includes('webm') || ext === 'webm') return 'webm';
    return 'opus';
  }
  if (codecName === 'mp3') return 'mp3';
  if (codecName === 'flac') return 'flac';
  if (codecName === 'vorbis') {
    if (formatNames.includes('webm') || ext === 'webm') return 'webm';
    return 'ogg';
  }
  if (codecName.startsWith('pcm_')) {
    if (formatNames.includes('aiff') || ext === 'aiff' || ext === 'aif') return 'aiff';
    if (formatNames.includes('wav') || ext === 'wav') return 'wav';
  }
  if (codecName === 'wmav1' || codecName === 'wmav2' || codecName === 'wmapro' || formatNames.includes('asf')) {
    return 'wma';
  }
  if (codecName === 'aac') {
    if (formatNames.includes('aac') || ext === 'aac') return 'aac';
    if (ext === 'mp4') return 'mp4';
    return 'm4a';
  }
  if (codecName === 'alac') return 'm4a';
  if (formatNames.includes('wav')) return 'wav';
  if (formatNames.includes('mp3')) return 'mp3';
  if (formatNames.includes('flac')) return 'flac';
  if (formatNames.includes('ogg')) return 'ogg';
  if (formatNames.includes('aiff')) return 'aiff';
  if (formatNames.includes('webm') || formatNames.includes('matroska')) return ext || 'webm';
  if (formatNames.includes('mp4') || formatNames.includes('m4a') || formatNames.includes('mov')) {
    return ext === 'm4a' ? 'm4a' : (ext || 'mp4');
  }

  return ext || codecName || formatNames[0] || 'desconocido';
}

/**
 * Detecta automáticamente el formato original y propiedades técnicas de un archivo de audio/video
 */
function detectAudioFormat(filePath, originalName = '') {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        return reject(new Error(`No se pudo analizar el archivo de audio: ${err.message}`));
      }

      const audioStream = (metadata.streams || []).find((s) => s.codec_type === 'audio');
      if (!audioStream) {
        return reject(new Error('El archivo no contiene ninguna pista de audio válida.'));
      }

      const hasVideo = (metadata.streams || []).some((s) => s.codec_type === 'video');
      const detectedFormat = inferCanonicalFormat(metadata, originalName);
      const duration = Number.parseFloat(metadata.format?.duration || audioStream.duration || 0) || 0;
      const sampleRate = Number.parseInt(audioStream.sample_rate, 10) || null;
      const channels = Number.parseInt(audioStream.channels, 10) || null;
      const rawBitrate = Number.parseInt(audioStream.bit_rate || metadata.format?.bit_rate, 10);
      const bitrateKbps = Number.isFinite(rawBitrate) && rawBitrate > 0 ? Math.round(rawBitrate / 1000) : null;

      let sizeBytes = Number.parseInt(metadata.format?.size, 10) || 0;
      if (!sizeBytes) {
        try {
          sizeBytes = fs.statSync(filePath).size;
        } catch (_) {
          sizeBytes = 0;
        }
      }

      const availableTargetFormats = getSupportedFormats().map((fmt) => ({
        ...fmt,
        isSameAsSource: fmt.id === detectedFormat,
      }));

      resolve({
        format: detectedFormat,
        formatLabel: detectedFormat.toUpperCase(),
        container: metadata.format?.format_name || '',
        containerLongName: metadata.format?.format_long_name || '',
        codec: audioStream.codec_name || '',
        codecLongName: audioStream.codec_long_name || '',
        duration,
        sampleRate,
        channels,
        channelLayout: audioStream.channel_layout || (channels === 1 ? 'mono' : channels === 2 ? 'stereo' : ''),
        bitrateKbps,
        sizeBytes,
        hasVideo,
        availableTargetFormats,
      });
    });
  });
}

/**
 * Convierte un archivo de audio al formato de destino seleccionado
 */
async function convertAudio(inputPath, targetFormatId, options = {}) {
  const normalizedTarget = String(targetFormatId || '').toLowerCase().trim();
  const formatConfig = AUDIO_FORMATS[normalizedTarget];

  if (!formatConfig) {
    throw new Error(`Formato de destino no soportado: "${targetFormatId}". Formatos disponibles: ${Object.keys(AUDIO_FORMATS).join(', ').toUpperCase()}`);
  }

  const sessionId = options.sessionId || uuidv4();
  const outputPath = path.join(tempDir, `converted_${sessionId}.${formatConfig.ext}`);

  let chosenBitrate = formatConfig.defaultBitrate;
  if (!formatConfig.lossless && options.bitrate) {
    const requestedBitrate = String(options.bitrate).trim().toLowerCase();
    if (formatConfig.bitrates.includes(requestedBitrate)) {
      chosenBitrate = requestedBitrate;
    }
  }

  await new Promise((resolve, reject) => {
    let command = ffmpeg(inputPath)
      .noVideo()
      .audioCodec(formatConfig.codec)
      .format(formatConfig.ffmpegFormat);

    if (!formatConfig.lossless && chosenBitrate) {
      command = command.audioBitrate(chosenBitrate);
    }

    if (Array.isArray(formatConfig.outputOptions) && formatConfig.outputOptions.length > 0) {
      command = command.outputOptions(formatConfig.outputOptions);
    }

    command
      .on('end', () => resolve())
      .on('error', (err) => {
        try {
          if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        } catch (_) {}
        reject(new Error(`Error al convertir el audio a ${formatConfig.label}: ${err.message}`));
      })
      .save(outputPath);
  });

  const stats = fs.statSync(outputPath);

  return {
    outputPath,
    format: formatConfig.id,
    formatLabel: formatConfig.label,
    ext: formatConfig.ext,
    mime: formatConfig.mime,
    bitrate: chosenBitrate,
    lossless: formatConfig.lossless,
    sizeBytes: stats.size,
  };
}

module.exports = {
  AUDIO_FORMATS,
  getSupportedFormats,
  inferCanonicalFormat,
  detectAudioFormat,
  convertAudio,
};
