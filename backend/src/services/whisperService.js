const axios = require('axios');
const https = require('https');
const FormData = require('form-data');
const path = require('path');
const azureBlobService = require('./azureBlobService');
const { apiGatewayService } = require('../modules/api-gateway');
const { jobsService } = require('../modules/jobs');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const groqHttpsAgent = new https.Agent({
  keepAlive: true,
  autoSelectFamily: true,
  autoSelectFamilyAttemptTimeout: 5000,
});

const TRANSIENT_ERROR_CODES = new Set([
  'ETIMEDOUT',
  'ECONNRESET',
  'ECONNREFUSED',
  'ECONNABORTED',
  'EPIPE',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'ERR_NETWORK',
]);

function extractErrorDetails(error) {
  if (!error) return 'Error desconocido';

  if (error.response) {
    const payload = error.response.data?.error || error.response.data;
    return `Status ${error.response.status} - ${JSON.stringify(payload)}`;
  }

  const subErrors = Array.isArray(error.errors)
    ? error.errors
    : (Array.isArray(error.cause?.errors) ? error.cause.errors : []);
  const code = error.code || error.cause?.code;

  if (subErrors.length > 0) {
    const joined = subErrors
      .map(e => e.message || e.code)
      .filter(Boolean)
      .join('; ');
    const prefix = code || error.name || 'AggregateError';
    return joined ? `${prefix}: ${joined}` : prefix;
  }

  const baseMessage = error.message || error.cause?.message || '';
  if (baseMessage) {
    return code && !baseMessage.includes(code) ? `${code}: ${baseMessage}` : baseMessage;
  }

  return code || error.name || 'Error de red desconocido';
}

function isTransientNetworkOrServerError(error) {
  if (!error) return false;
  if (error.response) {
    return [500, 502, 503, 504].includes(error.response.status);
  }
  return (
    error.name === 'AggregateError' ||
    error.cause?.name === 'AggregateError' ||
    TRANSIENT_ERROR_CODES.has(error.code) ||
    TRANSIENT_ERROR_CODES.has(error.cause?.code)
  );
}

function getApiKey(optionsApiKey) {
  if (optionsApiKey) return optionsApiKey;
  if (!process.env.GROQ_API_KEY) {
    throw new Error('No se ha proporcionado una API Key y el servidor no tiene una predeterminada configurada.');
  }
  return process.env.GROQ_API_KEY;
}

/**
 * Transcribe un archivo (o chunk) streameando desde Azure Blob Storage
 * @param {object} chunk - { blob: 'ruta/en/azure' }
 * @param {object} options - Opciones adicionales
 * @returns {Promise<string>} - Texto transcrito
 */
async function transcribeFile(chunk, options = {}) {
  console.log(`[Whisper] Transcribiendo desde Blob: ${chunk.blob}`);

  const fileBuffer = await azureBlobService.obtenerBufferArchivo(chunk.blob);
  const ext = path.extname(chunk.blob).toLowerCase();
  let contentType = 'audio/mpeg';
  if (ext === '.mp4') contentType = 'video/mp4';
  else if (ext === '.webm') contentType = 'video/webm';
  else if (ext === '.wav') contentType = 'audio/wav';
  else if (ext === '.m4a') contentType = 'audio/m4a';
  else if (ext === '.flac') contentType = 'audio/flac';
  else if (ext === '.ogg') contentType = 'audio/ogg';
  else if (ext === '.opus') contentType = 'audio/opus';

  const llamarGroqConClave = async (apiKey) => {
    const maxRetries = 3;
    let attempt = 0;

    while (true) {
      attempt++;
      const formData = new FormData();
      formData.append('file', fileBuffer, {
        filename: path.basename(chunk.blob),
        contentType,
      });
      formData.append('model', 'whisper-large-v3');
      formData.append('response_format', 'text');
      formData.append('temperature', '0');

      if (options.language) formData.append('language', options.language);
      if (options.prompt) formData.append('prompt', options.prompt);

      try {
        const response = await axios.post('https://api.groq.com/openai/v1/audio/transcriptions', formData, {
          headers: {
            ...formData.getHeaders(),
            Authorization: `Bearer ${apiKey}`,
          },
          httpsAgent: groqHttpsAgent,
          timeout: 120000,
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        });

        const texto = typeof response.data === 'string' ? response.data : response.data.text || '';
        return {
          resultado: texto,
          headers: response.headers,
          audioSegundosUsados: chunk.duration ? Math.round(chunk.duration) : 0,
        };
      } catch (error) {
        // 429 o 401/403 se propagan inmediatamente al API Gateway para failover a otra cuenta
        const status = error.response?.status;
        if (status === 429 || status === 401 || status === 403) {
          throw error;
        }

        if (isTransientNetworkOrServerError(error) && attempt < maxRetries) {
          const delayMs = Math.min(2000 * Math.pow(2, attempt - 1), 10000);
          console.warn(
            `[Whisper] Error transitorio (${extractErrorDetails(error)}) en intento ${attempt}/${maxRetries}. Reintentando en ${(delayMs / 1000).toFixed(1)}s...`
          );
          if (options.onRetry) {
            await options.onRetry(delayMs, attempt, 'network_error');
          } else {
            if (options.isCancelled && options.isCancelled()) {
              throw new Error('Trabajo cancelado por el cliente');
            }
            await sleep(delayMs);
          }
          continue;
        }

        const msg = extractErrorDetails(error);
        const wrappedError = new Error(`Groq API Error: ${msg}`);
        wrappedError.status = status;
        wrappedError.headers = error.response?.headers;
        wrappedError.code = error.code || error.cause?.code || (status ? `HTTP_${status}` : 'GROQ_API_ERROR');
        throw wrappedError;
      }
    }
  };

  return jobsService.ejecutarConLimite('whisper', async () => {
    const { resultado } = await apiGatewayService.ejecutarConFailover({
      proveedor: 'GROQ',
      servicio: 'whisper',
      modelo: 'whisper-large-v3',
      claveManualOpcional: options.apiKey || null,
      claveEnvFallback: process.env.GROQ_API_KEY || null,
      audioSegundosEstimados: chunk.duration ? Math.round(chunk.duration) : 0,
      ejecutarConClave: llamarGroqConClave,
    });
    return resultado;
  });
}

/**
 * Transcribe múltiples chunks desde Azure Blob y concatena el resultado
 * @param {object[]} chunkPaths - Objetos con info del chunk { blob: 'ruta' }
 * @param {Function} onProgress - Callback de progreso
 * @param {object} options - Opciones de transcripción
 * @returns {Promise<string>} - Transcripción completa
 */
async function transcribeChunks(chunkPaths, onProgress = () => {}, options = {}) {
  const transcriptions = [];
  let previousText = '';

  for (let i = 0; i < chunkPaths.length; i++) {
    const chunkInfo = chunkPaths[i];

    console.log(`[Whisper] Procesando chunk ${i + 1}/${chunkPaths.length}`);
    onProgress(i + 1, chunkPaths.length, 'transcribing');

    const prompt = previousText
      ? previousText.split(' ').slice(-50).join(' ')
      : options.prompt;

    const chunkOptions = {
      ...options,
      prompt,
      onRetry: async (delayMs, attempt, reason = 'rate_limit') => {
        const delaySeconds = Math.ceil(delayMs / 1000);
        for (let secondsLeft = delaySeconds; secondsLeft > 0; secondsLeft--) {
          if (options.isCancelled && options.isCancelled()) {
            throw new Error('Trabajo cancelado por el cliente');
          }
          const retryMessage = reason === 'network_error'
            ? `Error de conexión con Groq. Reintentando segmento ${i + 1} en ${secondsLeft}s (Intento ${attempt})...`
            : `Límite de velocidad (429) alcanzado. Reintentando segmento ${i + 1} en ${secondsLeft}s (Intento ${attempt})...`;
          onProgress(
            i + 1,
            chunkPaths.length,
            'waiting_rate_limit',
            retryMessage
          );
          await sleep(1000);
        }
      }
    };

    const text = await transcribeFile(chunkInfo, chunkOptions);
    transcriptions.push(text.trim());
    previousText = text;

    console.log(`[Whisper] Chunk ${i + 1} transcrito (${text.length} caracteres)`);
  }

  return transcriptions
    .filter(t => t.length > 0)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = { transcribeFile, transcribeChunks, extractErrorDetails, isTransientNetworkOrServerError };
