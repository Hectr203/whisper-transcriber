import React, { useEffect } from 'react';
import {
  Mic,
  Volume2,
  Scissors,
  Film,
  RefreshCw,
  PlaySquare,
  KeyRound,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  Moon,
  Sun,
  Settings,
  X,
} from 'lucide-react';
import ThemeSelector from '../ThemeSelector';
import logoImage from '../../images/logo fondo blanco.png';

export const SIDEBAR_SECTIONS = [
  {
    title: 'Producción IA',
    items: [
      { id: 'stt', label: 'Voz a Texto', desc: 'Whisper v3 + IA', Icon: Mic },
      { id: 'tts', label: 'Texto a Voz', desc: 'Síntesis y editor', Icon: Volume2 },
    ],
  },
  {
    title: 'Herramientas Media',
    items: [
      { id: 'splitter', label: 'División', desc: 'Audio y video', Icon: Scissors },
      { id: 'extractor', label: 'Extraer Medio', desc: 'Separar pistas', Icon: Film },
      { id: 'converter', label: 'Convertir Audio', desc: 'MP3, OPUS, WAV...', Icon: RefreshCw },
      { id: 'youtube', label: 'YouTube', desc: 'Videos y ZIP', Icon: PlaySquare },
    ],
  },
  {
    title: 'Infraestructura',
    items: [
      { id: 'gateway', label: 'Cuentas API', desc: 'Gateway y cuotas', Icon: KeyRound },
      { id: 'history', label: 'Historial', desc: 'PostgreSQL', Icon: History },
    ],
  },
];

export function getActiveTabMeta(activeTab) {
  for (const section of SIDEBAR_SECTIONS) {
    const found = section.items.find((i) => i.id === activeTab);
    if (found) return { section: section.title, ...found };
  }
  return { section: 'Producción IA', id: 'stt', label: 'Voz a Texto', desc: 'Whisper v3 + IA' };
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  theme,
  onToggleTheme,
  colorTheme,
  onSelectColorTheme,
  onOpenApiKeys,
}) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (id) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const renderNavContent = (isCompact) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className={`h-16 flex items-center border-b border-slate-200/80 dark:border-white/[0.07] px-3.5 ${isCompact ? 'justify-center' : 'justify-between'}`}>
        <button
          type="button"
          onClick={() => handleSelect('stt')}
          className="flex items-center gap-2.5 min-w-0 focus:outline-none group"
          title="Voxelis Studio"
        >
          <div className="h-9 w-9 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200/90 dark:ring-white/15 flex items-center justify-center flex-shrink-0 transition-transform duration-150 group-hover:scale-105">
            <img src={logoImage} alt="Voxelis" className="h-full w-full object-contain" />
          </div>
          {!isCompact && (
            <div className="flex flex-col text-left leading-none min-w-0">
              <span className="font-extrabold text-[17px] tracking-tight text-slate-900 dark:text-white truncate">
                Voxelis
              </span>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-600 dark:text-primary-400 mt-1">
                Audio Studio
              </span>
            </div>
          )}
        </button>

        {!isCompact && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-white/[0.06] transition-colors"
            title="Contraer menú lateral"
            aria-label="Contraer menú lateral"
          >
            <PanelLeftClose size={17} />
          </button>
        )}

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          aria-label="Cerrar menú"
        >
          <X size={20} />
        </button>
      </div>

      {/* Navigation groups */}
      <nav aria-label="Menú lateral" className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {SIDEBAR_SECTIONS.map((section) => (
          <div key={section.title}>
            {!isCompact ? (
              <p className="px-3 mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                {section.title}
              </p>
            ) : (
              <div className="mx-auto w-6 h-px bg-slate-200 dark:bg-white/[0.08] mb-2" />
            )}
            <div className="space-y-1">
              {section.items.map(({ id, label, desc, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelect(id)}
                    title={isCompact ? `${label} — ${desc}` : undefined}
                    className={`relative w-full flex items-center gap-3 rounded-xl transition-all duration-150 group ${
                      isCompact ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5 text-left'
                    } ${
                      isActive
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    {isActive && !isCompact && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-white/80" />
                    )}
                    <Icon
                      size={18}
                      strokeWidth={isActive ? 2.2 : 1.9}
                      className={`flex-shrink-0 transition-transform duration-150 ${
                        isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-primary-600 dark:group-hover:text-primary-400'
                      }`}
                    />
                    {!isCompact && (
                      <div className="min-w-0 flex-1">
                        <p className={`text-[13.5px] font-semibold leading-tight truncate ${isActive ? 'text-white' : ''}`}>
                          {label}
                        </p>
                        <p
                          className={`text-[11px] leading-tight truncate mt-0.5 ${
                            isActive ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {desc}
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom utility dock */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.07] space-y-2">
        {isCompact ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
              title="Expandir menú lateral"
            >
              <PanelLeftOpen size={18} />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
              title="Cambiar tema"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              onClick={onOpenApiKeys}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
              title="Ajustes rápidos"
            >
              <Settings size={18} />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-1 px-1">
              <ThemeSelector currentTheme={colorTheme} onSelectTheme={onSelectColorTheme} />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                  title="Cambiar tema claro/oscuro"
                  aria-label="Cambiar tema claro u oscuro"
                >
                  {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                </button>
                <button
                  type="button"
                  onClick={onOpenApiKeys}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                  title="Claves locales rápidas"
                  aria-label="Claves locales rápidas"
                >
                  <Settings size={17} />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06]">
              <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-mono">PostgreSQL • Gateway</span>
              </div>
              <a
                href="https://github.com/Hectr203"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-mono text-slate-400 hover:text-primary-500 transition-colors"
                title="GitHub"
              >
                v2.0
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col flex-shrink-0 h-full bg-white/90 dark:bg-[#090d17]/95 backdrop-blur-xl border-r border-slate-200/85 dark:border-white/[0.07] transition-[width] duration-200 ease-out z-30 ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full bg-white dark:bg-[#090d17] border-r border-slate-200 dark:border-white/[0.08] shadow-2xl z-10 animate-fade-in">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
