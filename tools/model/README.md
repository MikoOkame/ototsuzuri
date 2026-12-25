# モデルの道具（tools/model）

ユーザーが Maya で作ったオルゴールの FBX を、ページが読む GLB と法線マップにする道具。2026-12-25 に、セッションの一時フォルダからここへ移した。

## 用意

Blender の `bpy` を Python 3.13 で使う（bpy 4.2 は入らない。5.3.1 で動いた）。

```
python3.13 -m venv bpyenv && bpyenv/bin/pip install bpy==5.3.1
```

- 画像の処理（uv_draw.py・normal_tools.py）は普段の python3 に Pillow と numpy があればよい。
- スクリプトに `inspect.py` のような標準ライブラリと同じ名前を付けると、bpy が落ちる。
- Draco・MeshOptimizer が無いという ERROR が出るが、使っていないので無視してよい。

## モデルを差し替える手順

1. `bpyenv/bin/python fbx_info.py -- 届いた.fbx` で、部品の名前と、テクスチャを探している場所（IMG 行。今は `sourceimages/orgel_tex.png`）を見る。
2. 届いたテクスチャを、その場所に置く。
3. `bpyenv/bin/python fbx2glb.py -- 届いた.fbx src/model/orgel_fix.glb`
4. 高さマップが届いたら `python3 normal_tools.py height 高さ.png src/model/orgel_normal.png`。
   手描きの法線マップが届いたら、向きを確かめてそのまま置くか、X が逆なら `normal_tools.py flipr` で直す。今入っているのはユーザーの手描き（赤を反転済み）。
5. `tools/dev/shot.mjs` で撮って確かめる。穴や模様がずれて見えたら、`uv_dump.py` と `uv_draw.py` で UV をテクスチャに重ねる。
   ずれの元が FBX の UV なのかテクスチャなのかを、ユーザーに画像で見せる（2026-12-15 の鍵穴の件は、テクスチャ側を直してもらった）。

## 名前の決まり（ローダーが名前で材質を決める）

- `Lining`・`Mirror` を含む：内張り（箱の中の照り返しを掛ける）
- `Emblem` を含む：金属だが、粗さのノイズを掛けない（紋章の板）
- `Metal_` で始まる・`_Metal` で終わる：金属（C：MeshStandardMaterial＋粗さのノイズ＋部屋の映り込み）
- それ以外：木（トゥーン）
- `Pin_`・`Tooth` で始まるもの：使わない（ピンと櫛歯は手組み）
- 金属のテクスチャの暗い所（明るさ 70 以下）は穴として扱い、金属にも映り込みにもしない
