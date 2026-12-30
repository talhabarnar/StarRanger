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
accent={'forge':(1,.25,.035),'cryo':(.09,.73,1),'gravity':(.58,.125,1),'prism':(.26,1,.53)}[kind]
accent2={'forge':(.85,.06,.012),'cryo':(.13,.25,1),'gravity':(.98,.09,.65),'prism':(.11,.65,.92)}[kind]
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

# Original boss models for a fictional arcade. 3D bevels, seams, armor, core glow.
tint,_=material("Boss enamel "+kind,tuple(v*.21 for v in accent),.36,.63)
coremat,_=material("Iridescent reactor crystal",accent,.19,.22,accent,4.2)
def prism(name,points,z0,z1,mat,bev=.10):
    n=len(points);vs=[(x,y,z0) for x,y in points]+[(x,y,z1) for x,y in points]
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],faces);me.update();me.materials.append(mat)
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    mod=ob.modifiers.new("Soft milled edges","BEVEL");mod.width=bev;mod.segments=3
    mod=ob.modifiers.new("Surface normals","WEIGHTED_NORMAL");return ob
def faceted(name,x,y,z,r,h,mat):
    points=[(x+r*cos(i*pi/3),y+r*sin(i*pi/3)) for i in range(6)]
    verts=[(a,b,z) for a,b in points]+[(x,y,z+h),(x,y,z-h*.28)]
    faces=[(i,(i+1)%6,6) for i in range(6)]+[((i+1)%6,i,7) for i in range(6)]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.materials.append(mat);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
def rotor(x,y,r):
    cyl("Reactor casing",(x,y,.4),(x,y,1.0),r,edge,48)
    cyl("Brushed ring",(x,y,1.0),(x,y,1.15),r*.9,white,48)
    cyl("Recessed ceramic",(x,y,1.15),(x,y,1.24),r*.72,dark,48)
    cyl("Illuminated core",(x,y,1.24),(x,y,1.32),r*.52,coremat,48)
    for i in range(12):
        th=i*pi/6
        box("Core radiator spoke",x+r*.71*cos(th),y+r*.71*sin(th),1.30,r*.47,.13,.19,steel,.04,th)
        box("Reactor status emitter",x+r*.92*cos(th),y+r*.92*sin(th),1.24,.14,.19,.10,glow,.022,th)
def sidepods(x,y,width,length,sgn):
    box("Outer housing",x,y,.02,width,length,1.1,edge,.23)
    box("Beveled armored shield",x,y,.62,width*.92,length*.91,.34,plate,.13)
    for j in range(5):
        yy=y+(j-2)*length*.17
        box("Seamed tile",x,yy,.89,width*.8,length*.135,.16,steel if j%2 else tint,.042)
        for sign in [-1,1]:bolt(x+sign*width*.34,yy,.99,.06)
    for i in range(3):
        xx=x+(i-1)*width*.21
        cyl("Polished cooling pipe",(xx,y-length*.40,1.02),(xx,y+length*.40,1.02),.09,copper if kind=="forge" else white,16)
    for i in range(6):
        box("Heat exchanger cooling fin",x+sgn*width*.16,y+(i-2.5)*.14,1.3,width*.56,.06,.17,dark,.01)
    box("Glowing deck marker",x,y-length*.39,1.09,width*.6,.115,.08,smallglow,.015)
    cyl("Exhaust throat",(x,y+length*.4,.1),(x,y+length*.56,.1),width*.29,dark,32)
    cyl("Reactor exhaust glow",(x,y+length*.54,.1),(x,y+length*.58,.1),width*.19,glow,32)
# unique silhouettes
if kind=="forge":
    main=[(-2.3,3.75),(2.3,3.75),(3.2,1.8),(2.7,-1.4),(1.25,-4.15),(-1.25,-4.15),(-2.7,-1.4),(-3.2,1.8)]
    prism("Siege carrier central armor",main,-.48,.65,edge,.20)
    prism("Heavy forward prow",[(-2.25,1.8),(2.25,1.8),(1.2,-3.8),(-1.2,-3.8)],.65,1.03,plate,.14)
    for side in [-1,1]:
        pts=[(side*2.15,2.5),(side*5.35,2.8),(side*6,-.45),(side*4.7,-3.2),(side*2.5,-1.8)]
        if side<0:pts=pts[::-1]
        prism("Heavy industrial wing",pts,-.4,.45,steel,.16);sidepods(side*4.55,.25,2.0,4.5,side)
        rotor(side*2.2,1.5,.72)
    rotor(0,-.7,1.32)
elif kind=="cryo":
    pts=[(-1.25,3.9),(1.25,3.9),(1.85,.2),(1.05,-3.6),(0,-4.3),(-1.05,-3.6),(-1.85,.2)]
    prism("Glacier leviathan chassis",pts,-.48,.68,edge,.16);prism("Silver central spear",[(0,3.2),(1.04,.1),(0,-3.7),(-1.04,.1)],.65,1.35,white,.12)
    for side in [-1,1]:
        pts=[(side*1.1,2.6),(side*3.6,3.4),(side*6.15,1.35),(side*5.0,-.6),(side*6.0,-3.6),(side*3.25,-2.15),(side*1.3,-.9)]
        if side<0:pts=pts[::-1]
        prism("Swept glacial wing",pts,-.34,.55,steel,.14);sidepods(side*3.5,.8,1.6,3.55,side)
        faceted("Ice resonator",side*4.75,-1.65,.55,.82,1.28,frost);rotor(side*2.3,-.45,.8)
    rotor(0,.45,.93)
elif kind=="gravity":
    cyl("Floating singularity disk",(0,0,-.5),(0,0,.4),2.65,edge,72)
    cyl("Event horizon interior",(0,0,.4),(0,0,.56),2.12,dark,72)
    rotor(0,0,1.72)
    for i in range(6):
        th=i*pi/3
        x,y=4.0*cos(th),3.0*sin(th)
        pts=[]
        for q in range(7):
            a=th-.38+q*.76/6;pts.append((5.65*cos(a),4.0*sin(a)))
        for q in range(6,-1,-1):
            a=th-.38+q*.76/6;pts.append((3.23*cos(a),2.36*sin(a)))
        prism("Segmented toroidal armor",pts,-.25,.65,plate,.15)
        cyl("Suspension beam",(2.05*cos(th),1.55*sin(th),.38),(x,y,.45),.20,steel,16)
        rotor(x,y,.62)
        for k in range(3):box("Ion conduits",x+(k-1)*.17,y,.95,.09,.82,.18,glow,.018,th+pi/2)
else:
    pts=[(0,4.15),(1.9,2.75),(2.7,.55),(1.85,-2.3),(0,-4.15),(-1.85,-2.3),(-2.7,.55),(-1.9,2.75)]
    prism("Prism colossus central chassis",pts,-.42,.65,steel,.13)
    for side in [-1,1]:
        pts=[(side*1.8,2.3),(side*4.6,3.6),(side*6,1.15),(side*4.7,-.9),(side*5.4,-3.05),(side*2.4,-2.0)]
        if side<0:pts=pts[::-1]
        prism("Geometric crystal armor",pts,-.38,.51,edge,.12)
        for j in range(4):
            x=side*(2.6+j*.71);y=1.75-j*.83
            faceted("Faceted resonance tower",x,y,.55,.58,1.42-j*.13,tint if j%2 else coremat)
            rotor(x,y-.2,.36)
        sidepods(side*3.0,1.8,1.3,1.75,side)
    faceted("Central prism",0,-.55,.85,1.22,1.7,coremat);rotor(0,1.35,.94)
for side in [-1,1]:
    for i in range(6):bolt(side*(1.0+.12*i),2.3-i*.55,1.09,.05)

# Refined surface greebles: stepped armor, layered plates, cold and hot vents,
# narrow metallic conduits and recessed strips. Central core silhouettes preserved.
if kind!="gravity":
    for side in [-1,1]:
        for j in range(5):
            yy=2.75-j*1.22
            xx=side*(.88 if kind=="cryo" else 1.38+(.24 if 0<j<3 else 0))
            if kind=="prism" and j in [1,2]:continue
            box("Individual split armor plate",xx,yy,1.13,.49,.99,.16,plate,.07,side*.08)
            for k in range(4):
                box("Exposed micro radiator",xx,yy+(k-1.5)*.15,1.25,.32,.055,.085,dark,.012,side*.08)
            for sign in [-1,1]:bolt(xx+sign*.17,yy-.36,1.25,.038)
        for k in range(2):
            xx=side*(1.96+k*.14)
            cyl("Twin braided central power rails",(xx,2.38,.94),(xx,-1.32,.94),.062,copper if kind=="forge" else white,16)
            for jj in range(4):box("Rail mount",xx,1.90-jj*.84,1.0,.23,.11,.10,edge,.015)
        for k in range(4):
            xx=side*(3.72+k*.33);yy=-2.12+(k%2)*.48
            if kind=="forge" and k==3:continue
            box("Wing edge armor tab",xx,yy,.80,.30,.44,.18,steel,.04,side*.35)
            box("Wing edge guide lamp",xx,yy-.13,.93,.19,.065,.04,glow,.008,side*.35)
    for k in range(5):
        box("Nose serrated heat sink", (k-2)*.20,-3.04 if kind=="forge" else -3.18,1.12,.115,.63,.18,steel,.024)
else:
    for i in range(6):
        th=i*pi/3
        for j in range(5):
            phi=th+(j-2)*.11
            x,y=4.92*cos(phi),3.56*sin(phi)
            box("Outer segmented hull plate",x,y,.82,.34,.66,.20,tint,.06,phi)
            box("Outer running illumination",x,y,.96,.23,.092,.052,glow,.012,phi+pi/2)
        for j in range(4):
            theta=th+(j-1.5)*.13
            x,y=2.36*cos(theta),2.36*sin(theta)
            box("Inner radial heat sink",x,y,.91,.30,.13,.27,white,.04,theta)
# Camera framed precisely, transparent game sprite.
c=bpy.data.cameras.new("Boss top-down camera");o=bpy.data.objects.new("Boss camera",c);bpy.context.collection.objects.link(o);o.location=(0,0,26);c.type="ORTHO";c.ortho_scale=13.4;scene.camera=o
world=bpy.data.worlds.new("Ambient cosmic fill");world.use_nodes=True;scene.world=world;world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.045,.065,.11,1);world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.38
sun("Hard silver rim",(-10,-6,16),2.6,(.88,.95,1),.06)
area("Cool key",(-7,4,11),(0,0,0),1800,(.36,.62,1),11)
area("Colored planetary reflection",(8,-3,7),(0,0,0),1350,accent,8)
lamp("Local core spill",(0,-.3,2.6),55,accent,1.7)
scene.render.engine="CYCLES";scene.cycles.samples=48;scene.cycles.use_denoising=True;scene.cycles.adaptive_threshold=.045;scene.cycles.max_bounces=5
scene.render.resolution_x=960;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGBA"
scene.view_settings.view_transform="AgX"
try:scene.view_settings.look="AgX - Medium High Contrast"
except:pass
try:
    pref=bpy.context.preferences.addons["cycles"].preferences;pref.compute_device_type="OPTIX";pref.refresh_devices()
    for d in pref.devices:d.use="4070 Ti" in d.name and d.type=="OPTIX"
    if any(d.use for d in pref.devices):scene.cycles.device="GPU"
    else:raise RuntimeError("preferred GPU missing")
except:scene.cycles.device="CPU";scene.render.threads_mode="FIXED";scene.render.threads=6
scene.render.filepath=str(ROOT/(kind+".png"));bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/(kind.title()+"_Boss.blend")));print("BOSS",kind,len(scene.objects),flush=True);bpy.ops.render.render(write_still=True)
