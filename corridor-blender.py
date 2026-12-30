# StarRanger original cinematic orbital platforms. No third-party game assets.
# Rock Face 04 texture maps by Dimitrios Savva / Poly Haven, CC0.
import bpy, math, random, sys, os, bmesh
import numpy as np
from pathlib import Path
from mathutils import Vector
from math import pi,sin,cos
ROOT=Path(__file__).parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
kind=args[0] if args else 'lava'
preview='preview' in args
rng=random.Random(33311 if kind=='lava' else 33341)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
accent=(1,.29,.035) if kind=='lava' else (.07,.70,1)
accent2=(.78,.08,.016) if kind=='lava' else (.27,.25,1)
def material(name,color,rough=.45,metal=0.,emit=None,strength=0.):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if emit:p.inputs['Emission Color'].default_value=(*emit,1);p.inputs['Emission Strength'].default_value=strength
    return m,p
def noise(n,l,coords,scale,detail=4,rough=.65):
    o=n.new('ShaderNodeTexNoise');o.inputs['Scale'].default_value=scale;o.inputs['Detail'].default_value=detail;o.inputs['Roughness'].default_value=rough;l.new(coords,o.inputs['Vector']);return o
def ramp(n,l,x,stops):
    o=n.new('ShaderNodeValToRGB');e=o.color_ramp.elements;e[0].position=stops[0][0];e[0].color=stops[0][1];e[1].position=stops[-1][0];e[1].color=stops[-1][1]
    for pos,col in stops[1:-1]:e.new(pos).color=col
    l.new(x,o.inputs['Fac']);return o.outputs['Color']
def metal_mat(name,cols,rough,metal):
    m,p=material(name,cols[0],rough,metal);nt=m.node_tree;n=nt.nodes;l=nt.links;uv=n.new('ShaderNodeTexCoord').outputs['Object'];a=noise(n,l,uv,13,5,.75);b=noise(n,l,uv,90,3,.7)
    c=ramp(n,l,a.outputs['Fac'],[(.12,(*cols[0],1)),(.50,(*cols[1],1)),(.88,(*cols[2],1))]);l.new(c,p.inputs['Base Color'])
    rr=ramp(n,l,a.outputs['Fac'],[(0,(rough*.75,)*3+(1,)),(1,(min(1,rough*1.25),)*3+(1,))]);l.new(rr,p.inputs['Roughness'])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.27;bump.inputs['Distance'].default_value=.018;l.new(b.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m
steel=metal_mat('PBR titanium alloy | scratches and grain',[(.035,.047,.063),(.115,.143,.176),(.23,.26,.31)],.32,.80)
plate=metal_mat('Armor plating | chipped paint',[(.043,.056,.075),(.135,.17,.21),(.27,.32,.38)],.49,.46)
edge=metal_mat('Forged support bevel',[(.018,.024,.035),(.059,.077,.092),(.13,.16,.19)],.36,.74)
dark=metal_mat('Black recess and structural carbon',[(.007,.009,.014),(.022,.030,.039),(.058,.072,.084)],.55,.35)
copper=metal_mat('Heat resistant copper conduit',[(.055,.022,.009),(.24,.11,.035),(.48,.24,.088)],.34,.72)
white=metal_mat('Cold brushed aluminum',[(.10,.15,.2),(.32,.44,.54),(.58,.68,.74)],.3,.65)
yellow,_=material('Hazard enamel',(.52,.25,.038),.45,.32)
glow,_=material('Navigation light | '+kind,accent,.27,.1,accent,3.2)
smallglow,_=material('Auxiliary light',accent2,.28,.2,accent2,1.8)
warm,_=material('Warm white luminaire',(.8,.9,1),.3,0,(.65,.82,1),2.2)
frost,_=material('Glacial impact ice',(.11,.40,.58),.24,.12)
def frost_mat():
    m,p=material('Frost on painted metal',(.33,.62,.76),.6,.13);n=m.node_tree.nodes;l=m.node_tree.links;uv=n.new('ShaderNodeTexCoord').outputs['Object'];a=noise(n,l,uv,14,6,.72);b=ramp(n,l,a.outputs['Fac'],[(.2,(.08,.22,.32,1)),(.43,(.35,.59,.71,1)),(.68,(.75,.9,.97,1)),(.9,(.96,1,1,1))]);l.new(b,p.inputs['Base Color']);bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.6;bump.inputs['Distance'].default_value=.045;l.new(a.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal']);return m
frost=frost_mat()
meshes={}
counts={'boxes':0,'cylinders':0}
def boxmesh(dims,bevel,mat):
    dims=tuple(round(v,4) for v in dims);key=(dims,bevel,mat.name)
    if key in meshes:return meshes[key]
    me=bpy.data.meshes.new('Beveled modular plate')
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co.x*=dims[0];v.co.y*=dims[1];v.co.z*=dims[2]
    if bevel>0:
        try:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bevel,min(dims)*.22),segments=2,affect='EDGES')
        except:pass
    bm.to_mesh(me);bm.free();me.update();me.materials.append(mat);meshes[key]=me;return me
def box(name,x,y,z,dx,dy,dz,mat=steel,bev=.06,rot=0):
    o=bpy.data.objects.new(name,boxmesh((dx,dy,dz),bev,mat));bpy.context.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler.z=rot;counts['boxes']+=1;return o
def cylmesh(radius,depth,mat,verts=16):
    key=('cyl',round(radius,4),round(depth,4),mat.name,verts)
    if key in meshes:return meshes[key]
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=verts,radius1=radius,radius2=radius,depth=depth)
    m=bpy.data.meshes.new('Machined cylinder');bm.to_mesh(m);bm.free();m.update();m.materials.append(mat);meshes[key]=m;return m
def cyl(name,p1,p2,r,mat=steel,verts=16):
    a,b=Vector(p1),Vector(p2);d=b-a;o=bpy.data.objects.new(name,cylmesh(r,d.length,mat,verts));bpy.context.collection.objects.link(o);o.location=(a+b)*.5;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();counts['cylinders']+=1;return o
def bolt(x,y,z,r=.055):
    cyl('Hex fastener',(x,y,z),(x,y,z+.042),r,white,6)
def lamp(name,pos,energy,color,radius=.5):
    d=bpy.data.lights.new(name,'POINT');d.energy=energy;d.color=color;d.shadow_soft_size=radius;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=pos
def area(name,loc,p,energy,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,loc,energy,color,angle):
    d=bpy.data.lights.new(name,'SUN');d.energy=energy;d.color=color;d.angle=angle;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def build_module(cx,cy,w,l,label):
    box(label+' structural hull',cx,cy,-.63,w,l,1.12,edge,.20)
    box(label+' secondary armored shoulder',cx,cy,-.15,w+.13,l+.13,.27,steel,.09)
    box(label+' recessed deck',cx,cy,.055,w-.18,l-.18,.17,dark,.04)
    # Multi-piece deck plating and open mechanical seams.
    nx,ny=3,max(3,round(l/1.35));xm=w/nx;ym=l/ny
    for j in range(ny):
        for i in range(nx):
            x=cx-w*.5+(i+.5)*xm;y=cy-l*.5+(j+.5)*ym
            mat=plate if (i+j)%4!=0 else steel
            if kind=='ice' and rng.random()<.23:mat=frost
            box(label+' removable deck tile',x,y,.155,xm-.075,ym-.075,.15,mat,.045)
            # recessed border, visible individual bolts
            for sx in (-1,1):
                for sy in (-1,1):bolt(x+sx*(xm*.5-.15),y+sy*(ym*.5-.14),.237,.040)
            if (i+2*j)%5==0:
                box('Service hatch',x,y,.26,xm*.69,ym*.49,.055,edge,.02)
                for k in range(5):box('Coolant vent slat',x,y+(k-2)*ym*.079,.30,xm*.50,.037,.047,dark,.008)
            if (i+j)%7==0:
                box('Recessed status strip',x+xm*.25,y,.263,.065,ym*.61,.028,glow,.009)
    # Long rail/gap edge: truss, illuminated strips, cable conduits
    for side in (-1,1):
        ex=cx+side*(w*.5-.05)
        box('Armored rail shoulder',ex,cy,.21,.21,l-.10,.34,edge,.045)
        for j in range(max(3,round(l/.8))):
            y=cy-l*.5+.40+j*.8
            if y>cy+l*.5-.2:break
            box('Safety bumper',ex+side*.04,y,.36,.23,.34,.17,steel,.025)
            if j%2==0:box('Inset guide light',ex-side*.014,y,.459,.16,.11,.016,glow,.006)
        for z in [.65,1.05]:
            cyl('Safety handrail segmented', (ex,cy-l*.5+.18,z),(ex,cy+l*.5-.18,z),.055,white)
        for j in range(max(3,round(l/1.25))):
            y=cy-l*.5+.35+j*1.25
            if y<cy+l*.5-.1:cyl('Rail stanchion',(ex,y,.38),(ex,y,1.08),.047,steel)
        # visible structural bracing under plate
        for j in range(max(3,round(l/1.6))):
            y=cy-l*.5+.70+j*1.6
            if y>cy+l*.5-.1:break
            cyl('Triangular side truss',(ex,y,-.25),(ex+side*.28,y+.42,-1.04),.11,edge,8)
            cyl('Structural cross brace',(ex+side*.28,y+.42,-1.04),(ex,y+.84,-.25),.11,steel,8)
    # two long sheet-metal conduits along one edge
    cxp=cx+(.5 if cx<0 else -.5)*w*.63
    for i,r in enumerate([.094,.078,.061]):
        xp=cxp+(i-1)*.22
        cyl('Insulated coolant line',(xp,cy-l*.43,.40),(xp,cy+l*.43,.40),r,copper if kind=='lava' else white)
        for j in range(max(2,round(l/1.2))):
            y=cy-l*.4+j*1.2
            if y<cy+l*.44:box('Pipe clamp',xp,y,.41,.25,.10,.21,edge,.02)
    # angled caution stripe plate
    for j in range(5):
        box('Hazard stencil',cx-w*.39+j*.20,cy-l*.5+.28,.250,.13,.40,.018,yellow,.006,.46)
    if rng.random()<.95:
        x=cx-w*.18;y=cy+l*.25
        box('Reactor utility housing',x,y,.67,w*.38,1.14,.85,edge,.13)
        box('Reactor hood',x,y,1.11,w*.34,1.0,.18,plate,.10)
        for j in range(4):box('Heat sink fin',x+(j-1.5)*w*.067,y+.04,1.28,.07,.78,.20,steel,.022)
        box('Energy cell lens',x,y-.585,.78,w*.26,.05,.16,smallglow,.015)
        lamp('Reactor bounce',(x,y-.5,1.5),45,accent,.2)
def debris_ice(cx,cy):
    if kind!='ice':return
    for j in range(8):
        x=cx+rng.uniform(-.8,.8);y=cy+rng.uniform(-1.9,1.9);sz=rng.uniform(.10,.35)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=(x,y,.32+sz*.3));o=bpy.context.object;o.name='Frost accretion shard';o.scale=(sz*.8,sz*.55,sz*1.2);o.rotation_euler=(rng.random(),rng.random(),rng.random());o.data.materials.append(frost)

# Continuous modular corridor: exact camera crop, rails extend beyond both ends.
# Main longitudinal beams, conduits and inset lights join at tile boundaries.
for side in (-1,1):
    x=side*8.95
    box("Continuous titanium spine",x,0,-.65,3.0,28.,1.10,edge,.13)
    box("Walkway recessed core",x,0,-.08,2.85,28.,.37,steel,.07)
    for j in range(-7,8):
        y=j*1.82
        for i in range(3):
            xx=x+(i-1)*.92
            box("Individually beveled armor deck panel",xx,y,.18,.87,1.74,.15,plate if (j+i)%3 else steel,.045)
            for sx in (-1,1):
                bolt(xx+sx*.31,y-.73,.27,.038);bolt(xx+sx*.31,y+.73,.27,.038)
        for sign in (-1,1):
            ex=x+sign*1.42
            box("Rail shoulder and aluminum guide",ex,y,.40,.20,1.80,.22,white,.04)
            box("Signal marker",ex,y+.52,.55,.14,.30,.06,glow,.018)
            cyl("Underslung cross bracing",(ex,y-.50,-.27),(ex+sign*.35,y+.24,-.95),.10,edge,8)
        for i in range(3):
            xx=x-side*(.58+i*.20)
            cyl("Continuous copper / thermal bus",(xx,y-.91,.43),(xx,y+.91,.43),.07,copper if kind=="lava" else white)
            box("Coolant bus retaining clip",xx,y,.44,.21,.11,.13,edge,.02)
    # Large structural bays, detailed 3D cooling assemblies and gantries.
    for k,y in enumerate((-8.1,-1.7,5.4,10.8)):
        if (k+side)%3==0: continue
        xx=x-side*.80
        build_module(xx,y,4.40 if k%2==0 else 3.8,3.55,"Detailed industrial service bay")
        # tank bands and mechanical manifolds
        for i in range(3):
            yy=y+(i-1)*.65
            cyl("Machined coolant accumulator",(xx-1.15,yy,.77),(xx+.24,yy,.77),.245,steel,32)
            for q in [-.92,-.03]:
                cyl("Ring collar",(xx+q-.065,yy,.77),(xx+q+.065,yy,.77),.28,edge,24)
            cyl("Amber or cyan status cap",(xx+.24,yy,.77),(xx+.29,yy,.77),.11,glow,20)
        for i in range(7):
            box("Recessed multi-fin heat exchanger",xx+side*.75,y+(i-3)*.19,.63,.80,.075,.27,steel,.016)
        box("Heat exchanger light strip",xx+side*.75,y-.78,.55,.83,.055,.07,smallglow,.012)
        lamp("Local reactor illumination",(xx,y,2.2),35,accent,.65)
        if kind=="ice":debris_ice(xx,y)
    # Two dedicated large round machinery rings, illuminated segmented collars.
    yy=2.2 if side<0 else -4.5
    xx=x-side*1.10
    cyl("Ring foundation",(xx,yy,-.15),(xx,yy,.24),1.72,edge,48)
    cyl("Rotating assembly bed",(xx,yy,.24),(xx,yy,.51),1.49,steel,48)
    cyl("Recessed hub",(xx,yy,.51),(xx,yy,.74),.75,dark,40)
    cyl("Ceramic core",(xx,yy,.74),(xx,yy,.91),.57,smallglow,48)
    for i in range(16):
        theta=i*pi/8
        box("Ring radial support",xx+1.02*cos(theta),yy+1.02*sin(theta),.69,.62,.23,.22,white,.045,theta)
        box("Ring segmented light",xx+1.45*cos(theta),yy+1.45*sin(theta),.62,.22,.30,.12,glow,.025,theta)
    for k,y in enumerate((-11,12)):
        for i in range(6):box("Hazard paint stripe",x-side*.52+(i-2.5)*.18,y,.29,.12,.48,.03,yellow,.006,.40)
# Orthographic tile with identical world-unit scale on both axes and vertical crop.
d=bpy.data.cameras.new("Corridor camera");cam=bpy.data.objects.new("Corridor camera",d);bpy.context.collection.objects.link(cam)
cam.location=(0,0,35);cam.rotation_euler=(0,0,0);d.type="ORTHO";d.ortho_scale=22.0;scene.camera=cam
world=bpy.data.worlds.new("Deep space ambient");world.use_nodes=True;scene.world=world
world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.06,.10,.18,1)
world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.35
sun("Cinematic directional key",(-12,-10,22),2.2,(1,.78,.60) if kind=="lava" else (.80,.91,1),.06)
area("Cool industrial fill",(-7,-2,14),(0,0,0),2600,(.48,.68,1),18)
area("Planet light",(10,5,11),(0,0,0),2200,(1,.37,.10) if kind=="lava" else (.20,.73,1),14)
scene.render.engine="CYCLES";scene.cycles.samples=48;scene.cycles.use_denoising=True;scene.cycles.adaptive_threshold=.055;scene.cycles.max_bounces=5
scene.render.resolution_x=1100;scene.render.resolution_y=1250;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGBA"
scene.view_settings.view_transform="AgX"
try:scene.view_settings.look="AgX - Medium High Contrast"
except:pass
try:
    pref=bpy.context.preferences.addons["cycles"].preferences;pref.compute_device_type="OPTIX";pref.refresh_devices()
    for device in pref.devices:device.use="4070 Ti" in device.name and device.type=="OPTIX"
    if any(device.use for device in pref.devices):scene.cycles.device="GPU"
    else:raise RuntimeError("preferred GPU missing")
except:scene.cycles.device="CPU";scene.render.threads_mode="FIXED";scene.render.threads=6
scene.render.filepath=str(ROOT/(kind+"_corridor.png"))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/(kind.title()+"_Corridor.blend")))
print("CORRIDOR OBJECTS",len(scene.objects),flush=True);bpy.ops.render.render(write_still=True)
