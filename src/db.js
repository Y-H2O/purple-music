// IndexedDB mínima: canciones (caché de biblioteca), playlists y carátulas.
const NAME = 'purple-music', VER = 1;
let dbp;
const open = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open(NAME, VER);
  r.onupgradeneeded = () => {
    const d = r.result;
    d.createObjectStore('songs', { keyPath: 'id' });
    d.createObjectStore('playlists', { keyPath: 'id', autoIncrement: true });
    d.createObjectStore('art', { keyPath: 'key' });
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));

const tx = async (store, mode, fn) => {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    let out;
    const q = fn(t.objectStore(store));
    if (q) q.onsuccess = () => (out = q.result);
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
  });
};

export const db = {
  all: s => tx(s, 'readonly', o => o.getAll()),
  get: (s, k) => tx(s, 'readonly', o => o.get(k)),
  put: (s, v) => tx(s, 'readwrite', o => o.put(v)),
  del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
  replaceAll: (s, items) => tx(s, 'readwrite', o => { o.clear(); items.forEach(i => o.put(i)); })
};
