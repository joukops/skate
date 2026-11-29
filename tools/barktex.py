from PIL import Image
import numpy as np,sys
def make(src,box,out,size=(256,768),sat=.85,flat=True):
    c=np.asarray(Image.open(src).convert('RGB').crop(box)).astype(np.float32)/255
    if flat:
        lum=c.mean(axis=2);col=lum.mean(axis=0);k=np.ones(31)/31;cs=np.convolve(np.pad(col,15,mode='edge'),k,'valid');c=np.clip(c/cs[None,:,None]*cs.mean(),0,1)
    g=c.mean(axis=2,keepdims=True);c=g+(c-g)*sat
    c=np.clip(c,0,1);H,W,_=c.shape;b=int(H*.14);top=c[:b].copy();bot=c[H-b:].copy();w=np.linspace(0,1,b)[:,None,None];c[H-b:]=bot*(1-w)+top*w;c=c[:H-b]
    b2=int(W*.18);L=c[:,:b2].copy();R=c[:,W-b2:].copy();w2=np.linspace(0,1,b2)[None,:,None];c[:,W-b2:]=R*(1-w2)+L*w2;c=c[:,:W-b2]
    Image.fromarray((c*255).astype(np.uint8)).resize(size,Image.LANCZOS).save(out,quality=86)
U='/mnt/user-data/uploads/';T='/home/claude/skate/data/tex/'
make(U+'55f92dcf-image.jpg',(60,25,470,632),T+'kuusi.jpg',(256,384))
make(U+'92b5a985-image.jpg',(560,40,930,1880),T+'haapa.jpg',(256,1024))
make(U+'e0e0de30-image.jpg',(270,960,600,1760),T+'manty.jpg',(256,512))
make(U+'e0e0de30-image.jpg',(285,40,560,330),T+"manty_hi.jpg",(256,384),sat=1.05)
make(U+'3f1d1787-image.jpg',(116,196,162,430),T+'leppa.jpg',(128,512),sat=.8)
make(U+'e704c2a0-image.jpg',(122,150,215,480),T+'pihlaja.jpg',(128,512),sat=.3)
