# 指定したメッシュの UV を JSON に書き出す（uv_draw.py でテクスチャに重ねる）。
#   bpy の Python で：python uv_dump.py -- 入力.fbx 出力.json メッシュ名1,メッシュ名2,...
import bpy, sys, json
src, out, names = sys.argv[-3], sys.argv[-2], sys.argv[-1].split(',')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.fbx(filepath=src)
res = {}
for o in bpy.data.objects:
  if o.type != 'MESH' or o.name not in names: continue
  uv = o.data.uv_layers.active.data
  res[o.name] = [[[uv[i].uv.x, uv[i].uv.y] for i in p.loop_indices] for p in o.data.polygons]
json.dump(res, open(out, 'w')); print('meshes', list(res))
