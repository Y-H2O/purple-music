// Registro de módulos. Para añadir una fase nueva: crea src/views/<modulo>.js y agrégalo aquí.
import library from './views/library.js';
import playlists from './views/playlists.js';
import mix from './views/mix.js';

export const tabs = [library, playlists, mix];
// Fase 2: import smart from './views/smart.js';   tabs.push(smart);   // Aleatorio Inteligente
// Fase 3: import explore from './views/explore.js'; tabs.push(explore); // Explorar / Importar Online
