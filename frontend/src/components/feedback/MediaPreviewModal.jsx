import React, { useEffect } from 'react';
import { Film, Music, X } from 'lucide-react';

export default function MediaPreviewModal({ media, onClose }) {
  useEffect(() => {
    if (!media) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [media, onClose]);

  if (!media) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={media.name}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
    >
      <div className="bg-white dark:bg-surface-dark rounded-2xl p-6 max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Cerrar previsualización"
        >
          <X size={20} />
        </button>
        <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-4 flex items-center gap-2 pr-8">
          {media.type === 'video' ? (
            <Film size={20} className="text-primary-500" />
          ) : (
            <Music size={20} className="text-primary-500" />
          )}
          <span className="truncate">{media.name}</span>
        </h3>
        <div className="flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden min-h-[160px]">
          {media.type === 'video' ? (
            <video src={media.url} controls autoPlay className="w-full max-h-[60vh] rounded-xl" />
          ) : (
            <div className="w-full p-6">
              <audio src={media.url} controls autoPlay className="w-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
