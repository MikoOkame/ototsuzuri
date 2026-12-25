// 確認用の共通部分：Chromium を swiftshader で起動し、three（unpkg）を node_modules の 0.160 に差し替える
import { chromium } from 'playwright-core'; import path from 'node:path'; import fs from 'node:fs';
export const here = path.dirname(new URL(import.meta.url).pathname);
export const BASE = process.env.OTSZ_BASE || 'http://127.0.0.1:8087/';   // リポジトリの根を配る（cd リポジトリ && python3 -m http.server 8087）
function chromePath(){
  if(process.env.CHROME) return process.env.CHROME;
  const root = '/opt/pw-browsers';
  if(fs.existsSync(root)) for(const d of fs.readdirSync(root).filter(d=>/^chromium-\d+/.test(d)).sort().reverse()){
    for(const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']){ const f = path.join(root, d, sub); if(fs.existsSync(f)) return f; }
  }
  return undefined;   // playwright-core の既定に任せる
}
export async function launch(){
  return chromium.launch({ executablePath:chromePath(), args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'] });
}
export async function page(b, opt = {}){
  const p = await b.newPage(opt.viewport ? opt : { viewport:{ width:390, height:844 }, deviceScaleFactor:2, ...opt });   // iPhone 縦相当
  const errs = []; p.on('pageerror', e=>errs.push(e.message));
  await p.route(/unpkg\.com\/three@[^/]+\/(.*)/, r=>{ const m = r.request().url().match(/three@[^/]+\/(.*?)(\?.*)?$/); r.fulfill({ path:path.join(here, 'node_modules/three', m[1]), contentType:'application/javascript' }); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r=>r.abort());
  return { p, errs };
}
