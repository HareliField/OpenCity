from review import *

class Contacts:
    def __init__(self):
        with tempfile.TemporaryDirectory() as tmp:
            lib=Path(tmp)/'check.dylib'
            subprocess.run(['clang++','-dynamiclib','-O3','-std=c++20',str(HERE/'pairs.cpp'),'-o',str(lib)],check=True)
            self.lib=C.CDLL(str(lib))
            self.lib.sweep.restype=None
            self.fn=self.lib.pairs
            self.fn.restype=None
    def sweep(self,v,p,f,u,q,g,selftest=False):
        v,p,u,q=(np.ascontiguousarray(arr,'d') for arr in (v,p,u,q))
        out=np.zeros(5,'d')
        self.lib.sweep(pointer(v),pointer(p),len(f),pointer(f),pointer(u),pointer(q),len(g),pointer(g),int(selftest),pointer(out))
        return out
    def pairs(self,v,f,u,g,selftest=False,eps=1.e-6):
        v=np.ascontiguousarray(v,'d')
        u=np.ascontiguousarray(u,'d')
        n=np.zeros(len(f),'i')
        self.fn(len(v),pointer(v),len(f),pointer(f),len(u),pointer(u),len(g),pointer(g),C.c_double(eps),pointer(n),C.c_bool(selftest))
        return n

if __name__=='__main__':
    check=Contacts()
    r=Review()
    for name,frame in [(None,0),('idle',0),('run',8)]:
        p=r.pose(name,frame)
        for a,b in [('Field','Field'),('Field','Crew'),('Crew','Crew'),('Field','Body'),('Crew','Body'),('Twill','Twill'),('Field','Twill'),('Crew','Twill'),('Twill','Socks')]:
            v,f=p[a][0],r.parts[a]['f']
            n=check.pairs(v,f,p[b][0],r.parts[b]['f'],a==b)
            if n.any():
                pts=r.parts[a]['v'][f[n>0]].mean(1)
                ids=np.unique(f[n>0])
                print(name,a,b,n.sum(),len(ids),np.round([pts.min(0),pts.max(0)],3).tolist(),ids[:6],ids[-6:])
