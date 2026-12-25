# UV（uv_dump.py の JSON）をテクスチャに線で重ねる。穴や模様が UV の島からずれていないかを見る（2026-12-15、鍵穴がずれた件で使った）。
#   python3 uv_draw.py テクスチャ.png uv.json 出力.png [x0,y0,x1,y1（切り出す範囲・px）]
import sys, json
from PIL import Image, ImageDraw
tex, js, out = sys.argv[1:4]
crop = tuple(map(int, sys.argv[4].split(','))) if len(sys.argv) > 4 else None
im = Image.open(tex).convert('RGB'); W, H = im.size; dr = ImageDraw.Draw(im)
cols = [(255,0,0), (0,0,255), (0,160,0), (255,0,255), (0,160,160)]
for k, (name, faces) in enumerate(json.load(open(js)).items()):
  c = cols[k % len(cols)]; print(name, c)
  for f in faces: dr.polygon([(u*W, (1 - v)*H) for u, v in f], outline=c)
if crop: im = im.crop(crop)
im.save(out)
