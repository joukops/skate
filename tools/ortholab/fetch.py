"""Download every orthophoto year for the given tiles at 5 cm (2048 px per 102.4 m tile).
usage: python3 fetch.py korkeasaari [mustikkamaa ...] | i,j i,j ..."""
import sys, os, time, urllib.request, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(__file__)); from common import *
def get(y, i, j):
    f = f'{WORK}/raw/{y}/{i}_{j}.jpg'
    if os.path.exists(f) and os.path.getsize(f) > 5000: return f
    os.makedirs(os.path.dirname(f), exist_ok=True)
    lo0, la0, lo1, la1 = tile_bbox(i, j)
    u = f'{WMS}?service=WMS&version=1.1.1&request=GetMap&layers=avoindata:Ortoilmakuva_{y}&styles=&srs=EPSG:4326&bbox={lo0},{la0},{lo1},{la1}&width={PX}&height={PX}&format=image/jpeg'
    for a in range(5):
        try:
            r = urllib.request.urlopen(u, timeout=120); b = r.read()
            if 'jpeg' in r.headers.get('content-type', '') and len(b) > 5000:
                open(f + '.part', 'wb').write(b); os.replace(f + '.part', f); return f
        except Exception as e: print('retry', y, i, j, e)
        time.sleep(3 * (a + 1))
    print('FAILED', y, i, j)
T = []
for a in sys.argv[1:]:
    T += [tuple(map(int, a.split(',')))] if ',' in a else tiles_of(a)
jobs = [(y, i, j) for (i, j) in T for y in YEARS]
with cf.ThreadPoolExecutor(4) as ex:
    for n, _ in enumerate(ex.map(lambda q: get(*q), jobs)):
        if n % 20 == 0: print(n, '/', len(jobs), flush=True)
