import { BOSSES } from './data.js';
import { Yggrath } from './yggrath.js';
import { Sarhazar } from './sarhazar.js';
import { Vhalgrim } from './vhalgrim.js';
import { Morvenna } from './morvenna.js';
import { Ignarok } from './ignarok.js';
import { Nyxaal } from './nyxaal.js';
import { Oktaron } from './oktaron.js';
import { Umbrax } from './umbrax.js';
import { Gulyabani } from './gulyabani.js';
import { Sahmeran } from './sahmeran.js';
import { Tengiz } from './tengiz.js';
const C = { yggrath: Yggrath, sarhazar: Sarhazar, vhalgrim: Vhalgrim, morvenna: Morvenna, ignarok: Ignarok, nyxaal: Nyxaal, oktaron: Oktaron, umbrax: Umbrax, gulyabani: Gulyabani, sahmeran: Sahmeran, tengiz: Tengiz };
export { BOSSES };
export function createBoss(id, g, poi, owner) { const K = C[id]; return new K(id, BOSSES[id], g, poi, owner); }
