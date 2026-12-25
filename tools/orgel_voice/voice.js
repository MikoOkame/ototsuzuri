/* ================================================================
   調整する音（pluck）。音綴りに入れるときは、この節（VOICE_DEFS〜pluck）と書き出した値を使う。
   本物のオルゴール（ド5 の録音）を測った形：ピンが触れて擦れる → 外れた瞬間に高い雑音と一緒に一気に鳴る → 一定の割合で消える
================================================================ */
// [名前, 表示, 最小, 最大, 刻み, 単位, 選ぶときの組]。単位 dB は最小で「なし」
const VOICE_DEFS = [
  ['弾いた瞬間'],
  ['attack', '立ち上がり', .3, 15, .1, 'ms', 'hit', 'log'],
  ['click', 'カチッ', -50, 0, 1, 'dB', 'hit'],
  ['clickHz', 'カチッの高さ', 1500, 10000, 100, 'Hz', 'hit', 'log'],
  ['clickLen', 'カチッの長さ', 2, 40, 1, 'ms', 'hit', 'log'],
  ['ピンが触れる音'],
  ['touch', '大きさ', -50, 0, 1, 'dB', 'touch'],
  ['touchLen', '長さ', 2, 60, 1, 'ms', 'touch', 'log'],
  ['touchHz', '高さ', 600, 8000, 100, 'Hz', 'touch', 'log'],
  ['grain', 'ざらつき', 0, 100, 1, '%', 'touch'],
  ['同じ音が続くとき'],
  ['damp', '前の響きを止める', 0, 100, 1, '%', 'again'],
  ['buzz', 'びびり', -50, 0, 1, 'dB', 'again'],
  ['音色'],
  ['h2', '2倍音', -60, -6, 1, 'dB', 'tone'],
  ['h3', '3倍音', -60, -6, 1, 'dB', 'tone'],
  ['metal', '金属の響き', -60, -6, 1, 'dB', 'tone'],
  ['beat', 'うなり', 0, 20, .5, 'セント', 'tone'],
  ['shelf', '4kHzから上', -18, 9, 1, '±dB', 'tone'],
  ['響き'],
  ['ring', '余韻', .1, 1.2, .01, '秒', 'space', 'log'],
  ['ringHi', '高い音ほど短く', 0, 100, 1, '%', 'space'],
  ['hi', '高い音の抑え', 0, 200, 5, '%', 'space'],
  ['box', '箱鳴り', -50, 0, 1, 'dB', 'space'],
  ['rev', '残響', 0, 150, 5, '%', 'space'],
];
const DEFS = VOICE_DEFS.filter(d=>d.length > 1);
const DB = v=>Math.pow(10, v/20);
const seeded = s=>()=>{ s = (s*16807) % 2147483647; return s/2147483647*2 - 1; };
const NOISE = new Map();
function fixedNoise(ctx){   // 毎回同じ雑音（聞き比べで、雑音のばらつきを差と取り違えないため）
  let b = NOISE.get(ctx.sampleRate); if(b) return b;
  const n = Math.round(ctx.sampleRate*.4), r = seeded(11); b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0); for(let i=0;i<n;i++) d[i] = r();
  NOISE.set(ctx.sampleRate, b); return b;
}
/* 擦れる音の形：雑音に、細かい引っかかり（粒）の山を掛ける。離れる瞬間に向かって粒の間が詰まり、強くなる */
const TOUCH = new Map();
function touchBuffer(ctx, ms, grain){
  const key = ctx.sampleRate + '/' + ms + '/' + grain; let b = TOUCH.get(key); if(b) return b;
  const sr = ctx.sampleRate, n = Math.max(8, Math.round(sr*ms/1000)), r = seeded(23), d0 = new Float32Array(n), g = grain/100;
  const N = Math.max(3, Math.round(ms/2.2)), at = [];
  for(let k=0;k<N;k++) at.push(Math.pow((k + .15)/N, .75)*n);
  for(let i=0;i<n;i++){
    const u = i/n; let p = 0;
    for(let k=0;k<N;k++){ const dt = (i - at[k])/sr*1000; if(dt >= 0 && dt < 4) p += Math.exp(-dt/.35)*(k % 3 === 1 ? .55 : 1); }
    d0[i] = r()*((1 - g)*.45 + g*p)*(.35 + .65*u)*Math.min(1, i/(sr*.0004))*Math.min(1, (n - i)/(sr*.0004));
  }
  b = ctx.createBuffer(1, n, sr); b.getChannelData(0).set(d0);
  if(TOUCH.size > 60) TOUCH.clear();
  TOUCH.set(key, b); return b;
}
/* 木箱の鳴り：低めの共鳴を並べた短い響き（約 0.15 秒）。全部の音で1つを共有する */
const BOX = new Map();
function boxImpulse(ctx){
  const sr = ctx.sampleRate; let b = BOX.get(sr); if(b) return b;
  const n = Math.round(sr*.18), r = seeded(5); b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0); let e = 0;
  for(let k=0;k<40;k++){
    const f = 180*Math.pow(2200/180, k/39)*(1 + .04*r()), tau = .035*Math.pow(300/Math.max(300, f), .5), a = r()*Math.pow(300/Math.max(300, f), .4), w = 2*Math.PI*f/sr;
    for(let i=0;i<n;i++) d[i] += a*Math.exp(-i/sr/tau)*Math.sin(w*i);
  }
  for(let i=0;i<n;i++) e += d[i]*d[i];
  for(let i=0;i<n;i++) d[i] /= Math.sqrt(e);
  BOX.set(sr, b); return b;
}
/* 音の出口。値（P）ごとに1つ作り、鳴っている歯（teeth）を覚える */
function makeVoice(ctx, out, revIn, P){
  const V = { ctx, P:{ ...P }, teeth:new Map() };
  V.input = ctx.createGain(); V.shelf = ctx.createBiquadFilter(); V.shelf.type = 'highshelf'; V.shelf.frequency.value = 4000;
  V.level = ctx.createGain(); V.input.connect(V.shelf); V.shelf.connect(V.level); V.level.connect(out);
  V.box = ctx.createGain(); const cv = ctx.createConvolver(); cv.normalize = false; cv.buffer = boxImpulse(ctx);
  V.shelf.connect(V.box); V.box.connect(cv); cv.connect(V.level);
  if(revIn){ V.rev = ctx.createGain(); V.level.connect(V.rev); V.rev.connect(revIn); }
  V.set = (P, level = 1)=>{
    V.P = { ...P }; V.shelf.gain.value = P.shelf; V.level.gain.value = level;
    V.box.gain.value = P.box <= -50 ? 0 : DB(P.box); if(V.rev) V.rev.gain.value = .5*P.rev/100;
  };
  V.set(P); return V;
}
function pluck(V, t0, midi, vel, track = x=>x){
  const { ctx, P } = V, f = 440*Math.pow(2, (midi - 69)/12);
  const hi = f > 1400 ? Math.pow(1400/f, P.hi/100) : 1, pk = Math.max(.05, Math.min(1, vel/127))*.5*hi;
  const at = P.attack/1000, tau = P.ring*Math.pow(523.25/f, P.ringHi/100), end = t0 + at + tau*7;
  const lead = P.touchLen/1000, td = Math.max(ctx.currentTime, t0 - lead), all = [];
  const m = ctx.createGain(); m.connect(V.input); all.push(m);
  // ピンが触れる：同じ歯がまだ鳴っていたら止める（びびりは、震えている歯がピンに当たる音）
  const old = V.teeth.get(midi);
  if(old && old.end > td && old.t0 < td){
    if(P.damp > 0) old.m.gain.setTargetAtTime(1 - P.damp/100, td, .0025);
    if(P.buzz > -50){
      const left = old.pk*Math.exp(-(td - old.t0)/old.tau)*DB(P.buzz)*1.6, len = Math.max(.008, t0 - td);
      const o = track(ctx.createOscillator()), g = ctx.createGain(), h = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = f; h.type = 'highpass'; h.frequency.value = f*2.5; h.Q.value = .7;
      g.gain.setValueAtTime(0, td); g.gain.linearRampToValueAtTime(left, td + .001); g.gain.setTargetAtTime(0, td + len*.6, len*.15);
      o.connect(h); h.connect(g); g.connect(m); all.push(g, h); o.start(td); o.stop(td + len*1.6);
    }
  }
  if(P.touch > -50 && t0 - td > .001){
    const s = track(ctx.createBufferSource()), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = touchBuffer(ctx, P.touchLen, P.grain); b.type = 'bandpass'; b.frequency.value = P.touchHz; b.Q.value = .8;
    g.gain.value = pk*DB(P.touch)*5; s.connect(b); b.connect(g); g.connect(m); all.push(b, g); s.start(td, Math.max(0, lead - (t0 - td)));
  }
  // 外れる：高い雑音
  if(P.click > -50){
    const s = track(ctx.createBufferSource()), b = ctx.createBiquadFilter(), g = ctx.createGain(), L = P.clickLen/1000;
    s.buffer = fixedNoise(ctx); b.type = 'bandpass'; b.frequency.value = P.clickHz; b.Q.value = 2;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(pk*DB(P.click)*3.5, t0 + .0003); g.gain.setTargetAtTime(0, t0 + L*.2, L*.3);
    s.connect(b); b.connect(g); g.connect(m); all.push(b, g); s.start(t0, (midi % 12)*.02, L*2.2);
  }
  // 歯の音。基音と、それより早く消える上の音
  const part = (fr, a, tt, aa)=>{
    if(fr > 16000) return null;
    const o = track(ctx.createOscillator()), g = ctx.createGain(); o.frequency.value = fr;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(pk*a, t0 + aa); g.gain.setTargetAtTime(0, t0 + aa, tt);
    o.connect(g); g.connect(m); all.push(g); o.start(t0); o.stop(t0 + aa + tt*7); return o;
  };
  let last;
  if(P.beat > 0){ const c = Math.pow(2, P.beat/2400); last = part(f*c, .5, tau, at); part(f/c, .5, tau, at); }
  else last = part(f, 1, tau, at);
  if(P.h2 > -60) part(f*2, DB(P.h2)*hi, tau*.4, at*.6);
  if(P.h3 > -60) part(f*3, DB(P.h3)*hi*hi, tau*.35, at*.6);
  if(P.metal > -60) part(f*6.27, DB(P.metal)*hi*hi, .03, at*.4);
  V.teeth.set(midi, { m, t0, tau, pk, end });
  last.addEventListener('ended', ()=>all.forEach(x=>x.disconnect()));
}
/* 出発点。real はド5 の録音を測った値（ringHi・damp は録音から分からないので推測） */
const PRESETS = {
  now:{ attack:.5, click:-20, clickHz:3400, clickLen:5, touch:-21, touchLen:3, touchHz:4800, grain:0, damp:80, buzz:-50, h2:-24, h3:-21, metal:-6, beat:0, shelf:-4, ring:.33, ringHi:30, hi:100, box:-15, rev:150 },   // 音綴りの音色3（src の MB3 と同じ値）
  real:{ attack:1, click:-10, clickHz:7200, clickLen:12, touch:-20, touchLen:6, touchHz:1900, grain:80, damp:90, buzz:-50, h2:-25, h3:-43, metal:-60, beat:0, shelf:0, ring:.33, ringHi:30, hi:100, box:-50, rev:100 },
  soft:{ attack:3, click:-20, clickHz:5000, clickLen:10, touch:-26, touchLen:8, touchHz:1900, grain:60, damp:80, buzz:-50, h2:-25, h3:-36, metal:-50, beat:0, shelf:-3, ring:.36, ringHi:30, hi:100, box:-24, rev:100 },
  catchy:{ attack:1, click:-12, clickHz:5500, clickLen:14, touch:-12, touchLen:18, touchHz:2600, grain:95, damp:95, buzz:-24, h2:-25, h3:-40, metal:-46, beat:0, shelf:-1, ring:.36, ringHi:30, hi:100, box:-26, rev:100 },
};
