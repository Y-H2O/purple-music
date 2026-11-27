// Se ejecuta tras `npx cap add android`: copia el plugin nativo, añade permisos y (opcional) firma release.
import fs from 'node:fs';

const MAIN = 'android/app/src/main';
const PKG = 'com/purplemusic/player';

// 1) Plugin nativo + MainActivity
fs.mkdirSync(`${MAIN}/java/${PKG}`, { recursive: true });
for (const f of fs.readdirSync('android-overlay/java'))
  fs.copyFileSync(`android-overlay/java/${f}`, `${MAIN}/java/${PKG}/${f}`);

// 2) Permisos
const manifestPath = `${MAIN}/AndroidManifest.xml`;
let manifest = fs.readFileSync(manifestPath, 'utf8');
const perms = [
  '<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />',
  '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
  '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />',
  '<uses-permission android:name="android.permission.WAKE_LOCK" />'
];
const missing = perms.filter(p => !manifest.includes(p.match(/android:name="([^"]+)"/)[1]));
if (missing.length) manifest = manifest.replace('<application', missing.join('\n    ') + '\n\n    <application');
fs.writeFileSync(manifestPath, manifest);

// 3) Firma release (solo si hay secretos)
if (process.env.KS_PASS) {
  const gp = 'android/app/build.gradle';
  let g = fs.readFileSync(gp, 'utf8');
  if (!g.includes('signingConfigs')) {
    g = g.replace('buildTypes {',
      `signingConfigs {
        release {
            storeFile file('release.jks')
            storePassword System.getenv('KS_PASS')
            keyAlias System.getenv('KS_ALIAS')
            keyPassword System.getenv('KS_PASS')
        }
    }
    buildTypes {`);
    g = g.replace('minifyEnabled false', 'minifyEnabled false\n            signingConfig signingConfigs.release');
    fs.writeFileSync(gp, g);
  }
}
console.log('Android parcheado OK');
