"""Export a saved, manually edited room without running the room generator."""
from pathlib import Path
import bpy

target = Path(__file__).resolve().parents[1] / 'dist' / 'walk' / 'room.glb'
if not bpy.data.filepath or not any(o.type == 'MESH' for o in bpy.context.scene.objects):
    raise RuntimeError('Open the saved Storage08.blend first')

# Browser shading uses the original material names and base values.
# These temporary node changes are never saved to the .blend file.
for mat in bpy.data.materials:
    if not mat.node_tree or mat.name not in {'floor','iron','cement','case','stripe','chrome','light'}:
        continue
    shader = mat.node_tree.nodes.get('Principled BSDF')
    if shader:
        for socket in ('Base Color', 'Normal'):
            for link in list(shader.inputs[socket].links):
                mat.node_tree.links.remove(link)
        shader.inputs['Roughness'].default_value = mat.roughness
        shader.inputs['Emission Strength'].default_value = 0
result = bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_cameras=False, export_lights=False)
if 'FINISHED' not in result:
    raise RuntimeError('GLB export failed')
