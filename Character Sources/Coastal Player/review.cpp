// CPU orthographic review. GLB final positions from the actual shipped animation mixer.
#include <cmath>
#include <algorithm>
using namespace std;
using V = float __attribute__((ext_vector_type(3)));
inline float dot(V a,V b){ V c=a*b; return c.x+c.y+c.z;}
inline V vec(float *a){return V{a[0],a[1],a[2]};}
extern "C" void draw(int width,int height,float* pixels,float* depth,int nf,int* tris,float* v,float* n,float* uv,float* rgb,int tw,int th,unsigned char* tex) {
 for(int face=0;face<nf;face++){
   int a=tris[face*3],b=tris[face*3+1],c=tris[face*3+2];
   V q=vec(v+a*3),r=vec(v+b*3),s=vec(v+c*3);
   int x0=max(0,int(floor(min({q.x,r.x,s.x})))),x1=min(width-1,int(ceil(max({q.x,r.x,s.x}))));
   int y0=max(0,int(floor(min({q.y,r.y,s.y})))),y1=min(height-1,int(ceil(max({q.y,r.y,s.y}))));
   V h=r-q,k=s-q;
   float den=h.x*k.y-h.y*k.x;
   if(abs(den)<1.e-7f)continue;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float j=((x-q.x)*k.y-(y-q.y)*k.x)/den,l=(h.x*(y-q.y)-h.y*(x-q.x))/den,i=1-j-l;
      if(min({i,j,l}) < -1.e-5f)continue;
      float z=q.z+j*h.z+l*k.z;
      int index=y*width+x;
      if(z<=depth[index])continue;
      depth[index]=z;
      V nm=vec(n+3*a)*i+vec(n+3*b)*j+vec(n+3*c)*l;
      nm/=sqrt(max(dot(nm,nm),1.e-8f));
      if(nm.z<0)nm=-nm;
      float u=uv[a*2]*i+uv[b*2]*j+uv[c*2]*l,w=uv[a*2+1]*i+uv[b*2+1]*j+uv[c*2+1]*l;
      int tx=min(tw-1,int((u-floor(u))*tw)),ty=min(th-1,int((w-floor(w))*th));
      auto p=tex+3*(ty*tw+tx);
      V col=(vec(rgb+3*a)*i+vec(rgb+3*b)*j+vec(rgb+3*c)*l)*V{float(p[0]),float(p[1]),float(p[2])};
      float light=.54f+.56f*max(0.f,dot(nm,V{-.47f,.69f,.55f}))+.12f*max(0.f,dot(nm,V{.65f,.3f,.5f}));
      float rim=.28f*max(0.f,dot(nm,V{.72f,.51f,-.31f}));
      V color=col*light+V{180.f,189.f,193.f}*rim;
      for(int t=0;t<3;t++) pixels[3*index+t]=color[t];
   }
 }
}

// Orthographic ground receiver with a metric modular paving pattern.
// Screen coordinates are lifted onto the world plane before shading so
// the floor remains fixed as the camera and subject move independently.
extern "C" void promenade(int width,int height,float* pixels,float scale,
                            float cx,float cy,float cz,float co,float si,float tilt) {
 const float sine=sin(tilt),cosine=cos(tilt);
 for(int y=0;y<height;y++){
   float depth=((y-height*.5f)/scale-cy*cosine)/sine;
   float haze=clamp((-depth-1.f)/7.f,0.f,1.f);
   for(int x=0;x<width;x++){
     float horizontal=(x-width*.5f)/scale;
     float X=horizontal*co+depth*si+cx,Z=-horizontal*si+depth*co+cz;
     float tileX=floor(X*2),tileZ=floor(Z*2+.5f*(int(tileX)&1));
     float u=X*2-tileX,v=Z*2+.5f*(int(tileX)&1)-tileZ;
     float seam=min(min(u,1-u),min(v,1-v));
     float grain=sin(tileX*32.7f+tileZ*12.3f)*4.f;
     float tone=grain-32*clamp(1-seam*105,0.f,1.f)+6*clamp(1-abs(seam-.016f)*190,0.f,1.f);
     float filmic=1.f-.035f*horizontal*horizontal;
     V rgb=V{221.f,214.f,197.f}+tone;
     if(abs(X+.62f)<.019f)rgb=V{195.f,154.f,81.f};
     if(abs(X-.5f)<.025f && abs(v-.5f)<.01f)rgb=V{168.f,160.f,141.f};
     rgb=rgb*filmic*(1-haze)+haze*V{199.f,214.f,214.f};
     for(int k=0;k<3;k++)pixels[3*(y*width+x)+k]=rgb[k];
   }
 }
}
extern "C" void sunshade(int width,int height,float* shadow,int nf,int* faces,float* uv) {
 for(int i=0;i<nf;i++){
   auto p=uv+2*faces[3*i], q=uv+2*faces[3*i+1], r=uv+2*faces[3*i+2];
   int x0=max(0,int(floor(min({p[0],q[0],r[0]})))),x1=min(width-1,int(ceil(max({p[0],q[0],r[0]}))));
   int y0=max(0,int(floor(min({p[1],q[1],r[1]})))),y1=min(height-1,int(ceil(max({p[1],q[1],r[1]}))));
   float ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],den=ax*by-ay*bx;
   if(abs(den)<1.e-8)continue;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
     float u=((x-p[0])*by-(y-p[1])*bx)/den;
     float v=((y-p[1])*ax-(x-p[0])*ay)/den;
     if(min({u,v,1-u-v})>=-1.e-4)shadow[y*width+x]=1;
   }
 }
}
