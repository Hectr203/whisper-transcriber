const youtubedl = require('youtube-dl-exec');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { v4: uuidv4 } = require('uuid');

const execFileAsync = promisify(execFile);

class YouTubeZipService {
  constructor() {
    this.jobs = new Map();

    // Limpieza periódica de trabajos viejos (> 15 minutos)
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [id, job] of this.jobs.entries()) {
        if (now - job.createdAt > 15 * 60 * 1000) {
          this.cleanupJob(id);
        }
      }
    }, 5 * 60 * 1000);
    if (cleanupInterval.unref) cleanupInterval.unref();
  }

  sendSSE(res, event, data) {
    if (res.writableEnded) return;
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  sanitizeFileName(name) {
    if (!name) return 'media';
    return name
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 80) || 'media';
  }

  getJob(jobId) {
    return this.jobs.get(jobId);
  }

  cleanupJob(jobId) {
    const job = this.jobs.get(jobId);
    if (!job) return;

    try {
      if (fs.existsSync(job.tempDir)) {
        fs.rmSync(job.tempDir, { recursive: true, force: true });
        console.log(`[YouTubeZipService] Carpeta temporal eliminada para Job ${jobId}`);
      }
    } catch (err) {
      console.warn(`[YouTubeZipService] Error al limpiar job ${jobId}:`, err.message);
    }

    this.jobs.delete(jobId);
  }

  async processZipDownload(items, format, playlistTitle, res) {
    const jobId = uuidv4();
    const tempDir = path.join(os.tmpdir(), `whisper_zip_${jobId}`);
    fs.mkdirSync(tempDir, { recursive: true });

    let isAborted = false;
    res.on('close', () => {
      if (!this.jobs.has(jobId)) {
        isAborted = true;
        try {
          if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
        } catch (_) {}
      }
    });

    const total = items.length;
    const downloadedFiles = [];
    const extension = format === 'audio' ? 'mp3' : 'mp4';

    console.log(`\n[YouTubeZipService] Iniciando empaquetado ZIP (Job: ${jobId}) para ${total} elementos en formato ${format}`);

    try {
      for (let i = 0; i < total; i++) {
        if (isAborted) break;

        const item = items[i];
        const indexPrefix = String(i + 1).padStart(2, '0');
        const cleanTitle = this.sanitizeFileName(item.title);
        const fileName = `${indexPrefix} - ${cleanTitle}.${extension}`;
        const outputFilePath = path.join(tempDir, fileName);

        const currentPercent = Math.min(85, Math.round((i / total) * 85));

        this.sendSSE(res, 'progress', {
          stage: 'downloading',
          current: i + 1,
          total,
          title: item.title,
          percent: currentPercent
        });

        console.log(`[YouTubeZipService] Descargando (${i + 1}/${total}): "${item.title}"`);

        try {
          if (format === 'audio') {
            await youtubedl(item.url, {
              o: outputFilePath,
              f: 'bestaudio',
              extractAudio: true,
              audioFormat: 'mp3',
              noPlaylist: true,
              noCheckCertificates: true,
              noWarnings: true
            });
          } else if (format === 'video_only') {
            await youtubedl(item.url, {
              o: outputFilePath,
              f: 'bestvideo[ext=mp4]/bestvideo',
              noPlaylist: true,
              noCheckCertificates: true,
              noWarnings: true
            });
          } else {
            // Video combinado con audio
            await youtubedl(item.url, {
              o: outputFilePath,
              f: 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best',
              mergeOutputFormat: 'mp4',
              noPlaylist: true,
              noCheckCertificates: true,
              noWarnings: true
            });
          }

          if (fs.existsSync(outputFilePath)) {
            downloadedFiles.push(outputFilePath);
          }
        } catch (itemError) {
          console.warn(`[YouTubeZipService] Advertencia al descargar "${item.title}":`, itemError.message);
          this.sendSSE(res, 'warning', {
            message: `No se pudo procesar "${item.title}". Continuando con el resto...`
          });
        }
      }

      if (isAborted) return;

      if (downloadedFiles.length === 0) {
        throw new Error('No se pudo descargar ningún archivo de los seleccionados.');
      }

      this.sendSSE(res, 'progress', {
        stage: 'packaging',
        message: 'Comprimiendo archivos en ZIP...',
        percent: 90
      });

      const cleanPlaylist = this.sanitizeFileName(playlistTitle || 'playlist_youtube');
      const zipFileName = `${cleanPlaylist}.zip`;
      const zipFilePath = path.join(tempDir, zipFileName);

      console.log(`[YouTubeZipService] Ejecutando /usr/bin/zip para ${downloadedFiles.length} archivos...`);
      await execFileAsync('/usr/bin/zip', ['-j', zipFilePath, ...downloadedFiles]);

      console.log(`[YouTubeZipService] Archivo ZIP creado exitosamente en ${zipFilePath}`);

      this.jobs.set(jobId, {
        zipPath: zipFilePath,
        tempDir,
        fileName: zipFileName,
        createdAt: Date.now()
      });

      this.sendSSE(res, 'ready', {
        stage: 'ready',
        jobId,
        downloadUrl: `/api/youtube/zip/${jobId}`,
        fileName: zipFileName,
        count: downloadedFiles.length,
        percent: 100
      });

      res.end();
    } catch (error) {
      console.error('[YouTubeZipService] Error generando archivo ZIP:', error.message);
      this.sendSSE(res, 'error', {
        message: error.message || 'Error inesperado al generar el archivo ZIP.'
      });
      res.end();
      this.cleanupJob(jobId);
    }
  }
}

module.exports = new YouTubeZipService();
