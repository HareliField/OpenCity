"""Local play edition: the complete walkable coastal grid with one simulation.

    python3 commonstreet/tools/compact_city.py --port 8848

Only a loopback connection may play this review. The ordinary server, full
city index and workshop keep their existing startup paths. No upload routes.
"""
from argparse import ArgumentParser
from functools import partial
from io import BytesIO
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit
from serve import GameHandler, GameServer, root
from verve_preview import preview_index

GAME = root / "commonstreet"
PROFILE = dict(city="compact",district="verve",revision="street",q="2",activity="walk",
               hour="10.15",weather="clouds",arrival="verve",walk="follow",bakery="1",pickup="review",produce="review",
               planting="review",supply="review",stride="review",branch="review",
               hospitality="review",home="review",vinyl="review",swell="review",
               beacon="review",reach="review",quay="review",garage="review",
               laundry="trial",ida="review",staff="trial",charts="review",
               exercise="review",contact="review")
EXTRA = {
    "core":("streets/compact-plan",),
    "scenery/city-vegetation":("scenery/compact-foliage",),
    "places/freight-review":("places/coast-transit",),
    "main":("places/quay-market","streets/lantern-services","streets/lantern-gardens",
            "streets/lantern-lane","streets/compact-fronts","streets/home-entrances","places/public-reception",
            "places/pier-beach","places/market-street","places/civic-fronts","places/ferry-courts","places/park-pavilion","places/tide-florist","places/bay-verandas","residents/compact-neighbors","streets/portico","streets/verve-commons","places/urban-works",
            "streets/compact-render","places/compact-facilities","ui/compact-guide"),
}

def page(game=GAME):
    text=preview_index(game,bakery=True,estate=True).decode()
    for anchor,items in EXTRA.items():
        marker=f'<script src="js/{anchor}.js"></script>'
        assert text.count(marker)==1,anchor
        tags=''.join(f'<script src="js/{k}.js"></script>\n' for k in items if (game/'js'/(k+'.js')).is_file())
        text=text.replace(marker,tags+marker)
    text=text.replace('<title>Commonstreet</title>', '<title>Commonstreet · The coastal city</title>')
    if (game/'css/compact-guide.css').exists():
        text=text.replace('</head>','<link rel="stylesheet" href="css/compact-guide.css">\n</head>')
    return text.encode()

class CoastHandler(GameHandler):
    def list_directory(self,path):
        return self.send_error(403)
    def log_message(self,fmt,*args):
        if len(args)<2 or str(args[1]) not in ('200','304','302'):
            super().log_message(fmt,*args)
    def send_head(self):
        u=urlsplit(self.path)
        if self.headers.get('Host','').split(':')[0] not in ('127.0.0.1','localhost'):
            return self.send_error(403)
        if u.path not in ('/','/index.html'):
            return super().send_head()
        self.game_source=True
        args=dict(parse_qsl(u.query))
        params={**PROFILE,**{k:v for k,v in args.items() if k in {
            'activity','hour','weather','agent','profile','frames','camera','visit','arrival',
            'season','plants','near','stride','signage','blocks','route','traffic','probe','estate','mode',
            'timings','batches','staffView','compactRender','probeFaces','walk','shower','districtArt','target','frameBudget'}}}
        if params.get('estate')=='1':params.pop('estate')
        if params!=args or u.path=='/':
            self.send_response(302)
            self.send_header('Location','/index.html?'+urlencode(params))
            self.send_header('Content-Length','0')
            self.end_headers()
            return None
        body=page(Path(self.directory))
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Referrer-Policy','same-origin')
        self.end_headers()
        return BytesIO(body)

if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=8848)
    port=parser.parse_args().port
    with GameServer(('127.0.0.1',port),partial(CoastHandler,directory=str(GAME))) as server:
        print(f'Commonstreet local coastal city at http://127.0.0.1:{port}/',flush=True)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
