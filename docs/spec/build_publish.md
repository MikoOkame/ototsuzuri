# ファイル・公開・道具・撮影

## リポジトリの中身
| パス | 役割 | 扱い |
|---|---|---|
| `src/orgel_dev.html` | 制作版（`DEV = true`、`ROOT = '../'`） | **編集するのはここだけ** |
| `index.html` | 公開版（`DEV = false`、`ROOT = ''`） | `node tools/build_public.mjs` で作る。手で編集しない |
| `exports/madobe_model.html` | 風景とオルゴールだけを見る HTML（別のプロジェクトに渡す用） | `node tools/build_model_view.mjs` で作る |
| `exports/omoide_waltz.html` | おもいでのワルツだけを鳴らす HTML | 手で作った。音源を変えたら作り直す |
| `exports/orgel_voice.html` | オルゴールの音を調整するツール | `node tools/orgel_voice/build.mjs` で作る |
| `exports/*.mid` | 曲の MIDI（ユーザーの版と Claude の版） | |
| `src/model/` | ユーザーのオルゴールのモデル（`orgel_fix.glb`）と法線マップ | `tools/model/` で作る |
| `src/tex/` | 鳥のテクスチャの軽量版（実際に読むもの） | 原本から作る（`birds.md`） |
| `src/bgm/` | 画面を消しても聴くための音声（`<id>.m4a`） | 曲が確定して公開するときだけ作り直す（`audio.md`） |
| `assets/bird_mdl/` | 鳥のモデルとテクスチャの原本 | 書き換えない |
| `assets/notes/` | 音符の PNG（羽結びの3枚） | 書き換えない |
| `assets/ui/` | ユーザーの手描きのボタン・飾り枠（`ui.md`） | 書き換えない（ユーザーが置く） |
| `assets/box/` | `orgel_umiwatari.fbx`（手組みのオルゴールの書き出し。Maya の下敷き） | 書き換えない |
| `ref/` | 元の音楽会 v10、窓辺と機構の試作、羽結びの抜粋、Web Audio の設計指針 | 編集しない |
| `specs/` | 音色の改良の記録、ログインボーナスと X の宣伝動画の構想 | |
| `tools/` | 公開版・モデルビューを作るスクリプト、宣伝動画（`promo/`）、モデルの道具（`model/`）、確認の道具（`dev/`） | |
| `archive/` | 制作中のスクリーンショット（`shots_stage1〜4/`） | |
| `docs/` | 引き継ぎ書（`handoff.md`）、仕様（`spec/`）、記録（`log/`） | |

## 公開
- 制作版を直したら、`node tools/build_public.mjs` と `node tools/build_model_view.mjs` を流し、一緒にコミットして main に push する。
- 公開は GitHub Pages（https://mikookame.github.io/ototsuzuri/ ）。main への push ごとに「pages build and deployment」が走る。
- 公開版は URL 引数を読まない。デバッグ表示・確認用の引数・覗き窓は動かない。
- 素材（`assets/ui/`）を置くだけの差し替えなら、作り直しは要らない。
- **公開が止まったとき**：デプロイが「syncing_files」のまま時間切れになり、再実行しても「Queued」のまま動かないことがある（2026-11-07）。次の変更を main に push して、新しい回を走らせる。

## 確認の道具
- 撮る・音を書き出す：`tools/dev/`（`README.md`）。playwright-core と swiftshader で開き、three は node_modules の 0.160 に差し替える。iPhone 縦相当（390×844、2倍）。
- モデルを差し替える：`tools/model/`（`README.md`）。bpy 5.3.1（Python 3.13）。
- 自動テスト用の覗き窓：`?debug` で `window.__song` など。

## 宣伝動画と撮影モード（制作版のみ）
- 手順は `tools/promo/README.md`（仕組みは `tools/promo/CAPTURE_SYSTEM.md`）。
  - `cd tools/promo && npm install && node render.mjs full`（`share`、または全部）で、`tools/promo/out/` に書き出す。1920×1080・30fps・H.264。
- 画角：`?debug` の「画角をコピー」で取り、`tools/promo/shots.json` に貼る。`?debug` の「入力」で手入力もできる。
- 一本の流れ（`full`、41秒）：
  1. 朝、画角 A で曲が始まる。
  2. 窓台の鳥が飛んでくる中で B へ。C へ引くと、手すりの2羽が飛んでくる。
  3. 昼から夕方へ早回し。夕暮れで2羽が帰る。
  4. 夜を速く流し、夜明けに2羽が戻る。
  - 調整する所：`cams`・`keys`・`dayKeys`・`birdArrive`・`singOnLand`（今は sora）。手すり左の鳥は kurumi。
- シェアカード：画角 D、1200×630。昼・夕方・夜の3枚。
- 撮影モード（`?capture`）：
  - 実時間のループを止め、1コマ = 1/30 秒で進める。乱数は `seed` で固定。
  - UI は隠す（紙目・周辺減光は残す）。
  - 音は同じ時間軸でオフライン合成する（`window.__cap.renderAudio`）。
