import { db } from './db.js';
import { ML, isNative } from './native.js';

// Carátulas: se piden a Android bajo demanda, de una en una, y se guardan en IndexedDB.
const mem = new Map();
let chain = Promise.resolve();
export const artKey = s => (s.albumId ? 'a' + s.albumId : 's' + s.id);

export function getArt(song, stale) {
  const k = artKey(song);
  if (mem.has(k)) { const v = mem.get(k); mem.delete(k); mem.set(k, v); return v; }
  const p = (async () => {
    const c = await db.get('art', k);
    if (c) return c.data;
    if (!isNative || stale?.()) { mem.delete(k); return ''; }
    const job = chain.then(() => (stale?.() ? null : ML.art({ id: song.id }).catch(() => ({ data: '' }))));
    chain = job.catch(() => {});
    const r = await job;
    if (!r) { mem.delete(k); return ''; }
    await db.put('art', { key: k, data: r.data || '' });
    return r.data || '';
  })();
  mem.set(k, p);
  if (mem.size > 120) mem.delete(mem.keys().next().value);
  return p;
}
