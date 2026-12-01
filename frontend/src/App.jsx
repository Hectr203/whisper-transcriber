import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, Volume2, Music, Film, AlertTriangle, X, Download, Moon, Sun, Settings, Globe, Zap, Cloud, Menu, History as HistoryIcon, Sparkles, Scissors, FileAudio, Play } from 'lucide-react';
import UploadZone from './components/UploadZone';
import AudioRecorder from './components/AudioRecorder';
import ProgressBar from './components/ProgressBar';
import TextEditorTTS from './components/TextEditorTTS';
import HistoryPanel from './components/HistoryPanel';
import YouTubePanel from './components/YouTubePanel';
import MediaExtractorPanel from './components/MediaExtractorPanel';
import AudioConverterPanel from './components/AudioConverterPanel';
import ApiKeysConfig from './components/ApiKeysConfig';
import ThemeSelector from './components/ThemeSelector';
import { saveHistoryItem, getHistoryItems, clearHistoryItems } from './utils/historyStorage';
import logoImage from './images/logo fondo blanco.png';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('stt'); // 'stt' | 'splitter' | 'tts'
  
  const [file, setFile] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [colorTheme, setColorTheme] = useState(() => localStorage.getItem('colorTheme') || 'theme-ocean');
  const [history, setHistory] = useState([]);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [currentHistoryId, setCurrentHistoryId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [autoImprove, setAutoImprove] = useState(false);
  const [improveMode, setImproveMode] = useState('mejorar_texto');
  const [aiProvider, setAiProvider] = useState(() => localStorage.getItem('aiProvider') || 'nvidia');
  const [splitParts, setSplitParts] = useState(4);
  const [splitMediaType, setSplitMediaType] = useState('audio'); // 'audio' | 'video'
  const [previewChunkUrl, setPreviewChunkUrl] = useState(null);
  const [chunkHistory, setChunkHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('mediaChunkHistory') || localStorage.getItem('audioChunkHistory') || '[]');
    } catch (_) {
      return [];
    }
  });
  const [isSplitting, setIsSplitting] = useState(false);

  useEffect(() => {
    localStorage.setItem('aiProvider', aiProvider);
  }, [aiProvider]);

  useEffect(() => {
    localStorage.setItem('mediaChunkHistory', JSON.stringify(chunkHistory));
  }, [chunkHistory]);

  const eventSourceRef = useRef(null);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.remove('theme-ocean', 'theme-tropical', 'theme-sunset', 'theme-classic');
    document.documentElement.classList.add(colorTheme);
    localStorage.setItem('colorTheme', colorTheme);
  }, [colorTheme]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const items = await getHistoryItems();
      setHistory(items);
    } catch (err) {
      console.error('Error loading history:', err);
    }
  };

  const reset = useCallback(() => {
    setFile(null);
    setFileInfo(null);
    setStatus(null);
    setResult(null);
    setError(null);
    setIsProcessing(false);
    setCurrentHistoryId(null);
    if (eventSourceRef.current) eventSourceRef.current.close();
  }, []);

  const handleFileSelected = useCallback((selectedFile) => {
    setFile(selectedFile);
    setError(null);
    setResult(null);
    setStatus(null);
    setCurrentHistoryId(null); 
    setFileInfo(null); 

    const isVideo = selectedFile.type.startsWith('video') || ['.mp4', '.webm', '.mov', '.avi', '.mkv'].some(ext => selectedFile.name.toLowerCase().endsWith(ext));
    const mediaEl = document.createElement(isVideo ? 'video' : 'audio');
    const objectUrl = URL.createObjectURL(selectedFile);
    
    mediaEl.onloadedmetadata = () => {
      const minutes = Math.floor(mediaEl.duration / 60);
      const seconds = Math.floor(mediaEl.duration % 60);
      setFileInfo({
        type: isVideo ? 'video' : 'audio',
        durationText: `${minutes}:${seconds.toString().padStart(2, '0')}`,
        durationSec: mediaEl.duration
      });
      URL.revokeObjectURL(objectUrl);
    };
    mediaEl.onerror = () => {
      setFileInfo({ type: isVideo ? 'video' : 'audio', durationText: '--:--', durationSec: 0 });
      URL.revokeObjectURL(objectUrl);
    };
    mediaEl.src = objectUrl;
  }, []);

  const handleDownloadAudio = useCallback(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = file.name || 'audio.webm';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, [file]);

  const confirmDeleteAll = useCallback((target) => {
    return window.confirm(
      `Advertencia: se borrará todo el historial de ${target}. Esta acción no se puede deshacer y no podrás recuperar los audios ni las transcripciones guardadas.\n\n¿Deseas continuar?`
    );
  }, []);

  const handleClearHistory = useCallback(async () => {
    if (!confirmDeleteAll('transcripciones')) return;
    try {
      await clearHistoryItems();
      setHistory([]);
      setCurrentHistoryId(null);
    } catch (err) {
      setError('No se pudo borrar el historial del navegador.');
    }
  }, [confirmDeleteAll]);

  const handleClearChunkHistory = useCallback(() => {
    if (!confirmDeleteAll('fragmentos')) return;
    setChunkHistory([]);
  }, [confirmDeleteAll]);

  const formatDuration = useCallback((seconds = 0) => {
    const total = Math.max(0, Math.round(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return hours > 0
      ? `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      : `${minutes}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const getChunkUrl = useCallback((chunk) => {
    const apiOrigin = API_BASE.endsWith('/api') ? API_BASE.slice(0, -4) : '';
    return `${apiOrigin}${chunk.downloadUrl}`;
  }, []);

  const handleSplitMedia = useCallback(async () => {
    if (!file || isSplitting || isProcessing) return;
    const parts = Number.parseInt(splitParts, 10);
    if (!Number.isInteger(parts) || parts < 1 || parts > 100) {
      setError('Indica un número de partes entre 1 y 100.');
      return;
    }

    setIsSplitting(true);
    setError(null);
    setStatus({
      stage: 'splitting',
      message: `Dividiendo ${splitMediaType === 'video' ? 'video' : 'audio'} en ${parts} partes...`,
      progress: 20
    });

    const formData = new FormData();
    formData.append('audio', file);
    formData.append('parts', String(parts));
    formData.append('mediaType', splitMediaType);

    try {
      const response = await fetch(`${API_BASE}/transcription/split`, { method: 'POST', body: formData });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'No se pudo dividir el archivo.');

      const group = {
        id: data.sessionId,
        timestamp: Date.now(),
        fileName: data.fileName,
        mediaType: data.mediaType || splitMediaType,
        totalDuration: data.totalDuration,
        chunks: data.chunks,
      };
      setChunkHistory(prev => [group, ...prev.filter(item => item.id !== group.id)]);
      setStatus({
        stage: 'complete',
        message: `Fragmentos de ${data.mediaType === 'video' ? 'video' : 'audio'} listos para descargar o transcribir`,
        progress: 100
      });
    } catch (err) {
      setError(err.message || 'Error al dividir el archivo');
      setStatus(null);
    } finally {
      setIsSplitting(false);
    }
  }, [file, isSplitting, isProcessing, splitParts, splitMediaType]);

  const handleTranscribeChunk = useCallback(async (groupId, chunk) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setError(null);
    setStatus({ stage: 'transcribing', message: `Transcribiendo ${chunk.name}...`, progress: 30 });

    try {
      const headers = {};
      const groqKey = localStorage.getItem('groqApiKey');
      if (groqKey) headers['X-Groq-Api-Key'] = groqKey;

      const response = await fetch(`${API_BASE}/transcription/chunks/${chunk.sessionId}/${chunk.id}/transcribe`, {
        method: 'POST',
        headers,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'No se pudo transcribir el fragmento.');

      const metadata = {
        ...data,
        fileName: chunk.fileName,
        duration: chunk.duration,
      };
      setResult(metadata);
      setActiveTab('stt');
      setStatus({ stage: 'complete', message: 'Fragmento transcrito', progress: 100 });
      setChunkHistory(prev => prev.map(group => group.id === groupId ? {
        ...group,
        chunks: group.chunks.map(item => item.id === chunk.id ? { ...item, transcription: data.transcription } : item)
      } : group));
      await saveHistoryItem({
        id: `${groupId}-${chunk.id}`,
        timestamp: Date.now(),
        fileName: chunk.fileName,
        transcription: data.transcription,
        metadata,
        status: 'complete'
      });
      loadHistory();
    } catch (err) {
      setError(err.message || 'Error al transcribir el fragmento');
      setStatus(null);
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing]);

  const handleLoadHistoryItem = useCallback((item) => {
    setFile(item.audioBlob);
    setCurrentHistoryId(item.id);
    if (item.transcription) {
      setResult(item.metadata);
    } else {
      setResult(null);
    }
    setError(item.status === 'error' ? item.errorMessage : null);
    setStatus(null);
    setActiveTab('stt');
  }, []);

  const handleTranscribe = useCallback(async () => {
    if (!file || isProcessing) return;

    setIsProcessing(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('audio', file);

    let historyId = currentHistoryId;
    if (!historyId) {
      historyId = Date.now().toString();
      setCurrentHistoryId(historyId);
    }

    const baseHistoryItem = {
      id: historyId,
      timestamp: Date.now(),
      fileName: file.name,
      audioBlob: file,
      transcription: null,
      status: 'analyzing'
    };

    try {
      await saveHistoryItem(baseHistoryItem);
      await loadHistory();

      setStatus({ stage: 'analyzing', message: 'Conectando con el servidor...', progress: 2 });

      const headers = {};
      const groqKey = localStorage.getItem('groqApiKey');
      if (groqKey) {
        headers['X-Groq-Api-Key'] = groqKey;
      }

      const response = await fetch(`${API_BASE}/transcription/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `Error HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); 

        let currentEvent = null;

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (currentEvent === 'status') {
                setStatus(data);
              } else if (currentEvent === 'complete') {
                if (autoImprove) {
                  setStatus({ stage: 'improving', message: improveMode === 'mejorar_texto' ? 'Mejorando la redacción del texto...' : 'Estructurando y mejorando el prompt...', progress: 100 });
                  
                  try {
                    const headers = { 'Content-Type': 'application/json' };
                    const groqKey = localStorage.getItem('groqApiKey');
                    const nvidiaKey = localStorage.getItem('nvidiaApiKey');
                    if (groqKey) headers['x-groq-api-key'] = groqKey;
                    if (nvidiaKey) headers['x-nvidia-api-key'] = nvidiaKey;

                    const improveRes = await fetch(`${API_BASE}/improve`, {
                      method: 'POST',
                      headers,
                      body: JSON.stringify({ text: data.transcription, operation: improveMode, provider: aiProvider })
                    });
                    
                    if (improveRes.ok) {
                      const improveData = await improveRes.json();
                      data.transcription = improveData.result;
                      data.improved = true;
                      setStatus({ stage: 'complete', message: 'Mejora completada', progress: 100 });
                    } else {
                      const errData = await improveRes.json().catch(() => ({}));
                      if (errData.message && errData.message.includes('MISSING_API_KEY')) {
                        setShowApiKeys(true);
                        setStatus({ stage: 'complete', message: 'Transcripción completada (Falta API Key de NVIDIA)', progress: 100 });
                      } else {
                        console.error('Error en mejora automática:', errData);
                        setStatus({ stage: 'complete', message: 'Transcripción completada (Error al mejorar)', progress: 100 });
                      }
                    }
                  } catch (err) {
                    console.error('Error de red en mejora automática:', err);
                    setStatus({ stage: 'complete', message: 'Transcripción completada (Error de red al mejorar)', progress: 100 });
                  }
                } else {
                  setStatus({ stage: 'complete', message: 'Transcripción completada', progress: 100 });
                }

                setResult(data);
                setIsProcessing(false);
                
                baseHistoryItem.status = 'complete';
                baseHistoryItem.transcription = data.transcription;
                baseHistoryItem.metadata = data;
                saveHistoryItem(baseHistoryItem).then(loadHistory);

              } else if (currentEvent === 'error') {
                throw new Error(data.message || 'Error en la transcripción');
              }
            } catch (parseErr) {
              if (parseErr.message !== 'JSON parse error') {
                throw parseErr;
              }
            }
            currentEvent = null;
          }
        }
      }

    } catch (err) {
      console.error('[App] Error:', err);
      setError(err.message || 'Error desconocido al procesar el archivo');
      setIsProcessing(false);
      setStatus(null);
      
      baseHistoryItem.status = 'error';
      baseHistoryItem.errorMessage = err.message || 'Error desconocido';
      saveHistoryItem(baseHistoryItem).then(loadHistory);
    }
  }, [file, isProcessing, currentHistoryId, autoImprove, improveMode, aiProvider]);

  const handleCancel = useCallback(() => {
    if (eventSourceRef.current) eventSourceRef.current.close();
    reset();
  }, [reset]);

  const fileSizeMB = file ? (file.size / (1024 * 1024)).toFixed(1) : null;
  const isLargeFile = file && file.size > 24 * 1024 * 1024;

  return (
    <div className="h-screen w-full overflow-hidden bg-background-light dark:bg-background-dark text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-surface-dark backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center flex-shrink-0 cursor-pointer" onClick={() => setActiveTab('stt')}>
              <img src={logoImage} alt="Voxelis Logo" className="h-8 w-auto mr-2" />
              <span className="font-bold text-xl tracking-tight text-secondary-900 dark:text-white">Voxelis</span>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-5 lg:space-x-7">
              <button
                onClick={() => setActiveTab('stt')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'stt'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Voz a Texto
              </button>
              <button
                onClick={() => setActiveTab('tts')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'tts'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Texto a Voz
              </button>
              <button
                onClick={() => setActiveTab('splitter')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'splitter'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                División de Multimedia
              </button>
              <button
                onClick={() => setActiveTab('extractor')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'extractor'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Extraer Medio
              </button>
              <button
                onClick={() => setActiveTab('converter')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'converter'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Convertir Audio
              </button>
              <button
                onClick={() => setActiveTab('youtube')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'youtube'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                YouTube
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'history'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-500 dark:text-primary-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Historial
              </button>
            </nav>

            {/* Right Icons */}
            <div className="hidden md:flex items-center space-x-2 lg:space-x-4">
              <ThemeSelector currentTheme={colorTheme} onSelectTheme={setColorTheme} />
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                title="Cambiar tema"
              >
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button
                onClick={() => setShowApiKeys(true)}
                className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                title="Ajustes (API Keys)"
              >
                <Settings size={20} />
              </button>
              {/* GitHub Link */}
              <a 
                href="https://github.com/Hectr203" 
                target="_blank" 
                rel="noopener noreferrer"
                className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden cursor-pointer border border-slate-300 dark:border-slate-600 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                title="Mi Perfil de GitHub"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="text-slate-700 dark:text-slate-300">
                  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
                </svg>
              </a>
            </div>

            {/* Mobile menu button */}
            <div className="flex items-center md:hidden">
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-md text-slate-400 hover:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
              >
                <Menu size={24} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-surface-dark border-b border-slate-200 dark:border-slate-800 shadow-lg absolute w-full z-30">
          <div className="pt-2 pb-3 space-y-1">
            <button
              onClick={() => { setActiveTab('stt'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'stt' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Voz a Texto
            </button>
            <button
              onClick={() => { setActiveTab('tts'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'tts' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Texto a Voz
            </button>
            <button
              onClick={() => { setActiveTab('splitter'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'splitter' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              División de Multimedia
            </button>
            <button
              onClick={() => { setActiveTab('extractor'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'extractor' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Extraer Medio
            </button>
            <button
              onClick={() => { setActiveTab('converter'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'converter' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Convertir Audio
            </button>
            <button
              onClick={() => { setActiveTab('youtube'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'youtube' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              YouTube
            </button>
            <button
              onClick={() => { setActiveTab('history'); setMobileMenuOpen(false); }}
              className={`block w-full text-left pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                activeTab === 'history' ? 'bg-primary-50 border-primary-600 text-primary-700 dark:bg-primary-900/20 dark:border-primary-500 dark:text-primary-400' : 'border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Historial
            </button>
            <div className="flex justify-between items-center px-4 py-3 border-t border-slate-200 dark:border-slate-700">
               <ThemeSelector currentTheme={colorTheme} onSelectTheme={setColorTheme} />
               <div className="flex gap-4">
                 <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="text-slate-500">
                   {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                 </button>
                 <button onClick={() => setShowApiKeys(true)} className="text-slate-500">
                   <Settings size={20} />
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {showApiKeys && (
        <ApiKeysConfig onClose={() => setShowApiKeys(false)} />
      )}

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-[2000px] mx-auto px-3 sm:px-4 py-4 md:py-6 flex flex-col min-h-0 overflow-hidden">
        
        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="flex-1 overflow-y-auto min-h-0">
            <HistoryPanel 
              history={history} 
              onLoadItem={handleLoadHistoryItem} 
              onClearHistory={handleClearHistory}
            />
          </div>
        )}

        {/* EXTRACTOR TAB */}
        {activeTab === 'extractor' && (
          <div className="flex-1 overflow-y-auto min-h-0 pt-6">
            <MediaExtractorPanel />
          </div>
        )}

        {/* CONVERTER TAB */}
        {activeTab === 'converter' && (
          <div className="flex-1 overflow-y-auto min-h-0 pt-6">
            <AudioConverterPanel />
          </div>
        )}

        {/* STT / SPLITTER TAB */}
        <div className={`animate-fade-in flex-1 min-h-0 flex-col ${activeTab === 'stt' || activeTab === 'splitter' ? 'flex' : 'hidden'} ${result ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          
          {/* Hero Section */}
          {!result && !file && activeTab === 'stt' && (
            <div className="mb-12">
              <h1 className="text-3xl md:text-4xl font-bold text-secondary-900 dark:text-white mb-4">
                Transforma audio en precisión textual
              </h1>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
                Transcribe tus archivos o graba en tiempo real con nuestra tecnología de claridad sonora de última generación.
              </p>
            </div>
          )}

          {!result && !file && activeTab === 'splitter' && (
            <div className="mb-8">
              <h1 className="text-3xl md:text-4xl font-bold text-secondary-900 dark:text-white mb-3">
                División de Multimedia
              </h1>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
                Divide archivos de audio o video en partes iguales con precisión de milisegundos. Elige el modo según el formato que requieras generar.
              </p>
            </div>
          )}

          {/* Selector de modo para División de Multimedia */}
          {activeTab === 'splitter' && !result && (
            <div className="mb-8 flex flex-col items-center">
              <div className="inline-flex p-1.5 bg-slate-100 dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm gap-2">
                <button
                  type="button"
                  onClick={() => setSplitMediaType('audio')}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
                    splitMediaType === 'audio'
                      ? 'bg-white dark:bg-primary-600 text-primary-700 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Music size={18} className={splitMediaType === 'audio' ? 'text-primary-600 dark:text-white' : ''} />
                  Dividir Audio
                </button>
                <button
                  type="button"
                  onClick={() => setSplitMediaType('video')}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
                    splitMediaType === 'video'
                      ? 'bg-white dark:bg-primary-600 text-primary-700 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Film size={18} className={splitMediaType === 'video' ? 'text-primary-600 dark:text-white' : ''} />
                  Dividir Video
                </button>
              </div>

              {splitMediaType === 'video' && file && fileInfo && fileInfo.type !== 'video' && (
                <div className="mt-4 max-w-xl p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center gap-3 text-amber-800 dark:text-amber-200 text-xs animate-fade-in">
                  <AlertTriangle size={18} className="text-amber-600 flex-shrink-0" />
                  <span>El archivo seleccionado es solo audio. Para generar fragmentos en video MP4, selecciona un archivo con pista de video (MP4, WebM, MOV, MKV, AVI).</span>
                </div>
              )}
            </div>
          )}

          {!result && (
            <div className={`grid grid-cols-1 ${activeTab === 'splitter' && splitMediaType === 'video' ? 'max-w-2xl mx-auto w-full' : 'md:grid-cols-2'} gap-6 mb-12`}>
              <UploadZone
                onFileSelected={handleFileSelected}
                disabled={isProcessing}
                acceptedFormatType={activeTab === 'splitter' ? splitMediaType : 'all'}
              />
              {!(activeTab === 'splitter' && splitMediaType === 'video') && (
                <AudioRecorder
                  onRecordComplete={handleFileSelected}
                  disabled={isProcessing}
                />
              )}
            </div>
          )}

          {/* Feature Cards (Only show if no file is selected/processing to keep UI clean, matching the design vibe) */}
          {!result && !file && activeTab === 'stt' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <Globe className="text-tertiary-600 mb-4" size={28} />
                <h3 className="font-bold text-lg text-secondary-900 dark:text-white mb-2">Multilingüe</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                  Reconocimiento automático multilingüe para transformar voz en texto editable y reutilizable.
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <Zap className="text-primary-500 mb-4" size={28} />
                <h3 className="font-bold text-lg text-secondary-900 dark:text-white mb-2">Velocidad Pro</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                  Obtén tus transcripciones en menos de la mitad de la duración del audio original.
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <HistoryIcon className="text-slate-600 dark:text-slate-400 mb-4" size={28} />
                <h3 className="font-bold text-lg text-secondary-900 dark:text-white mb-2">Historial Local</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                  Tus transcripciones se guardan en este navegador para consultarlas sin crear cuentas.
                </p>
              </div>
            </div>
          )}

          {/* Info del archivo seleccionado */}
          {file && !result && !isProcessing && (
            <div className="mt-4 p-5 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-between gap-4 flex-wrap shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-xl">
                  {fileInfo?.type === 'video' ? <Film size={24} /> : <Music size={24} />}
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100 text-base m-0">
                    {file.name}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
                    {fileInfo ? `Duración: ${fileInfo.durationText} • ` : ''}{fileSizeMB} MB
                    {isLargeFile && (
                      <span className="ml-2 text-orange-500 font-medium">
                        — Se dividirá automáticamente
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadAudio}
                  className="p-2.5 text-primary-600 hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-900/30 rounded-lg transition-colors"
                  title="Descargar audio"
                >
                  <Download size={20} />
                </button>
                <button
                  onClick={() => { setFile(null); setFileInfo(null); setError(null); setCurrentHistoryId(null); }}
                  className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                  title="Quitar archivo"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          )}

          {/* Opciones de procesamiento automático */}
          {file && !result && !isProcessing && !isSplitting && activeTab === 'stt' && (
            <div className="max-w-2xl mx-auto mt-6 p-5 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Sparkles size={18} className="text-primary-500" /> Mejora Automática con IA
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Procesar la transcripción automáticamente al finalizar.
                  </p>
                </div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoImprove ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
                    <input 
                      type="checkbox" 
                      checked={autoImprove} 
                      onChange={(e) => setAutoImprove(e.target.checked)}
                      className="sr-only"
                    />
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoImprove ? 'translate-x-6' : 'translate-x-1'}`} />
                  </div>
                </label>
              </div>

              {autoImprove && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 animate-fade-in flex flex-col gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">Modelo de IA</label>
                    <select 
                      value={aiProvider} 
                      onChange={(e) => setAiProvider(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all cursor-pointer"
                    >
                      <option value="groq">Groq (Llama 3, Rápido)</option>
                      <option value="nvidia">NVIDIA (GLM-5.2)</option>
                      <option value="ollama">Ollama (Local)</option>
                    </select>
                  </div>
                  <div className="flex gap-4">
                    <label className="flex-1 cursor-pointer">
                    <input 
                      type="radio" 
                      name="improveMode" 
                      value="mejorar_texto"
                      checked={improveMode === 'mejorar_texto'}
                      onChange={() => setImproveMode('mejorar_texto')}
                      className="peer sr-only"
                    />
                    <div className="p-3 border rounded-xl text-center transition-all peer-checked:bg-primary-50 peer-checked:border-primary-500 peer-checked:text-primary-700 dark:peer-checked:bg-primary-900/20 dark:peer-checked:border-primary-500 dark:peer-checked:text-primary-400 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <span className="block text-sm font-bold mb-1">Mejorar texto</span>
                      <span className="block text-xs opacity-80">Corrige redacción y ortografía</span>
                    </div>
                  </label>
                  <label className="flex-1 cursor-pointer">
                    <input 
                      type="radio" 
                      name="improveMode" 
                      value="mejorar_prompt"
                      checked={improveMode === 'mejorar_prompt'}
                      onChange={() => setImproveMode('mejorar_prompt')}
                      className="peer sr-only"
                    />
                    <div className="p-3 border rounded-xl text-center transition-all peer-checked:bg-primary-50 peer-checked:border-primary-500 peer-checked:text-primary-700 dark:peer-checked:bg-primary-900/20 dark:peer-checked:border-primary-500 dark:peer-checked:text-primary-400 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <span className="block text-sm font-bold mb-1">Mejorar prompt</span>
                      <span className="block text-xs opacity-80">Estructura para IA</span>
                    </div>
                  </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {file && !result && !isProcessing && !isSplitting && activeTab === 'splitter' && (
            <div className="max-w-2xl mx-auto mt-6 p-5 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm">
              <div className="flex flex-col gap-4">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Scissors size={18} className="text-primary-500" />
                    Dividir en fragmentos de {splitMediaType === 'video' ? 'video' : 'audio'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Crea partes de igual duración y guárdalas en el historial de fragmentos multimedia.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-4 justify-between pt-2">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                      Número de partes (1 - 100)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={splitParts}
                      onChange={(e) => setSplitParts(e.target.value)}
                      className="w-full sm:w-44 px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
                    />

                    {fileInfo?.durationSec > 0 && (
                      <div className="mt-3 py-2 px-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Duración por fragmento:</span>
                        <span className="font-bold text-primary-600 dark:text-primary-400">
                          ~ {formatDuration(fileInfo.durationSec / (Math.max(1, Number.parseInt(splitParts, 10) || 1)))}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleSplitMedia}
                    disabled={isSplitting || (splitMediaType === 'video' && fileInfo && fileInfo.type !== 'video')}
                    className="px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2 flex-shrink-0"
                  >
                    {splitMediaType === 'video' ? <Film size={16} /> : <Music size={16} />}
                    {isSplitting
                      ? 'Dividiendo...'
                      : `Dividir ${splitMediaType === 'video' ? 'video' : 'audio'} en ${splitParts} partes`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {chunkHistory.length > 0 && !result && activeTab === 'splitter' && (
            <div className="mt-8 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="font-bold text-xl text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <FileAudio className="text-primary-600" size={22} /> Historial de fragmentos multimedia
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Descarga, previsualiza o transcribe cada fragmento de audio o video directamente con Whisper AI.
                  </p>
                </div>
                <button
                  onClick={handleClearChunkHistory}
                  className="text-sm font-bold text-red-500 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10"
                >
                  Limpiar fragmentos
                </button>
              </div>

              <div className="space-y-5">
                {chunkHistory.map(group => {
                  const isVideoGroup = group.mediaType === 'video' || (group.chunks?.[0]?.ext === 'mp4');
                  return (
                    <div key={group.id} className="border border-slate-100 dark:border-slate-800 rounded-xl p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isVideoGroup ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800/50 px-2.5 py-1 rounded-full">
                              <Film size={13} /> Video MP4
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800/50 px-2.5 py-1 rounded-full">
                              <Music size={13} /> Audio MP3
                            </span>
                          )}
                          <p className="font-bold text-slate-800 dark:text-slate-200 break-all">{group.fileName}</p>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            • {new Date(group.timestamp).toLocaleString()} • Total: {formatDuration(group.totalDuration)}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 px-3 py-1 rounded-full">
                          {group.chunks.length} partes
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                        {group.chunks.map(chunk => {
                          const isChunkVideo = chunk.ext === 'mp4' || chunk.mediaType === 'video' || isVideoGroup;
                          return (
                            <div key={chunk.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between">
                                  <p className="font-bold text-slate-800 dark:text-slate-200">{chunk.name}</p>
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                    {isChunkVideo ? 'MP4' : 'MP3'}
                                  </span>
                                </div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                  Duración {formatDuration(chunk.duration)}
                                </p>
                                {chunk.transcription && (
                                  <p className="text-xs text-green-600 dark:text-green-400 mt-2 font-bold flex items-center gap-1">
                                    ✓ Transcrito
                                  </p>
                                )}
                              </div>
                              <div className="flex gap-2 mt-4">
                                <button
                                  type="button"
                                  onClick={() => setPreviewChunkUrl({
                                    url: `${getChunkUrl(chunk)}?inline=true`,
                                    type: isChunkVideo ? 'video' : 'audio',
                                    name: `${group.fileName} - ${chunk.name}`
                                  })}
                                  className="p-2 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
                                  title="Reproducir / Previsualizar"
                                >
                                  <Play size={15} />
                                </button>
                                <a
                                  href={getChunkUrl(chunk)}
                                  className="flex-1 text-center px-2 py-2 rounded-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-primary-400 flex items-center justify-center gap-1"
                                  download
                                >
                                  <Download size={13} />
                                  Descargar
                                </a>
                                <button
                                  onClick={() => handleTranscribeChunk(group.id, chunk)}
                                  disabled={isProcessing}
                                  className="flex-1 px-2 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-xs font-bold transition-colors"
                                >
                                  Transcribir
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Botón transcribir */}
          {file && !result && !isProcessing && !isSplitting && activeTab === 'stt' && (
            <div className="flex justify-center mt-8">
              <button
                onClick={handleTranscribe}
                className="px-10 py-4 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-lg font-bold tracking-wide transition-all shadow-md transform hover:-translate-y-0.5"
              >
                Transcribir con Whisper AI
              </button>
            </div>
          )}

          {/* Progreso */}
          {(isProcessing || isSplitting) && status && (
            <div className="mt-8 max-w-3xl mx-auto">
              <ProgressBar status={status} />
              {isProcessing && (
                <button
                  onClick={handleCancel}
                  className="mt-6 w-full py-3 bg-transparent text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium hover:text-red-500 hover:border-red-300 transition-all"
                >
                  Cancelar Operación
                </button>
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-6 p-5 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded-2xl max-w-3xl mx-auto">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-700 dark:text-red-400 font-bold mb-1">
                    Error en la transcripción
                  </p>
                  <p className="text-red-600/80 dark:text-red-400/80 text-sm">{error}</p>
                </div>
              </div>
              <button
                onClick={() => setError(null)}
                className="mt-4 px-5 py-2 bg-white dark:bg-surface-dark border border-red-200 dark:border-red-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm"
              >
                Intentar de nuevo
              </button>
            </div>
          )}

          {/* Resultado */}
          {result && (
            <div className="mt-4 flex-1 min-h-0 flex flex-col">
              <TextEditorTTS 
                initialText={result.transcription} 
                initialMetadata={result}
                onReset={reset}
                showReset={true}
                aiProvider={aiProvider}
                setAiProvider={setAiProvider}
                onRequestApiKeys={() => setShowApiKeys(true)}
              />
            </div>
          )}
        </div>

        {/* TTS TAB */}
        <div className={`animate-fade-in flex-1 min-h-0 overflow-hidden ${activeTab === 'tts' ? 'flex flex-col' : 'hidden'}`}>
          <TextEditorTTS 
            initialText="" 
            showReset={false}
            aiProvider={aiProvider}
            setAiProvider={setAiProvider}
            onRequestApiKeys={() => setShowApiKeys(true)}
          />
        </div>

        {/* YOUTUBE TAB */}
        <div className={`animate-fade-in flex-1 overflow-y-auto min-h-0 ${activeTab === 'youtube' ? 'block' : 'hidden'}`}>
          <YouTubePanel onRefreshHistory={loadHistory} />
        </div>
      </main>

      {/* Modal de Previsualización Multimedia */}
      {previewChunkUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark rounded-2xl p-6 max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl relative">
            <button
              onClick={() => setPreviewChunkUrl(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X size={20} />
            </button>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-4 flex items-center gap-2 pr-8">
              {previewChunkUrl.type === 'video' ? (
                <Film size={20} className="text-primary-500" />
              ) : (
                <Music size={20} className="text-primary-500" />
              )}
              <span className="truncate">{previewChunkUrl.name}</span>
            </h3>
            <div className="flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden min-h-[160px]">
              {previewChunkUrl.type === 'video' ? (
                <video
                  src={previewChunkUrl.url}
                  controls
                  autoPlay
                  className="w-full max-h-[60vh] rounded-xl"
                />
              ) : (
                <div className="w-full p-6">
                  <audio
                    src={previewChunkUrl.url}
                    controls
                    autoPlay
                    className="w-full"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full flex-shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-surface-dark py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
            <strong className="text-secondary-900 dark:text-white mr-1">Voxelis</strong> 
            © 2024. Todos los derechos reservados.
          </p>
          <div className="flex space-x-6 text-sm text-slate-500 dark:text-slate-400">
            <a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Privacidad</a>
            <a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Términos</a>
            <a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Soporte</a>
            <a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">API</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
