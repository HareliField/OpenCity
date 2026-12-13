// Instrument the same triangle test as Fabric Lab, reporting the affected faces.
#include "../Character Build Test/Field Jacket/solver/verify.cpp"
extern "C" void pairs(int nc, Point *cloth, int nf, Tri *cf, int nb, Point *body, int nt, Tri *bf, double gap, int *counts, bool self) {
  Tree t;
  vector<V> p(body, body + nb);
  vector<V> centers;
  for (int i=0;i<nt;i++) {
    Tri f=bf[i];
    centers.push_back(p[f.a]+p[f.b]+p[f.c]);
    t.tri.push_back(f);t.order.push_back(i);
  }
  t.build(0,nt,centers);
  t.refit(p);
  for (int i = 0; i < nf; i++){
    Tri f=cf[i];
    auto tri=[](Tri q,Point *src){return Moving{{src[q.a],src[q.b],src[q.c]},{src[q.a],src[q.b],src[q.c]}};};
    Moving a=tri(f,cloth);
    auto check=[&](Tri g,int j){
      if(self){
        if(j<=i)return;
        for(int x:{f.a,f.b,f.c})for(int y:{g.a,g.b,g.c})if(x==y)return;
      }
      if(!clearPair(a,tri(g,body),gap,0)){counts[i]++;if(self)counts[j]++;}
    };t.query(0,a.box().expand(gap),check);
  }
}

// Continuous piecewise-linear sweeps. The narrow phase and its tolerance
// are the same subdivision test used by Fabric Lab's native verifier.
static double crossing(const Moving& a,const Moving& b) {
  V hit[6];
  int used=0;
  auto edges=[&](const Moving& x,const Moving& y) {
    V u=y.q[1]-y.q[0],v=y.q[2]-y.q[0],n=cross(u,v);
    if(sq(n)<1e-24)return;
    for(int k=0;k<3;k++){
      V p=x.q[k],d=x.q[(k+1)%3]-p;
      double den=dot(n,d);
      if(fabs(den)<1e-17)continue;
      double t=dot(y.q[0]-p,n)/den;
      if(t<0||t>1)continue;
      V q=p+t*d,r=q-y.q[0];
      double s=dot(cross(r,v),n)/sq(n),z=dot(cross(u,r),n)/sq(n);
      if(s>=0&&z>=0&&s+z<=1) hit[used++]=q;
    }
  };
  edges(a,b);edges(b,a);
  double length=0;
  for(int i=0;i<used;i++)for(int j=0;j<i;j++)length=max(length,len(hit[i]-hit[j]));
  return length;
}
extern "C" void sweep(Point* av,Point* aw,int nf,Tri* cf,Point* bv,Point* bw,int nt,Tri* bf,int self,double* out) {
  if(nt==0||nf==0)return;
  auto motion=[](Tri t,Point* x,Point* y){ return Moving{{x[t.a],x[t.b],x[t.c]},{y[t.a],y[t.b],y[t.c]}};};
  Tree tree;
  vector<V> centers;
  for(int i=0;i<nt;i++) {
    auto b=motion(bf[i],bv,bw);
    auto box=b.box();
    centers.push_back(box.lo+box.hi);
    tree.tri.push_back(bf[i]);tree.order.push_back(i);
  }
  tree.build(0,nt,centers);
  for(int i=int(tree.nodes.size())-1;i>=0;--i){
    auto& n=tree.nodes[i];
    if(n.idx>=0)n.box=motion(bf[n.idx],bv,bw).box();
    else {
      auto l=tree.nodes[n.l].box,r=tree.nodes[n.r].box;
      n.box={low(l.lo,r.lo),high(l.hi,r.hi)};
    }
  }
  constexpr double gap=1.e-6;
  for(int i=0;i<nf;i++) {
    Tri f=cf[i];
    auto a=motion(f,av,aw);
    auto check=[&](Tri q,int j){
      if(self){
        if(j<=i)return;
        for(int x:{f.a,f.b,f.c})for(int y:{q.a,q.b,q.c})if(x==y)return;
      }
      auto b=motion(q,bv,bw);
      if(clearPair(a,b,gap,8))return;
      out[1]++;
      auto lastA=a,lastB=b;
      for(int k=0;k<3;k++){lastA.p[k]=a.q[k];lastB.p[k]=b.q[k];}
      if(!clearPair(lastA,lastB,gap,0)){
        out[0]++;
        out[2]=max(out[2],crossing(a,b)*1000.);
        out[3]=i;out[4]=j;
      }
    };
    tree.query(0,a.box().expand(gap),check);
  }
}
