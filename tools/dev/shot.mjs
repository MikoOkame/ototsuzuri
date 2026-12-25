// iPhone 縦相当の画面を撮る。
//   node shot.mjs 出力.png [クエリ] [--pub] [--lid] [--play] [--wait=ミリ秒]
//   --pub：公開版 index.html を開く（既定は制作版 src/orgel_dev.html）
//   --lid：曲一覧の切り替えで蓋を閉じてから撮る　--play：再生ボタンを押して 5 秒後に撮る
//   例：node shot.mjs comb.png "dist=.26&el=40&az=-20&t=.62" --play
// 出力は tools/dev/out/。読み込んだモデルの報告（window.__orgelModel）とページのエラーを表示する。
import path from 'node:path'; import fs from 'node:fs'; import { here, BASE, launch, page } from './common.mjs';
const args = process.argv.slice(2), flags = new Set(args.filter(a=>a.startsWith('--')).map(a=>a.split('=')[0]));
const [out, q = ''] = args.filter(a=>!a.startsWith('--'));
const wait = +(args.find(a=>a.startsWith('--wait=')) || '--wait=4500').split('=')[1];
if(!out){ console.log('使い方：node shot.mjs 出力.png [クエリ] [--pub] [--lid] [--play]'); process.exit(1); }
fs.mkdirSync(path.join(here, 'out'), { recursive:true });
const b = await launch(), { p, errs } = await page(b);
await p.goto(BASE + (flags.has('--pub') ? 'index.html' : 'src/orgel_dev.html') + (q ? '?' + q : '')); await p.waitForTimeout(wait);
if(flags.has('--lid')){ await p.click('#listBtn'); await p.waitForTimeout(300); await p.click('#bgToggle'); await p.click('#listCloseBtn'); await p.waitForTimeout(3000); }
if(flags.has('--play')){ await p.click('#playBtn'); await p.waitForTimeout(5200); }
console.log(JSON.stringify(await p.evaluate(()=>window.__orgelModel || null)), errs.length ? errs : 'エラーなし');
await p.screenshot({ path:path.join(here, 'out', out) }); await b.close();
