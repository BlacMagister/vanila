import bpy as b,os
b.ops.wm.read_factory_settings(use_empty=True)
mats={}
orange='ea652a'
milk='fff1ce'
ink='352335'
blue='187879'
def part(parent,c,x,y,z,w,h,d,r=.06):
 b.ops.mesh.primitive_cube_add(size=1)
 o=b.context.object
 o.dimensions=w,d,h
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.location=x,-z,y
 o.parent=parent
 mod=o.modifiers.new('Soft','BEVEL')
 mod.width=r
 mod.segments=3
 if c not in mats:
  m=b.data.materials.new(c)
  m.diffuse_color=tuple((i/255)**2.2 for i in bytes.fromhex(c))+(1,)
  mats[c]=m
 o.data.materials.append(mats[c])
 return o
def joint(name,x,y):
 o=b.data.objects.new(name,None)
 b.context.collection.objects.link(o)
 o.location=x,0,y
 return o
part(None,blue,0,.69,0,.59,.56,.43,.14)
part(None,'ffbd30',0,.94,0,.71,.16,.59)
part(None,orange,0,1.28,0,.94,.66,.7,.21)
part(None,milk,0,1.16,.32,.43,.23,.2,.1)
part(None,ink,0,1.22,.435,.15,.1,.09)
part(None,'904123',0,.7,-.28,.47,.45,.22)
part(None,'cc7431',0,.78,-.4,.48,.19,.07)
for i in [-1,1]:
 part(None,orange,i*.32,1.61,0,.25,.37,.24,.07)
 part(None,'843437',i*.32,1.65,.115,.13,.2,.04)
 part(None,ink,i*.235,1.33,.348,.084,.13,.043)
 part(None,milk,i*.23,1.36,.37,.028,.032,.01)
 part(None,'ffab75',i*.31,1.21,.32,.13,.052,.045)
 leg=joint('leg'+str(i),i*.16,.47)
 part(leg,ink,0,-.19,0,.235,.42,.25)
 part(leg,'633632',0,-.38,.04,.26,.18,.37)
 arm=joint('arm'+str(i),i*.38,.87)
 part(arm,blue,0,-.14,0,.19,.35,.31)
 part(arm,orange,0,-.35,0,.18,.18,.22)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/rubi.glb'),export_apply=True)
