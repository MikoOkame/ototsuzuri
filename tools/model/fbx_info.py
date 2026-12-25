# FBX の中身を見る：メッシュの名前と、テクスチャを探している場所（IMG 行）。
#   bpy の Python で：python fbx_info.py -- 入力.fbx
# 名前の決まり（ローダーが材質を名前で決める）：Lining・Mirror を含む＝内張り、Emblem を含む＝ノイズなしの金属、
#   Metal_ で始まる・_Metal で終わる＝金属、それ以外＝木。Pin_・Tooth で始まるものは使わない（ピンと櫛歯は手組み）。
import bpy, sys
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.fbx(filepath=sys.argv[-1])
print('NAMES', sorted(o.name for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(('Pin_', 'Tooth_'))))
print('IMG', [(i.name, i.filepath, tuple(i.size)) for i in bpy.data.images if i.filepath])
