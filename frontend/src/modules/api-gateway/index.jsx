import React, { useState, useEffect, useCallback } from 'react';
import {
  KeyRound,
  Plus,
  RefreshCw,
  Trash2,
  Power,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  Cpu,
  Gauge,
  Activity,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  ArrowUp,
  ArrowDown,
  Server,
} from 'lucide-react';
import {
  obtenerPanelGateway,
  crearCuentaApi,
  actualizarCuentaApi,
  eliminarCuentaApi,
  probarCuentaApi,
  probarTodasLasCuentas,
  obtenerEstadoSalud,
} from './services/apiGateway.service';
import { formatAudioQuota, formatCompactNumber, formatTimeRemaining } from '../../utils/formatters';

const ESTADO_BADGE = {
  ACTIVA: {
    label: 'Activa',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
    Icon: CheckCircle2,
  },
  ENFRIAMIENTO: {
    label: 'En enfriamiento',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800/50',
    Icon: Clock,
  },
  AGOTADA: {
    label: 'Agotada',
    className: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800/50',
    Icon: AlertTriangle,
  },
  INVALIDA: {
    label: 'Inválida',
    className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800/50',
    Icon: XCircle,
  },
};

function QuotaBar({ label, restante, limite, porcentaje, resetEn, formatFn }) {
  const pct = porcentaje ?? 0;
  const barColor =
    porcentaje === null || porcentaje === undefined
      ? 'bg-slate-300 dark:bg-slate-700'
      : pct > 40
      ? 'bg-emerald-500'
      : pct > 15
      ? 'bg-amber-500'
      : 'bg-red-500';

  const resetText = formatTimeRemaining(resetEn);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-600 dark:text-slate-300">{label}</span>
        <span className="text-slate-500 dark:text-slate-400 font-medium">
          {restante !== null && restante !== undefined
            ? `${formatFn(restante)}${limite ? ` / ${formatFn(limite)}` : ''}`
            : 'Sin sincronizar'}
          {resetText ? ` • reinicia en ${resetText}` : ''}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${porcentaje !== null && porcentaje !== undefined ? Math.max(4, pct) : 0}%` }}
        />
      </div>
    </div>
  );
}

export default function ApiGatewayPanel() {
  const [panel, setPanel] = useState(null);
  const [salud, setSalud] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [showKeyText, setShowKeyText] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    etiqueta: '',
    correo: '',
    proveedor: 'GROQ',
    apiKey: '',
    prioridad: 10,
    presupuestoTokensMensual: '',
    presupuestoAudioMinutosMensual: '',
    verificarAlCrear: true,
  });

  const cargarTodo = useCallback(async () => {
    try {
      setError(null);
      const [gatewayData, healthData] = await Promise.all([
        obtenerPanelGateway(),
        obtenerEstadoSalud().catch(() => null),
      ]);
      setPanel(gatewayData);
      setSalud(healthData);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el panel de cuentas API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!form.etiqueta.trim() || !form.apiKey.trim()) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      const payload = {
        etiqueta: form.etiqueta.trim(),
        correo: form.correo.trim() || undefined,
        proveedor: form.proveedor,
        apiKey: form.apiKey.trim(),
        prioridad: Number(form.prioridad) || 100,
        verificarAlCrear: form.verificarAlCrear,
      };
      if (form.presupuestoTokensMensual) {
        payload.presupuestoTokensMensual = Number(form.presupuestoTokensMensual);
      }
      if (form.presupuestoAudioMinutosMensual) {
        payload.presupuestoAudioSegundosMensual = Math.round(Number(form.presupuestoAudioMinutosMensual) * 60);
      }

      await crearCuentaApi(payload);
      setForm({
        etiqueta: '',
        correo: '',
        proveedor: 'GROQ',
        apiKey: '',
        prioridad: (panel?.cuentas?.length || 0) * 10 + 10,
        presupuestoTokensMensual: '',
        presupuestoAudioMinutosMensual: '',
        verificarAlCrear: true,
      });
      setShowForm(false);
      setNotice('Cuenta API guardada y cifrada en PostgreSQL.');
      await cargarTodo();
    } catch (err) {
      setError(err.message || 'No se pudo registrar la cuenta API.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProbarCuenta = async (id) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await probarCuentaApi(id);
      setNotice('Cuota sincronizada desde Groq.');
      await cargarTodo();
    } catch (err) {
      setError(err.message || 'No se pudo verificar la cuenta.');
    } finally {
      setBusyId(null);
    }
  };

  const handleProbarTodas = async () => {
    setSyncingAll(true);
    setError(null);
    setNotice(null);
    try {
      const res = await probarTodasLasCuentas('GROQ');
      setNotice(`Sincronización completa: ${res.verificadas} cuenta(s) verificada(s).`);
      await cargarTodo();
    } catch (err) {
      setError(err.message || 'Error al sincronizar cuentas.');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleToggleActiva = async (cuenta) => {
    setBusyId(cuenta.id);
    setError(null);
    try {
      await actualizarCuentaApi(cuenta.id, {
        activa: !cuenta.activa,
        ...(!cuenta.activa ? { estado: 'ACTIVA' } : {}),
      });
      await cargarTodo();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCambiarPrioridad = async (cuenta, delta) => {
    setBusyId(cuenta.id);
    try {
      const nuevaPrioridad = Math.max(1, Math.min(1000, (cuenta.prioridad || 100) + delta));
      await actualizarCuentaApi(cuenta.id, { prioridad: nuevaPrioridad });
      await cargarTodo();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleEliminar = async (cuenta) => {
    if (!window.confirm(`¿Eliminar la cuenta "${cuenta.etiqueta}" (${cuenta.claveEnmascarada}) de la base de datos?`)) {
      return;
    }
    setBusyId(cuenta.id);
    setError(null);
    try {
      await eliminarCuentaApi(cuenta.id);
      setNotice(`Cuenta "${cuenta.etiqueta}" eliminada.`);
      await cargarTodo();
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la cuenta.');
    } finally {
      setBusyId(null);
    }
  };

  const resumen = panel?.resumen;
  const cuentas = panel?.cuentas || [];
  const registros = panel?.registrosRecientes || [];

  return (
    <div className="animate-fade-in w-full max-w-6xl mx-auto flex flex-col gap-6 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-bold mb-3 border border-primary-200/70 dark:border-primary-800/50">
            <ShieldCheck size={14} />
            API Gateway Multi-Cuenta • Failover Automático
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-secondary-900 dark:text-white tracking-tight">
            Cuentas API y Cuotas de Tokens
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl text-sm md:text-base">
            Registra todas tus API Keys de Groq (Whisper/LLM) en PostgreSQL sin borrar las anteriores. El Gateway rota automáticamente a la siguiente cuenta si una alcanza su límite o falla.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleProbarTodas}
            disabled={syncingAll || cuentas.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-400 text-sm font-bold transition-all disabled:opacity-50"
          >
            <RefreshCw size={16} className={syncingAll ? 'animate-spin' : ''} />
            Sincronizar cuotas
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-sm transition-all"
          >
            <Plus size={18} />
            Agregar API Key
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-900/40 flex items-center gap-3 text-red-700 dark:text-red-300 text-sm">
          <AlertTriangle size={18} className="flex-shrink-0" />
          <span className="flex-1">{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-900/40 flex items-center gap-3 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <CheckCircle2 size={18} className="flex-shrink-0" />
          <span className="flex-1">{notice}</span>
        </div>
      )}

      {/* Global KPI Summary */}
      {resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
              <span>Cuentas disponibles</span>
              <KeyRound size={16} className="text-primary-500" />
            </div>
            <p className="text-3xl font-extrabold text-secondary-900 dark:text-white">
              {resumen.cuentasActivas}{' '}
              <span className="text-base font-semibold text-slate-400">/ {resumen.totalCuentas}</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {resumen.cuentasEnfriamiento > 0 ? `${resumen.cuentasEnfriamiento} en enfriamiento • ` : ''}
              {resumen.cuentasInvalidas > 0 ? `${resumen.cuentasInvalidas} inválida(s)` : 'Failover automático listo'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
              <span>Tokens restantes (Total)</span>
              <Gauge size={16} className="text-emerald-500" />
            </div>
            <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatCompactNumber(resumen.totalTokensRestantes)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              Límite combinado: {formatCompactNumber(resumen.totalTokensLimite)} • Usados: {formatCompactNumber(resumen.totalTokensUsados)}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
              <span>Whisper restante (Total)</span>
              <Activity size={16} className="text-indigo-500" />
            </div>
            <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {resumen.totalAudioSegundosRestantes > 0
                ? formatAudioQuota(resumen.totalAudioSegundosRestantes)
                : 'Sin dato'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              Consumido total: {formatAudioQuota(resumen.totalAudioSegundosUsados)} • {resumen.totalPeticionesUsadas} peticiones
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
              <span>Servidor y Concurrencia</span>
              <Server size={16} className="text-sky-500" />
            </div>
            <p className="text-lg font-extrabold text-secondary-900 dark:text-white flex items-center gap-2">
              <span className={`inline-block w-2.5 h-2.5 rounded-full ${salud?.database === 'connected' ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {salud?.database === 'connected' ? 'PostgreSQL Activo' : 'Sin conexión BD'}
            </p>
            {salud?.concurrency && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                FFmpeg {salud.concurrency.ffmpeg?.activos}/{salud.concurrency.ffmpeg?.limite} • Whisper {salud.concurrency.whisper?.activos}/{salud.concurrency.whisper?.limite} • RAM {salud.memoryMb?.rss || '--'} MB
              </p>
            )}
          </div>
        </div>
      )}

      {/* Add Account Form */}
      {showForm && (
        <form
          onSubmit={handleCrear}
          className="p-6 rounded-2xl bg-white dark:bg-surface-dark border-2 border-primary-200 dark:border-primary-900/50 shadow-md space-y-5 animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-secondary-900 dark:text-white flex items-center gap-2">
              <Plus size={18} className="text-primary-600" />
              Registrar nueva cuenta en el API Gateway
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Se cifra con AES-256-GCM en PostgreSQL
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Nombre / Etiqueta de la cuenta *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Groq Personal #1"
                value={form.etiqueta}
                onChange={(e) => setForm({ ...form, etiqueta: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Correo de la cuenta (opcional)
              </label>
              <input
                type="email"
                placeholder="cuenta@ejemplo.com"
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Proveedor
              </label>
              <select
                value={form.proveedor}
                onChange={(e) => setForm({ ...form, proveedor: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              >
                <option value="GROQ">Groq (Whisper + LLM)</option>
                <option value="ELEVENLABS">ElevenLabs (TTS)</option>
                <option value="NVIDIA">NVIDIA (LLM)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                API Key *
              </label>
              <div className="relative">
                <input
                  type={showKeyText ? 'text' : 'password'}
                  required
                  placeholder="gsk_..."
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowKeyText((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Mostrar u ocultar clave"
                >
                  {showKeyText ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Prioridad (1 = primero)
              </label>
              <input
                type="number"
                min="1"
                max="1000"
                value={form.prioridad}
                onChange={(e) => setForm({ ...form, prioridad: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Presupuesto de tokens opcional (referencia mensual)
              </label>
              <input
                type="number"
                min="1"
                placeholder="Ej. 500000"
                value={form.presupuestoTokensMensual}
                onChange={(e) => setForm({ ...form, presupuestoTokensMensual: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Presupuesto de audio Whisper opcional (minutos)
              </label>
              <input
                type="number"
                min="1"
                placeholder="Ej. 480"
                value={form.presupuestoAudioMinutosMensual}
                onChange={(e) => setForm({ ...form, presupuestoAudioMinutosMensual: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.verificarAlCrear}
                onChange={(e) => setForm({ ...form, verificarAlCrear: e.target.checked })}
                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              Probar clave y leer cuota real de Groq al guardar
            </label>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-sm disabled:opacity-50"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                Guardar cuenta
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Accounts List */}
      {loading ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 flex flex-col items-center gap-3">
          <Loader2 size={32} className="animate-spin text-primary-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Cargando cuentas y cuotas desde PostgreSQL...</p>
        </div>
      ) : cuentas.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-surface-dark border border-dashed border-slate-300 dark:border-slate-700 text-center">
          <KeyRound size={36} className="mx-auto text-slate-400 mb-3" />
          <h3 className="text-lg font-bold text-secondary-900 dark:text-white mb-1">
            Aún no hay cuentas registradas en el Gateway
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">
            Agrega tus API Keys de Groq para monitorear cuántos tokens y minutos de Whisper te quedan por cuenta y activar el cambio automático cuando una se agote.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-sm"
          >
            <Plus size={18} />
            Registrar primera API Key
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cuentas.map((cuenta) => {
            const badge = ESTADO_BADGE[cuenta.estado] || ESTADO_BADGE.ACTIVA;
            const BadgeIcon = badge.Icon;
            const isBusy = busyId === cuenta.id;

            return (
              <div
                key={cuenta.id}
                className={`p-5 rounded-2xl bg-white dark:bg-surface-dark border transition-all shadow-sm flex flex-col justify-between gap-4 ${
                  !cuenta.activa
                    ? 'border-slate-200 dark:border-slate-800 opacity-65'
                    : cuenta.estado === 'INVALIDA'
                    ? 'border-red-200 dark:border-red-900/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-800'
                }`}
              >
                {/* Top row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                        #{cuenta.prioridad}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                        {cuenta.proveedor}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}>
                        <BadgeIcon size={12} />
                        {!cuenta.activa ? 'Pausada' : badge.label}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-secondary-900 dark:text-white mt-2 truncate">
                      {cuenta.etiqueta}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {cuenta.claveEnmascarada}
                      {cuenta.correo ? ` • ${cuenta.correo}` : ''}
                    </p>
                  </div>

                  {/* Priority reorder */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCambiarPrioridad(cuenta, -5)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Subir prioridad"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCambiarPrioridad(cuenta, 5)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Bajar prioridad"
                    >
                      <ArrowDown size={15} />
                    </button>
                  </div>
                </div>

                {/* Quota Bars */}
                <div className="space-y-3">
                  <QuotaBar
                    label="Audio Whisper restante"
                    restante={cuenta.restanteAudioSegundos}
                    limite={cuenta.limiteAudioSegundos}
                    porcentaje={cuenta.porcentajeAudioRestante}
                    resetEn={cuenta.reinicioAudioEn}
                    formatFn={formatAudioQuota}
                  />
                  <QuotaBar
                    label="Tokens LLM restantes"
                    restante={cuenta.restanteTokens}
                    limite={cuenta.limiteTokens}
                    porcentaje={cuenta.porcentajeTokensRestante}
                    resetEn={cuenta.reinicioTokensEn}
                    formatFn={formatCompactNumber}
                  />
                </div>

                {/* Metadata & Last Error */}
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between flex-wrap gap-2">
                  <span>
                    Usado: <strong>{formatCompactNumber(cuenta.tokensUsadosTotal)}</strong> tokens •{' '}
                    <strong>{formatAudioQuota(cuenta.audioSegundosUsadosTotal)}</strong> audio •{' '}
                    <strong>{cuenta.peticionesUsadasTotal}</strong> reqs
                  </span>
                  {cuenta.enfriamientoHasta && (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      Disponible en {formatTimeRemaining(cuenta.enfriamientoHasta)}
                    </span>
                  )}
                </div>

                {cuenta.ultimoError && (
                  <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/15 px-3 py-2 rounded-xl border border-red-200/70 dark:border-red-900/30 line-clamp-2">
                    {cuenta.ultimoError}
                  </p>
                )}

                {/* Card Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleProbarCuenta(cuenta.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={isBusy ? 'animate-spin' : ''} />
                    Sincronizar cuota
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActiva(cuenta)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-400 text-xs font-bold transition-colors disabled:opacity-50"
                    title={cuenta.activa ? 'Pausar cuenta' : 'Activar cuenta'}
                  >
                    <Power size={14} />
                    {cuenta.activa ? 'Pausar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleEliminar(cuenta)}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
                    title="Eliminar cuenta"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Gateway Usage / Failover Log */}
      {registros.length > 0 && (
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold text-secondary-900 dark:text-white flex items-center gap-2 mb-3">
            <Cpu size={16} className="text-primary-500" />
            Actividad reciente del API Gateway
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Cuenta</th>
                  <th className="py-2 pr-3 font-semibold">Servicio</th>
                  <th className="py-2 pr-3 font-semibold">Consumo</th>
                  <th className="py-2 pr-3 font-semibold">Estado</th>
                  <th className="py-2 font-semibold">Hora</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {registros.slice(0, 10).map((reg) => (
                  <tr key={reg.id} className="text-slate-700 dark:text-slate-300">
                    <td className="py-2 pr-3 font-semibold">{reg.cuentaApi?.etiqueta || 'Cuenta'}</td>
                    <td className="py-2 pr-3 uppercase font-mono text-[11px]">{reg.servicio}</td>
                    <td className="py-2 pr-3">
                      {reg.audioSegundosUsados > 0
                        ? formatAudioQuota(reg.audioSegundosUsados)
                        : `${formatCompactNumber(reg.tokensUsados)} tokens`}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          reg.exito
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                        }`}
                      >
                        {reg.exito ? `OK (${reg.codigoHttp || 200})` : `Fallo (${reg.codigoHttp || 'ERR'})`}
                      </span>
                    </td>
                    <td className="py-2 text-slate-500 dark:text-slate-400">
                      {new Date(reg.creadoEn).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
