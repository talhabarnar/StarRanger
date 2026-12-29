import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path
W,H=1050,1200
out=Path(__file__).parent/'cinema'
out.mkdir(exist_ok=True)
rng=np.random.default_rng(2915)
def noise(w,h,scale,seed):
    r=np.random.default_rng(seed)
    im=Image.fromarray((r.random((max(3,int(scale*h/w)),scale))*255).astype('uint8'))
    return np.asarray(im.resize((w,h),Image.Resampling.BICUBIC),dtype=np.float32)/255
def fbm(w,h,scale,seed,octaves=6):
    arr=np.zeros((h,w),np.float32); weight=1.; total=0.
    for i in range(octaves):
        arr+=noise(w,h,max(3,int(scale*2**i)),seed+i*107)*weight
        total+=weight; weight*=.54
    return arr/total
def pal(t,colors):
    t=np.clip(t,0,1); idx=t*(len(colors)-1); a=idx.astype(int); b=np.minimum(a+1,len(colors)-1)
    p=np.asarray(colors,np.float32)
    return p[a]+(p[b]-p[a])*(idx-a)[...,None]
def save(rgb,name):
    rgb=np.clip(rgb,0,1)
    im=Image.fromarray((rgb*255+.5).astype('uint8'),'RGB')
    im.save(out/(name+'.webp'),quality=92,method=6)
    print(name, im.size, (out/(name+'.webp')).stat().st_size,flush=True)
def blackhole():
    y,x=np.mgrid[0:H,0:W].astype(np.float32)
    X=(x-W*.50)/(W*.206);Y=(y-H*.30)/(W*.206)
    r=np.hypot(X,Y); a=np.arctan2(Y,X)
    n=fbm(W,H,5,12); fine=fbm(W,H,23,84); detail=fbm(W,H,75,411,5)
    neb=np.exp(-((Y+.40*X-.2)/2.05)**2)*np.clip((n-.34)*2.1,0,1)
    rgb=np.zeros((H,W,3),np.float32)
    rgb[:]=[.010,.008,.018]
    rgb+=neb[...,None]*np.array([.13,.043,.17])
    rgb+=np.clip((fine-.46)*1.65,0,1)[...,None]*np.array([.045,.05,.095])
    # turbulent accretion disk: thin, inclined, asymmetric and optically textured
    ang=-.17; u=X*np.cos(ang)+Y*np.sin(ang); v=-X*np.sin(ang)+Y*np.cos(ang)
    rho=np.hypot(u,v/.255); phi=np.arctan2(v/.255,u)
    turbulence=(fine-.5)*1.13+(detail-.5)*.45
    inner=1.03; outer=3.30
    fade=(1-np.exp(-np.maximum(rho-inner,0)*7))*np.exp(-np.maximum(rho-1.25,0)*.85)*np.clip((outer-rho)/.48,0,1)
    ridges=.5+.5*np.sin(19*rho+4*phi+6*turbulence)
    fibres=.5+.5*np.sin(44*rho+7*phi+11*turbulence)
    knots=np.clip((fine-.24)*1.45,0,1)
    beam=.52+.61*(.5+.5*np.cos(phi+.7))**1.4
    energy=fade*beam*(.23+.48*ridges**2+.25*fibres**3+.32*knots)
    edge=np.exp(-((rho-1.075)/.105)**2)*beam*.65
    # secondary gravitationally-lensed rings: thick turbulent arc above and narrow arc below
    rr=r+(.027*np.sin(a*3)+.015*np.sin(a*7))*np.clip(1.5-r,0,1)
    thickness=.095+.11*np.maximum(0,-np.sin(a))
    lens=np.exp(-((rr-(1.10+.058*np.sin(a)))/thickness)**2)
    fil=.32+.42*(.5+.5*np.sin((rr-1.0)*91+5*turbulence))**2+.28*knots
    upper=np.clip(-np.sin(a),0,1)
    lower=np.clip(np.sin(a),0,1)
    lensenergy=lens*fil*(.32+.75*upper+.15*lower)*(.7+.33*np.cos(a+.75))
    halo=np.exp(-((r-1.1)/.28)**2)*(.12+.13*knots)*(.5+.5*upper)
    photon=np.exp(-((r-1.035)/.013)**2)*(.32+.5*upper)
    # shadow blocks back-facing disk. Front disk covers lower face of silhouette.
    shadow=r<1.015
    rgb[shadow]=[.0015,.0015,.003]
    front=np.clip((v+.045)/.10,0,1)
    outside=np.clip((r-1.008)/.018,0,1)
    mask=np.maximum(front,outside)
    E=(energy+edge)*mask+(lensenergy+halo+photon)*outside
    hot=pal(np.clip(E*1.02,0,1),[[.00,.00,.00],[.29,.047,.012],[.59,.14,.023],[.95,.36,.07],[1,.67,.26],[1,.93,.72]])
    rgb+=hot
    bloom=Image.fromarray(np.uint8(np.clip(E,0,1)*255),'L').filter(ImageFilter.GaussianBlur(20))
    glow=np.asarray(bloom,dtype=np.float32)/255
    rgb+=glow[...,None]*[.22,.088,.025]
    # fine subtle scattered stars; never inside the black hole
    for _ in range(420):
        sx=int(rng.integers(W)); sy=int(rng.integers(H))
        if r[sy,sx]<1.12:continue
        strength=float(rng.uniform(.09,.45))**1.24
        rgb[sy,sx]+=strength
    vign=np.clip(1-.25*(((x-W/2)/(W/2))**2+((y-H*.48)/(H*.6))**2),.60,1)
    rgb*=vign[...,None]
    rgb+=(rng.random((H,W,1),dtype=np.float32)-.5)*.006
    save(rgb,'blackhole')
def terrain(kind):
    # perspective heightfield rendered via vectorized depth-plane ray intersection.
    w,h=900,1028
    Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    U=(X-w/2)/w; V=(Y-h*.37)/w
    N=1024
    xx,zz=np.meshgrid(np.linspace(-18,18,N,dtype=np.float32),np.linspace(0,44,N,dtype=np.float32))
    n=fbm(N,N,8,45 if kind=='lava' else 579)
    ridge=1-np.abs(n*2-1)
    fine=fbm(N,N,42,67)
    ridge2=np.clip((ridge-.38)*1.3,0,1)**2
    channel=2.1*np.sin(zz*.24+.6)+.65*np.sin(zz*.73)
    bank=np.abs(xx-channel)
    valley=(1-np.exp(-bank**2/(2.2**2)))
    if kind=='lava':
        height=(.08+ridge2*3.9+fine*1.05)*valley + .12*(n-.5)
        height+=3.9*np.exp(-((xx-7.8)**2/23+(zz-25)**2/58))*np.clip((n-.25)*2,0,1)
    else:
        height=(.10+ridge2*5.8+fine*1.8)*valley
        height+=3.2*np.exp(-((xx+9)**2/30+(zz-20)**2/33))
    gz,gx=np.gradient(height,44/(N-1),36/(N-1))
    norm=np.sqrt(1+gx*gx+gz*gz)
    sun=np.clip((.75+gx*.45-gz*.55)/norm,0,1)
    rock=pal(np.clip((n*.63+fine*.37-.22)*1.6,0,1),[[.05,.045,.055],[.105,.10,.12],[.22,.21,.24],[.35,.32,.31]]) if kind=='lava' else pal(np.clip(n*.68+fine*.32,0,1),[[.055,.08,.095],[.13,.17,.19],[.22,.27,.30],[.30,.34,.36]])
    rock*= (.38+.62*sun)[...,None]
    if kind=='lava':
        heat=np.exp(-((bank/(.30+.34*fine))**2))*np.clip(.60+.7*fine,.0,1.)
        cracks=np.exp(-((fine-.50)/.015)**2)*np.exp(-bank/3)*.55
        hot=pal(np.clip(heat+cracks,0,1),[[0,0,0],[.16,.018,.004],[.45,.05,.008],[.9,.16,.01],[1,.48,.035],[1,.86,.34]])
        rock+=hot
    skyN=fbm(w,h,5,224); skyF=fbm(w,h,17,553)
    clouds=np.clip((skyN*.7+skyF*.3-.29)*1.8,0,1)
    v=Y/h
    if kind=='lava':
        sky=pal(np.clip(v*1.4+clouds*.45,0,1),[[.04,.025,.045],[.12,.045,.06],[.32,.13,.11],[.52,.28,.16]])
        plume=np.exp(-((U-.23+.16*np.sin(v*4))/(.035+.12*(1-v)))**2)*np.clip((.46-v)*5,0,1)*clouds
        sky=sky*(1-plume[...,None]*.78)+plume[...,None]*.025
        fogcol=np.array([.33,.16,.12])
    else:
        sky=pal(np.clip(clouds*.48+v*.52,0,1),[[.075,.12,.16],[.18,.25,.29],[.37,.44,.46],[.53,.60,.61]])
        fogcol=np.array([.38,.46,.48])
    rgb=sky.copy(); done=np.zeros((h,w),bool)
    cam=3.65 if kind=='lava' else 4.15
    def sample(arr,x,z):
        x=np.clip((x+18)/36*(N-1),0,N-1.001); z=np.clip(z/44*(N-1),0,N-1.001)
        ix=x.astype(int); iz=np.asarray(z).astype(int); fx=x-ix; fz=z-iz
        if arr.ndim==3:fx=fx[...,None];fz=fz[...,None]
        return (arr[iz,ix]*(1-fx)+arr[iz,ix+1]*fx)*(1-fz)+(arr[iz+1,ix]*(1-fx)+arr[iz+1,ix+1]*fx)*fz
    last_d=.6; last_gap=cam-V*last_d*1.10-sample(height,U*last_d*1.18,last_d)
    for d in np.geomspace(.65,44,270):
        gap=cam-V*d*1.10-sample(height,U*d*1.18,d)
        hit=(~done)&(gap<0)
        if hit.any():
            old=np.maximum(last_gap[hit],0); after=-gap[hit]; depth=last_d+(d-last_d)*old/np.maximum(old+after,1e-5)
            xhit=U[hit]*depth*1.18
            color=sample(rock,xhit,depth); dist=1-np.exp(-depth/(15.5 if kind=='lava' else 7.9))
            rgb[hit]=color*(1-dist[:,None])+fogcol*dist[:,None]
            done|=hit
        last_d=d;last_gap=gap
    # layered low-contrast fog with depth and soft motion-ready wisps
    mist=fbm(w,h,8,94); mist2=fbm(w,h,19,156)
    a=np.clip((mist-.30)*1.20,0,1)*(.25+.45*(.5+.5*np.sin(v*24+mist2*5)))
    if kind=='lava':
        a*=.23
    else:
        a=np.clip(.15+a*.85+mist2*.18,0,.73)
    rgb=rgb*(1-a[...,None])+fogcol*a[...,None]
    vig=np.clip(1-.24*(U*2)**2-.13*((v-.5)*2)**2,.6,1)
    rgb*=vig[...,None]*.91
    rgb+=(np.random.default_rng(238).random((h,w,1),dtype=np.float32)-.5)*.009
    # native vertical composition, use full bleed render
    save(rgb,kind)
blackhole()
terrain('lava')
terrain('fog')
