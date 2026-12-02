const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const ffprobeInstaller = require('@ffprobe-installer/ffprobe');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { env } = require('../../config/env');

let initialized = false;

function initFfmpeg() {
  if (initialized) return ffmpeg;
  try {
    execSync('ffprobe -version', { stdio: 'ignore' });
  } catch (_) {
    ffmpeg.setFfmpegPath(ffmpegInstaller.path);
    ffmpeg.setFfprobePath(ffprobeInstaller.path);
  }
  initialized = true;
  return ffmpeg;
}

const tempDir = process.env.TEMP_DIR || path.join(__dirname, '..', '..', '..', 'temp');
fs.mkdirSync(tempDir, { recursive: true });

// Limita hilos por proceso FFmpeg para evitar saturación de CPU en instancias económicas (~1-2 vCPU)
function createFfmpegCommand(inputPath) {
  initFfmpeg();
  return ffmpeg(inputPath).outputOptions(['-threads', String(env.concurrency.ffmpegThreads)]);
}

module.exports = {
  ffmpeg: initFfmpeg(),
  createFfmpegCommand,
  tempDir,
  ffmpegThreads: env.concurrency.ffmpegThreads,
};
