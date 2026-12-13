import json,re,sys
# update LODK in the template from the latest measurement: multiply the existing factor by (near/x)^2
p='/home/user/skate/tools/src/skate_tpl.html';s=open(p).read()
m=re.search(r"const LODK=(\{.*?\});",s);K=json.loads(re.sub(r"(\w+):",r'"\1":',m.group(1))) if m.group(1)!='{}' else {}
M=json.load(open('/tmp/labs/lodcol.json'))
for sp,r in M.items():
    n=r['near'][0];k=K.get(sp,[1]*6)
    for j,lod in enumerate(['mid','far']):
        x=r[lod][0]
        for c in range(3): k[j*3+c]=round(max(.3,min(3,k[j*3+c]*(n[c]/max(1,x[c]))**1.2)),3)
    K[sp]=k
txt='{'+','.join(f"{a}:[{','.join(str(v) for v in b)}]" for a,b in K.items())+'}'
s=s[:m.start(1)]+txt+s[m.end(1):];open(p,'w').write(s);print(txt)
