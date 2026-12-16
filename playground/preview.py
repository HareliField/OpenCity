from pathlib import Path
import sys
from functools import partial
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'commonstreet/tools'))
from serve import GameServer,PreviewHandler
site=Path(__file__).parent
class Site(PreviewHandler):
 def do_POST(self):
    if self.path!='/early-access':return super().do_POST()
    import sqlite3,re
    if self.headers.get('Origin')!='http://127.0.0.1:8743' or self.headers.get('Host')!='127.0.0.1:8743' or self.headers.get_content_type()!='text/plain':return self.send_error(403)
    length=self.headers.get('Content-Length','')
    if not length.isdecimal() or not 1<=int(length)<=254:return self.send_error(400)
    email=self.rfile.read(int(length)).decode('utf8','replace').strip()
    if not re.fullmatch(r'[^@\s]+@[^@\s]+[.][^@\s]+',email):return self.send_error(400)
    folder=Path.home()/'.local/share/commonstreet/early-access'
    folder.mkdir(parents=True,exist_ok=True,mode=0o700)
    db=sqlite3.connect(folder/'signups.sqlite')
    try:
     with db:
      db.execute('CREATE TABLE IF NOT EXISTS signups(email TEXT PRIMARY KEY COLLATE NOCASE, created TEXT DEFAULT CURRENT_TIMESTAMP)')
      db.execute('INSERT OR IGNORE INTO signups(email) VALUES(?)',(email,))
    finally:db.close()
    self.send_response(204)
    self.end_headers()
 def translate_path(self,path):
    url=urlsplit(path).path
    if url in ('/','/index.html'):return str(site/'index.html')
    if url in ('/mare.jpg','/account.js','/account.css','/player.jpg','/market.jpg','/city.jpg','/street.jpg','/models.js','/play.js','/play.css'):return str(site/url[1:])
    return super().translate_path('/index.html' if url=='/game.html' else path)
 def list_directory(self,path):return self.send_error(404)
 def log_message(self,*args):pass
with GameServer(('127.0.0.1',8743),partial(Site,directory=str(root/'commonstreet'))) as server:server.serve_forever()
