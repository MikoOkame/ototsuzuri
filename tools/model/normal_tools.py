# 法線マップの道具（three.js が読む OpenGL 向き＝Y+）。
#   python3 normal_tools.py height 高さマップ.png 出力.png [ぼかしpx=0.8] [強さ=10]
#       灰 128 が平ら・白が出っ張りの高さマップから作る（解像度はそのまま）
#   python3 normal_tools.py flipr 入力.png 出力.png
#       赤（X）を反転する。左右のふちの陰が逆になっている法線マップを直す（2026-12-15、ユーザーの手描きは X が逆だった）
# 向きの確かめ方：出っ張りの左のふちは R が弱く（水色寄り）、上のふちは G が強い。
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps
mode = sys.argv[1]
if mode == 'height':
  src, out = sys.argv[2:4]; blur = float(sys.argv[4]) if len(sys.argv) > 4 else .8; k = float(sys.argv[5]) if len(sys.argv) > 5 else 10
  im = Image.open(src).convert('L')
  if blur > 0: im = im.filter(ImageFilter.GaussianBlur(blur))
  h = np.asarray(im, dtype=np.float32)/255
  gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))/2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))/2
  nx, ny, nz = -gx*k, gy*k, np.ones_like(h); l = np.sqrt(nx*nx + ny*ny + nz*nz)
  Image.fromarray((np.stack([nx/l, ny/l, nz/l], -1)*127.5 + 127.5 + .5).clip(0, 255).astype(np.uint8)).save(out)
elif mode == 'flipr':
  src, out = sys.argv[2:4]; r, g, b = Image.open(src).convert('RGB').split()
  Image.merge('RGB', (ImageOps.invert(r), g, b)).save(out)
else:
  print(__doc__ if __doc__ else 'height か flipr')
