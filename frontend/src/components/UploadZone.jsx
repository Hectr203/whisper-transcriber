import React, { useRef, useState, useCallback } from 'react';
import { CloudUpload, AlertTriangle } from 'lucide-react';

const ALLOWED_TYPES = [
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/wave', 'audio/x-wav',
  'audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/ogg', 'audio/opus',
  'audio/flac', 'audio/x-flac', 'audio/webm', 'audio/aac', 'audio/x-aac',
  'audio/aiff', 'audio/x-aiff', 'audio/x-ms-wma', 'audio/amr',
  'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'
];
const ALLOWED_EXTS = [
  '.mp3', '.wav', '.m4a', '.ogg', '.oga', '.opus', '.flac',
  '.mp4', '.webm', '.aac', '.aiff', '.aif', '.wma', '.amr',
  '.mov', '.avi', '.mkv', '.mpeg'
];
const MAX_SIZE_GB = 1;

export default function UploadZone({ onFileSelected, disabled, acceptedFormatType = 'all' }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState('');

  const validateFile = useCallback((file) => {
    if (file.size === 0) {
      return 'El archivo está vacío (0 bytes).';
    }
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    const typeOk = ALLOWED_TYPES.includes(file.type) || ALLOWED_EXTS.includes(ext);
    if (!typeOk) {
      return `Formato no soportado. Usa: ${ALLOWED_EXTS.join(', ')}`;
    }
    const sizeGB = file.size / (1024 ** 3);
    if (sizeGB > MAX_SIZE_GB) {
      return `El archivo supera el límite de ${MAX_SIZE_GB} GB (tamaño: ${sizeGB.toFixed(2)} GB)`;
    }
    return null;
  }, []);

  const handleFile = useCallback((file) => {
    setLocalError('');
    const error = validateFile(file);
    if (error) {
      setLocalError(error);
      return;
    }
    onFileSelected(file);
  }, [validateFile, onFileSelected]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [disabled, handleFile]);

  const handleDragOver = (e) => { e.preventDefault(); if (!disabled) setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);
  const handleInputChange = (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); };
  const handleClick = () => { if (!disabled) inputRef.current?.click(); };

  const formatBadges = acceptedFormatType === 'video'
    ? ['MP4', 'WEBM', 'MOV', 'MKV']
    : acceptedFormatType === 'audio'
    ? ['MP3', 'OPUS', 'WAV', 'M4A', 'FLAC', 'OGG']
    : ['MP3', 'OPUS', 'WAV', 'MP4', 'M4A', 'FLAC'];

  const dropText = acceptedFormatType === 'video'
    ? 'Arrastra y suelta tu archivo de video aquí o haz clic para explorar tus archivos locales.'
    : acceptedFormatType === 'audio'
    ? 'Arrastra y suelta tu archivo de audio aquí o haz clic para explorar tus archivos locales.'
    : 'Arrastra y suelta tu audio o video aquí o haz clic para explorar tus archivos locales.';

  return (
    <div className="w-full h-full flex flex-col min-h-[340px]">
      <div
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`group relative overflow-hidden flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-8 text-center transition-all duration-200 select-none ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-0.5'
        } ${
          dragOver
            ? 'border-primary-500 bg-sky-50/90 dark:bg-slate-800/90 shadow-lg'
            : 'voxelis-card border-slate-300/90 dark:border-slate-700/80 hover:border-primary-500 dark:hover:border-primary-500'
        }`}
      >
        <input
          id="upload-file-input"
          name="uploadFile"
          ref={inputRef}
          type="file"
          accept={ALLOWED_EXTS.join(',')}
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex justify-center mb-5">
          <div className="relative p-4 rounded-2xl bg-slate-100 dark:bg-slate-900 text-primary-600 dark:text-primary-400 ring-1 ring-slate-200 dark:ring-white/10 shadow-sm transition-transform duration-200 group-hover:scale-105">
            <CloudUpload size={34} strokeWidth={1.8} />
          </div>
        </div>

        <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-white tracking-tight">
          Subir Archivo Multimedia
        </h3>

        <p className="text-slate-500 dark:text-slate-400 text-sm mb-7 max-w-sm leading-relaxed">
          {dropText}
        </p>

        <div className="flex gap-1.5 justify-center flex-wrap">
          {formatBadges.map(fmt => (
            <span
              key={fmt}
              className="font-mono bg-slate-100 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.09] text-slate-700 dark:text-slate-300 px-2.5 py-1 text-[11px] font-semibold rounded-lg tracking-wider"
            >
              {fmt}
            </span>
          ))}
        </div>

        <span className="mt-5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
          Hasta 1 GB • División automática &gt; 24 MB
        </span>
      </div>

      {localError && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm font-medium animate-fade-in shadow-sm">
          <AlertTriangle size={18} /> {localError}
        </div>
      )}
    </div>
  );
}
