import { requestJson } from '../../../services/clienteApi';

export async function obtenerPanelGateway(proveedor = null) {
  const qs = proveedor ? `?proveedor=${encodeURIComponent(proveedor)}` : '';
  const resp = await requestJson(`/gateway/accounts${qs}`);
  return resp.data;
}

export async function crearCuentaApi(datos) {
  const resp = await requestJson('/gateway/accounts', {
    method: 'POST',
    body: datos,
  });
  return resp.data;
}

export async function actualizarCuentaApi(id, cambios) {
  const resp = await requestJson(`/gateway/accounts/${id}`, {
    method: 'PATCH',
    body: cambios,
  });
  return resp.data;
}

export async function eliminarCuentaApi(id) {
  const resp = await requestJson(`/gateway/accounts/${id}`, {
    method: 'DELETE',
  });
  return resp.data;
}

export async function probarCuentaApi(id) {
  const resp = await requestJson(`/gateway/accounts/${id}/probe`, {
    method: 'POST',
  });
  return resp.data;
}

export async function probarTodasLasCuentas(proveedor = 'GROQ') {
  const resp = await requestJson(`/gateway/accounts/probe-all?proveedor=${encodeURIComponent(proveedor)}`, {
    method: 'POST',
  });
  return resp.data;
}

export async function obtenerEstadoSalud() {
  return requestJson('/health');
}
