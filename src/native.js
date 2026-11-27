import { registerPlugin, Capacitor } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
export const ML = registerPlugin('MusicLibrary');
export const fileUrl = s => Capacitor.convertFileSrc('file://' + s.path);

export async function scanDevice() {
  if (!isNative) return []; // en navegador no hay biblioteca; solo Android
  const { granted } = await ML.ensurePermission();
  if (!granted) throw new Error('Permiso de música denegado');
  try { await ML.ensureNotifications(); } catch {}
  const { songs } = await ML.scan();
  return songs;
}
