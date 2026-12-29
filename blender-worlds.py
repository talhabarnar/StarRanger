# Original StarRanger production backgrounds: editable Blender 5.3 scenes.
import bpy, math, random, sys, time, os
import numpy as np
from mathutils import Vector, noise as geo_noise
from pathlib import Path
from math import sin,cos,pi
OUT=Path(os.environ.get('STARRANGER_SCENE_OUTPUT',str(Path(__file__).parent/'blender-renders')))
OUT.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
kind=args[0] if args else 'lava'
preview='preview' in args
rng=random.Random(31231 if kind=='lava' else 31777)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def default_mat(name,color,rough=.5,metal=0.):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;p=nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    return m,p
def ramp(nodes,links,socket,stops):
    n=nodes.new('ShaderNodeValToRGB');n.color_ramp.interpolation='EASE'
    e=n.color_ramp.elements;e[0].position=stops[0][0];e[0].color=stops[0][1];e[1].position=stops[-1][0];e[1].color=stops[-1][1]
    for pos,col in stops[1:-1]:
        el=e.new(pos);el.color=col
    links.new(socket,n.inputs['Fac']);return n.outputs['Color']
def noise(nodes,links,coords,scale,detail=5,rough=.65):
    n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=rough
    links.new(coords,n.inputs['Vector']);return n
def terrain_material(k):
    m,p=default_mat('Basalt | fractured volcanic stone' if k=='lava' else 'Glacier | blue ice, snow and fracture',(.16,.18,.20),.72 if k=='lava' else .30)
    nt=m.node_tree;n=nt.nodes;l=nt.links
    tex=n.new('ShaderNodeTexCoord').outputs['Object']
    a=noise(n,l,tex,.33,6,.68);b=noise(n,l,tex,4.2,5,.71);c=noise(n,l,tex,22,3,.69)
    if k=='lava':
        stops=[(.13,(.007,.008,.013,1)),(.38,(.028,.024,.029,1)),(.56,(.105,.071,.059,1)),(.76,(.24,.17,.13,1)),(.94,(.36,.25,.19,1))]
    else:
        stops=[(.12,(.016,.064,.10,1)),(.33,(.035,.15,.23,1)),(.43,(.105,.32,.45,1)),(.55,(.49,.69,.79,1)),(.69,(.85,.92,.97,1)),(.94,(.9,.96,1,1))]
    cr=ramp(n,l,a.outputs['Fac'],stops)
    mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.43;l.new(cr,mix.inputs[1]);l.new(b.outputs['Color'],mix.inputs[2]);l.new(mix.outputs[0],p.inputs['Base Color'])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.66 if k=='lava' else .40;bump.inputs['Distance'].default_value=.34;l.new(b.outputs['Fac'],bump.inputs['Height'])
    bump2=n.new('ShaderNodeBump');bump2.inputs['Strength'].default_value=.39;bump2.inputs['Distance'].default_value=.082;l.new(c.outputs['Fac'],bump2.inputs['Height']);l.new(bump.outputs['Normal'],bump2.inputs['Normal']);l.new(bump2.outputs['Normal'],p.inputs['Normal'])
    if k=='ice':
        p.inputs['IOR'].default_value=1.33;p.inputs['Coat Weight'].default_value=.48;p.inputs['Coat Roughness'].default_value=.15
        p.inputs['Subsurface Weight'].default_value=.07
    return m
def lava_material():
    m,p=default_mat('Lava | incandescent moving crust',(.22,.018,.004),.44)
    n=m.node_tree.nodes;l=m.node_tree.links;t=n.new('ShaderNodeTexCoord').outputs['Object'];a=noise(n,l,t,1.15,5,.72);b=noise(n,l,t,4.5,4,.72)
    warp=n.new('ShaderNodeVectorMath');warp.operation='SCALE';l.new(b.outputs['Color'],warp.inputs[0]);warp.inputs['Scale'].default_value=1.25
    add=n.new('ShaderNodeVectorMath');add.operation='ADD';l.new(t,add.inputs[0]);l.new(warp.outputs[0],add.inputs[1])
    v=n.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=1.4;l.new(add.outputs[0],v.inputs['Vector'])
    line=n.new('ShaderNodeMapRange');line.inputs['From Min'].default_value=0;line.inputs['From Max'].default_value=.063;line.inputs['To Min'].default_value=1;line.inputs['To Max'].default_value=.03;l.new(v.outputs['Distance'],line.inputs['Value'])
    mixed=n.new('ShaderNodeMath');mixed.operation='MULTIPLY_ADD';l.new(a.outputs['Fac'],mixed.inputs[0]);mixed.inputs[1].default_value=.35;l.new(line.outputs[0],mixed.inputs[2])
    e=ramp(n,l,mixed.outputs[0],[(0,(.002,.001,.001,1)),(.22,(.02,.003,.001,1)),(.38,(.17,.013,.001,1)),(.55,(.72,.055,.001,1)),(.81,(1,.35,.025,1)),(1,(1,.77,.22,1))])
    l.new(e,p.inputs['Base Color']);l.new(e,p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=1.6
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.25;bump.inputs['Distance'].default_value=.16;l.new(b.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m
def ice_lake():
    m,p=default_mat('Frozen river | glazed dark sapphire',(.028,.16,.27),.18,.27);p.inputs['Coat Weight'].default_value=.7;p.inputs['Coat Roughness'].default_value=.13
    n=m.node_tree.nodes;l=m.node_tree.links;t=n.new('ShaderNodeTexCoord').outputs['Object'];a=noise(n,l,t,2.4,6,.7);warp=n.new('ShaderNodeVectorMath');warp.operation='SCALE';l.new(a.outputs['Color'],warp.inputs[0]);warp.inputs['Scale'].default_value=1.1;add=n.new('ShaderNodeVectorMath');add.operation='ADD';l.new(t,add.inputs[0]);l.new(warp.outputs[0],add.inputs[1]);v=n.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=.82;l.new(add.outputs[0],v.inputs['Vector'])
    cr=ramp(n,l,v.outputs['Distance'],[(0,(.26,.50,.59,1)),(.012,(.07,.19,.28,1)),(.06,(.024,.10,.18,1)),(1,(.018,.061,.092,1))]);l.new(cr,p.inputs['Base Color'])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.41;bump.inputs['Distance'].default_value=.05;l.new(a.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal']);return m
def mesh_obj(name,verts,faces,mat,sm=True):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    if sm:
        for poly in me.polygons:poly.use_smooth=True
    return o
def hsh(ix,iy,seed):
    k=np.sin(ix*127.1+iy*311.7+seed*13.67)*43758.5453
    return k-np.floor(k)
def n2(x,y,s):
    a=np.floor(x);b=np.floor(y);u=x-a;v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (hsh(a,b,s)*(1-u)+hsh(a+1,b,s)*u)*(1-v)+(hsh(a,b+1,s)*(1-u)+hsh(a+1,b+1,s)*u)*v
def fbm(x,y,s,octaves=6):
    n=0;w=.54
    for i in range(octaves):
        n+=w*n2(x,y,s+17*i)
        old=x;x=1.66*x-1.12*y;y=1.12*old+1.66*y;w*=.5
    return n
def channel(y,k):
    return (2.6*np.sin(y*.143+.68)+1.30*np.sin(y*.43)) if k=='lava' else (1.7*np.sin(y*.12+1.1)+.8*np.sin(y*.27))
def landscape(k,mat):
    # Large fully modeled, textured canyon with broad foreground and jagged rock walls.
    nx,ny=351,451
    xx,yy=np.meshgrid(np.linspace(-39,39,nx),np.linspace(-13,88,ny))
    seed=57 if k=='lava' else 179
    coarse=fbm(xx*.10,yy*.088,seed);mid=fbm(xx*.32,yy*.27,seed+89);fine=fbm(xx*1.26,yy*1.16,seed+223,4)
    rid=1-np.abs(2*coarse-1);dist=np.abs(xx-channel(yy,k))
    width=2.2 if k=='lava' else 3.1
    valley=1-np.exp(-np.maximum(0,dist-width)**2/15)
    # Deep river channel with pronounced erosion and escarpments
    bank=np.clip((dist-width)/1.7,0,1)
    h=-.61+bank*.85+(1.75+5.4*rid**3+2.1*mid+1.3*fine)*valley
    if k=='lava':
        h+=4.4*np.exp(-((xx-11.8)**2/42+(yy-45)**2/105))*(.55+coarse)
        h+=2.4*np.exp(-((xx+10.8)**2/28+(yy-21)**2/68))*(.55+mid)
    else:
        h+=3.7*np.exp(-((xx+10)**2/34+(yy-40)**2/83))*(.65+mid)
        h+=3.2*np.exp(-((xx-9.1)**2/34+(yy-20)**2/62))*(.65+coarse)
        h+=1.9*valley*rid**2
    h+=.23*np.sin(xx*2.3+yy*.93)*valley*mid
    erosion=fbm(xx*.85+mid*3,yy*.62,seed+552,5)
    strata=np.sin((h*.73+xx*.085+yy*.043+erosion*.42)*10.)
    h+=valley*(.48*(erosion-.49)+.17*strata*(.3+mid)+.13*fine)
    verts=np.stack([xx,yy,h],axis=-1).reshape(-1,3).tolist()
    faces=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    mesh_obj('Canyon geological relief | high-poly',verts,faces,mat,True)
    return xx,yy,h
def river(k,mat):
    n=301;width=3.35 if k=='lava' else 4.55;verts=[]
    for j in range(n):
        y=-13+j*101/(n-1);c=float(channel(y,k));w=width*(.85+.13*sin(y*.2))
        for i in range(13):
            x=c+(i/12*2-1)*w;z=.10+(.019*sin(x*2+y*1.2) if k=='lava' else .01*sin(x+y))
            verts.append((x,y,z))
    faces=[(j*13+i,j*13+i+1,(j+1)*13+i+1,(j+1)*13+i) for j in range(n-1) for i in range(12)]
    mesh_obj('Molten river' if k=='lava' else 'Frozen ravine river',verts,faces,mat)
def rock(name,loc,scale,mat,k):
    # Individually faceted/sculpted boulders; no stock geometry or downloaded assets.
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3 if k=='lava' else 2,location=loc)
    o=bpy.context.object;o.name=name
    for v in o.data.vertices:
        p=v.co;f=.91+.21*geo_noise.noise_vector(Vector((p.x*3.2+loc[0],p.y*3.2+loc[1],p.z*3.2)))[0];v.co=(p.x*f,p.y*f,p.z*f)
    o.scale=scale;o.rotation_euler=(rng.uniform(-.5,.5),rng.uniform(-.5,.5),rng.uniform(-pi,pi));o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=(k=='lava')
    return o
def deco(k,mat,xx,yy,h):
    for i in range(142):
        y=rng.uniform(-5,65);side=rng.choice([-1,1]);x=float(channel(y,k))+side*rng.uniform(3.4,14)
        col=int(np.argmin(np.abs(xx[0]-x)));row=int(np.argmin(np.abs(yy[:,0]-y)));z=float(h[row,col])
        if k=='lava':
            sz=rng.uniform(.17,.85)*(1.2 if y<9 else .85)
            scale=(sz*rng.uniform(.9,1.6),sz*rng.uniform(.65,1.4),sz*rng.uniform(.9,2.7))
        else:
            sz=rng.uniform(.18,1.16)*(1.12 if y<9 else .90)
            scale=(sz*rng.uniform(.7,1.25),sz*rng.uniform(.65,1.35),sz*rng.uniform(1.6,3.8))
        rock(('Basalt spire ' if k=='lava' else 'Fractured ice spire ')+str(i),(x,y,z-.08),scale,mat,k)
def area(name,loc,point,energy,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,rotation,energy,color,angle):
    d=bpy.data.lights.new(name,'SUN');d.energy=energy;d.color=color;d.angle=angle
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.rotation_euler=rotation
def volume(name,location,scale,k,density,cloud=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;ns=m.node_tree.nodes;links=m.node_tree.links;ns.clear()
    out=ns.new('ShaderNodeOutputMaterial');p=ns.new('ShaderNodeVolumePrincipled')
    p.inputs['Color'].default_value=(.49,.31,.21,1) if k=='lava' else (.63,.73,.88,1)
    p.inputs['Anisotropy'].default_value=.44
    if cloud:
        tex=ns.new('ShaderNodeTexCoord');a=noise(ns,links,tex.outputs['Generated'],4.6,5,.7)
        sub=ns.new('ShaderNodeVectorMath');sub.operation='SUBTRACT';links.new(tex.outputs['Generated'],sub.inputs[0]);sub.inputs[1].default_value=(.5,.5,.5)
        length=ns.new('ShaderNodeVectorMath');length.operation='LENGTH';links.new(sub.outputs[0],length.inputs[0]);mask=ns.new('ShaderNodeMapRange');mask.clamp=True;mask.inputs['From Min'].default_value=.19;mask.inputs['From Max'].default_value=.50;mask.inputs['To Min'].default_value=1;mask.inputs['To Max'].default_value=0;links.new(length.outputs['Value'],mask.inputs['Value'])
        combine=ns.new('ShaderNodeMath');combine.operation='MULTIPLY';links.new(a.outputs['Fac'],combine.inputs[0]);links.new(mask.outputs[0],combine.inputs[1]);mult=ns.new('ShaderNodeMath');mult.operation='MULTIPLY';links.new(combine.outputs[0],mult.inputs[0]);mult.inputs[1].default_value=density;links.new(mult.outputs[0],p.inputs['Density'])
    else:p.inputs['Density'].default_value=density
    links.new(p.outputs[0],out.inputs['Volume']);bpy.ops.mesh.primitive_cube_add(size=2,location=location);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m)
def sky(k):
    w=bpy.data.worlds.new('Cinematic atmospheric sky');bpy.context.scene.world=w;w.use_nodes=True
    n=w.node_tree.nodes;l=w.node_tree.links;bg=n.get('Background');t=n.new('ShaderNodeTexCoord').outputs['Generated']
    t=n.new('ShaderNodeTexCoord').outputs['Normal'];a=noise(n,l,t,3.9,5,.66);b=noise(n,l,t,11,4,.64)
    if k=='lava':stops=[(.12,(.008,.005,.013,1)),(.38,(.04,.014,.014,1)),(.56,(.20,.054,.027,1)),(.75,(.58,.24,.095,1)),(.92,(.88,.39,.18,1))]
    else:stops=[(.13,(.006,.020,.055,1)),(.36,(.025,.076,.17,1)),(.52,(.065,.20,.35,1)),(.70,(.21,.40,.55,1)),(.92,(.46,.65,.76,1))]
    l.new(ramp(n,l,a.outputs['Fac'],stops),bg.inputs['Color']);bg.inputs['Strength'].default_value=.24 if k=='lava' else .19
def moon(k):
    # Distant planetary disc; hand-built surface noise and directional light.
    mat,p=default_mat('Distant moon | mottled mineral surface',(.27,.38,.48),.8)
    n=mat.node_tree.nodes;l=mat.node_tree.links;t=n.new('ShaderNodeTexCoord').outputs['Generated'];a=noise(n,l,t,6.0,6,.75)
    col=ramp(n,l,a.outputs['Fac'],[(.13,(.03,.05,.07,1)),(.48,(.26,.36,.45,1)),(.85,(.74,.83,.87,1))]);l.new(col,p.inputs['Base Color'])
    p.inputs['Emission Color'].default_value=(.07,.11,.18,1);p.inputs['Emission Strength'].default_value=.26
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=5.8,location=(-11,72,24));o=bpy.context.object;o.name='Distant ice moon';o.data.materials.append(mat)
    for q in o.data.polygons:q.use_smooth=True
def aurora():
    m=bpy.data.materials.new('Aurora | soft luminous curtains');m.use_nodes=True;ns=m.node_tree.nodes;l=m.node_tree.links;ns.clear()
    out=ns.new('ShaderNodeOutputMaterial');tr=ns.new('ShaderNodeBsdfTransparent');em=ns.new('ShaderNodeEmission');em.inputs['Color'].default_value=(.045,.65,.35,1);em.inputs['Strength'].default_value=2.15
    tex=ns.new('ShaderNodeTexCoord');sep=ns.new('ShaderNodeSeparateXYZ');l.new(tex.outputs['UV'],sep.inputs[0])
    piM=ns.new('ShaderNodeMath');piM.operation='MULTIPLY';piM.inputs[1].default_value=pi;l.new(sep.outputs['Y'],piM.inputs[0])
    fade=ns.new('ShaderNodeMath');fade.operation='SINE';l.new(piM.outputs[0],fade.inputs[0])
    power=ns.new('ShaderNodeMath');power.operation='POWER';power.inputs[1].default_value=1.8;l.new(fade.outputs[0],power.inputs[0])
    stretch=ns.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY';stretch.inputs[1].default_value=(23,1.4,1);l.new(tex.outputs['UV'],stretch.inputs[0]);grain=noise(ns,l,stretch.outputs[0],2.6,3,.52)
    mult=ns.new('ShaderNodeMath');mult.operation='MULTIPLY';l.new(grain.outputs['Fac'],mult.inputs[0]);l.new(power.outputs[0],mult.inputs[1])
    opacity=ns.new('ShaderNodeMath');opacity.operation='MULTIPLY';opacity.inputs[1].default_value=.53;l.new(mult.outputs[0],opacity.inputs[0])
    mix=ns.new('ShaderNodeMixShader');edge=ns.new('ShaderNodeMath');edge.operation='MULTIPLY';edge.inputs[1].default_value=pi;l.new(sep.outputs['X'],edge.inputs[0]);fadeX=ns.new('ShaderNodeMath');fadeX.operation='SINE';l.new(edge.outputs[0],fadeX.inputs[0]);mask=ns.new('ShaderNodeMath');mask.operation='MULTIPLY';l.new(fadeX.outputs[0],mask.inputs[0]);l.new(opacity.outputs[0],mask.inputs[1]);l.new(mask.outputs[0],mix.inputs[0]);l.new(tr.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs['Surface'])
    for k in range(2):
        verts=[];n=161;rows=9
        for i in range(n):
            x=-32+i*64/(n-1);y=61+k*7+2.2*sin(x*.13+k);bottom=22.7+k*2.1+2.1*sin(x*.16+k)
            for j in range(rows):verts.append((x,y+(.18*j),bottom+j*1.04*(.8+.2*sin(x*.8+k))))
        faces=[(i*rows+j,(i+1)*rows+j,(i+1)*rows+j+1,i*rows+j+1) for i in range(n-1) for j in range(rows-1)]
        o=mesh_obj('Aurora translucent curtain '+str(k),verts,faces,m,True)
        uv=o.data.uv_layers.new(name='Aurora film coordinates')
        for p in o.data.polygons:
            for li in p.loop_indices:
                vi=o.data.loops[li].vertex_index;uv.data[li].uv=(vi//rows/(n-1),vi%rows/(rows-1))
def volcano(mat):
    verts=[];faces=[];N=128;M=27
    for j in range(M):
        r=j/(M-1)*13.0
        for i in range(N):
            a=i/N*2*pi;x=14+r*cos(a);y=65+r*sin(a)
            h=6.4+15.6*math.exp(-(r/7.6)**1.30)-7.4*math.exp(-(r/2.0)**2)
            h+=1.22*sin(7*a+r*.66)*min(1,r/2)+.57*sin(15*a+r*.8)*min(1,r/4)
            verts.append((x,y,h))
    for j in range(M-1):
        for i in range(N):faces.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i))
    mesh_obj('Distant stratovolcano with volcanic crater',verts,faces,mat,True)
def camera(k):
    bpy.ops.object.camera_add(location=(0.1,-10.0,11.4 if k=='lava' else 10.75));c=bpy.context.object;c.name='Vertical cinematography camera';c.rotation_euler=(Vector((.25,33,5.8 if k=='lava' else 6.2))-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=33;c.data.clip_end=160;bpy.context.scene.camera=c
def setup(k):
    reset();scene=bpy.context.scene
    mat=terrain_material(k);xx,yy,h=landscape(k,mat);river(k,lava_material() if k=='lava' else ice_lake());deco(k,mat,xx,yy,h)
    sky(k);camera(k)
    if k=='lava':volcano(mat)
    if k=='lava':
        sun('Warm volcanic dusk',(.62,-.78,-.55),1.80,(1,.61,.32),.11)
        area('Hot molten river bounce',(1,5,4),(0,15,0),850,(1,.31,.085),11)
        area('Cold sky fill',(-12,13,15),(1,14,2),2650,(.44,.59,1),18)
        area('Distant crater rim',(10,57,16),(14,65,16),2800,(1,.23,.055),9)
        volume('Volcanic atmospheric particles',(0,29,8),(45,50,18),k,.0055)
        volume('Distant drifting ash bank',(12,53,13),(18,20,11),k,.024,True)
        for j in range(5):
            volume('Volcano layered plume '+str(j),(14+j*1.8,65+j*1.2,20.0+j*3.0),(3.3+j*1.75,3.2+j*1.2,4.6+j*.82),k,.20-j*.022,True)
    else:
        sun('Grazing polar twilight',(.78,-.68,.24),2.45,(.86,.93,1),.09)
        area('Blue glacier key',(-14,2,19),(5,14,4),2600,(.51,.74,1),17)
        area('Emerald aurora reflected light',(0,31,19),(3,16,2),1400,(.34,1,.65),22)
        area('White moon rim',(13,40,26),(-4,14,3),2400,(.72,.88,1),22)
        volume('Cold atmospheric perspective',(0,29,9),(45,50,18),k,.0055)
        volume('High drifting mist',(-15,43,12),(23,25,8),k,.023,True)
        volume('Low mist over the ice river',(0,19,1.1),(9,27,2.0),k,.052,True)
        moon(k);aurora()
    scene.render.engine='CYCLES';scene.cycles.samples=24 if preview else 96;scene.cycles.use_denoising=True;scene.cycles.adaptive_threshold=.06
    scene.cycles.max_bounces=5;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=2;scene.cycles.volume_bounces=1
    scene.render.resolution_x=1440;scene.render.resolution_y=1640;scene.render.resolution_percentage=50 if preview else 100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.filepath=str(OUT/(k+('_preview' if preview else '')+'.png'))
    scene.view_settings.view_transform='AgX'
    try:scene.view_settings.look='AgX - Medium High Contrast'
    except: pass
    try:
        tree=bpy.data.node_groups.new('Film optics | highlight bloom','CompositorNodeTree');scene.compositing_node_group=tree
        tree.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
        n=tree.nodes;l=tree.links;src=n.new('CompositorNodeRLayers');g=n.new('CompositorNodeGlare');g.inputs['Type'].default_value='Fog Glow'
        g.inputs['Threshold'].default_value=1.0;g.inputs['Strength'].default_value=.38 if k=='lava' else .20;g.inputs['Size'].default_value=.55
        out=n.new('NodeGroupOutput');l.new(src.outputs['Image'],g.inputs['Image']);l.new(g.outputs['Image'],out.inputs['Image'])
    except Exception as e:print('Compositor optional fallback',e,flush=True)
    # Only use the existing RTX 4070 Ti, leaving any other adapter and CPU workloads untouched.
    try:
        pref=bpy.context.preferences.addons['cycles'].preferences;pref.compute_device_type='OPTIX';pref.refresh_devices();chosen=[]
        for d in pref.devices:
            d.use=('4070 Ti' in d.name and d.type=='OPTIX')
            if d.use:chosen.append(d.name)
        if chosen:scene.cycles.device='GPU';print('CYCLES GPU '+str(chosen),flush=True)
        else:scene.cycles.device='CPU';scene.render.threads_mode='FIXED';scene.render.threads=6;print('CYCLES CPU 6 threads',flush=True)
    except Exception as e:
        scene.cycles.device='CPU';scene.render.threads_mode='FIXED';scene.render.threads=6;print('GPU unavailable '+str(e),flush=True)
    if not preview:bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(k.title()+'_Cinematic.blend')))
    print('SCENE_READY',k,flush=True);bpy.ops.render.render(write_still=True);print('RENDER_COMPLETE',scene.render.filepath,flush=True)
setup(kind)
