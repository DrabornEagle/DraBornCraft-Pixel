#!/usr/bin/env python3
"""DraBornCraft-Pixel doku üreticisi.

Tüm blok dokularını sıfırdan, kodla çizer. Aynı tarif iki çözünürlükte çalışır:
  base  32 px/blok  -> 512x512 atlas
  hd2k  128 px/blok -> 2048x2048 atlas ("2K doku paketi")
Her paket iki görselden oluşur: albedo.png (renk + kesme) ve material.png
(R,G = normal, B = pürüzlülük 0-127 / parlama 128-255).
Kullanım: python3 tools/textures.py
"""
import json, os, sys, zlib
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GRID = 16
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0 - 0.47

def hx(s):
    return np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],float)/255
def seed(name): return zlib.crc32(name.encode())
def smooth(t): return t*t*(3-2*t)
def clamp(x,a=0,b=1): return np.minimum(np.maximum(x,a),b)
def ss(a,b,x): return smooth(clamp((x-a)/(b-a)))

class T:
    """Tek bir dokunun çizim tuvali."""
    def __init__(s,name,S):
        s.name=name; s.S=S; s.sd=seed(name)
        c=(np.arange(S)+.5)/S
        s.y,s.x=np.meshgrid(c,c,indexing='ij')
        s.rgb=np.zeros((S,S,3)); s.a=np.ones((S,S)); s.h=np.zeros((S,S)); s.e=np.zeros((S,S)); s.r=np.full((S,S),.85)
        s.ns=1.0
    def noise(s,f,k=0,oct=1,x=None,y=None,fx=None):
        x=s.x if x is None else x; y=s.y if y is None else y
        out=0;amp=1;tot=0
        for o in range(oct):
            fy=int(f*2**o); fxx=int((fx or f)*2**o)
            g=np.random.default_rng((s.sd+k*977+o*131)%2**32).random((fy,fxx))
            u=x*fxx;v=y*fy
            i=np.floor(u).astype(int);j=np.floor(v).astype(int)
            fu=smooth(u-i);fv=smooth(v-j)
            a=g[j%fy,i%fxx];b=g[j%fy,(i+1)%fxx];c=g[(j+1)%fy,i%fxx];d=g[(j+1)%fy,(i+1)%fxx]
            out=out+amp*((a*(1-fu)+b*fu)*(1-fv)+(c*(1-fu)+d*fu)*fv); tot+=amp; amp*=.5
        return out/tot
    def grain(s,k=0,n=32):
        g=np.random.default_rng((s.sd+k*31+7)%2**32).random((n,n))
        return g[(s.y*n).astype(int)%n,(s.x*n).astype(int)%n]
    def cells(s,n,k=0,jit=.9,sx=1,sy=1):
        r=np.random.default_rng((s.sd+k*577)%2**32)
        nx=max(1,round(n*sx)); ny=max(1,round(n*sy))
        P=[];I=[]
        for j in range(ny):
            for i in range(nx):
                p=((i+.5+(r.random()-.5)*jit)/nx,(j+.5+(r.random()-.5)*jit)/ny); v=r.random()
                for ox in(-1,0,1):
                    for oy in(-1,0,1): P.append((p[0]+ox,p[1]+oy)); I.append(v)
        P=np.array(P);I=np.array(I)
        d=np.hypot((s.x[...,None]-P[:,0])*nx,(s.y[...,None]-P[:,1])*ny)
        o=np.argpartition(d,1,axis=-1)[...,:2]
        dd=np.take_along_axis(d,o,-1); q=np.argsort(dd,-1)
        dd=np.take_along_axis(dd,q,-1); o=np.take_along_axis(o,q,-1)
        return dd[...,0],dd[...,1],I[o[...,0]]
    def ramp(s,v,pal,dither=.55):
        p=hx(pal) if isinstance(pal,str) else pal
        if s.S>64:   # HD: ara tonlar
            t=np.linspace(0,len(p)-1,len(p)*3-2); i=np.floor(t).astype(int).clip(0,len(p)-2); f=(t-i)[:,None]; p=p[i]*(1-f)+p[i+1]*f
        n=len(p)
        b=np.tile(BAYER,(s.S//4,s.S//4))
        i=np.clip(np.floor(clamp(v)*n+b*dither),0,n-1).astype(int)
        return p[i]
    def put(s,rgb,m=None):
        if m is None: s.rgb=rgb
        else: s.rgb=np.where(m[...,None],rgb,s.rgb)
        return s
    def lit(s,k=1.0):
        """yükseklikten gelen, sol üst ışıklı gölge"""
        gx=np.roll(s.h,-1,1)-np.roll(s.h,1,1); gy=np.roll(s.h,-1,0)-np.roll(s.h,1,0)
        return clamp(.5-(gx+gy)*k*s.S/64*1.1)-.5
    def out(s):
        g=s.S/32*s.ns*.9
        gx=(np.roll(s.h,-1,1)-np.roll(s.h,1,1))*g*2; gy=(np.roll(s.h,-1,0)-np.roll(s.h,1,0))*g*2
        l=np.sqrt(gx*gx+gy*gy+1)
        nx=-gx/l; ny=-gy/l
        b=np.where(s.e>.02,128+clamp(s.e)*127,clamp(s.r)*126)
        alb=np.dstack([clamp(s.rgb),(s.a>.5)*1.0]); 
        if (s.a<.5).any() and (s.a>.5).any():
            avg=s.rgb[s.a>.5].mean(0); alb[...,:3]=np.where(s.a[...,None]>.5,alb[...,:3],avg)
        return (alb*255+.5).astype(np.uint8), np.dstack([(nx*.5+.5)*255+.5,(ny*.5+.5)*255+.5,b]).astype(np.uint8)

TILES={}
def tile(*names):
    def d(f):
        for n in names: TILES[n]=f
        return f
    return d

# ---------- paletler ----------
P=dict(
 grass='23492b 2f6035 3e7a3e 56954a 78b058 a2c96c', dirt='3a2618 50361f 68482a 805c37 987148',
 stone='3c4350 4e5766 636d7d 7a8595 939dab', sand='b98a4c cfa35f e2bd78 efd194 f8e2b0',
 bark='2c1c14 402a1b 583b25 6f4d30 8a643f', wood='6b4425 8a5a30 a8733f c18c50 d6a766',
 leaf='14382a 1d4f33 2a6a3b 408547 69a653', pine='0f3338 164a48 206156 337f68 5aa386',
 snow='a9c4dc c4dbec dcecf6 eef7fc ffffff', ice='4e93c4 6fb4dc 95d2ee bfe9f8 e8fbff',
 red='5a241b 7a3322 98452b b75c38 d07b4c', ash='1f1c20 2c282d 3b363b 4d474b 645c5e',
 basalt='17171d 22222b 2f303b 3e404d 535665', lava='7a1405 c22d08 f05a10 ff9420 ffd257 fff3b0',
 swamp='18332c 214536 305a3e 497446 749056', mud='241d1b 342a25 473a30 5c4c3d',
 glow='0d4a50 12777a 1fb0a4 4fe0c4 b4fff0', obs='0a0c16 121627 1c2340 2c3960 4a62a0',
 marble='86857c 9c9a8f b2b0a4 c6c4b8 dad8cd', gold='7a4a10 b0741a e0a52c f8cf55 fff0a0',
 ink='07090f 10141f 1b2130 2a3245 414c63', paper='b8a988 d0c3a3 e4d9bd f1e9d2 fbf6e6',
 sky='1c6b5e 289079 43b594 74d6af b4f0cd', cloud='8fa8c0 aec4d6 cbdce8 e4eef4 ffffff',
 coral='8e2f33 bb4642 e06a55 f59377 ffc3a0', copper='6b2f16 9a4a22 c86a34 e8935a ffc592',
 iron='6d5a4e 93796a b89c8a d8c2b2 f3e6dc', crystal='0e4a78 1a7fb8 35b8ea 7fe3ff dffaff', brick='5a2219 7c3123 9c4331 b8583f d27657',
)

def use(t,other):
    n=t.name; t.name=other; TILES[other](t); t.name=n

# ---------- doğal ----------
def soil(t,pal,k=0):
    n=t.noise(4,1+k,3); g=t.grain(2+k); d,_,i=t.cells(5,3+k)
    t.h=n*.6+(1-ss(.18,.42,d))*.35
    v=.15+n*.62+(g-.5)*.22+t.lit(.8)*.6
    t.put(t.ramp(v,pal)); 
    peb=(d<.2)&(i>.62); t.put(t.ramp(.75+t.lit(1)*.6+(i-.5)*.3,pal),peb); t.r[:]=.95
@tile('dirt')
def _(t): soil(t,P['dirt'])
@tile('mud')
def _(t): soil(t,P['mud']); t.r=.35+t.noise(4,5,2)*.5
@tile('ash')
def _(t):
    soil(t,P['ash']); sp=(t.grain(9)>.965); t.put(np.broadcast_to(hx('e8622a')[0],t.rgb.shape),sp); t.e[sp]=.55
@tile('gravel')
def _(t):
    d,d2,i=t.cells(6,1); e=ss(.04,.25,d2-d); t.h=e*(.5+i*.5); t.put(t.ramp(.1+e*.45+i*.35+t.lit(1)*.8+(t.grain()-.5)*.1,'33363f 4a4c55 676770 87858a a8a49f'))
@tile('clay')
def _(t):
    n=t.noise(3,1,3); t.h=n*.5; t.put(t.ramp(.15+n*.75+(t.grain()-.5)*.1,'5f6b7c 748294 8a99aa a2b0bf')); t.r[:]=.5

def turf(t,pal,k=0,blades=1.0):
    n=t.noise(4,1+k,3); g=t.noise(16,2+k,1,fx=16); f=t.grain(3+k)
    t.h=n*.35+g*.5+f*.15
    t.put(t.ramp(.08+n*.42+g*.36+(f-.5)*.34*blades+t.lit(.6)*.5,pal))
@tile('grass_top')
def _(t): turf(t,P['grass'])
@tile('swamp_top')
def _(t):
    turf(t,P['swamp']); d,_,i=t.cells(4,9); m=(d<.1)&(i>.6); t.put(np.broadcast_to(hx('8dffe0')[0],t.rgb.shape),m); t.e[m]=.6
@tile('sky_top')
def _(t):
    turf(t,P['sky']); d,_,i=t.cells(5,9); m=(d<.12)&(i>.7); t.put(np.broadcast_to(hx('fff3c4')[0],t.rgb.shape),m)
@tile('ink_top')
def _(t):
    n=t.noise(3,1,3); s=t.noise(3,2,2,fx=12); t.h=n*.4
    t.put(t.ramp(.35+n*.6,P['paper'])); w=ss(.62,.66,s+(t.grain()-.5)*.12); t.put(t.ramp(.2+n*.5,P['ink']),w>.5); t.h-=w*.2
@tile('snow_top','snow')
def _(t):
    n=t.noise(3,1,4); t.h=n*.8; t.put(t.ramp(.3+n*.7+t.lit(1)*.7,P['snow'])); sp=t.grain(4)>.985; t.put(np.broadcast_to(np.array([1.,1,1]),t.rgb.shape),sp); t.r=.55+n*.3

def capside(t,capf,soilf,depth=.26,rag=.2,drip=9):
    soilf(t); keep=(t.rgb.copy(),t.h.copy(),t.e.copy(),t.r.copy())
    u=T(t.name+'cap',t.S); capf(u)
    q=max(1,t.S//32*1)
    e=t.noise(1,31,1,fx=drip)[0:1,:]; e2=t.noise(1,33,1,fx=drip*2)[0:1,:]
    edge=depth+(e-.5)*rag*1.6+(e2-.5)*rag*.9
    m=t.y<edge; sh=(~m)&(t.y<edge+.07)
    t.rgb=np.where(m[...,None],u.rgb*(1.06-.35*(t.y/np.maximum(edge,.01))[...,None]),keep[0]*(np.where(sh,.62,1)[...,None]))
    t.h=np.where(m,u.h*.5+.75,keep[1]*.6); t.e=np.where(m,u.e,keep[2]); t.r=np.where(m,u.r,keep[3])
for nm,cap,so in (('grass_side','grass_top','dirt'),('swamp_side','swamp_top','mud'),('snow_side','snow_top','dirt'),('sky_side','sky_top','cloudstone'),('ink_side','ink_top','inkstone')):
    def f(t,cap=cap,so=so): capside(t,TILES[cap],TILES[so])
    TILES[nm]=f

def rock(t,pal,crack=True,k=0):
    n=t.noise(3,1+k,4); d,d2,i=t.cells(3,2+k); b=ss(.0,.16,d2-d)
    t.h=n*.5+b*.28+i*.22
    t.put(t.ramp(.02+n*.52+i*.2+b*.16+t.lit(1)*.75+(t.grain(5)-.5)*.1,pal)); t.r=.75+n*.2
@tile('stone')
def _(t): rock(t,P['stone'])
@tile('basalt')
def _(t):
    d,d2,i=t.cells(3,1,.7,sx=1.35,sy=1); b=ss(.03,.2,d2-d); n=t.noise(6,2,3); t.h=b*.7+i*.3; t.put(t.ramp(.02+b*.35+i*.25+n*.35+t.lit(1)*.8,P['basalt'])); t.r[:]=.6
@tile('bedrock')
def _(t):
    rock(t,'0b0d12 151922 222834 343d4c 4a5666'); 
@tile('moss_stone')
def _(t):
    rock(t,P['stone']); m=t.noise(4,8,3)+(t.grain(3)-.5)*.15>.52; u=T('mm',t.S); turf(u,P['grass']); t.put(u.rgb*.9,m); t.h=np.where(m,t.h+.25,t.h)
@tile('cloudstone')
def _(t):
    n=t.noise(2,1,4); d,d2,i=t.cells(3,2); t.h=n*.7+ss(0,.3,d2-d)*.2; t.put(t.ramp(.05+n*.7+i*.15+t.lit(1)*.6,P['cloud']))
@tile('inkstone')
def _(t):
    n=t.noise(3,1,4); s=t.noise(10,2,2,fx=2); t.h=n*.5+s*.3; t.put(t.ramp(n*.65+s*.3+t.lit(1)*.7,P['ink'])); m=(s>.72)&(t.grain(3)>.4); t.put(t.ramp(n,'414c63 5d6a84'),m)
@tile('sand')
def _(t):
    w=t.noise(8,1,1,x=(t.x+t.noise(2,4)*.12)%1,fx=2); n=t.noise(4,2,3); t.h=w*.4+n*.3; t.put(t.ramp(.18+w*.3+n*.4+(t.grain()-.5)*.28+t.lit(.8)*.4,P['sand'],.8))
@tile('sandstone_side')
def _(t):
    l=t.noise(8,1,2,fx=1); n=t.noise(4,2,3); band=(np.sin(t.y*np.pi*2*3+t.noise(2,3)*1.4)*.5+.5); t.h=l*.6+band*.3; t.put(t.ramp(.06+l*.35+n*.25+band*.28+t.lit(1)*.6,P['sand']))
@tile('sandstone_top')
def _(t):
    n=t.noise(3,1,3); b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); t.h=n*.3+ss(.02,.09,b)*.5; t.put(t.ramp(.25+n*.45+t.lit(1)*.8,P['sand']))
@tile('redrock')
def _(t):
    l=t.noise(10,1,1,y=(t.y+t.noise(2,3)*.08)%1,fx=1); n=t.noise(4,2,3); t.h=l*.6+n*.2; t.put(t.ramp(.02+l*.6+n*.32+t.lit(1)*.6,P['red']))
@tile('magma')
def _(t):
    n=t.noise(3,1,3); d,d2,i=t.cells(3,2); c=ss(.20,.0,d2-d+(n-.5)*.12); t.h=(1-c)*.8; t.put(t.ramp(.02+n*.4+i*.3+t.lit(1)*.7,P['ash'])); m=c>.28; t.put(t.ramp(c*1.0,P['lava']),m); t.e=np.where(m,.35+c*.65,0)
@tile('lava')
def _(t):
    x=(t.x+t.noise(2,5,2)*.25)%1; y=(t.y+t.noise(2,6,2)*.25)%1; n=t.noise(3,1,3,x=x,y=y); d,d2,_=t.cells(3,2); v=clamp(n*.85+ss(.3,0,d2-d)*.35); t.put(t.ramp(v,P['lava'])); t.e=.55+v*.45
@tile('obsidian')
def _(t):
    d,d2,i=t.cells(4,1); g=ss(0,.1,d2-d); n=t.noise(3,2,2); t.h=i*.8*g; t.put(t.ramp(.0+i*.55+n*.25+t.lit(1)*.7+(1-g)*.12,P['obs'])); t.r[:]=.12
@tile('ice')
def _(t):
    n=t.noise(2,1,3); d,d2,i=t.cells(2,2); c=ss(.07,0,d2-d); s=ss(.6,.8,t.noise(8,3,1,x=(t.x+t.y)%1,fx=2)); t.h=n*.2+c*.4; t.put(t.ramp(.15+n*.5+c*.5+s*.2,P['ice'])); t.r[:]=.08
@tile('water')
def _(t):
    x=(t.x+t.noise(2,5,2)*.2)%1; y=(t.y+t.noise(2,6,2)*.2)%1; d,d2,_=t.cells(4,2); c=ss(.16,0,d2-d+(t.noise(4,3)-.5)*.1); n=t.noise(3,1,2,x=x,y=y); t.h=n*.5+c*.2; t.put(t.ramp(n*.55+c*.55,'0f4f7d 176c9b 2389b5 3ea9cb 7fd3e2 d8fbff')); t.r[:]=.05

def ore(t,pal,base='stone',e=0,n=4,sz=.27,gem=False,k=5):
    TILES[base](t); d,d2,i=t.cells(n,k,.8); m=(d<sz*(.6+i*.7))&(i>.32)
    if gem:
        a=np.abs(((t.x*n)%1)-.5)+np.abs(((t.y*n)%1)-.5)
    t.h=np.where(m,.7+(.3-d),t.h*.7-ss(.45,.25,d)*.1)
    rim=(d<sz*(.6+i*.7)+.07)&(i>.32)&~m
    t.rgb=np.where(rim[...,None],t.rgb*.55,t.rgb)
    v=clamp(1.05-d*2.4+t.lit(1.2)*.9+(i-.5)*.4); t.put(t.ramp(v,pal),m); t.r=np.where(m,.25,t.r); t.e=np.where(m,e*(.4+v*.6),t.e)
@tile('coal_ore')
def _(t): ore(t,'0d0e13 1a1c24 2b2e3a 4a4f60')
@tile('copper_ore')
def _(t): ore(t,P['copper'])
@tile('iron_ore')
def _(t): ore(t,P['iron'])
@tile('crystal_ore')
def _(t): ore(t,P['crystal'],e=.7)
@tile('prism_ore')
def _(t):
    ore(t,'ffffff ffffff','obsidian',e=.9); m=t.e>.05
    hue=np.dstack([ .5+.5*np.sin(6.28*(t.x+t.y)+o) for o in (0.6,2.7,4.8)]); t.rgb=np.where(m[...,None],.45+.55*hue,t.rgb)
@tile('ember_ore')
def _(t): ore(t,P['lava'],'basalt',e=.8)

# ---------- ağaç ----------
def bark(t,pal,fx=8,glow=None):
    w=(t.x+(t.noise(3,3,2)-.5)*.1)%1; n=t.noise(2,1,3,x=w,fx=fx); n2=t.noise(6,2,2,x=w,fx=fx*2); c=ss(.42,.3,n)
    t.h=n*.8+n2*.2; t.put(t.ramp(.02+n*.6+n2*.32+t.lit(1)*.8-c*.15,pal)); t.r[:]=.95
    if glow is not None:
        m=(n<.27)&(t.noise(3,8,2)>.45); t.put(np.broadcast_to(hx(glow)[0],t.rgb.shape),m); t.e[m]=.7
def rings(t,pal,barkpal):
    r=np.maximum(np.abs(t.x-.5),np.abs(t.y-.5)); q=np.hypot(t.x-.5,t.y-.5); m=r*.55+q*.45+(t.noise(3,1,2)-.5)*.05
    s=np.sin(m*2*np.pi*9)*.5+.5; t.h=s*.3; t.put(t.ramp(.3+s*.4+(t.grain()-.5)*.15,pal)); e=r>.43; t.put(t.ramp(t.noise(8,3,2),barkpal),e); t.h=np.where(e,.6,t.h)
@tile('oak_side')
def _(t): bark(t,P['bark'])
@tile('oak_top')
def _(t): rings(t,P['wood'],P['bark'])
@tile('pine_side')
def _(t): bark(t,'231a1c 35272a 4b3736 644b45 7f6254',6)
@tile('pine_top')
def _(t): rings(t,'7a5a48 96705a b18a6d c9a686','35272a 4b3736 644b45')
@tile('swamp_side_log')
def _(t): bark(t,'10201f 1a2f2c 28443d 3b5c50 527867',7,'6fffe0')
@tile('swamp_top_log')
def _(t): rings(t,'2f5a50 41786a 58987f 7dbb98','1a2f2c 28443d 3b5c50')
@tile('burnt_side')
def _(t): bark(t,'0c0a0b 171315 241e20 352d2e 4b4141',7,'ff7a2a')
@tile('burnt_top')
def _(t): rings(t,'2a1c18 47291c 6b3820 8f4c26','171315 241e20 352d2e')
@tile('birch_side')
def _(t):
    n=t.noise(2,1,3,fx=8); t.h=n*.4; t.put(t.ramp(.35+n*.6,'9f9a94 c0bcb4 dbd8d0 f0eee8 ffffff')); s=t.noise(12,4,1,fx=3); m=(s>.74); t.put(t.ramp(n,'2a2a30 45434a'),m); t.h=np.where(m,-.1,t.h)
@tile('birch_top')
def _(t): rings(t,'bfa37a d3ba90 e6d1aa f3e4c4','c0bcb4 dbd8d0 f0eee8')
@tile('ink_side_log')
def _(t): bark(t,P['ink'],7)
@tile('ink_top_log')
def _(t): rings(t,P['paper'],P['ink'])

def leaves(t,pal,k=0,hole=.2,spark=None,sp=.8):
    d,d2,i=t.cells(6,1+k,1.0); n=t.noise(3,2+k,2); t.h=(1-d)*.6+i*.4
    t.put(t.ramp(.04+(1-d)*.42+i*.3+n*.25+t.lit(1)*.8-.1,pal)); t.a=np.where((d>.62-hole*.5)&(i<hole*2.2),0,1); 
    if spark:
        m=(d<.24)&(i>sp); t.put(t.ramp(1-d*3,spark),m); t.e=np.where(m,.55,t.e)
@tile('oak_leaves')
def _(t): leaves(t,P['leaf'])
@tile('pine_leaves')
def _(t): leaves(t,P['pine'])
@tile('snow_leaves')
def _(t):
    leaves(t,P['pine']); m=(t.noise(4,8,2)+(1-t.y)*.0>.5); t.put(t.ramp(.5+t.lit(1)+t.h*.4,P['snow']),m)
@tile('swamp_leaves')
def _(t): leaves(t,'0c2c2c 123f3a 1c5a4c 2c7a5c 50a070',spark='3fe0c0 b4fff0',sp=.82)
@tile('ember_leaves')
def _(t): leaves(t,'3c0f0c 6b1a0e 9e2f10 d5541a ff8f33',spark='ffb040 fff0a0',sp=.75)
@tile('coral_leaves')
def _(t): leaves(t,P['coral'],spark='ffe8c0 ffffff',sp=.9)
@tile('ink_leaves')
def _(t): leaves(t,'10141f 1b2130 2a3245 414c63 66748f',hole=.35)
@tile('blossom_leaves')
def _(t): leaves(t,'1b5a34 287a3e 3d9a48 7dc062',spark='ff9fb0 ffe6ea',sp=.55)

@tile('shroom_stem')
def _(t):
    n=t.noise(2,1,3,fx=10); t.h=n*.6; t.put(t.ramp(.2+n*.75,'8a7f78 a99c92 c9bcaf e4dacd f6f0e6')); 
@tile('shroom_cap')
def _(t):
    n=t.noise(3,1,3); t.h=n*.4; t.put(t.ramp(.05+n*.55+t.lit(1)*.5,'0d3f4c 14606a 1c8486 2ca79c')); d,_,i=t.cells(3,4,.7); m=(d<.18+i*.16)&(i>.3); t.put(t.ramp(1.1-d*2.4,'4fe0c4 8ff5df d8fff6'),m); t.e=np.where(m,.85,.12); t.h=np.where(m,.7,t.h)
@tile('cactus_side')
def _(t):
    s=np.abs(((t.x*4)%1)-.5)*2; n=t.noise(4,1,2); t.h=(1-s)*.8; t.put(t.ramp(.1+(1-s)*.55+n*.25,'1d4a2c 2c6638 3f8646 5fa557 8cc66c')); m=(np.abs(((t.x*4)%1)-.5)<.09)&((t.y*8%1)<.3); t.put(np.broadcast_to(hx('fff2c0')[0],t.rgb.shape),m)
@tile('cactus_top')
def _(t):
    q=np.hypot(t.x-.5,t.y-.5); a=np.arctan2(t.y-.5,t.x-.5); s=np.cos(a*8)*.5+.5; t.h=(1-q)*.5+s*.2; t.put(t.ramp(.2+s*.35+(1-q)*.4,'1d4a2c 2c6638 3f8646 5fa557 8cc66c'))

# ---------- yapı ----------
def bricks(t,pal,nx=2,ny=4,gap=.035,mortar=None,k=0,offs=.5,var=.35,moss=False):
    r=np.floor(t.y*ny); ox=(t.x+np.where(r%2==1,offs/nx,0))%1; c=np.floor(ox*nx)
    fx=(ox*nx)%1; fy=(t.y*ny)%1; b=np.minimum(np.minimum(fx,1-fx)/nx,np.minimum(fy,1-fy)/ny)
    g=np.random.default_rng(t.sd+k).random((ny,nx)); i=g[r.astype(int)%ny,c.astype(int)%nx]
    m=ss(gap*.5,gap*1.6,b); n=t.noise(6,1+k,3); t.h=m*.75+n*.25
    t.put(t.ramp(.08+m*.22+i*var+n*.28+t.lit(1)*.85,pal)); j=b<gap*.6
    if mortar: t.put(t.ramp(.2+n*.6,mortar),j)
    else: t.rgb=np.where(j[...,None],t.rgb*.55,t.rgb)
    if moss:
        q=t.noise(4,8,3)+(1-m)*.12+(t.grain(3)-.5)*.1>.58; u=T('mb',t.S); turf(u,P['grass']); t.put(u.rgb*.9,q)
@tile('stone_brick')
def _(t): bricks(t,P['stone'],2,2,.03)
@tile('mossy_brick')
def _(t): bricks(t,P['stone'],2,2,.03,moss=True)
@tile('red_brick')
def _(t): bricks(t,P['brick'],2,4,.03,'8a8078 b0a698')
@tile('ink_brick')
def _(t): bricks(t,P['ink'],2,2,.03,'8a7c5c d0c3a3')
@tile('sand_brick')
def _(t): bricks(t,P['sand'],2,3,.03)
@tile('basalt_brick')
def _(t):
    bricks(t,P['basalt'],2,2,.03); m=(t.h<.35)&(t.noise(3,9,2)>.45); t.put(np.broadcast_to(hx('ff7a2a')[0],t.rgb.shape),m); t.e[m]=.7
@tile('ice_brick')
def _(t): bricks(t,P['ice'],2,2,.03); t.r[:]=.15
@tile('cobble')
def _(t):
    d,d2,i=t.cells(4,1,.85); b=ss(.05,.3,d2-d); n=t.noise(6,2,2); t.h=b*.8; t.put(t.ramp(.02+b*.4+i*.28+n*.2+t.lit(1)*.8,P['stone']))
@tile('planks')
def _(t):
    r=np.floor(t.y*4); fy=(t.y*4)%1; g=np.random.default_rng(t.sd).random((4,2)); c=((t.x+r*.37)%1); i=g[r.astype(int),(c>.5).astype(int)]
    e=np.minimum(fy,1-fy); sm=np.abs(c-.5)<.012; n=t.noise(24,1,1,x=(t.x+i)%1,fx=3); n2=t.noise(8,2,2,fx=2); t.h=ss(.03,.14,e)*.7+n*.2-sm*.5
    t.put(t.ramp(.12+i*.28+n*.3+n2*.2+t.lit(1)*.7,P['wood'])); j=(e<.05)|sm; t.rgb=np.where(j[...,None],t.rgb*.5,t.rgb)
    nail=(np.abs(fy-.5)<.09)&(np.abs(np.abs(c-.5)-.06)<.02); t.put(np.broadcast_to(hx('3a2a20')[0],t.rgb.shape),nail)
@tile('marble')
def _(t):
    n=t.noise(2,1,4); v=ss(.05,0,np.abs(t.noise(2,3,3)-.5)); b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); t.h=ss(.01,.05,b)*.4; t.put(t.ramp(.4+n*.5-v*.3+t.lit(1)*.7,P['marble'])); t.r[:]=.2
@tile('glass')
def _(t):
    b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); f=b<.07; s=(np.abs(((t.x+t.y)%1)-.32)<.045)|(np.abs(((t.x+t.y)%1)-.46)<.02); s&=b>.16
    t.put(t.ramp(.45+(1-t.y)*.4,'8ec9d6 b8e4ea dff8fa ffffff')); t.a=np.where(f|s,1,0); t.r[:]=.05
@tile('wool_red','wool_blue','wool_gold','wool_green','wool_white','wool_black')
def _(t):
    pal={'wool_red':'6e1f1f 8e2c28 b03c34 cc5548','wool_blue':'1f4a6e 2a628e 3a7eb0 559ccc','wool_gold':'8a5a14 b07a20 d29c34 eabf5a','wool_green':'24543a 317048 448e5a 62ac74','wool_white':'b9b4a8 cfcabf e4e0d6 f6f3ec','wool_black':'17181f 22242d 30333f 424654'}[t.name]
    w=(np.sin(t.x*np.pi*16)*np.sin(t.y*np.pi*16+np.floor(t.x*8)*np.pi))*.5+.5; n=t.noise(4,1,3); t.h=w*.5; t.put(t.ramp(.12+w*.4+n*.4,pal))
@tile('roof_red','roof_teal')
def _(t):
    pal=P['brick'] if t.name=='roof_red' else '123c44 1b565c 27757a 3a9696 62b8b0'
    r=np.floor(t.y*4); fy=(t.y*4)%1; fx=((t.x*4)+r*.5)%1; c=1-np.abs(fx-.5)*1.5; lo=fy>.35+.5*np.sqrt(clamp(1-(2*fx-1)**2)); t.h=np.where(lo,.1,.3+fy*.7); n=t.noise(8,1,2)
    t.put(t.ramp(np.where(lo,.08,.22+fy*.5)+c*.12+n*.18,pal))
@tile('iron_block','crystal_block','gold_trim','prism_amber','prism_mint','prism_blue')
def _(t):
    pal={'iron_block':'6d7480 8a929e a8b0ba c8cfd6 eef2f5','crystal_block':P['crystal'],'gold_trim':P['gold'],'prism_amber':'8a4a0c c4741a f0a030 ffc964 fff0b8','prism_mint':'0f6a52 1c9a74 36c997 7ceabf d6ffec','prism_blue':'14508a 1f7ac4 38a6f0 80d0ff e0f6ff'}[t.name]
    b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); f=ss(.03,.1,b); dd=np.abs(t.x-.5)+np.abs(t.y-.5); n=t.noise(4,1,3)
    if t.name=='iron_block' or t.name=='gold_trim':
        t.h=f*.5+(np.abs(b-.2)<.03)*-.3; t.put(t.ramp(.25+f*.25+n*.2+t.lit(1.2)*1.1+(1-t.y)*.15,pal)); t.r[:]=.22
    elif t.name=='crystal_block':
        d,d2,i=t.cells(3,1); g=ss(0,.08,d2-d); t.h=i*.9*g; t.put(t.ramp(.1+i*.65+t.lit(1)*.6+(1-g)*.3,pal)); t.e=.18+(1-g)*.5; t.r[:]=.08
    else:
        ln=(np.abs(dd-.36)<.022)|(np.abs(b-.045)<.02); t.h=f*.4+ss(.36,.3,dd)*.3; t.put(t.ramp(.18+f*.25+n*.2+ss(.4,.1,dd)*.3+t.lit(1)*.8,pal)); t.put(np.broadcast_to(hx('ffffff')[0],t.rgb.shape)*.5+t.rgb*.5,ln); t.e=np.where(ln,.6,0); t.r[:]=.15
def runes(t,col,e=.9):
    q=np.hypot(t.x-.5,t.y-.5); a=np.arctan2(t.y-.5,t.x-.5)
    m=(np.abs(q-.36)<.022)|((np.abs(q-.25)<.018)&(np.cos(a*6)>-.3))|((np.abs(np.cos(a*3))>.985)&(q>.08)&(q<.25))|(q<.05)
    t.put(np.broadcast_to(hx(col)[0],t.rgb.shape),m); t.e=np.where(m,e,t.e); t.h=np.where(m,t.h-.25,t.h)
@tile('altar_top')
def _(t): bricks(t,P['obs'],2,2,.03); runes(t,'ffc04a')
@tile('altar_side')
def _(t):
    bricks(t,P['obs'],1,3,.03); m=(np.abs(t.y-.5)<.13)&(np.abs(np.abs(((t.x*4)%1)-.5)-.22*np.abs(np.sin(t.y*30)))<.07); t.put(np.broadcast_to(hx('ffc04a')[0],t.rgb.shape),m); t.e[m]=.9
@tile('waystone')
def _(t):
    bricks(t,P['marble'],1,2,.03); d=np.abs(t.x-.5)*1.6+np.abs(t.y-.5); m=(np.abs(d-.3)<.035)|(d<.1); t.put(np.broadcast_to(hx('4fe8ff')[0],t.rgb.shape),m); t.e[m]=.95
@tile('rune_brick')
def _(t):
    bricks(t,'1a2b30 253d43 35555b 4b7176 6c9496',2,2,.03); m=(t.noise(6,9,1,fx=6)>.72)&(t.h>.5)&(((t.x*8)%1<.5)|((t.y*8)%1<.4)); t.put(np.broadcast_to(hx('ffcf5a')[0],t.rgb.shape),m); t.e[m]=.8
@tile('portal')
def _(t):
    q=np.hypot(t.x-.5,t.y-.5); a=np.arctan2(t.y-.5,t.x-.5); s=np.sin(a*3+q*18+t.noise(3,1,3)*3)*.5+.5; t.put(t.ramp(s*.7+t.noise(4,2,3)*.35,'0b5a66 12939a 2fd6c4 9dffe2 fff6c8')); t.e=.5+s*.5

@tile('workbench_top')
def _(t):
    TILES['planks'](t); b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); f=b<.08; t.put(t.ramp(.4+t.noise(8,3),P['bark']),f)
    g=(np.abs((t.x*3)%1-.5)>.46)|(np.abs((t.y*3)%1-.5)>.46); g&=(b>.12); t.rgb=np.where(g[...,None],t.rgb*.6,t.rgb)
@tile('workbench_side')
def _(t):
    TILES['planks'](t); f=(t.y<.16)|(t.x<.1)|(t.x>.9); t.put(t.ramp(.4+t.noise(8,3)*.5,P['bark']),f)
    m=((np.abs(t.x-.32)<.035)&(t.y>.3)&(t.y<.8)); t.put(np.broadcast_to(hx('5a3a20')[0],t.rgb.shape),m); m=(np.abs(t.x-.32)<.13)&(np.abs(t.y-.34)<.07); t.put(np.broadcast_to(hx('aab4c0')[0],t.rgb.shape),m)
    m=(np.abs((t.x-.68)*.7+(t.y-.55)*.7)<.05)&(np.abs(t.y-.55)<.22); t.put(np.broadcast_to(hx('c8d0d8')[0],t.rgb.shape),m)
@tile('furnace_side')
def _(t): bricks(t,P['stone'],2,3,.035)
@tile('furnace_front')
def _(t):
    bricks(t,P['stone'],2,3,.035); m=(np.abs(t.x-.5)<.28)&(t.y>.42)&(t.y<.86)&((t.y>.55)|(np.hypot((t.x-.5)/.28,(t.y-.56)/.14)<1)); f=t.noise(5,4,3)+(t.y-.6)*1.3; t.put(t.ramp(f,'1a0b08 5a1505 c22d08 ff9420 ffe27a'),m); t.e=np.where(m,clamp(f),0); bar=m&(((t.x*8)%1)<.2); t.put(np.broadcast_to(hx('20232c')[0],t.rgb.shape),bar); t.e[bar]=0
@tile('anvil_top')
def _(t): use(t,'iron_block'); t.rgb*=.62; runes(t,'6ff0ff',.85)
@tile('anvil_side')
def _(t):
    use(t,'iron_block'); t.rgb*=.55; m=(np.abs(t.y-.5)<.05)&(((t.x*6)%1)<.7); t.put(np.broadcast_to(hx('6ff0ff')[0],t.rgb.shape),m); t.e[m]=.8
@tile('chest_side','chest_front','chest_top')
def _(t):
    TILES['planks'](t); t.rgb*=np.array([.92,.8,.7]); b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); f=b<.09
    t.put(t.ramp(.35+t.noise(6,3,2)*.5,P['gold']),f)
    if t.name!='chest_top':
        l=np.abs(t.y-.4)<.035; t.rgb=np.where(l[...,None],t.rgb*.35,t.rgb)
    if t.name=='chest_front':
        k=(np.abs(t.x-.5)<.1)&(np.abs(t.y-.46)<.13); t.put(t.ramp(.9-(t.y-.33)*2,P['gold']),k); k=(np.abs(t.x-.5)<.03)&(np.abs(t.y-.48)<.05); t.put(np.broadcast_to(hx('20140a')[0],t.rgb.shape),k)
@tile('bed_top')
def _(t):
    TILES['wool_blue'](T('wool_blue',t.S)); u=T('wool_red',t.S); TILES['wool_red'](u); t.rgb=u.rgb; t.h=u.h; w=T('wool_white',t.S); TILES['wool_white'](w); m=(t.y<.3)&(t.x>.1)&(t.x<.9)&(t.y>.05); t.put(w.rgb,m); s=np.abs(t.y-.36)<.03; t.put(w.rgb*.9,s)
@tile('bed_side')
def _(t):
    u=T('planks',t.S); TILES['planks'](u); t.rgb=u.rgb; w=T('wool_red',t.S); TILES['wool_red'](w); t.put(w.rgb,t.y<.72)
@tile('torch')
def _(t):
    t.put(t.ramp(.3+t.noise(12,1,2)*.6,P['wood'])); f=t.y<.42; t.put(t.ramp(1.1-t.y*1.6,'ff7a1a ffb030 ffe27a fffbe0'),f); t.e=np.where(f,1,0)
@tile('lantern')
def _(t):
    b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); q=np.hypot(t.x-.5,t.y-.5); t.put(t.ramp(1.15-q*1.4,'e07a18 ffae3a ffdf86 fffbe6')); t.e=clamp(1.1-q); f=(b<.1)|(np.abs(t.x-.5)<.04)|(np.abs(t.y-.5)<.04); t.put(t.ramp(.4+t.noise(4,1)*.4,'2a2018 45362a 66503c'),f); t.e[f]=0; t.h=f*.6
@tile('ink_lamp')
def _(t):
    b=np.minimum(np.minimum(t.x,1-t.x),np.minimum(t.y,1-t.y)); q=np.hypot(t.x-.5,t.y-.5); t.put(t.ramp(1.1-q*1.2,'c99a3c f0cc70 fff0c0 ffffff')); t.e=clamp(1.05-q); f=(b<.12)|(np.abs(np.abs(t.x-.5)-.2)<.03); t.put(t.ramp(t.noise(4,1),P['ink']),f); t.e[f]=0
@tile('farmland')
def _(t):
    soil(t,'2e1d13 402a1a 573a24 6c4b30'); s=np.sin(t.y*np.pi*2*4)*.5+.5; t.h=s*.8; t.rgb*=(.65+s*.5)[...,None]
@tile('hay')
def _(t):
    n=t.noise(2,1,1,fx=20); t.h=n; t.put(t.ramp(.1+n*.7+t.noise(4,2,2)*.25,'8a6420 b08530 d3a948 ecc968 fbe59a')); m=np.abs(((t.y*2)%1)-.5)<.05; t.put(np.broadcast_to(hx('8e2c28')[0],t.rgb.shape),m)
@tile('bone')
def _(t):
    n=t.noise(2,1,3,fx=6); t.h=n*.6; t.put(t.ramp(.2+n*.7+t.lit(1)*.5,'8a8068 b0a68a d2c9ae ece5d0 fbf8ec'))

# ---------- bitkiler (çapraz düzlem) ----------
def plant(t,seedk,blades,pal,hmin=.4,hmax=.95,w=.05,lean=.25):
    t.a[:]=0; r=np.random.default_rng(t.sd+seedk)
    for b in range(blades):
        x0=.15+r.random()*.7; H=hmin+r.random()*(hmax-hmin); L=(r.random()-.5)*2*lean; c=r.random()*.35
        yy=(1-t.y)/H; cx=x0+L*yy**2; ww=w*(1-yy*.75); m=(np.abs(t.x-cx)<np.maximum(ww,.6/t.S))&(yy<=1)
        t.put(t.ramp(.12+yy*.6+c,pal),m); t.a[m]=1
def blob(t,cx,cy,r,pal,e=0,sq=1):
    q=np.hypot(t.x-cx,(t.y-cy)*sq)/r; m=q<1; l=clamp(1-q*.6-((t.x-cx)+(t.y-cy))/r*.3); t.put(t.ramp(l,pal),m); t.a[m]=1
    if e: t.e=np.where(m,e,t.e)
def stem(t,x,y0,pal='1b5a34 3d9a48',w=.022):
    m=(np.abs(t.x-x)<max(w,.51/t.S))&(t.y>y0); t.put(t.ramp(1-t.y,pal),m); t.a[m]=1
def petals(t,cx,cy,R,n,pal,core,e=0):
    a=np.arctan2(t.y-cy,t.x-cx); q=np.hypot(t.x-cx,t.y-cy); lim=R*(.62+.38*np.cos(a*n)); m=q<lim; t.put(t.ramp(1.1-q/R*.9,pal),m); t.a[m]=1
    if e: t.e=np.where(m,e,t.e)
    blob(t,cx,cy,R*.33,core)
@tile('tallgrass')
def _(t): plant(t,1,13,P['grass'])
@tile('swampgrass')
def _(t): plant(t,1,11,P['swamp'],.35,.9)
@tile('skygrass')
def _(t): plant(t,1,12,P['sky'],.3,.8)
@tile('inkgrass')
def _(t): plant(t,1,9,P['ink'],.35,.95,.04,.35)
@tile('fern')
def _(t): plant(t,1,18,P['leaf'],.25,.75,.045,.42)
@tile('deadbush')
def _(t): plant(t,1,11,'4a3018 6b4825 8a6236 a87f4c',.3,.8,.025,.45)
@tile('reeds')
def _(t):
    plant(t,1,8,'2f5a30 4a7a3c 6d9a4c 98b866',.75,1,.04,.06); r=np.random.default_rng(4)
    for _ in range(3): blob(t,.2+r.random()*.6,.15+r.random()*.15,.07,'4a2a18 6e4326 8e5c36',0,.45)
@tile('flower_red')
def _(t): plant(t,2,4,P['leaf'],.2,.45); stem(t,.5,.35); petals(t,.5,.3,.24,5,'a01f28 d43a38 f56a55 ffa080','6a4a10 f8cf55')
@tile('flower_blue')
def _(t): plant(t,2,4,P['leaf'],.2,.45); stem(t,.5,.35); petals(t,.5,.3,.25,6,'1f5ab0 3a86dc 6ab4f8 b0dcff','b0741a fff0a0')
@tile('flower_yellow')
def _(t):
    plant(t,2,4,P['leaf'],.2,.45)
    for x,y,r in((.3,.42,.15),(.62,.28,.18),(.78,.55,.12)): stem(t,x,y); petals(t,x,y,r,7,'c07a10 eaa820 ffd040 fff090','6b3b10 a05a1a')
@tile('emberflower')
def _(t): plant(t,2,5,'2a1010 5a1a10 8a2a14',.2,.5); stem(t,.5,.35,'2a1010 7a2a14'); petals(t,.5,.32,.26,5,'c22d08 ff6a10 ffb030 fff0a0','ffe27a ffffff',.8)
@tile('glowshroom')
def _(t):
    t.a[:]=0
    for x,y,r in((.32,.55,.17),(.66,.38,.22),(.82,.72,.1)):
        stem(t,x,y,'8a7f78 e4dacd',.035); q=np.hypot(t.x-x,(t.y-y)*1.3)/r; m=(q<1)&(t.y<y+.03); t.put(t.ramp(1.1-q*.7,P['glow']),m); t.a[m]=1; t.e=np.where(m,.85,t.e)
@tile('snowberry')
def _(t):
    plant(t,1,14,P['pine'],.3,.7,.05,.4); r=np.random.default_rng(3)
    for _ in range(6): blob(t,.2+r.random()*.6,.4+r.random()*.4,.055,'2a6ab0 5aa8f0 d0ecff')
@tile('berrybush')
def _(t):
    plant(t,1,20,P['leaf'],.35,.8,.06,.42); r=np.random.default_rng(5)
    for _ in range(7): blob(t,.18+r.random()*.64,.35+r.random()*.45,.06,'8e1420 d8303a ff9088')
@tile('inkflower')
def _(t): stem(t,.5,.35,'10141f 414c63'); plant(t,2,3,P['ink'],.2,.4); petals(t,.5,.32,.26,4,'c99a3c f0cc70 fff0c0','07090f 2a3245',.5)
@tile('skyflower')
def _(t): plant(t,2,5,P['sky'],.2,.4); stem(t,.5,.35); petals(t,.5,.32,.26,5,'d8604a f59377 ffc3a0 fff0e0','f8cf55 fff0a0')
@tile('wheat0')
def _(t): plant(t,1,9,P['grass'],.15,.35,.03,.05)
@tile('wheat1')
def _(t): plant(t,1,11,'2a7440 4fae55 8cc25a b9cc60',.4,.7,.03,.06)
@tile('wheat2')
def _(t): 
    plant(t,1,12,'9a7a28 c8a038 ecc858 fbe89a',.7,.98,.035,.06)
@tile('vine')
def _(t):
    leaves(t,P['leaf'],hole=.35); t.a=np.where(t.noise(3,7,2,fx=6)>.5,t.a,0)

def build(S,outdir):
    os.makedirs(outdir,exist_ok=True); W=S*GRID
    A=np.zeros((W,W,4),np.uint8); M=np.zeros((W,W,3),np.uint8); M[...]=(128,128,110)
    names=list(TILES)
    assert len(names)<=GRID*GRID,len(names)
    for k,n in enumerate(names):
        t=T(n,S); TILES[n](t); a,m=t.out(); y,x=divmod(k,GRID); A[y*S:y*S+S,x*S:x*S+S]=a; M[y*S:y*S+S,x*S:x*S+S]=m
    Image.fromarray(A).save(f'{outdir}/albedo.png',optimize=True); Image.fromarray(M).save(f'{outdir}/material.png',optimize=True)
    return names
if __name__=='__main__':
    which=sys.argv[1:] or ['base','hd2k']
    for w,S in(('base',32),('hd2k',128)):
        if w in which:
            names=build(S,f'{ROOT}/game/public/packs/{w}'); print(w,S*GRID,len(names),'doku')
            json.dump(names,open(f'{ROOT}/game/src/world/tiles.json','w'))
