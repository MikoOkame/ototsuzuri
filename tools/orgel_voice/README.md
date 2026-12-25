# オルゴールの音を調整するツール（tools/orgel_voice）

`node tools/orgel_voice/build.mjs` で `exports/orgel_voice.html`（1ファイル、オフラインで動く）を作る。音源と曲は `src/orgel_dev.html` から写すので、制作版の音源や曲を直したら流し直す。

| ファイル | 中身 |
|---|---|
| `voice.js` | 調整する音 `pluck` と、つまみの一覧 `VOICE_DEFS`、出発点 `PRESETS` |
| `template.html` | 画面と再生 |
| `real_c5.wav` | 本物のオルゴールのド5。BigSoundBank「Music box, C #1」（ID 1867、CC0）の頭と尾を切ったもの |

- 「くらべて選ぶ」：今いちばんの音と、一組のつまみだけ動かした音を、順を伏せて並べる。選んだほうが次の土台になる。
- 音量は、同じ7音を鳴らして「前の音」（音色2）と同じ大きさに揃える（大きいほうが良く聞こえるのを防ぐ）。
- Copy で出る文字の `P` がつまみの値、`level` が前の音と大きさを揃える倍率。音綴りに入れるときは `voice.js` の音とこの2つを使う。
