# 確認の道具（tools/dev）

ページを headless の Chromium（swiftshader）で開いて撮る・音を書き出す道具。2026-12-25 に、セッションの一時フォルダからここへ移した。

## 用意

```
cd tools/dev && npm install          # playwright-core と three 0.160（unpkg の three をこれに差し替える）
cd ../.. && python3 -m http.server 8087   # リポジトリの根を配る（別の端末か、裏で動かす）
```

Chromium は `/opt/pw-browsers/chromium-*/` を自動で探す。別の場所なら `CHROME=…` で渡す。出力は `tools/dev/out/`（git に入れない）。

## 撮る：shot.mjs

```
node shot.mjs 名前.png "dist=.26&el=40&az=-20&t=.62"   # 制作版。カメラ（dist・el・az）と時刻 t は制作版だけ効く
node shot.mjs 名前.png "" --pub                          # 公開版 index.html
node shot.mjs 名前.png "dist=.34&el=60&az=0&t=.42" --lid # 蓋を閉じて上から（紋章）
node shot.mjs 名前.png "…" --play                        # 再生して 5 秒後（ピンの光・音符）
```

iPhone 縦相当（390×844、2倍）。読み込んだモデルの報告（部品の数）とページのエラーを表示する。
報告の前に必ず撮って目で見る（CLAUDE.md）。見た目の比較は、同じ画角で前後を並べてユーザーに見せる。

## バックグラウンド再生の音：bg_audio.mjs

```
node bg_audio.mjs <曲の id>           # tools/dev/out/<id>.m4a に試しに書き出す
node bg_audio.mjs <曲の id> --write   # src/bgm/<id>.m4a を書き換える
```

**曲が確定して公開版に入れるときだけ使う**（2026-12-13 ユーザーの決定）。1周＋残響 4 秒を撮影モードで書き出し、1周で切って残響を頭に重ねる。ffmpeg が要る。
2026-12-25 に hajimari00 で試し、今の `src/bgm/hajimari00.m4a` と長さが一致、波形の相関 0.96（音量は約 1.15 倍。前の書き出し方の細部は残っていないので、完全には一致しない）。
