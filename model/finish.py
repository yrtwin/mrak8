import bpy as b
from mathutils import Vector
for name in ['floor','iron','cement','case','stripe','chrome']:
 m=M[name];nodes=m.node_tree.nodes;link=m.node_tree.links.new
 bs=nodes.get('Principled BSDF')
 coord=nodes.new('ShaderNodeTexCoord');coord.location=(-850,0)
 n=nodes.new('ShaderNodeTexNoise');n.location=(-630,0)
 n.inputs['Scale'].default_value=2.7 if name=='cement' else 5
 n.inputs['Detail'].default_value=9;n.inputs['Roughness'].default_value=.73
 link(coord.outputs['Object'],n.inputs['Vector'])
 ramp=nodes.new('ShaderNodeValToRGB');ramp.location=(-370,130)
 v=m.diffuse_color[0]
 for e,p,f in zip(ramp.color_ramp.elements,[.31,.69],[.06,1.23]):
  e.position=p;e.color=(v*f,v*f*.99,v*f*.96,1)
 link(n.outputs['Fac'],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs['Base Color'])
 bump=nodes.new('ShaderNodeBump');bump.location=(-320,-170)
 bump.inputs['Strength'].default_value=.35;bump.inputs['Distance'].default_value=.018
 link(n.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
 if name=='floor':bs.inputs['Roughness'].default_value=.23
shader=M['light'].node_tree.nodes.get('Principled BSDF')
shader.inputs['Emission Color'].default_value=(1,1,1,1);shader.inputs['Emission Strength'].default_value=6
for x,y,z,w,p in [(0,.9,3.2,2.7,140),(-3.25,.4,1.95,.62,14),(3,.37,2.9,.8,38),(0,-3.6,3.25,2.8,56)]:
 b.ops.object.light_add(type='AREA',location=(x,y,z));l=b.context.object;l.data.energy=p;l.data.shape='RECTANGLE';l.data.size=w;l.data.size_y=.28
b.ops.object.camera_add(location=(0,-4.5,1.63));cam=b.context.object;cam.rotation_euler=(Vector((0,1.12,1.36))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=20
b.context.scene.camera=cam
