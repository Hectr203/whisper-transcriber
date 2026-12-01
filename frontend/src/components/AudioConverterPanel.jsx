import React, { useState, useRef, useEffect } from 'react';
import {
  FileAudio,
  AlertTriangle,
  Download,
  Loader2,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import UploadZone from './UploadZone';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const DEFAULT_BITRATES = ['64k', '96k', '128k', '192k', '256k', '320k'];

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--';
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return hours > 0
    ? `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    : `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatChannels(channels) {
  if (!channels) return null;
  if (channels === 1) return 'Mono';
  if (channels === 2) return 'Estéreo';
  return `${channels} canales`;
}

export default function AudioConverterPanel() {
  const [file, setFile] = useState(null);
  const [detectedInfo, setDetectedInfo] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [targetFormat, setTargetFormat] = useState('');
  const [bitrate, setBitrate] = useState('192k');
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const detectAbortRef = useRef(null);

  useEffect(() => {
    return () => {
      if (detectAbortRef.current) {
        detectAbortRef.current.abort();
      }
    };
  }, []);

  const resetAll = () => {
    if (detectAbortRef.current) detectAbortRef.current.abort();
    setFile(null);
    setDetectedInfo(null);
    setIsDetecting(false);
    setTargetFormat('');
    setBitrate('192k');
    setIsConverting(false);
    setError(null);
    setResult(null);
  };

  const handleFileSelected = async (selectedFile) => {
    if (detectAbortRef.current) detectAbortRef.current.abort();
    const controller = new AbortController();
    detectAbortRef.current = controller;

    setFile(selectedFile);
    setDetectedInfo(null);
    setResult(null);
    setError(null);
    setIsDetecting(true);

    const formData = new FormData();
    formData.append('audio', selectedFile);

    try {
      const response = await fetch(`${API_BASE}/converter/detect`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || 'No se pudo detectar el formato del audio.');
      }

      setDetectedInfo(data);

      const targets = Array.isArray(data.availableTargetFormats)
        ? data.availableTargetFormats
        : Array.isArray(data.availableTargets)
        ? data.availableTargets
        : [];
      const isOriginalFmt = (t) => Boolean(t.isSameAsSource || t.isSameAsOriginal);
      const preferred =
        targets.find((t) => !isOriginalFmt(t) && t.id === 'mp3') ||
        targets.find((t) => !isOriginalFmt(t) && t.id === 'opus') ||
        targets.find((t) => !isOriginalFmt(t)) ||
        targets[0];

      if (preferred) {
        setTargetFormat(preferred.id);
        if (preferred.defaultBitrate) {
          setBitrate(preferred.defaultBitrate);
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('[AudioConverterPanel] Detect error:', err);
      setError(err.message || 'Error al analizar el archivo de audio.');
    } finally {
      setIsDetecting(false);
    }
  };

  const handleSelectFormat = (fmt) => {
    setTargetFormat(fmt.id);
    if (!fmt.lossless && fmt.defaultBitrate) {
      setBitrate(fmt.defaultBitrate);
    }
    setError(null);
  };

  const handleConvert = async () => {
    if (!file || !targetFormat || isConverting || isDetecting) return;

    setIsConverting(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('audio', file);
    formData.append('targetFormat', targetFormat);

    const availableList = detectedInfo?.availableTargetFormats || detectedInfo?.availableTargets || [];
    const selectedMeta = availableList.find((t) => t.id === targetFormat);
    if (selectedMeta && !selectedMeta.lossless && bitrate) {
      formData.append('bitrate', bitrate);
    }

    try {
      const response = await fetch(`${API_BASE}/converter/convert`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || 'No se pudo convertir el archivo de audio.');
      }

      setResult(data);
    } catch (err) {
      console.error('[AudioConverterPanel] Convert error:', err);
      setError(err.message || 'Error desconocido al convertir el archivo.');
    } finally {
      setIsConverting(false);
    }
  };

  const getApiUrl = (relativePath) => {
    if (!relativePath) return '';
    const apiOrigin = API_BASE.endsWith('/api') ? API_BASE.slice(0, -4) : '';
    return `${apiOrigin}${relativePath}`;
  };

  const handleDownload = () => {
    if (result?.downloadUrl) {
      window.location.href = getApiUrl(result.downloadUrl);
    }
  };

  const availableTargets = detectedInfo?.availableTargetFormats || detectedInfo?.availableTargets || [];
  const selectedFormatObj = availableTargets.find((t) => t.id === targetFormat) || null;
  const bitrates = (selectedFormatObj?.bitrates?.length ? selectedFormatObj.bitrates : detectedInfo?.bitrates) || DEFAULT_BITRATES;

  return (
    <div className="animate-fade-in w-full max-w-5xl mx-auto flex flex-col items-center pb-10">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-secondary-900 dark:text-white mb-3">
          Convertidor de Formato de Audio
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
          Sube tu audio y detectaremos automáticamente su formato original para convertirlo a MP3, OPUS, WAV, OGG, M4A, FLAC y más.
        </p>
      </div>

      {/* Upload Zone */}
      {!file && !result && (
        <div className="w-full max-w-2xl">
          <UploadZone
            onFileSelected={handleFileSelected}
            disabled={isDetecting || isConverting}
            acceptedFormatType="audio"
          />
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="mb-6 w-full max-w-3xl p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded-2xl animate-fade-in">
          <div className="flex items-start gap-3">
            <AlertTriangle size={22} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-400 font-bold mb-0.5">Error</p>
              <p className="text-red-600/90 dark:text-red-400/80 text-sm">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600 p-1 rounded-lg"
              aria-label="Cerrar error"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Detecting State */}
      {file && isDetecting && (
        <div className="w-full max-w-3xl p-8 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg flex flex-col items-center gap-4 text-center">
          <Loader2 className="animate-spin text-primary-600 dark:text-primary-400" size={36} />
          <div>
            <p className="font-bold text-slate-900 dark:text-white text-lg">
              Analizando formato original...
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 truncate max-w-md">
              {file.name} ({formatBytes(file.size)})
            </p>
          </div>
        </div>
      )}

      {/* File Info + Format Selection */}
      {file && !isDetecting && !result && (
        <div className="w-full max-w-3xl flex flex-col gap-6">
          {/* Detected File Summary Card */}
          <div className="p-6 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="p-3.5 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-xl flex-shrink-0">
                  <FileAudio size={28} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-slate-900 dark:text-white text-lg truncate max-w-md">
                      {file.name}
                    </p>
                    {detectedInfo?.formatLabel && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                        <Sparkles size={12} />
                        Formato original: {detectedInfo.formatLabel}
                      </span>
                    )}
                  </div>

                  {/* Technical Metadata Pills */}
                  <div className="flex items-center gap-2 flex-wrap mt-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                      {formatBytes(file.size)}
                    </span>
                    {detectedInfo?.duration > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        Duración: {formatDuration(detectedInfo.duration)}
                      </span>
                    )}
                    {detectedInfo?.codec && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium uppercase">
                        Codec: {detectedInfo.codec}
                      </span>
                    )}
                    {detectedInfo?.bitrateKbps && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        {detectedInfo.bitrateKbps} kbps
                      </span>
                    )}
                    {detectedInfo?.sampleRate && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        {(detectedInfo.sampleRate / 1000).toFixed(1)} kHz
                      </span>
                    )}
                    {formatChannels(detectedInfo?.channels) && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        {formatChannels(detectedInfo.channels)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={resetAll}
                disabled={isConverting}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                title="Quitar archivo"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Target Format Grid */}
          {detectedInfo && availableTargets.length > 0 && (
            <div className="p-6 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col gap-6">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold text-secondary-900 dark:text-white">
                    Elige el formato de destino
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Detectado como <span className="font-semibold text-primary-600 dark:text-primary-400">{detectedInfo.formatLabel}</span>. Selecciona el nuevo formato al que deseas convertirlo.
                  </p>
                </div>
                {selectedFormatObj && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <span>{detectedInfo.formatLabel}</span>
                    <ArrowRight size={14} className="text-primary-600 dark:text-primary-400" />
                    <span className="text-primary-600 dark:text-primary-400">{selectedFormatObj.label}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {availableTargets.map((fmt) => {
                  const isSelected = targetFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      disabled={isConverting}
                      onClick={() => handleSelectFormat(fmt)}
                      className={`text-left p-4 rounded-xl border-2 transition-all duration-150 flex flex-col justify-between gap-1.5 disabled:opacity-50 ${
                        isSelected
                          ? 'border-primary-600 bg-primary-50/70 dark:bg-primary-900/20 dark:border-primary-500 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-bold text-base ${isSelected ? 'text-primary-700 dark:text-primary-300' : 'text-slate-800 dark:text-slate-100'}`}>
                          {fmt.label}
                        </span>
                        <div className="flex items-center gap-1">
                          {(fmt.isSameAsSource || fmt.isSameAsOriginal) && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              Original
                            </span>
                          )}
                          {fmt.lossless && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                              Lossless
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                        {fmt.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Bitrate / Quality Selector */}
              {selectedFormatObj && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    <Sliders size={16} className="text-primary-600 dark:text-primary-400" />
                    <span>Calidad de audio (Bitrate)</span>
                  </div>

                  {selectedFormatObj.lossless ? (
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                      Sin compresión con pérdida (máxima fidelidad)
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {bitrates.map((br) => (
                        <button
                          key={br}
                          type="button"
                          disabled={isConverting}
                          onClick={() => setBitrate(br)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            bitrate === br
                              ? 'bg-primary-600 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {br.replace('k', ' kbps')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={resetAll}
                  disabled={isConverting}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  Cambiar archivo
                </button>
                <button
                  type="button"
                  onClick={handleConvert}
                  disabled={isConverting || !targetFormat}
                  className="flex-1 flex justify-center items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold transition-all shadow-md disabled:opacity-50"
                >
                  {isConverting ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Convirtiendo a {selectedFormatObj?.label || targetFormat.toUpperCase()}...
                    </>
                  ) : (
                    <>
                      <RefreshCw size={18} />
                      Convertir a {selectedFormatObj?.label || targetFormat.toUpperCase()}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Fallback if detection failed */}
          {!detectedInfo && error && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={resetAll}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold transition-colors"
              >
                Intentar con otro archivo
              </button>
            </div>
          )}
        </div>
      )}

      {/* Conversion Result */}
      {result && (
        <div className="mt-2 w-full max-w-2xl p-8 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-900/30 rounded-2xl shadow-xl text-center animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-800/30 text-green-600 dark:text-green-400 mb-4">
            <CheckCircle2 size={34} />
          </div>

          <h3 className="text-2xl font-bold text-green-800 dark:text-green-300 mb-2">
            ¡Conversión completada!
          </h3>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 border border-green-200 dark:border-green-800/40 text-sm font-bold text-slate-700 dark:text-slate-200 mb-3">
            <span>{result.originalFormatLabel}</span>
            <ArrowRight size={15} className="text-green-600 dark:text-green-400" />
            <span className="text-green-700 dark:text-green-400">{result.targetFormatLabel}</span>
            {result.bitrate && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ({result.bitrate.replace('k', ' kbps')})
              </span>
            )}
          </div>

          <p className="text-green-800 dark:text-green-300 font-semibold break-all mb-1">
            {result.fileName}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-5">
            Tamaño: {formatBytes(result.originalSizeBytes)} → <span className="font-semibold">{formatBytes(result.sizeBytes ?? result.fileSizeBytes)}</span>
            {result.duration > 0 ? ` • Duración: ${formatDuration(result.duration)}` : ''}
          </p>

          {/* Inline Audio Preview */}
          {result.previewUrl && (
            <div className="mb-6 bg-white/90 dark:bg-slate-900/60 p-3 rounded-xl border border-green-200/70 dark:border-green-900/40">
              <audio
                controls
                src={getApiUrl(result.previewUrl)}
                className="w-full h-10"
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setResult(null)}
              className="flex-1 px-4 py-3 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl font-bold transition-colors text-sm"
            >
              Otro formato
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="flex-1 px-4 py-3 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl font-bold transition-colors text-sm"
            >
              Nuevo archivo
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 flex justify-center items-center gap-2 px-5 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-colors shadow-md text-sm"
            >
              <Download size={18} />
              Descargar {result.targetFormatLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
