# StarRanger original VFX black-hole scene. Artistic lensing, not a relativistic solver.
import bpy, math, sys, os, random
import numpy as np
from pathlib import Path
from mathutils import Vector
from math import pi,sin,cos
OUT=Path(os.environ.get('STARRANGER_SCENE_OUTPUT',str(Path(__file__).parent/'blender-renders')))
OUT.mkdir(exist_ok=True)
preview='preview' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def nsnoise(x,y,s):
    ix=np.floor(x);iy=np.floor(y);u=x-ix;v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v)
    def h(a,b):q=np.sin(a*127.1+b*311.7+s*41.73)*43758.5453;return q-np.floor(q)
    return (h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v
def fb(x,y,s,oct=6):
    y=y.copy();x=x.copy();z=np.zeros_like(x);w=.52
    for i in range(oct):
        z+=w*nsnoise(x,y,s+37*i);a=x;x=1.66*x-1.12*y;y=1.12*a+1.66*y;w*=.5
    return z
def image(name,rgb,alpha=None):
    h,w=rgb.shape[:2];arr=np.ones((h,w,4),dtype=np.float32);arr[:,:,:3]=rgb
    if alpha is not None:arr[:,:,3]=alpha
    im=bpy.data.images.new(name,w,h,alpha=True,float_buffer=True)
    im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(arr.ravel());im.update();im.pack();return im
def image_emission(name,img,strength=1.,transparent=True):
    mat=bpy.data.materials.new(name);mat.use_nodes=True;n=mat.node_tree.nodes;l=mat.node_tree.links;n.clear()
    out=n.new('ShaderNodeOutputMaterial');em=n.new('ShaderNodeEmission');em.inputs['Strength'].default_value=strength
    tx=n.new('ShaderNodeTexImage');tx.image=img;tx.interpolation='Linear';l.new(tx.outputs['Color'],em.inputs['Color'])
    if transparent:
        tr=n.new('ShaderNodeBsdfTransparent');mix=n.new('ShaderNodeMixShader');l.new(tx.outputs['Alpha'],mix.inputs[0]);l.new(tr.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs['Surface'])
    else:l.new(em.outputs[0],out.inputs['Surface'])
    return mat
def mesh(name,verts,faces,uv,mat):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    u=o.data.uv_layers.new(name='Cinematic polar coordinates')
    for p in m.polygons:
        for li in p.loop_indices:u.data[li].uv=uv[m.loops[li].vertex_index]
    return o
def disk_texture(lens=False):
    w,h=2048,640
    V,U=np.mgrid[0:h,0:w].astype(np.float32);u=U/(w-1);v=V/(h-1)
    th=u*2*pi;rr=v
    # Periodic, radially sheared turbulence prevents seams and rigid concentric stripes.
    qx=np.cos(th+v*3.2);qy=np.sin(th+v*3.2)
    turb=fb(qx*8+v*21,qy*8+v*7,72);small=fb(qx*28+v*37,qy*28+v*19,194,5)
    fine=fb(qx*107+v*139,qy*107+v*67,309,4)
    if lens:
        core=np.exp(-((v-.38)/.16)**2);edge=np.exp(-((v-.34)/.026)**2)
        fibres=.30+.70*fb(qx*32+v*8,qy*32+v*37,425)
        E=(.12+1.10*core+.54*edge)*fibres
        alpha=np.clip((np.maximum(0,np.sin(pi*v))**1.6)*(.45+.48*turb),0,1)
        E*=.61+.50*(.5+.5*np.cos(th-.2))
    else:
        fil=.5+.5*np.sin(v*99+8*turb+5*small+3*th)
        wis=.5+.5*np.sin(v*178+9*turb+8*fine+7*th)
        c=fb(qx*14+v*48,qy*14+v*23,437,5)
        E=(.16+.74*fil**2.3+.45*wis**4+.36*small+.23*c)*(.55+.45*np.sin(pi*v))
        E*=np.exp(-v*1.82)*(.61+1.0*(.5+.5*np.cos(th-.3))**2)
        E+=np.exp(-((v-.035)/.027)**2)*1.1*(.45+.55*turb)
        alpha=np.clip((1-np.exp(-v*95))*np.power(1-v,.76)*(.30+.68*turb+.25*small),0,1)
    e=np.clip(E,0,2)
    # physically inspired temperature gradient: dark red -> copper -> warm white.
    rgb=np.zeros((h,w,3),dtype=np.float32)
    rgb[:,:,0]=1.45*e
    rgb[:,:,1]=(.17+.46*np.clip(e,0,1))*e
    rgb[:,:,2]=(.021+.23*np.clip(e,0,1)**1.8)*e
    rgb+=np.maximum(0,e-1)[...,None]*np.array([.85,1.15,1.2],np.float32)
    return image('Lens stream texture' if lens else 'Packed accretion turbulence',rgb,alpha)
def nebula_texture():
    w,h=1152,1316;Y,X=np.mgrid[0:h,0:w].astype(np.float32);u=X/w;v=Y/h
    a=fb(u*5,v*5,83);b=fb(u*14+a*3,v*14,173);c=fb(u*39,v*39,192,5)
    dust=np.exp(-((v-.21-.44*u+.12*a)*2.8)**2)*np.clip((a-.23)*1.6,0,1)
    fine=np.clip((b-.34)*1.5,0,1)
    rgb=np.zeros((h,w,3),np.float32);rgb[:]=[.0012,.0015,.0036]
    rgb+=dust[...,None]*fine[...,None]*np.array([.065,.015,.088],np.float32)
    blue=np.exp(-((u-.91)**2+(v-.53)**2)*8)*np.clip((c-.32)*1.4,0,1)
    rgb+=blue[...,None]*np.array([.005,.025,.066],np.float32)
    # sparse stars of varied actual brightness; no symbols or cross-shaped sprites.
    rng=np.random.default_rng(1932)
    for i in range(1200):
        sx=int(rng.integers(1,w-1));sy=int(rng.integers(1,h-1));q=float(rng.uniform(.05,.55)**1.7);t=float(rng.random())
        col=np.array([q*(.8+.2*t),q*.91,q*(1.12-.12*t)])
        rgb[sy,sx]+=col
        if q>.22:
            for yy,xx in [(0,1),(0,-1),(1,0),(-1,0)]:rgb[sy+yy,sx+xx]+=col*.13
    return image('Original deep-space nebula and starlight',rgb)
def make_plane(img):
    mat=image_emission('Nebula plate | procedural star field',img,1.,False)
    mesh('Distant nebula screen',[(-21,12,-23),(21,12,-23),(21,12,19),(-21,12,19)],[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)],mat)
def annulus(mat):
    N,M=480,140
    verts=[];uv=[]
    tilt=.235;rot=-.19
    for j in range(M):
        v=j/(M-1);r=2.91+(11.0-2.91)*v
        for i in range(N+1):
            u=i/N;a=u*2*pi;x=r*cos(a);y=r*sin(a)*cos(tilt);z=r*sin(a)*sin(tilt)
            z+=.032*sin(a*9+v*9)*sin(v*pi)+.012*sin(a*25+v*31)
            # image-plane rotation of tilted accretion flow
            xx=x*cos(rot)-z*sin(rot);zz=x*sin(rot)+z*cos(rot)
            verts.append((xx,y,zz));uv.append((u,v))
    faces=[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(M-1) for i in range(N)]
    mesh('Accretion disk | 67k sculpted vertices',verts,faces,uv,mat)
def lens_arc(mat,upper):
    # artistic image of the far side of the disk bent around the gravitational shadow
    N,M=480,60;verts=[];uv=[];rot=-.19
    for j in range(M):
        v=j/(M-1)
        for i in range(N+1):
            u=i/N;a=(.03+u*(pi-.06)) if upper else (pi+.035+u*(pi-.07))
            arc=max(.02,abs(sin(a)))
            thickness=(.27+.80*arc) if upper else (.07+.15*arc)
            r=2.84+(v*thickness)+(.075*sin(a*3)+.035*sin(a*9))*arc
            x=r*cos(a);z=r*sin(a)
            x,z=x*cos(rot)-z*sin(rot),x*sin(rot)+z*cos(rot)
            verts.append((x,-3.02-(.05 if upper else .025),z));uv.append((u if upper else 1-u,v))
    faces=[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(M-1) for i in range(N)]
    mesh('Upper lensed stream' if upper else 'Counter-lensed lower stream',verts,faces,uv,mat)
def compositor(scene):
    try:
        tree=bpy.data.node_groups.new('Optical bloom | film lens','CompositorNodeTree');scene.compositing_node_group=tree
        tree.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
        n=tree.nodes;l=tree.links;src=n.new('CompositorNodeRLayers');g=n.new('CompositorNodeGlare')
        try:g.inputs['Type'].default_value='Fog Glow'
        except:
            try:g.glare_type='FOG_GLOW'
            except:pass
        try:g.inputs['Threshold'].default_value=.75;g.inputs['Strength'].default_value=.52;g.inputs['Size'].default_value=.65
        except:pass
        dest=n.new('NodeGroupOutput');l.new(src.outputs['Image'],g.inputs['Image']);l.new(g.outputs['Image'],dest.inputs['Image'])
        print('COMPOSITOR',g.inputs['Type'].default_value,flush=True)
    except Exception as e:print('Compositor fallback',e,flush=True)
make_plane(nebula_texture());annulus(image_emission('Hot gas | emissive accretion material',disk_texture(),3.6,True))
lensmat=image_emission('Lensed gas light',disk_texture(True),5.5,True);lens_arc(lensmat,True);lens_arc(image_emission('Counter-lensed fainter glow',disk_texture(True),1.65,True),False)
bpy.ops.mesh.primitive_uv_sphere_add(segments=128,ring_count=64,radius=2.84,location=(0,0,0))
sphere=bpy.context.object;sphere.name='Opaque gravitational shadow'
m=bpy.data.materials.new('No light returns');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.clear();em=n.new('ShaderNodeEmission');em.inputs['Color'].default_value=(0,0,0,1);out=n.new('ShaderNodeOutputMaterial');l.new(em.outputs[0],out.inputs['Surface']);sphere.data.materials.append(m)
bpy.ops.object.camera_add(location=(0,-26,-3.5));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,-3.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=17.4;cam.data.clip_end=100;scene.camera=cam
scene.world=bpy.data.worlds.new('Deep space');scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=0
scene.render.engine='CYCLES';scene.cycles.samples=20 if preview else 64;scene.cycles.use_denoising=True;scene.cycles.adaptive_threshold=.04;scene.cycles.max_bounces=4;scene.cycles.transparent_max_bounces=8
scene.render.resolution_x=1440;scene.render.resolution_y=1640;scene.render.resolution_percentage=50 if preview else 100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.filepath=str(OUT/('blackhole_preview.png' if preview else 'blackhole.png'))
scene.view_settings.view_transform='AgX'
try:scene.view_settings.look='AgX - Medium High Contrast'
except:pass
compositor(scene)
try:
    pref=bpy.context.preferences.addons['cycles'].preferences;pref.compute_device_type='OPTIX';pref.refresh_devices()
    for d in pref.devices:d.use='4070 Ti' in d.name and d.type=='OPTIX'
    if any(d.use for d in pref.devices):
        scene.cycles.device='GPU';print('CYCLES GPU RTX 4070 Ti',flush=True)
    else:raise Exception('No preferred GPU')
except Exception as e:scene.cycles.device='CPU';scene.render.threads_mode='FIXED';scene.render.threads=6;print('CPU fallback',e,flush=True)
if not preview:bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Event_Horizon_Cinematic.blend'))
bpy.ops.render.render(write_still=True);print('DONE',scene.render.filepath,flush=True)
