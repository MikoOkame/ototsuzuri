# FBX → GLB（Blender の bpy で読んで書き出す）。
#   bpy の Python で：python fbx2glb.py -- 入力.fbx 出力.glb
# FBX はテクスチャをファイルの場所で探す（ユーザーの FBX は sourceimages/orgel_tex.png）。
# 新しいテクスチャは、その場所に置いてから変換する。置き場所は fbx_info.py の IMG 行で分かる。
import bpy, sys
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.fbx(filepath=sys.argv[-2])
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_yup=True, export_image_format='AUTO', export_materials='EXPORT', export_apply=False)
print('done')
