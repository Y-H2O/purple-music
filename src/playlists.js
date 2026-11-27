import { db } from './db.js';

const changed = () => window.dispatchEvent(new Event('playlists'));
export const listPlaylists = async () => (await db.all('playlists')).sort((a, b) => a.name.localeCompare(b.name));

export async function savePlaylist(p) {
  p.updated = Date.now();
  const id = await db.put('playlists', p);
  if (!p.id) p.id = id;
  changed();
  return p;
}
export const createPlaylist = (name, songIds = []) => savePlaylist({ name, songIds: [...new Set(songIds)] });
export async function deletePlaylist(id) { await db.del('playlists', id); changed(); }
