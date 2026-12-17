/* ================= core: utils, renderer, sky, fog, post-processing ================= */
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a),rint=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const lerpA=(a,b,t)=>a+wrapA(b-a)*t;
let SEED=1337;const srnd=()=>{SEED=(SEED*16807)%2147483647;return(SEED-1)/2147483646;};const srange=(a,b)=>a+srnd()*(b-a),spick=a=>a[Math.floor(srnd()*a.length)];
const cityInteger=(min,max)=>Math.floor(srange(min,max+1));
const V3=THREE.Vector3;const unitBox=new THREE.BoxGeometry(1,1,1);
// Utility and parcel IDs keep the source grid. The bounded coastal city
// ends at its own eastern road, with a real promenade between road and sea.
const ORIGINAL_GRID=8,N=16,CELL=64,HALF=8,W=globalThis.CompactCity?.width??N*CELL,S=W+16,LANE=4,SW=4;
const isMobile=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/.test(navigator.userAgent);
const qp=new URLSearchParams(location.search);
const GRAPHICS_LEVELS=['Low','Medium','High'];
// The public game always starts adaptive. Explicit URLs pin a diagnostic run.
const graphicsOverride=qp.get('q');
let graphicsMode=['0','1','2'].includes(graphicsOverride)?graphicsOverride:'auto';
const QUALITY={level:graphicsMode==='auto'?1:Number(graphicsMode),scale:1};
function applyQuality(){
 const L=QUALITY.level;
 // Mobile Auto keeps the Medium drawing buffer and AA. Budget secondary
 // passes and distant geometry independently from the display scale.
 QUALITY.mobileAuto=(isMobile||qp.get('profile')==='1'&&qp.get('phone')==='1')&&graphicsMode==='auto'&&!qp.has('district')&&!globalThis.CompactCity;
 QUALITY.busy=false;
 QUALITY.physical=L>=2;QUALITY.refl=L>=1&&!QUALITY.mobileAuto;QUALITY.bloom=L>=1&&!QUALITY.mobileAuto;QUALITY.msaa=L>=2?4:(L>=1?2:0);QUALITY.pr=Math.min(devicePixelRatio,L>=2?1.75:L>=1?1.2:.9)*QUALITY.scale;QUALITY.shadow=L>=2?2048:1024;QUALITY.reflScale=L>=2?.5:.33;QUALITY.peds=L>=2?26:L>=1?18:12;}
applyQuality();
const LOWSHADOW=QUALITY.level<2;
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];}
function ctex(c,rep,srgb=true){const t=new THREE.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function lin(h){return new THREE.Color(h).convertSRGBToLinear();}

/* ---- renderer ---- */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
const GL2=renderer.capabilities.isWebGL2;
const POST=GL2&&renderer.extensions.has('EXT_color_buffer_float');
renderer.setPixelRatio(QUALITY.pr);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=POST?THREE.LinearEncoding:THREE.sRGBEncoding;renderer.toneMapping=POST?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.physicallyCorrectLights=false;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(60,1,.12,2600);camera.layers.enable(2);
const muzzleL=new THREE.PointLight(0xffc070,0,14,2);scene.add(muzzleL);
// The occupied car's two low beams illuminate nearby solid surfaces.
const drivingLights=Array.from({length:2},()=>new THREE.SpotLight(0xffedcf,0,40,.36,.82,1));
for(const lamp of drivingLights)scene.add(lamp,lamp.target);
const boomL=new THREE.PointLight(0xff8a30,0,60,2);scene.add(boomL);
/* ---- planar reflection for wet ground ---- */
const REFL={rt:null,cam:new THREE.PerspectiveCamera(),frustum:new THREE.Frustum(),viewProjection:new THREE.Matrix4(),
 waterBounds:[],last:-Infinity,on:false,uniforms:{tRefl:{value:null},reflMat:{value:new THREE.Matrix4()},reflOn:{value:0}}};
function reflResize(w,h){
 REFL.rt?.dispose();
 REFL.last=-Infinity;
 if(!QUALITY.refl){
  REFL.rt=null;REFL.on=false;REFL.uniforms.tRefl.value=null;REFL.uniforms.reflOn.value=0;return;
 }
 const s=QUALITY.reflScale;
 REFL.rt=new THREE.WebGLRenderTarget(Math.max(64,w*s|0),Math.max(64,h*s|0),{type:POST?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 REFL.uniforms.tRefl.value=REFL.rt.texture;REFL.on=true;REFL.uniforms.reflOn.value=1;}
const _rtv=new V3(),_rn=new V3(0,1,0),_rl=new V3(),_rq=new THREE.Vector4(),_rp=new THREE.Plane(),_rc=new THREE.Vector4();
const ROAD_MIRROR_POINT=new V3(0,.016,0);
function capturePlanar(rc,target,matrix,normal,point,windowFace){
 const c=camera;
 rc.copy(c);
 rc.position.copy(c.position).addScaledVector(normal,-2*(normal.dot(c.position)-normal.dot(point)));
 _rl.set(0,0,-1).applyQuaternion(c.quaternion).reflect(normal).add(rc.position);
 _rtv.set(0,1,0).applyQuaternion(c.quaternion).reflect(normal);
 rc.up.copy(_rtv);rc.lookAt(_rl);rc.updateMatrixWorld();rc.projectionMatrix.copy(c.projectionMatrix);
 matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 matrix.multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
 _rp.setFromNormalAndCoplanarPoint(normal,point).applyMatrix4(rc.matrixWorldInverse);
 _rc.set(_rp.normal.x,_rp.normal.y,_rp.normal.z,_rp.constant);
 const pm=rc.projectionMatrix;
 _rq.set((Math.sign(_rc.x)+pm.elements[8])/pm.elements[0],(Math.sign(_rc.y)+pm.elements[9])/pm.elements[5],-1,(1+pm.elements[10])/pm.elements[14]);
 _rc.multiplyScalar(2/_rc.dot(_rq));pm.elements[2]=_rc.x;pm.elements[6]=_rc.y;pm.elements[10]=_rc.z+1;pm.elements[14]=_rc.w;
 rc.layers.mask=c.layers.mask;rc.layers.enable(1);
 const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate,hidden=REFL.hide.filter(o=>o.visible);
 renderer.shadowMap.autoUpdate=false;
 for(const o of hidden)o.visible=false;
 const undo=globalThis.VerveFrame?.fit(rc,target,matrix,windowFace);
 try{
  globalThis.VerveShells?.select(rc);globalThis.VerveOcclusion?.select(scene,rc);
  globalThis.VerveCrowd?.select(scene,rc);globalThis.VerveFittingView?.select(scene,rc);
  globalThis.CompactRender?.select?.(scene,rc,false);
  globalThis.CityView?.selectFull?.(rc,false);
  if(!globalThis.VerveBackdrop?.draw(renderer,scene,rc,target,time)){
   renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,rc);
  }
  globalThis.VerveFrame?.measure?.(scene,renderer,rc,windowFace);
  globalThis.VerveLens?.note(scene,windowFace?'glass':'wet');
 }
 finally{if(globalThis.CityView?.full)CityView.restoreEye();globalThis.CompactRender?.restore?.();globalThis.VerveFittingView?.restore();globalThis.VerveCrowd?.restore();globalThis.VerveOcclusion?.restore();globalThis.VerveShells?.restore();undo?.();renderer.setRenderTarget(prev);for(const o of hidden)o.visible=true;renderer.shadowMap.autoUpdate=shadow;}
}
function renderReflection(t){
 if(!REFL.on)return;
 const u=REFL.uniforms,tex=u.tRefl.value;
 if(climateUniforms.uWetness.value<.008){
  camera.updateMatrixWorld();
  REFL.frustum.setFromProjectionMatrix(REFL.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  if(!REFL.waterBounds.some(bounds=>REFL.frustum.intersectsBox(bounds))){
   u.reflOn.value=0;REFL.last=-Infinity;return;
  }
 }
 // Reproject the last capture between refreshes at Medium quality. Keep fast camera changes responsive.
 if(QUALITY.level===1&&t>REFL.last&&t-REFL.last<.075&&
    camera.position.distanceToSquared(REFL.eye)<4&&Math.abs(camera.quaternion.dot(REFL.orientation))>.996)return;
 if(QUALITY.level===2&&globalThis.VerveFrame&&!VerveFrame.wet(REFL,camera,t))return;
 u.tRefl.value=null;u.reflOn.value=0;
 try{
  capturePlanar(REFL.cam,REFL.rt,u.reflMat.value,_rn,ROAD_MIRROR_POINT);
  REFL.last=t;REFL.eye.copy(camera.position);REFL.orientation.copy(camera.quaternion);
 }
 finally{u.tRefl.value=tex;u.reflOn.value=1;}
}
REFL.hide=[];REFL.eye=new V3();REFL.orientation=new THREE.Quaternion();
/* inject wet-ground reflections into a MeshStandardMaterial */
const WETCODE=`
// Keep sub-texel entropy at city-scale coordinates in 32-bit shader arithmetic.
float hash21(vec2 p){p=fract(mod(p,vec2(251.,257.))*vec2(.10317,.11369));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){return vnoise(p)*.55+vnoise(p*2.1+7.3)*.3+vnoise(p*4.3+3.1)*.15;}`;
function makeWet(mat,opt){opt=opt||{};mat.userData.wet=opt;
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,REFL.uniforms,climateUniforms);sh.uniforms.uWet={value:opt.wet==null?1:opt.wet};
  // Marina's static awnings are registered by palm-corner before first draw.
  // Orient each strip along the hem, with positive y towards the street.
  let hems='';
  if(opt.paving&&!opt.inst&&typeof WEATHER_DETAIL!=='undefined'&&WEATHER_DETAIL){
   for(const s of WEATHER_DETAIL.strips){
    const r=weatherCeilings.find(b=>!b.radius&&b.x0>=s.x&&b.z0>=s.z&&
     b.x1<=s.x+s.width*s.step&&b.z1<=s.z+s.depth*s.step);
    if(!r)continue;
    const south=s.dx===1,rect=south?[r.x0,r.x1,r.z0,r.z1]:[r.z0,r.z1,r.x0,r.x1];
    hems+=`
    wetHem(vWP.${south?'xz':'zx'},uWind.${south?'xy':'yx'},vec4(${rect.map(n=>n.toFixed(4))}),${r.h.toFixed(4)},roof,grain,facingUp,film,pool);`;
   }
  }
  const splash=hems?`
  uniform vec2 uWind;
  void wetHem(vec2 p,vec2 wind,vec4 cloth,float top,float roof,float grit,float up,inout float film,inout float pool){
   // Keep glass returns, higher decks and everything but the footway dry.
   float left=cloth.x-p.x,right=p.x-cloth.y,side=max(left,right);
   float front=p.y-cloth.w,depth=cloth.w-cloth.z;
   float d=max(side,front/min(1.,depth));
   if(d<-.4||d>.28||p.y<=cloth.z||vWP.y<.10||vWP.y>.24||up<=0.||uWetness<=0.)return;
   if(roof>vWP.y+.25&&abs(roof-top)>.032)return;
   // Wind drives splash under the lip. Coarser runoff paths and fine
   // speckling stay fixed on the slab as it dries or the camera moves.
   float inflow=mix(left>right?wind.x:-wind.x,-wind.y,smoothstep(-.06,.06,front-side));
   float drive=uRain*smoothstep(0.,10.,inflow);
   float paths=vnoise(p*vec2(4.3,6.1)),spots=vnoise(p*17.3);
   float fringe=(paths-.5)*.20+(spots-.5)*.105+(grit-.5)*.046;
   float soak=smoothstep(-.12,.09,d+fringe+.08*drive);
   float drip=uRain*smoothstep(.48,.84,paths*.73+spots*.27)*(1.-smoothstep(.02,.19,abs(d)));
   float margin=smoothstep(.04,.22,p.y-cloth.z);
   film=mix(film,uWet*up*uWetness*soak,margin);
   pool+=margin*(.13*drip-.15*(1.-soak));
  }`:'';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec4 vRU;uniform mat4 reflMat;').replace('#include <fog_vertex>','#include <fog_vertex>\nvec4 wp4=modelMatrix*vec4(transformed,1.);'+(opt.inst?'wp4=modelMatrix*instanceMatrix*vec4(transformed,1.);':'')+'vWP=wp4.xyz;vRU=reflMat*wp4;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec4 vRU;uniform sampler2D tRefl;uniform float reflOn;uniform float uWet,uWetness,uRain,uSnowCover,uSeconds,uLamp;'+COVER_SHADER+WETCODE+splash)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float big=${opt.tint?'fbm2(vWP.xz*.06)':'.5'};
    float grain=${opt.paint?'vnoise(vWP.xz*34.)':'.5'};
    float pud=0.,damp=0.,aggregateRidges=.5;
    vec2 grid=abs(mod(vWP.xz+32.,64.)-32.);

    vec2 tangent=grid.x<grid.y?vec2(vWP.z,vWP.x):vWP.xz;
    ${opt.paint?'aggregateRidges=vnoise(tangent*vec2(1.15,5.8));':''}
    float exposed=0.,facingUp=0.;
    if(uWetness>0.||uSnowCover>.015){
    ${opt.tint?'':'big=fbm2(vWP.xz*.06);'}
    ${opt.paint?'':'grain=vnoise(vWP.xz*34.);'}
    float gutter=1.-smoothstep(.0,2.2,abs(min(grid.x,grid.y)-7.35));
    float pool=fbm2(tangent*vec2(.18,.39)+big*2.1)+big*.19+gutter*.15;
    pool+=.026*vnoise(tangent*vec2(1.6,3.4));
    ${hems?'float roof=coverHeight(vWP.xz);exposed=step(roof-.25,vWP.y);':'exposed=step(coverHeight(vWP.xz)-.25,vWP.y);'}
    facingUp=smoothstep(.30,.87,inverseTransformDirection(normalize(vNormal),viewMatrix).y);
    float film=uWet*exposed*facingUp*uWetness;${hems}
    pud=smoothstep(.49,.652,pool)*film;
    damp=film*(.74+.26*big);
    ${opt.road?`// Water collects in aggregate hollows first. As the road dries, each pool recedes at its edges.
    float across=min(grid.x,grid.y),midblock=smoothstep(8.,16.,max(grid.x,grid.y));
    float downhill=smoothstep(2.7,7.5,across);
    float retention=mix(.54,mix(.24,.94,downhill),midblock);
    float wheelPath=1.-smoothstep(.12,.65,abs(min(abs(across-2.),abs(across-6.))-.75));
    ${opt.paint?'':'aggregateRidges=vnoise(tangent*vec2(1.15,5.8));'}
    float basin=pool-.105*(1.-retention)+midblock*.035*wheelPath+.11*(aggregateRidges-.5);
    // Stripe paint and asphalt share the same water level along a crossing.
    float waterLevel=.828-.39*uWetness;
    pud=smoothstep(waterLevel-.031,waterLevel+.058,basin)*smoothstep(.08,.25,uWetness)*exposed*facingUp;
    float saturated=smoothstep(.46,.89,uWetness)*exposed*facingUp;
    float line=abs(across-7.58+.035*sin(tangent.x*1.97));
    float run=(1.-smoothstep(.075,.28,line))*midblock*smoothstep(.33,.79,uWetness);
    float ripples=.86+.14*sin(16.*tangent.x-6.*uSeconds+grain*4.);
    pud=max(pud,max(.37*saturated,run*ripples*exposed*facingUp));
    damp=max(saturated,damp*mix(.73,1.,retention));`:''}
    if(vWP.y<.27 && pud>.001)pud*=1.-.93*groundDrain(vWP.xz);
    roughnessFactor=mix(roughnessFactor,.29+grain*.15,damp*.81);roughnessFactor=mix(roughnessFactor,.055,pud);diffuseColor.rgb*=mix(1.,.60,damp)*mix(1.,.44,pud);
    }
    ${opt.tint?'diffuseColor.rgb*=mix(.78,1.13,big);':''}
    ${opt.paving?`float edgeDist=abs(min(grid.x,grid.y)-8.);
    float splash=(1.-smoothstep(.17,1.87,edgeDist))*smoothstep(.31,.66,fbm2(vWP.xz*vec2(.67,.52)));
    float deposits=smoothstep(.46,.73,fbm2(vWP.xz*.49)+.15*(fbm2(vWP.xz*3.13)-.5));
    diffuseColor.rgb*=mix(vec3(.99,.975,.947),vec3(.63,.60,.54),clamp(deposits*.58+splash*.65,0.,1.));`:''}
    float snow=0.;
    if(uSnowCover>.015 && exposed*facingUp>.01){
     float track=min(abs(min(grid.x,grid.y)-2.),abs(min(grid.x,grid.y)-6.));
     float wear=${opt.road?'(1.-smoothstep(.16,.53,abs(track-.75)))*smoothstep(9.,14.,max(grid.x,grid.y))':'0.'};
     float drift=fbm2(vWP.xz*.53+vec2(big,0.));
     snow=smoothstep(.14,.77,uSnowCover*(.66+.68*big)*(1.-wear*(.54+.17*drift))+.32*(drift-.5))*exposed*facingUp;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.83,.90)*(.82+.12*drift+.06*grain),snow);
     roughnessFactor=mix(roughnessFactor,.92,snow);pud*=1.-snow;damp*=1.-snow;
    }
    ${opt.paint?`float abrasion=fbm2(tangent*vec2(.91,2.8))*.75+grain*.25;
    float aggregate=fbm2(vWP.xz*22.)+vnoise(vWP.xz*69.)*.30;
    if(aggregate<.27+.18*smoothstep(.38,.74,abrasion))discard;
    float trafficWear=smoothstep(.32,.67,abrasion+.16*(aggregateRidges-.5));
    diffuseColor.rgb*=mix(.46,.87,smoothstep(.30,.78,aggregate))*(1.-.26*trafficWear);`:''}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(mix(normal,normalize(vNormal),max(pud*.90,snow*.67)));
    if(pud*uRain${hems?'*exposed':''}>.014){
     vec2 tile=vWP.xz*3.5,cell=floor(tile),local=fract(tile)-.5;
     local-=.45*(vec2(hash21(cell+23.),hash21(cell+5.))-.5);
     float phase=fract(uSeconds*(1.65+.65*hash21(cell))+hash21(cell+49.));
     float radius=length(local),ring=(radius-phase*.50)*51.;
     vec2 slope=local/max(radius,.001)*cos(ring)*exp(-abs(ring)*.50)*(1.-phase)*uRain*pud;
     normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*.11);
    }`)
   .replace('#include <tonemapping_fragment>',`
    {vec3 V=normalize(cameraPosition-vWP);float fr=.035+.965*pow(1.-max(V.y,0.),3.7);float kk=(pud*.93+damp*mix(.22,.30,uLamp)*(1.-pud))*fr*reflOn*(1.-smoothstep(.40,.65,vWP.y));
     if(kk>.002){vec2 dist=(normal-normalize(vNormal)).xy*mix(.016,.005,pud)+vec2(grain-.5,big-.5)*mix(.003,.0012,pud);
      ${opt.road?'dist.y+=(aggregateRidges-.5)*.006*pud;kk*=mix(.78,.94,pud)*mix(.94,1.,uLamp);':''}
      vec4 ru=vRU;ru.xy+=dist*ru.w;vec3 rc=texture2DProj(tRefl,ru).rgb;
      if(pud<.6){vec4 r2=ru;r2.x+=.008*ru.w;vec4 r3=ru;r3.y-=.012*ru.w;rc=(rc+texture2DProj(tRefl,r2).rgb+texture2DProj(tRefl,r3).rgb)/3.;}
      vec2 edge=abs(ru.xy/max(.001,ru.w)-.5);
      float valid=1.-smoothstep(.46,.50,max(edge.x,edge.y));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,rc,clamp(kk*valid,0.,1.));}}
    #include <tonemapping_fragment>`);
  globalThis.VerveRadiance?.noise(sh);
  globalThis.VerveRadiance?.moisture(sh,opt);
 };
 mat.customProgramCacheKey=()=>'wet'+(opt.tint?1:0)+(opt.inst?1:0)+(opt.paint?1:0)+(opt.road?1:0)+(opt.paving?1:0);return mat;}

/* ---- post: HDR target, bloom, filmic tonemap ---- */
const PP={};
function fsq(frag,uniforms){return new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag,depthTest:false,depthWrite:false});}
function postInit(){if(!POST)return;PP.scene=new THREE.Scene();PP.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);PP.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);PP.quad.frustumCulled=false;PP.scene.add(PP.quad);
 PP.bright=fsq(`uniform sampler2D t;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));float k=clamp((l-th)/(l+.0001),0.,1.);gl_FragColor=vec4(min(c*k,vec3(5.)),1.);}`,{t:{value:null},th:{value:1.05}});
 PP.blur=fsq(`uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
 PP.ao=fsq(ContactLight.ambient(16),{sceneDepth:{value:null},inverseProjection:{value:new THREE.Matrix4()},
  texel:{value:new THREE.Vector2()},projScale:{value:new THREE.Vector2()}});
 PP.final=fsq(`uniform sampler2D t;uniform sampler2D b1;uniform sampler2D b2;uniform sampler2D b3;uniform float bs;uniform float ex;uniform float time;uniform float hurt;uniform sampler2D aoMap;uniform sampler2D depthMap;uniform float aoOn;uniform vec2 aoTexel;uniform vec2 nearFar;varying vec2 vUv;
  vec3 aces(vec3 x){mat3 m1=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);mat3 m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);vec3 v=m1*x;vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return clamp(m2*(a/b),0.,1.);}
  ${ContactLight.resolve}
  void main(){vec3 c=resolvedPixel()*sampleAO();vec3 bl=texture2D(b1,vUv).rgb*.5+texture2D(b2,vUv).rgb*.75+texture2D(b3,vUv).rgb*1.;c+=bl*bs;
   c*=ex;c=aces(c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.035);c=pow(c,vec3(1./2.2));
   c=mix(c,c*vec3(.97,1.,1.025)+vec3(.003,.004,.008),1.-smoothstep(.0,.45,l));
   vec2 q=vUv-.5;c*=1.-dot(q,q)*.34;c=mix(c,vec3(.5,0.,0.),hurt*(dot(q,q)*1.6));
   c+=(fract(sin(dot(vUv*vec2(12.9898,78.233)+time,vec2(1.,1.)))*43758.5453)-.5)*.007;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},bs:{value:.42},imageTexel:{value:new THREE.Vector2()},edgeBlend:{value:0},aoOn:{value:0},aoMap:{value:null},depthMap:{value:null},aoTexel:{value:new THREE.Vector2()},nearFar:{value:new THREE.Vector2()},ex:{value:1.02},time:{value:0},hurt:{value:0}});}
function postResize(w,h){if(!POST)return;const pr=renderer.getPixelRatio(),W2=Math.floor(w*pr),H2=Math.floor(h*pr);for(const k of['main','occlusion','b0','b1a','b1b','b2a','b2b','b3a','b3b']){PP[k]?.dispose();PP[k]=null;}
 const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};
 if(QUALITY.msaa&&THREE.WebGLMultisampleRenderTarget&&!globalThis.VerveLens?.edge){PP.main=new THREE.WebGLMultisampleRenderTarget(W2,H2,{type:THREE.HalfFloatType});PP.main.samples=QUALITY.msaa;}else PP.main=new THREE.WebGLRenderTarget(W2,H2,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 PP.main.depthTexture=new THREE.DepthTexture(W2,H2,THREE.UnsignedIntType);
 const mk=s=>new THREE.WebGLRenderTarget(Math.max(8,W2*s|0),Math.max(8,H2*s|0),o);PP.occlusion=mk([.425,.5,.6][QUALITY.level]);
 // ContactLight reads only visibility and depth. Both remain 16-bit
 // floating point at the same resolution and with the same tap count.
 if(globalThis.CityView?.full&&THREE.RGFormat){
  PP.occlusion.texture.format=THREE.RGFormat;
  PP.occlusion.texture.internalFormat='RG16F';
 }
 PP.occlusion.texture.magFilter=PP.occlusion.texture.minFilter=THREE.NearestFilter;
 PP.ao.uniforms.texel.value.set(1/W2,1/H2);
 const fragment=ContactLight.ambient([12,18,28][QUALITY.level]);
 if(PP.ao.fragmentShader!==fragment){PP.ao.fragmentShader=fragment;PP.ao.needsUpdate=true;}
 PP.final.uniforms.imageTexel.value.set(1/W2,1/H2);
 PP.final.uniforms.edgeBlend.value=PP.main.isWebGLMultisampleRenderTarget?0:1;
 globalThis.VerveLens?.apply(PP.final);
 if(QUALITY.bloom){PP.b0=mk(.5);PP.b1a=mk(.25);PP.b1b=mk(.25);PP.b2a=mk(.125);PP.b2b=mk(.125);PP.b3a=mk(.0625);PP.b3b=mk(.0625);}
}
function pass(mat,target){PP.quad.material=mat;renderer.setRenderTarget(target);renderer.render(PP.scene,PP.cam);}
function blurTo(src,a,b){PP.blur.uniforms.t.value=src.texture;PP.blur.uniforms.d.value.set(1/a.width,0);pass(PP.blur,a);PP.blur.uniforms.t.value=a.texture;PP.blur.uniforms.d.value.set(0,1/a.height);pass(PP.blur,b);}
function renderFrame(t){
 if(globalThis.CoastalDisplay?.lost||globalThis.CityTextures?.blocked)return;
 const mark=globalThis.commonstreetFrameProfile?.markPass;
 const eyeActor=globalThis.CompactCity&&camera.userData.pedestrianEye&&player?.c?.root&&
  !globalThis.VerveReview?.state().id&&Math.hypot(camera.position.x-player.pos.x,camera.position.z-player.pos.z)<.4?player.c.root:null;
 const actorVisible=eyeActor?.visible;
 try{
  globalThis.VerveSunFilter?.prime(renderer,scene,sun);
  globalThis.VerveReview?.beforeDraw();
  preparePrecipitation();
  const refresh=CityView.prepare(t);mark?.('prepare');
  globalThis.RoadMirrors?.update(t,player?.car,cameraMode===3);
  mark?.('car');
  renderReflection(t);mark?.('road');
  updateShopReflection(t);mark?.('glass');
  const standardSun=refresh&&!globalThis.VerveShade?.draw(t,renderer,scene,camera,sun,mark);
  if(eyeActor)eyeActor.visible=false;
  CityView.beforeMain(standardSun);
  if(globalThis.StreetLab?.material)scene.overrideMaterial=StreetLab.material;
  if(globalThis.VerveShells){
   if(standardSun){
    // r128 updates these matrices again before drawing its map. Preserve
    // the previous map during the preceding reflection renders.
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.updateMatrices(sun);
   }
   VerveShells.select(camera,standardSun?sun.shadow.camera:null);
   globalThis.VerveOcclusion?.select(scene,camera,standardSun);
   globalThis.VerveCrowd?.select(scene,camera,standardSun);
   globalThis.VerveFittingView?.select(scene,camera,standardSun);
   globalThis.CompactRender?.select?.(scene,camera,standardSun);
  }else if(CityView.full&&QUALITY.level===2){
   globalThis.VerveCrowd?.select(scene,camera,standardSun);
   globalThis.CompactRender?.select(scene,camera,standardSun);
  }
  CityView.selectFull?.(camera,standardSun);
  if(!POST){renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
  if(!globalThis.StreetLayer?.draw(renderer,scene,camera,PP.main,t)&&
     !globalThis.VerveBackdrop?.draw(renderer,scene,camera,PP.main,t,true)&&
     !globalThis.VerveDepth?.draw(renderer,scene,camera,PP.main)){
   renderer.setRenderTarget(PP.main);renderer.clear();renderer.render(scene,camera);
  }
  globalThis.VerveFrame?.measure?.(scene,renderer,camera);
  globalThis.VerveLens?.note(scene,'main');
  mark?.(standardSun?'mainAndSun':'main');
 }finally{
  if(globalThis.StreetLab?.material)scene.overrideMaterial=null;
  if(CityView.full)CityView.restoreEye();
  globalThis.CompactRender?.restore?.();
  globalThis.VerveFittingView?.restore();globalThis.VerveCrowd?.restore();
  globalThis.VerveOcclusion?.restore();globalThis.VerveShells?.restore();CityView.restore();globalThis.VerveReview?.afterDraw();
  if(eyeActor)eyeActor.visible=actorVisible;
 }
 const F=PP.final.uniforms;F.t.value=PP.main.texture;F.time.value=t%10;F.aoOn.value=PP.occlusion?1:0;
 if(PP.occlusion){
  PP.ao.uniforms.sceneDepth.value=PP.main.depthTexture;
  PP.ao.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
  PP.ao.uniforms.projScale.value.set(camera.projectionMatrix.elements[0]/2,camera.projectionMatrix.elements[5]/2);
  pass(PP.ao,PP.occlusion);F.aoTexel.value.set(1/PP.occlusion.width,1/PP.occlusion.height);
  F.aoMap.value=PP.occlusion.texture;F.depthMap.value=PP.main.depthTexture;F.nearFar.value.set(camera.near,camera.far);
 }else{F.aoMap.value=F.depthMap.value=null;}
 mark?.('contactLight');
 if(QUALITY.bloom){PP.bright.uniforms.t.value=PP.main.texture;pass(PP.bright,PP.b0);blurTo(PP.b0,PP.b1a,PP.b1b);blurTo(PP.b1b,PP.b2a,PP.b2b);blurTo(PP.b2b,PP.b3a,PP.b3b);F.b1.value=PP.b1b.texture;F.b2.value=PP.b2b.texture;F.b3.value=PP.b3b.texture;F.bs.value=.24;}
 else{F.b1.value=F.b2.value=F.b3.value=PP.main.texture;F.bs.value=0;}
 mark?.('bloom');pass(PP.final,null);}
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(QUALITY.pr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?72:58;camera.updateProjectionMatrix();postResize(w,h);reflResize(Math.floor(w*QUALITY.pr),Math.floor(h*QUALITY.pr));}
postInit();addEventListener('resize',resize);
/* ---- generic merged-geometry buckets ---- */
const buckets=new Map();
function geometryWithBounds(source,sphere){
 // Three r128 culls an instanced mesh using its geometry. Sector bounds can share the original vertex buffers.
 const bounded=new THREE.BufferGeometry();
 for(const key of Object.keys(source.attributes))bounded.setAttribute(key,source.attributes[key]);
 bounded.setIndex(source.index);bounded.boundingSphere=sphere;return bounded;
}
function addGeo(mat,geo,shadow=true,layer){geo.computeBoundingBox();const a=geo.boundingBox;
 if(mat.userData.planarWater)REFL.waterBounds.push(a.clone().expandByScalar(1));
 geometryBucket(mat,shadow,layer,a).geos.push(geo);
}
function geometryBucket(mat,shadow,layer,a){
 const wide=a.max.x-a.min.x>150||a.max.z-a.min.z>150;
 const sector=wide?'wide':Math.floor((a.min.x+a.max.x)/256)+':'+Math.floor((a.min.z+a.max.z)/256);
 const k=mat.uuid+(shadow?'s':'n')+(layer||0)+sector;let b=buckets.get(k);if(!b){b={mat,geos:[],shadow,layer};buckets.set(k,b);}return b;}
function mergeGeos(geos,attrs){attrs=attrs||['position','normal','uv'];const extra=Object.keys(geos[0].attributes).filter(a=>!attrs.includes(a)&&geos.every(g=>g.attributes[a]));const all=attrs.concat(extra);let nv=0,ni=0;for(const g of geos){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
 const arr={};for(const a of all){const it=a==='uv'?2:(geos[0].attributes[a]?geos[0].attributes[a].itemSize:3);arr[a]={it,d:new Float32Array(nv*it)};}const idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let ov=0,oi=0;
 for(const g of geos){const c=g.attributes.position.count;for(const a of all){const A=g.attributes[a];if(A)arr[a].d.set(A.array.length===c*arr[a].it?A.array:A.array.slice(0,c*arr[a].it),ov*arr[a].it);}
  if(g.index){const I=g.index.array;for(let k=0;k<I.length;k++)idx[oi+k]=I[k]+ov;oi+=I.length;}else{for(let k=0;k<c;k++)idx[oi+k]=ov+k;oi+=c;}ov+=c;}
 const m=new THREE.BufferGeometry();for(const a of all)m.setAttribute(a,new THREE.BufferAttribute(arr[a].d,arr[a].it));m.setIndex(new THREE.BufferAttribute(idx,1));m.computeBoundingSphere();return m;}
function flushBuckets(){
 for(const b of buckets.values()){
  const mesh=CityView.batch(b,mergeGeos);if(mesh)scene.add(mesh);
  for(const g of b.geos)g.dispose();
 }
 buckets.clear();
}
