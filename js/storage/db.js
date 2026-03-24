let DB;
const DB_NAME = 'portfolio_wfr_v1';
const DB_VER  = 1;
export const STORE = 'snapshots';
export const CONF  = 'config';

export function initDB() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'dateKey' });
      if (!d.objectStoreNames.contains(CONF))  d.createObjectStore(CONF,  { keyPath: 'k' });
    };
    req.onsuccess = e => { DB = e.target.result; res(); };
    req.onerror   = e => rej(e);
  });
}

export function dbPut(store, val) {
  return new Promise((res, rej) => {
    const tx = DB.transaction(store, 'readwrite');
    tx.objectStore(store).put(val);
    tx.oncomplete = res; tx.onerror = rej;
  });
}

export function dbGet(store, key) {
  return new Promise((res, rej) => {
    const req = DB.transaction(store, 'readonly').objectStore(store).get(key);
    req.onsuccess = () => res(req.result); req.onerror = rej;
  });
}

export function dbGetAll(store) {
  return new Promise((res, rej) => {
    const req = DB.transaction(store, 'readonly').objectStore(store).getAll();
    req.onsuccess = () => res(req.result || []); req.onerror = rej;
  });
}

export function dbClearStore(store) {
  return new Promise((res, rej) => {
    const tx = DB.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    tx.oncomplete = res; tx.onerror = rej;
  });
}

/**
 * Lee la API key del proveedor indicado.
 * Soporta compatibilidad hacia atrás con la clave 'apikey' del esquema anterior.
 */
export async function getApiKey(provider = 'anthropic') {
  const r = await dbGet(CONF, `apikey_${provider}`);
  if (r?.v) return r.v;
  // Compatibilidad con versión anterior (solo guardaba 'apikey' para Anthropic)
  if (provider === 'anthropic') {
    const old = await dbGet(CONF, 'apikey');
    return old?.v || '';
  }
  return '';
}

export async function setApiKey(provider, v) {
  await dbPut(CONF, { k: `apikey_${provider}`, v });
}
