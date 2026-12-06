export const apiHu5Activa = Boolean(import.meta.env.VITE_HU5_API_URL);
const base = (import.meta.env.VITE_HU5_API_URL ?? '').replace(/\/+$/, '') + '/api/sesiones';

export async function pedirHu5(ruta, token, { method = 'GET', body, signal } = {}) {
  const headers = { Authorization: 'Bearer ' + token };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const respuesta = await fetch(base + ruta, {
    method, signal, headers, body: JSON.stringify(body), cache: 'no-store',
  });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || datos === null) {
    throw Object.assign(new Error(datos?.error || 'El servidor no pudo completar la operación.'), {
      campos: datos?.detalles ?? {}, status: respuesta.status,
    });
  }
  return datos;
}

const claveDemo = id => 'tutorias.hu5.token.' + id;

export function leerTokenHu5(id) {
  if (import.meta.env.DEV && id) {
    try { return sessionStorage.getItem(claveDemo(id)); }
    catch { return null; }
  }
  return null;
}

export function guardarTokenHu5(id, token) {
  if (!import.meta.env.DEV || !id) return;
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const identidad = JSON.parse(atob(payload));
    if (identidad.sub !== id || !(identidad.exp > Date.now() / 1000)) throw new Error();
    sessionStorage.setItem(claveDemo(id), token);
  } catch {
    throw new Error('Usa un token vigente de la cuenta de prueba activa.');
  }
}
