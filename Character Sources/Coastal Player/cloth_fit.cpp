// The reusable Fabric Lab metric is applied after armature evaluation.
// The target surface carries the current pose, the pattern carries its lengths.
#define FABRIC_GENERIC 1
#define FABRIC_PAIRS 0
#define FABRIC_MASS .34
#define FABRIC_DRAG 1.14
#define FABRIC_BEND .024
#define FABRIC_SKIN .32
#define FABRIC_SELF .36
#include "../Character Build Test/Field Jacket/solver/physics.cpp"
#include <dispatch/dispatch.h>
extern "C" void fit(int n,Point *rest,int nf,Tri *faces,int ne,int* links,int frames,Point *out,Point *targets,double* pull,int nb,Point *body,int nt,Tri *skin,int iters,double strength,double cap) {
  dispatch_apply(3,dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^(size_t thread) {
    for(int k=thread;k<frames;k+=3){
      Sim s; s.nc=n;
      for(int i=0;i<n;i++)s.p.push_back(rest[i]);
      s.cloth.init(faces,nf,0,s.p);
      s.prepare();
      for(int i=0;i<ne;i++){
        int a=links[2*i],b=links[2*i+1];
        s.stretch.push_back({a,b,len(s.p[a]-s.p[b])});
      }
      s.initHinges();
      for(auto h:s.hinges)s.bend.push_back({h.c,h.d,len(s.p[h.c]-s.p[h.d])});
      Point *pose=out+n*k;
      Point *goal=targets+n*k;
      // The moving skin has already supplied the contact forces in the
      // native pass. Retain the current sides of the self-contact pairs.
      s.selfGap=.0018;
      s.nearGap=.008;
      s.bodyGap=.001;
      for(int i=0;i<nb;i++)s.p.push_back(body[k*nb+i]);
      s.body.init(skin,nt,n,s.p);
      for(int i=0;i<n;i++)s.p[i]=pose[i];
      s.fold(true);
      s.gather();
      for(int iter=0;iter<iters;iter++){
        double t=double(iter)/iters;
        if (t<.47){
          for(int i=0;i<n;i++){
            s.p[i]+=strength*(1-2*t)*(V(pose[i])-s.p[i]);
            s.p[i]+=pull[i]*(1.-t)*(V(goal[i])-s.p[i]);
          }
          s.solveYarns(s.stretch);
          if(iter%4==0)s.fold(false);
          if(iter%2==0)s.guardFolds();
        }else{
          if(t<.81 && iter%3==0)s.guardFolds();
          if(t<.81 && iter%8==0)s.fold(false);
          if(s.limit(cap)<cap+.0002 && t>.81){s.solveContacts(false);break;}
        }
        s.solveContacts(false);
        if(iter==15||iter==iters/2)s.gather();
      }
      for(int i=0;i<n;i++)pose[i]={s.p[i].x,s.p[i].y,s.p[i].z};
    }
  });
}

// Short local corrections for isolated, residual high-strain edges. All
// limits use the original cut, in metres. Edges shorter than the cap stay free.
extern "C" void soften(int n,Point* p,int count,int* edges,Point* rest,int frames,double cap,int iterations) {
  vector<double> limit;
  for(int i=0;i<count;i++)limit.push_back(cap*len(V(rest[edges[2*i]])-V(rest[edges[2*i+1]])));
  dispatch_apply(3,dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^(size_t thread){
    for(int k=thread;k<frames;k+=3){
      Point *v=p+n*k;
      for(int iter=0;iter<iterations;iter++)for(int i=0;i<count;i++) {
        Point& u=v[edges[i*2]];Point& z=v[edges[i*2+1]];
        V d=V(z)-V(u);
        double l=limit[i];
        if(sq(d)<=l*l)continue;
        d*=.52*(1-l/len(d));
        u.x+=d.x;u.y+=d.y;u.z+=d.z;
        z.x-=d.x;z.y-=d.y;z.z-=d.z;
      }
    }
  });
}
