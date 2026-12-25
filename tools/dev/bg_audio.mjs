// 「画面を消しても聴く」用の音声 src/bgm/<id>.m4a を書き出す。曲が確定して公開版に入れるときだけ使う（2026-12-13 ユーザーの決定）。
//   node bg_audio.mjs <曲の id> [--write]
//   1周＋残響 4 秒を撮影モードで書き出し、1周の長さで切って、はみ出した残響を頭に重ねる（ループの継ぎ目を途切れさせない）。
//   ffmpeg で AAC 128kbps・+faststart にする。--write を付けると src/bgm/ に置く（付けなければ tools/dev/out/）。
import path from 'node:path'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { here, BASE, launch, page } from './common.mjs';
const id = process.argv[2], write = process.argv.includes('--write');
if(!id){ console.log('使い方：node bg_audio.mjs <曲の id> [--write]'); process.exit(1); }
const root = path.join(here, '../..'), src = fs.readFileSync(path.join(root, 'src/orgel_dev.html'), 'utf8');
const tr = JSON.parse(src.match(/const TRACKS = (\[.*?\])\.filter/s)[1]).find(t=>t.id === id);
if(!tr){ console.log('曲が無い：' + id); process.exit(1); }
const TAIL = 4, b = await launch(), { p } = await page(b, { viewport:{ width:390, height:844 } });
await p.goto(BASE + 'src/orgel_dev.html?capture'); await p.waitForTimeout(2500);
const { b64 } = await p.evaluate(([t, s])=>window.__cap.renderAudio({ track:t }, s), [id, tr.loopSec + TAIL]); await b.close();
// WAV（16bit PCM）を読み、残響を頭に重ねる
const buf = Buffer.from(b64, 'base64'); let o = 12, fmt, data;
while(o < buf.length){ const tag = buf.toString('ascii', o, o + 4), len = buf.readUInt32LE(o + 4); if(tag === 'fmt ') fmt = o + 8; if(tag === 'data'){ data = [o + 8, len]; break; } o += 8 + len; }
const ch = buf.readUInt16LE(fmt + 2), rate = buf.readUInt32LE(fmt + 4);
const pcm = new Int16Array(buf.buffer.slice(buf.byteOffset + data[0], buf.byteOffset + data[0] + data[1]));
const loopN = Math.round(tr.loopSec*rate)*ch, outPcm = Int16Array.from(pcm.subarray(0, loopN));
for(let i = loopN; i < pcm.length; i++){ const j = i - loopN; if(j < outPcm.length) outPcm[j] = Math.max(-32768, Math.min(32767, outPcm[j] + pcm[i])); }
const hdr = Buffer.alloc(44); hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + outPcm.byteLength, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16);
hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(ch, 22); hdr.writeUInt32LE(rate, 24); hdr.writeUInt32LE(rate*ch*2, 28); hdr.writeUInt16LE(ch*2, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(outPcm.byteLength, 40);
fs.mkdirSync(path.join(here, 'out'), { recursive:true });
const wav = path.join(here, 'out', id + '_loop.wav'); fs.writeFileSync(wav, Buffer.concat([hdr, Buffer.from(outPcm.buffer)]));
const dst = write ? path.join(root, 'src/bgm', id + '.m4a') : path.join(here, 'out', id + '.m4a');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', dst]);
console.log('書き出した：' + dst + `（1周 ${tr.loopSec} 秒）`);
