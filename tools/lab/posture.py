"""Posture audit: python3 tools/lab/posture.py out.jpg KEY [KEY...]\nGreen = mean silhouette of the best-matching half of the photo cut-outs (spring or summer, whichever has more), red = the model's\noutline (tools/lab/out/KEY/r0_0.png). head x = where the top of the head sits along the bird's length (0 tail, 1 bill end)."""
import sys,os,json,numpy as np
sys.path.insert(0,'/home/user/skate/tools/lab');import report as R
from PIL import Image,ImageDraw
from scipy import ndimage
keys=sys.argv[2:];S=64;Z=4;tiles=[]
for k in keys:
    try:
        best=None
        for se in ('spring','summer'):
            if os.path.isdir(os.path.join(R.REFS,'cache',k,se)):
                P,n=R.load_photos(k,se,'bird')
                if best is None or len(P)>len(best): best=P
        a=np.asarray(Image.open(os.path.join(R.OUT,k,'r0_0.png')).convert('RGBA'))[...,3]>127;rm=R.norm_mask(a,S)
        L=[]
        for p in best:
            m=R.norm_mask(p['mask'],S);f=m[:,::-1];L.append(max(((R.iou(m,rm),m),(R.iou(f,rm),f)),key=lambda t:t[0]))
        L.sort(key=lambda t:-t[0]);L=L[:max(4,len(L)//2)];H=np.mean([m for _,m in L],0)
        def headx(m):
            ys,xs=np.where(m);top=ys.min();band=m[top:top+max(2,(ys.max()-top)//6)];xx=np.where(band.any(0))[0];x0,x1=xs.min(),xs.max();return (xx.mean()-x0)/(x1-x0)
        hp=np.mean([headx(m) for _,m in L]);hr=headx(rm)
        im=np.zeros((S,S,3),np.uint8);im[...,1]=(H*200).astype(np.uint8);im[...,0]=(H*60).astype(np.uint8)
        im=np.asarray(Image.fromarray(im).resize((S*Z,S*Z),Image.NEAREST)).copy()
        big=np.asarray(Image.fromarray((rm*255).astype(np.uint8)).resize((S*Z,S*Z),Image.BILINEAR))>127;e=big&~ndimage.binary_erosion(big,iterations=2);im[e]=(255,90,90)
        t=Image.fromarray(im);D=ImageDraw.Draw(t);D.text((4,2),'%s n=%d iou %.2f'%(k,len(L),np.mean([i for i,_ in L])),fill=(255,255,255));D.text((4,14),'head x: photos %.2f model %.2f'%(hp,hr),fill=(255,255,0) if abs(hp-hr)>.06 else (200,200,200))
        tiles.append(t);print(k,len(L),'iou %.2f'%np.mean([i for i,_ in L]),'headx photos %.2f model %.2f'%(hp,hr),flush=True)
    except Exception as ex: print(k,'ERR',ex,flush=True)
n=len(tiles);C=7;W=Image.new('RGB',(C*S*Z,((n+C-1)//C)*S*Z))
for i,t in enumerate(tiles): W.paste(t,((i%C)*S*Z,(i//C)*S*Z))
W.save(sys.argv[1],quality=90)
