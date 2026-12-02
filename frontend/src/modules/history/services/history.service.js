import { requestJson } from '../../../services/clienteApi';

export async function obtenerHistorialRemoto(limite = 50) {
  const resp = await requestJson(`/history?limite=${limite}`);
  return resp.data;
}

export async function limpiarTranscripcionesRemotas() {
  return requestJson('/history/transcriptions', { method: 'DELETE' });
}

export async function limpiarFragmentosRemotos() {
  return requestJson('/history/splits', { method: 'DELETE' });
}

export async function limpiarConversionesRemotas() {
  return requestJson('/history/conversions', { method: 'DELETE' });
}
