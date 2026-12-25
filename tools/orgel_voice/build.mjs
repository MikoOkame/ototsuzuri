// オルゴールの音を調整するツールを作る：node tools/orgel_voice/build.mjs → exports/orgel_voice.html
// 音源と曲は src/orgel_dev.html から毎回写す（伴奏と「前の音」（音色2）は音綴りと同じ計算で鳴る）。制作版の音源や曲を直したら流し直す。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const src = fs.readFileSync(path.join(root, 'src/orgel_dev.html'), 'utf8'), rd = f=>fs.readFileSync(path.join(here, f), 'utf8');
const cut = (a, b)=>{ const i = src.indexOf(a), j = src.indexOf(b, i); if(i < 0 || j < 0) throw new Error('見つからない: ' + (i < 0 ? a : b)); return src.slice(i, j); };
const m = src.match(/^const TRACKS = (\[.*\]);?.*$/m); if(!m) throw new Error('曲が見つからない');
const tracks = JSON.parse(m[1]).filter(t=>!t.devOnly && !(t.instruments && t.instruments.melody));   // 旋律がオルゴールの曲だけ
const parts = {
  TRACKS:'const TRACKS = ' + JSON.stringify(tracks) + ';',
  NOISE:'let windNoiseBuf = null;\n' + cut('function windNoise(ctx){', 'function windClick('),
  ENGINE:cut('let toneBus = null, toneBusOn', 'function stopAllAudio(){'),
  VOICE:rd('voice.js'),
  REAL:fs.readFileSync(path.join(here, 'real_c5.wav')).toString('base64'),
};
let s = rd('template.html');
for(const k in parts){ const at = '/*@' + k + '*/'; if(!s.includes(at)) throw new Error('差し込む所が無い: ' + k); s = s.replace(at, ()=>parts[k]); }
fs.writeFileSync(path.join(root, 'exports/orgel_voice.html'), s);
console.log('exports/orgel_voice.html（' + tracks.length + ' 曲、' + Math.round(s.length/1024) + ' KB）');
