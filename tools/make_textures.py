import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(1215)
OUT='src/images/'  # run from the repo root: python3 tools/make_textures.py (needs numpy, Pillow)
def noise(W,H,cx,cy=None):
    cy=cy or cx
    g=rng.random((int(H/cy)+3,int(W/cx)+3)).astype(np.float32)
    im=Image.fromarray((g*255).astype(np.uint8)).resize((int((g.shape[1])*cx),int(g.shape[0]*cy)),Image.BICUBIC)
    a=np.asarray(im,np.float32)/255
    return a[cy//2 if isinstance(cy,int) else 1:][:H,:W] if a.shape[0]>H else a[:H,:W]
def fbm(W,H,c,oct=4,stretch=1.0):
    t=np.zeros((H,W),np.float32);amp=1;tot=0
    for i in range(oct):
        cx=max(1,c*stretch/(2**i)); cy=max(1,c/(2**i))
        n=noise(W,H,cx,cy); t+=n[:H,:W]*amp; tot+=amp; amp*=0.5
    return t/tot
def norm(a): a=a-a.min(); return a/(a.max()+1e-6)
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
def lerp(c1,c2,t): return c1[None,None,:]*(1-t[...,None])+c2[None,None,:]*t[...,None]
def save(name,arr,q=74,alpha=None):
    im=Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
    if alpha is not None:
        im=im.convert('RGBA'); im.putalpha(Image.fromarray(np.clip(alpha*255,0,255).astype(np.uint8)))
    im.save(OUT+name+'.webp',quality=q,method=6)
def wavy(arr,Hu,edge_rgb,wave=True,strength=.35):
    # rows: 8 units of margin above the band top, then Hu units of band
    H,W=arr.shape[:2]
    x=np.arange(W)/S
    ph=rng.random(3)*6.28
    w=1.4*np.sin(x/23+ph[0])+0.9*np.sin(x/9.5+ph[1])+0.5*np.sin(x/4.1+ph[2])
    w=w+ (noise(W,1,6)[0]-.5)*1.2
    bottom=(8+Hu-2.6+w)*S if wave else np.full(W,(8+Hu+2)*S)
    yy=np.arange(H)[:,None]
    a=np.clip((bottom[None,:]-yy)/1.5+0.5,0,1)
    # stain/soak line just above the edge
    d=np.clip(1-(bottom[None,:]-yy)/(2.2*S),0,1)*a
    arr=arr*(1-strength*d[...,None])+edge_rgb[None,None,:]*(strength*d[...,None])
    return arr,a

def cocoa(W,H):
    low=norm(fbm(W,H,90,4)); fine=noise(W,H,1.5); grain=noise(W,H,3)
    t=np.clip(low*0.55+grain*0.3+fine*0.35-0.1,0,1)
    c=lerp(hexc('#3e1c0b'),hexc('#8b4a25'),t)
    # clumps
    m=(noise(W,H,2.2)>0.86).astype(np.float32)
    m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)),np.float32)/255
    c=c*(1-0.45*m[...,None])
    hi=(noise(W,H,1.2)>0.93).astype(np.float32)*0.25
    c=c+hi[...,None]*np.array([90,60,40])
    return c
def cream(W,H,streak=True):
    low=norm(fbm(W,H,60,3)); st=norm(fbm(W,H,6,3,stretch=10)) if streak else low
    fine=noise(W,H,1.6)
    t=np.clip(low*0.4+st*0.35+fine*0.25,0,1)
    c=lerp(hexc('#e9d6b0'),hexc('#fffaf0'),t)
    # tiny air pockets
    holes=(noise(W,H,2.5)>0.9).astype(np.float32)
    holes=np.asarray(Image.fromarray((holes*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9)),np.float32)/255
    c=c-holes[...,None]*np.array([14,18,24])
    return c
def soaked(W,H,light=0.0):
    low=norm(fbm(W,H,40,4)); pores=noise(W,H,2.2); fine=noise(W,H,1.3)
    t=np.clip(low*0.4+pores*0.35+fine*0.25+light,0,1)
    c=lerp(hexc('#2a1307'),hexc('#7a4620'),t)
    p=(pores<0.18).astype(np.float32)*0.5
    c=c*(1-p[...,None])
    return c
def crumb(W,H):
    low=norm(fbm(W,H,30,3)); pores=noise(W,H,1.8); fine=noise(W,H,1.2)
    t=np.clip(low*0.3+pores*0.4+fine*0.3,0,1)
    c=lerp(hexc('#9c6b38'),hexc('#e0bd86'),t)
    p=(pores<0.2).astype(np.float32)*0.28
    return c*(1-p[...,None])

S=3; W=380*S
HB={'base':28,'cream1':33.5,'finger':25,'cream2':38}
def rows(hu): return int((hu+8+3)*S)
a,al=wavy(soaked(W,rows(28)),28,hexc('#1c0c04'),wave=False,strength=.4); save('t-base',a,72,al)
for nm in ('cream1','cream2'):
    a,al=wavy(cream(W,rows(HB[nm])),HB[nm],hexc('#b98a55'),strength=0); save('t-'+nm,a,72,al)
Hu=25; H=rows(Hu); bg=cream(W,H)*0.94; out=bg.copy()
cr=crumb(W,H); so=soaked(W,H,0.1)
from PIL import ImageDraw
x=-30
top0=8*S
while x<W:
    fw=int(rng.integers(140,175))
    m=Image.new('L',(W,H),0)
    y0=top0+int(Hu*S*rng.uniform(.02,.14)); y1=top0+int(Hu*S*rng.uniform(.82,.95))
    ImageDraw.Draw(m).rounded_rectangle((x+int(rng.integers(1,6)),y0,x+fw-int(rng.integers(1,6)),y1),radius=int((y1-y0)*.48),fill=255)
    m=m.rotate(float(rng.uniform(-2.5,2.5)),resample=Image.BICUBIC,center=(x+fw/2,H/2))
    hard=np.asarray(m.filter(ImageFilter.GaussianBlur(1.5)),np.float32)/255
    core=np.asarray(m.filter(ImageFilter.GaussianBlur(Hu*S*.14)),np.float32)/255
    core=np.clip((core-0.35)*2.4,0,1)
    body=so*(1-core[...,None])+cr*core[...,None]
    out=out*(1-hard[...,None])+body*hard[...,None]
    x+=fw
a,al=wavy(out,Hu,hexc('#2a1307'),strength=.5); save('t-finger',a,74,al)
S2=2; TW,TH=380*S2,190*S2
save('top-cocoa',cocoa(TW,TH),70)
save('top-cream',cream(TW,TH,False),70)
# sponge top: ladyfingers side by side along the depth
t=soaked(TW,TH,0.12); out=t*0.78
x=-10
while x<TW:
    fw=int(rng.integers(44,52))
    m=Image.new('L',(TW,TH),0)
    ImageDraw.Draw(m).rounded_rectangle((x+1,int(rng.integers(2,14)),x+fw-1,TH-int(rng.integers(2,14))),radius=fw//2,fill=255)
    hard=np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255
    dome=np.asarray(m.filter(ImageFilter.GaussianBlur(fw*.25)),np.float32)/255
    body=t*(0.8+0.45*dome[...,None])+ (noise(TW,TH,1.3)>0.9)[...,None]*np.array([60,40,20])*dome[...,None]
    out=out*(1-hard[...,None])+body*hard[...,None]
    x+=fw
save('top-sponge',out,70)

# base layer: ladyfingers soaked in espresso, like the coffee layer,
# with a darker, wetter crumb (it sits at the bottom and takes the most coffee)
Hu=28; H=rows(Hu); out=soaked(W,H,0.0)*0.85
cr=crumb(W,H)*0.82; so=soaked(W,H,0.05)
x=-40
while x<W:
    fw=int(rng.integers(150,190))
    m=Image.new('L',(W,H),0)
    y0=top0+int(Hu*S*rng.uniform(.02,.10)); y1=top0+int(Hu*S*rng.uniform(.88,.98))
    ImageDraw.Draw(m).rounded_rectangle((x+int(rng.integers(1,5)),y0,x+fw-int(rng.integers(1,5)),y1),radius=int((y1-y0)*.48),fill=255)
    m=m.rotate(float(rng.uniform(-2,2)),resample=Image.BICUBIC,center=(x+fw/2,H/2))
    hard=np.asarray(m.filter(ImageFilter.GaussianBlur(1.5)),np.float32)/255
    core=np.asarray(m.filter(ImageFilter.GaussianBlur(Hu*S*.16)),np.float32)/255
    core=np.clip((core-0.42)*2.2,0,1)*0.85
    body=so*(1-core[...,None])+cr*core[...,None]
    out=out*(1-hard[...,None])+body*hard[...,None]
    x+=fw
a,al=wavy(out,Hu,hexc('#1c0c04'),wave=False,strength=.4); save('t-base',a,74,al)
