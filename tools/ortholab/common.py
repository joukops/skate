"""Shared settings for the island ground-texture lab (tools/ortholab).
Game-local metres: x east, z south, same equirectangular projection as tools/ortho.mjs and the game."""
import math, os
LAT0, LON0 = 60.1850, 24.9760
KX, KZ = 111320 * math.cos(LAT0 * math.pi / 180), 110540
def PJ(lat, lon): return ((lon - LON0) * KX, -(lat - LAT0) * KZ)
def UN(x, z): return (LAT0 - z / KZ, LON0 + x / KX)
TS = 102.4          # processing tile, metres
PX = 2048           # pixels per tile edge at 5 cm
YEARS = ['2026_5cm', '2025_5cm', '2024_5cm', '2023_5cm', '2022_5cm', '2021_5cm', '2019_5cm']
WMS = 'https://kartta.hel.fi/ws/geoserver/avoindata/wms'
WORK = os.environ.get('OLAB', '/tmp/olab')
# the three islands, lat/lon boxes (Korkeasaari includes its bridge landings; Hylkysaari is the island south of it)
AREAS = {
  'korkeasaari': (60.1702, 24.9785, 60.1776, 24.9945),
  'mustikkamaa': (60.1775, 24.9800, 60.1840, 25.0030),
}
def tiles_of(area):
    s, w, n, e = AREAS[area]; x0, z1 = PJ(s, w); x1, z0 = PJ(n, e)
    return [(i, j) for i in range(math.floor(x0 / TS), math.ceil(x1 / TS)) for j in range(math.floor(z0 / TS), math.ceil(z1 / TS))]
def tile_bbox(i, j):
    la1, lo0 = UN(i * TS, j * TS); la0, lo1 = UN((i + 1) * TS, (j + 1) * TS)
    return lo0, la0, lo1, la1
