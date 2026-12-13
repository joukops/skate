import subprocess,sys,json
from PIL import Image
sps=sys.argv[1].split(',')
def meas(f):
    im=Image.open(f).convert('RGB');W,H=im.size;sky=im.getpixel((3,3));gr=im.getpixel((3,H-3));px=[]
    for y in range(0,H,2):
        for x in range(0,W,2):
            p=im.getpixel((x,y))
            if sum(abs(a-b) for a,b in zip(p,sky))>30 and sum(abs(a-b) for a,b in zip(p,gr))>30 and y<H*.62: px.append(p)
    n=len(px) or 1;return [round(sum(c)/n,1) for c in zip(*px)],len(px)
out={}
for sp in sps:
    r={}
    for lod,q in [('near',''),('mid','&mid=1'),('far','&far=1')]:
        f=f'/tmp/labs/lc_{sp}_{lod}.png'
        subprocess.run(['node','/tmp/labs/shot.js',f,f'sp={sp}&d=60&ty=9&h=9'+q,'500','500'],cwd='/tmp/labs',capture_output=True,timeout=150)
        r[lod]=meas(f)
    out[sp]=r;print(sp,r,flush=True)
json.dump(out,open('/tmp/labs/lodcol.json','w'))
