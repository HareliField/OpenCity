// Sparse closest-surface projection near the crew rib and the end of the sleeve.
#include "../Character Build Test/Field Jacket/solver/physics.cpp"
inline V closest(V p,V a,V b,V c) {
    V u=b-a,v=c-a,q=p-a;
    const double A=dot(u,u),B=dot(u,v),D=dot(v,v),X=dot(q,u),Y=dot(q,v),det=A*D-B*B;
    if(det>1.e-19){
      double s=(D*X-B*Y)/det,t=(A*Y-B*X)/det;
      if(s>=0&&t>=0&&s+t<=1)return a+s*u+t*v;
    }
    auto line=[](V q,V x,V y){V d=y-x;return x+clamp(dot(q-x,d)/max(1.e-20,dot(d,d)),0.,1.)*d;};
    V r=line(p,a,b),s=line(p,b,c),t=line(p,c,a);
    if(sq(s-p)<sq(r-p))r=s;
    return sq(t-p)<sq(r-p)?t:r;
}
extern "C" void project_neck(int nc,Point *cloth,int nb,Point *body,int nt,Tri *bf,double *weight,double *release) {
    vector<V> p(body,body+nb),centers;Tree tree;
    for(int i=0;i<nt;i++){
      auto f=bf[i];centers.push_back(p[f.a]+p[f.b]+p[f.c]);
      tree.order.push_back(i);tree.tri.push_back(f);
    }
    tree.build(0,nt,centers);tree.refit(p);
    for(int i=0;i<nc;i++){
      if(weight[i]<=0)continue;
      V q=cloth[i],point{},normal{};double best=.062*.062;
      auto projection=[&](Tri f,int j) {
        V a=p[f.a],b=p[f.b],c=p[f.c];
        V x=closest(q,a,b,c);double d=sq(q-x);
        if(d<best){
          point=x;normal=Sim::turn(b-a,c-a);
          normal/=max(len(normal),1.e-15);best=d;
        }
      };
      for(double radius:{.008,.018,.037,.062}){
          tree.query(0,Box{q-radius,q+radius},projection);
          if(best<radius*radius)break;
      }
      if(best>=.062*.062)continue;
      V direction=q-point;
      if(dot(direction,normal)>0)direction/=max(1.e-10,len(direction));
      else direction=normal;
      double distance=dot(q-point,direction);
      double pull=distance<.004?.004-distance:-release[i]*max(0.,distance-.006);
      V y=q+pull*weight[i]*direction;
      cloth[i]={y.x,y.y,y.z};
    }
}
