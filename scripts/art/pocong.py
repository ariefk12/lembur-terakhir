"""Bake the parking apparition. Run with blender -b -P scripts/art/pocong.py."""
import bpy
import math
from pathlib import Path
from mathutils import Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start, scene.frame_end = 0, 30
def material(name, color):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = .92
    return m
linen = material('Unbleached cotton', (.58,.64,.53))
hem = material('Stained hems', (.27,.34,.28))
cord = material('Palm fibre cord', (.19,.145,.083))
face = material('Recessed face', (.12,.145,.115))
shadow = material('Hood shadow', (.012,.019,.015))
pale = material('Pale eyes', (.81,.77,.56))
def empty(name, parent=None):
    o=bpy.data.objects.new(name,None);scene.collection.objects.link(o);o.parent=parent
    return o
pose=empty('ShroudPose')
tail=empty('TrailingKnot',pose)
tail.location.z=1.90
def surface(name, rings, mat, parent=pose, count=22, ripple=.04):
    vertices=[];faces=[]
    for z,rx,ry,offset in rings:
        for i in range(count):
            a=i*math.tau/count
            fold=1+ripple*math.cos(a*7+z*1.9)+.018*math.sin(3*a-z)
            vertices.append((rx*math.cos(a)*fold,offset+ry*math.sin(a)*fold,z))
    for j in range(len(rings)-1):
        for i in range(count):
            n=(i+1)%count;k=j*count
            faces.append((k+i,k+n,k+count+n,k+count+i))
    faces.extend([tuple(reversed(range(count))),tuple(range(len(vertices)-count,len(vertices)))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj);obj.parent=parent;mesh.materials.append(mat)
    return obj
def oval(name, loc, scale, mat, angle=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,location=loc)
    obj=bpy.context.object;obj.name=name;obj.scale=scale;obj.rotation_euler.y=angle;obj.parent=pose;obj.data.materials.append(mat)
    return obj
rings=[(.00,.115,.14,-.02),(.055,.194,.18,-.025),(.18,.125,.12,0),(.34,.215,.17,0),(.63,.265,.205,.008),(.76,.207,.17,-.015),(.88,.248,.2,-.018),(1.06,.278,.208,-.035),(1.24,.307,.217,-.01),(1.36,.282,.207,.005),(1.44,.154,.139,0),(1.54,.224,.187,0),(1.72,.237,.20,.012),(1.83,.181,.162,.013),(1.91,.065,.06,.008)]
surface('Gathered winding sheet',rings,linen,ripple=.091)
for z,rx,ry in [(.18,.13,.125),(.76,.217,.184),(1.90,.074,.07)]:
    for dz in [0,.022]:
        surface('Twisted bindings',[(z+dz,rx,ry,0),(z+.012+dz,rx+.007,ry+.008,0),(z+.023+dz,rx,ry,0)],cord,ripple=.026)
for k in range(3):
    o=surface('Loose end',[(0,.043,.045,0),(.07,.068,.039,0),(.15,.060,.031,0),(.23-k*.025,.013,.014,0)],linen if k!=1 else hem,tail,9)
    o.rotation_euler=Euler((.2*k-.18,(k-1)*.59,(k-1)*.65))
oval('Deep hood',(0,-.203,1.64),(.189,.079,.194),shadow)
oval('Face',(0,-.26,1.635),(.141,.048,.161),face)
for side in [-1,1]:
    oval('Cheek fold',(side*.153,-.193,1.65),(.042,.071,.168),linen,side*-.18)
    oval('Eye socket',(side*.065,-.303,1.666),(.042,.013,.026),shadow,side*.10)
    oval('Eye glint',(side*.064,-.316,1.663),(.020,.010,.013),pale)
oval('Nose',(0,-.30,1.625),(.028,.035,.042),face)
oval('Closed mouth',(0,-.294,1.557),(.036,.011,.008),shadow)
# Merge static pieces per pivot and material to keep draw calls low.
for parent in [pose,tail]:
    members=[o for o in scene.objects if o.type=='MESH' and o.parent==parent]
    batches={}
    for o in members:batches.setdefault(o.data.materials[0].name,[]).append(o)
    for group in batches.values():
        bpy.ops.object.select_all(action='DESELECT')
        for o in group:o.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        bpy.ops.object.join()
for frame,z,lean,height,flare,knot in [
 (0,0,0,1,1,0),(5,.008,-.03,.975,1.015,.08),(10,0,.115,.86,1.075,.24),
 (13,.215,-.063,.99,.98,-.21),(16,.36,-.139,1.04,.96,-.34),
 (19,.285,-.12,1.035,.97,-.12),(22,0,.068,.905,1.065,.31),
 (25,0,.024,.962,1.019,.1),(30,0,0,1,1,0)]:
    pose.location.z=z;pose.scale=(flare,flare,height);pose.rotation_euler.x=lean
    tail.rotation_euler.x=knot
    for prop in ['location','scale','rotation_euler']:pose.keyframe_insert(data_path=prop,frame=frame)
    tail.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.frame_set(0)
out=Path(__file__).resolve().parents[2]/'src/assets/pocong-parking.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=True,export_animation_mode='SCENE',export_frame_range=True,export_force_sampling=True,export_yup=True,export_texcoords=False,export_cameras=False,export_lights=False)
