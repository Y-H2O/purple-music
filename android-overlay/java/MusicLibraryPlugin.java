package com.purplemusic.player;

import android.content.ContentUris;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.PluginMethod;

import java.io.ByteArrayOutputStream;

/**
 * Lee la biblioteca desde MediaStore (Android ya indexa los tags ID3) y extrae carátulas bajo demanda.
 * Es mucho más rápido y gasta menos RAM/batería que abrir cada MP3 desde JavaScript.
 */
@CapacitorPlugin(
    name = "MusicLibrary",
    permissions = {
        @Permission(alias = "audio", strings = {"android.permission.READ_MEDIA_AUDIO"}),
        @Permission(alias = "storage", strings = {"android.permission.READ_EXTERNAL_STORAGE"}),
        @Permission(alias = "notifications", strings = {"android.permission.POST_NOTIFICATIONS"})
    }
)
public class MusicLibraryPlugin extends Plugin {

    private static final int ART_SIZE = 256;

    private String audioAlias() {
        return Build.VERSION.SDK_INT >= 33 ? "audio" : "storage";
    }

    private JSObject granted(boolean g) {
        JSObject r = new JSObject();
        r.put("granted", g);
        return r;
    }

    @PluginMethod
    public void ensurePermission(PluginCall call) {
        if (getPermissionState(audioAlias()) == PermissionState.GRANTED) call.resolve(granted(true));
        else requestPermissionForAlias(audioAlias(), call, "onAudioPerm");
    }

    @PermissionCallback
    private void onAudioPerm(PluginCall call) {
        call.resolve(granted(getPermissionState(audioAlias()) == PermissionState.GRANTED));
    }

    @PluginMethod
    public void ensureNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED)
            call.resolve(granted(true));
        else requestPermissionForAlias("notifications", call, "onNotifPerm");
    }

    @PermissionCallback
    private void onNotifPerm(PluginCall call) {
        call.resolve(granted(getPermissionState("notifications") == PermissionState.GRANTED));
    }

    @PluginMethod
    public void scan(PluginCall call) {
        String[] proj = {
            MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE, MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.ALBUM, MediaStore.Audio.Media.ALBUM_ID, MediaStore.Audio.Media.DURATION,
            MediaStore.Audio.Media.DATA, MediaStore.Audio.Media.TRACK
        };
        // Solo música y pistas >= 30 s (descarta notas de voz / audios de chat)
        String sel = MediaStore.Audio.Media.IS_MUSIC + " != 0 AND " + MediaStore.Audio.Media.DURATION + " >= 30000";
        JSArray out = new JSArray();
        try (Cursor c = getContext().getContentResolver()
                .query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, proj, sel, null, null)) {
            if (c != null) {
                while (c.moveToNext()) {
                    String path = c.getString(6);
                    if (path == null) continue;
                    JSObject o = new JSObject();
                    o.put("id", c.getLong(0));
                    o.put("title", c.getString(1));
                    o.put("artist", c.getString(2));
                    o.put("album", c.getString(3));
                    o.put("albumId", c.getLong(4));
                    o.put("duration", c.getLong(5) / 1000);
                    o.put("path", path);
                    o.put("track", c.getInt(7));
                    out.put(o);
                }
            }
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
            return;
        }
        JSObject r = new JSObject();
        r.put("songs", out);
        call.resolve(r);
    }

    @PluginMethod
    public void art(PluginCall call) {
        long id = call.getData().optLong("id");
        Uri uri = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
        Bitmap bmp = null;

        MediaMetadataRetriever m = new MediaMetadataRetriever();
        try {
            m.setDataSource(getContext(), uri);
            byte[] pic = m.getEmbeddedPicture();
            if (pic != null) bmp = decode(pic);
        } catch (Exception ignored) {
        } finally {
            try { m.release(); } catch (Exception ignored) {}
        }

        if (bmp == null && Build.VERSION.SDK_INT >= 29) {
            try {
                bmp = getContext().getContentResolver().loadThumbnail(uri, new Size(ART_SIZE, ART_SIZE), null);
            } catch (Exception ignored) {}
        }

        String data = "";
        if (bmp != null) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 75, bo);
            data = "data:image/jpeg;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
            bmp.recycle();
        }
        JSObject r = new JSObject();
        r.put("data", data);
        call.resolve(r);
    }

    private Bitmap decode(byte[] b) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(b, 0, b.length, o);
        int s = 1;
        while (o.outWidth / (s * 2) >= ART_SIZE && o.outHeight / (s * 2) >= ART_SIZE) s *= 2;
        o = new BitmapFactory.Options();
        o.inSampleSize = s;
        Bitmap bm = BitmapFactory.decodeByteArray(b, 0, b.length, o);
        if (bm == null) return null;
        int w = bm.getWidth(), h = bm.getHeight(), mx = Math.max(w, h);
        if (mx <= ART_SIZE) return bm;
        float f = (float) ART_SIZE / mx;
        Bitmap sc = Bitmap.createScaledBitmap(bm, Math.round(w * f), Math.round(h * f), true);
        if (sc != bm) bm.recycle();
        return sc;
    }
}
