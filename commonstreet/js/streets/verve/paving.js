// Review finishes for the Studio–Foundry block. All patterns are in metres.
// Match the city's 7 m asphalt at the tie-ins. makeWet owns water, shelter and snow.
globalThis.VervePaving=(()=>{
 let palette;
 function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 }
 function texture(bytes,w,h,format,repeat){
  const map=new THREE.DataTexture(bytes,w,h,format);
  if(repeat)map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=8;map.needsUpdate=true;
  return map;
 }

 // Graded stone at ~3 mm/texel. R is reflectance, GB are signed surface
 // slopes and A is an independent noise table for metre-scale variation.
 function aggregate(){
  const n=512,data=new Uint8Array(n*n*4),height=new Uint8Array(n*n),rand=seeded(5327);
  const at=(x,y)=>(x&511)+((y&511)<<9);
  for(let i=0;i<height.length;i++){
   const grit=rand();
   height[i]=32+grit*42;data[4*i]=30+grit*85;data[4*i+3]=rand()*256;
  }
  for(let i=0;i<19200;i++){
   const x=rand()*n,y=rand()*n,r=.47+2.75*rand()**2.65;
   const skew=rand()*1.4-.7,stretch=1+rand()*.9,stone=22+213*rand()**1.55;
   for(let b=Math.floor(y-r);b<=y+r;b++)for(let a=Math.floor(x-r*1.4);a<=x+r*1.4;a++){
    const u=a-x+skew*(b-y),v=(b-y)*stretch;
    const d=(.55*(u*u+v*v)+.45*Math.max(u*u,v*v)*1.28)/(r*r);
    if(d>1.12-rand()*.39)continue;
    const k=at(a,b);
    // A broken aggregate face is comparatively flat until its chipped edge.
    const bevel=Math.max(0,d-.62);
    data[4*k]=stone*(1-1.13*bevel)+rand()*20;
    height[k]=97+rand()*21-109*bevel;
   }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=4*at(x,y);
   data[k+1]=128+height[at(x-1,y)]-height[at(x+1,y)];
   data[k+2]=128+height[at(x,y-1)]-height[at(x,y+1)];
  }
  return texture(data,n,n,THREE.RGBAFormat,true);
 }

 // Store a single non-repeating fracture field. Paint loss samples the same
 // traces, including the forks running across the two sets of crossing bars.
 function fractures(plan){
  const {x0,x1,z0,z1}=plan.bounds,w=1024,h=2048,sx=w/(x1-x0),sz=h/(z1-z0);
  const data=new Uint8Array(w*h),rand=seeded(217);
  function line(x,z,u,v,strength){
   const d=Math.hypot(x-u,z-v);
   if(d>.028){
    const a=(x+u)*.5+(z-v)*(rand()-.5)*.21,b=(z+v)*.5+(u-x)*(rand()-.5)*.21;
    line(x,z,a,b,strength);line(a,b,u,v,strength);return;
   }
   const a=(x-x0)*sx-.5,b=(z-z0)*sz-.5;
   const tone=(.68+rand()*.32)*strength;
   for(let j=Math.floor(b)-1;j<=b+2;j++)for(let i=Math.floor(a)-1;i<=a+2;i++){
    if(i<0||j<0||i>=w||j>=h)continue;
    const r=(i-a)**2+(j-b)**2,k=j*w+i;
    data[k]=Math.max(data[k],tone*Math.max(0,1-r*.39)**2*255);
   }
  }
  function trace(strength,...p){
   for(let i=2;i<p.length;i+=2)line(p[i-2],p[i-1],p[i],p[i+1],strength);
  }
  trace(1,255.2,328,255.86,330.3,255.77,333.2,256.11,334.7,255.61,337.3,255.96,341);
  trace(.76,251.2,330.9,252.95,331.32,255.77,333.2,259.88,332.7,261.5,333.4);
  trace(.68,252.95,331.32,252.71,334.13,253.33,335.2);
  trace(.8,261.2,336.7,259.13,335.54,258.4,333.13);
  trace(.74,253.12,336.4,253.58,342.2,253.26,345.8,253.86,348.7);
  trace(.64,253.26,345.8,252.15,346.36,250.3,346.1);
  trace(.88,258.1,344.3,259.21,347.6,259.23,350.3,258.9,353.12);
  trace(.75,259.21,347.6,261.56,348.05,263.55,347.84);
  const {x,z}=plan.cover;
  trace(.68,x-1.73,z-3.55,x-.71,z-.82);
  trace(.64,x+.69,z+.73,x+2.74,z+1.34,x+3.68,z+1.23);
  trace(.50,x+.61,z+1.18,x+.42,z+2.72,x+.68,z+4.4);
  trace(.87,256.82,365.1,256.32,369.96,256.85,371.62,256.82,375.82);
  trace(.92,249.72,372.61,253.18,371.28,255.95,372,259.87,371.14,263.55,371.88);
  trace(.8,259.87,371.14,259.06,369.72,259.23,367.8);
  trace(.65,253.18,371.28,252.94,373.01,251.82,373.7);
  // Short branches off the longer wheel-track and utility cracks.
  trace(.77,253.58,342.2,253.9,342.4,254.24,343.03);
  trace(.68,253.26,345.8,253.52,345.07,253.95,344.87);
  trace(.84,255.96,341,255.78,342.86,255.56,343.37,255.63,344.81);
  trace(.70,255.78,342.86,255.28,343.14,255.19,343.89);
  trace(.81,x-.71,z-.82,x-.98,z-.59,x-1.6,z-.43);
  trace(.41,x+1.71,z+1.03,x+2.12,z+.9,x+2.31,z+.63);
  trace(.74,x+.42,z+2.72,x-.1,z+3.09,x-.69,z+3.18);
  trace(.82,258.9,353.12,259.18,354.03,258.63,355.42);
  trace(.78,256.32,369.96,255.4,369.75,254.95,369.32);
  // Hairline splits from the outer corners of the two inlet beds. They
  // follow the old saw cuts in the asphalt, clear of the cast gutter.
  for(const d of plan.drains){
   const sign=Math.sign(d.x-256),x=d.x-sign*d.frame.width/2,z=d.z+d.frame.length/2;
   trace(.55,x,z,x-.09*sign,z+.15,x-.19*sign,z+.46,x-.45*sign,z+.58);
   trace(.46,x,z-.87,x-.15*sign,z-1.03,x-.16*sign,z-1.31);
  }
  return texture(data,w,h,GL2?THREE.RedFormat:THREE.LuminanceFormat,false);
 }

 const shared=`
 uniform sampler2D verveStone;
 uniform sampler2D verveNoise;
 float mottling(vec2 p){return texture2D(verveNoise,p/512.).r;}
 float verveBox(vec2 p,vec2 halfSize){
  vec2 d=abs(p)-halfSize;
  return max(d.x,d.y);
 }
 // Fraction of a pixel covered by the saw cut, even on a receding slab.
 float verveJoint(float distanceToCut,float halfWidth,float pixel){
  float h=max(.00075,.5*pixel);
  return max(0.,min(distanceToCut+h,halfWidth)-max(distanceToCut-h,-halfWidth))/(2.*h);
 }
 #if defined(VERVE_ASPHALT) || defined(VERVE_GUTTER)
 uniform vec4 verveDrains;
 // The two paving courses share one crumbling bed at the lip of each inlet.
 float bedding(vec2 site){
  vec2 delta=site-(site.x<0.?verveDrains.xy:verveDrains.zw);
  return verveBox(delta,vec2(.215,.44));
 }
 #endif
 `;
 const grain=`
 vec2 site=vWP.xz-vec2(256.,328.);
 vec2 stoneUV=site;
 #ifdef VERVE_CURB
  // Both height and setback increase across the 13 mm chamfer. Subtracting
  // them collapses the entire bevel onto a single stretched line of texels.
  stoneUV.x=abs(site.x)+vWP.y;
 #endif
 mat2 turn=mat2(.8,.6,-.6,.8);
 vec4 grit=texture2D(verveStone,stoneUV*.62);
 vec4 fines=texture2D(verveStone,turn*stoneUV*1.31);
 float chips=.72*grit.r+.28*fines.r;
 vec2 slope=(grit.gb-.5)*.65+((fines.gb-.5)*turn)*.35;
 #if !defined(VERVE_PAINT) && !defined(VERVE_WARNING)
  // Sub-millimetre crushed fines resolve in close views and mip out on
  // approach. The large, small and fractured grains turn independently.
  vec4 crush=texture2D(verveStone,turn*vec2(-stoneUV.x,stoneUV.y)*2.67);
  vec2 microSlope=(crush.gb-.5)*turn;
  slope+=vec2(-microSlope.x,microSlope.y)*.48;
  float quartz=smoothstep(.55,.76,max(.83*grit.r,fines.r));
  float pore=1.-smoothstep(.064,.17,min(grit.r,fines.r));
  float powder=(crush.r-.32)+.39*(crush.a-.5);
 #endif
 float cloud=mottling(site*.36+29.)*.54+mottling(turn*site*1.17)*.46;
 float spot=mottling(stoneUV*4.72)*.57+mottling(turn*stoneUV*17.4)*.43;
 float gritBed=mottling(turn*stoneUV*43.7)*.57+mottling(stoneUV*91.8)*.43;
 float dust=spot*.6+cloud*.4;
 float acrossRoad=abs(site.x);
 #if defined(VERVE_ASPHALT) || defined(VERVE_PAINT)
  // Three bands retain the fine stone contrast as the lens recedes.
  // Interpolate in metres. Switch to the next band before single-pixel
  // gravel aliases in motion and feather out beyond the second crossing.
  float footprint=max(length(dFdx(site)),length(dFdy(site)));
  vec2 diagonal=turn*site;
  vec4 pebble=texture2D(verveStone,diagonal*.154);
  vec4 chaff=texture2D(verveStone,site*.0497);
  float facet=dot(pebble.ra-vec2(.316,.5),vec2(.94,.48));
  float grainRelay=mix(facet,dot(chaff.ra-vec2(.316,.5),vec2(.78,.37)),
   smoothstep(.013,.081,footprint))*(1.-smoothstep(.08,.32,footprint));
  vec2 facetSlope=mix((pebble.gb-.5)*turn,chaff.gb-.5,smoothstep(.013,.081,footprint));
 #endif
 `;

 const carriageway=`
 float abrasionLine=texture2D(verveBreaks,(site+vec2(8.,0.))/vec2(16.,48.)).r;
 float wander=.26*(mottling(vec2(site.x*.39,site.y*.27))-.5);
 float tread=abs(abs(acrossRoad-2.5+wander)-.76);
 float polish=(1.-smoothstep(.065,.48,tread))*(.2+.5*cloud+.3*spot);
 float nicks=(chips-.33)*.017+(spot-.5)*.041+(gritBed-.5)*.027;
 `;
 // The normal, roughness and colour of the existing intersection remain
 // exact at the cut. Inside the block the old aggregate shows through the
 // wearing course in patches. Roughness increases along cracks.
 const wearing=`
 float course=smoothstep(.04,1.62,min(site.y,48.-site.y));
 vec2 access=site-verveCover.xy;
 vec2 inlet=site-(site.x<0.?verveDrains.xy:verveDrains.zw);
 float inletCut=verveBox(inlet,vec2(.44,.56));
 float chamberCut=verveBox(access+vec2(.055,.014),vec2(.77,.79));
 float serviceCut=min(verveBox(site-vec2(-.78,1.12),vec2(.53,.34)),
                 verveBox(site-vec2(4.11,32.64),vec2(1.23,.52)));
 float cut=min(min(inletCut,chamberCut),serviceCut)+.93*nicks;
 float repaired=1.-smoothstep(-.012,.018,cut);
 float seam=length(access)-verveCover.z+1.5*nicks;
 float transverse=min(abs(site.y-1.09+nicks),abs(site.y-46.8-nicks));
 float cutGap=min(abs(cut),transverse);
 float fillet=verveJoint(cutGap,.0055+.003*spot,fwidth(cutGap))*(.18+.79*spot);
 fillet+=.16*(1.-smoothstep(.003,.031,cutGap))*smoothstep(.42,.69,dust);
 float tar=1.-smoothstep(.004,.029,seam);
 float bed=1.-smoothstep(.003,.034,bedding(site)+nicks);
 float sealed=max(max(fillet,tar),max(bed,smoothstep(.035,.69,abrasionLine)*(.58+.39*spot)*(1.-.83*repaired)));
 float aged=smoothstep(.23,.75,cloud*.54+spot*.46);
 float salt=smoothstep(6.35,7.55,acrossRoad)*smoothstep(.4,.74,dust);
 // Broken longitudinal rubber deposits within the softer wheel paths.
 float rubber=mottling(site*vec2(21.,1.6))*.58+mottling(site*vec2(7.,.45))*.42;
 float burnish=(1.-smoothstep(.02,.29,tread))*(.36+.64*rubber);
 float mineral=1.+.77*(chips-.32)+.34*(gritBed-.5)+.99*powder-.43*pore;
 mineral+=.89*grainRelay*(.54+.46*smoothstep(.004,.042,footprint));
 // Rare exposed chips. Most of the grit stays embedded in the binder.
 mineral+=quartz*(.44+.82*spot)*(1.-.55*repaired);
 mineral+=.42*(crush.a-.5)*(.42+.58*spot);
 vec3 binder=mix(diffuseColor.rgb,vec3(.071,.067,.062),.57+.28*cloud);
 // The new patch has a finer mix than the oxidised older roadway.
 // Use coordinates tied to metres, including across the chamber collar.
 // Normalise the original texture by its mean RGB and avoid magnifying
 // individual particles when the player faces along the carriageway.
 vec2 field=turn*(site+vec2(5.19,-2.88));
 vec3 chipsOld=texture2D(verveMix,field*.83).rgb;
 vec3 chipsNew=texture2D(verveMix,vec2(-site.y,site.x)*1.32).rgb;
 vec3 fragments=mix(chipsOld,chipsNew,.16+.71*repaired);
 vec3 centre=vec3(.367,.361,.353);
 float chipHeight=dot(fragments-centre,vec3(.27,.57,.16));
 float chipMix=verveMixReady*(1.-smoothstep(.035,.24,footprint));
 vec3 albedo=clamp(vec3(1.)+(fragments-centre)*vec3(3.56,3.39,3.19),.38,2.39);
 binder*=mix(vec3(max(.17,mineral)),albedo*(.91+.24*grainRelay+.12*powder),.82*chipMix);
 binder*=mix(vec3(.78,.77,.80),vec3(1.23,1.21,1.15),aged);
 float wheelVein=smoothstep(.22,.78,rubber)*smoothstep(.13,.53,polish);
 binder*=1.-.25*polish-.14*burnish-.074*wheelVein+.14*salt;
 // Newer inlet fill is tar-rich. The older, more oxidised transverse
 // patch sits just before the Studio crossing. Neither is a painted decal.
 vec3 mixTone=serviceCut<.05?vec3(1.32,1.28,1.21):vec3(.73,.75,.78);
 binder*=mix(vec3(1.),mixTone*(.86+.28*spot),repaired);
 binder+=vec3(.037,.024,.012)*max(.0,crush.a-.70)*smoothstep(6.6,7.55,acrossRoad);
 binder*=1.-.35*(1.-smoothstep(.0,.044,7.55-acrossRoad+2.*nicks));
 // Edge filler breaks around exposed chip faces. Repaired and older
 // mixes remain coherent when distant mip levels take over.
 sealed*=1.-.53*chipMix*smoothstep(.03,.34,chipHeight);
 binder*=1.-.57*sealed;
 diffuseColor.rgb=mix(diffuseColor.rgb,binder,course);
 float dry=clamp(.919+.062*(dust-.5)+.056*powder+.079*grainRelay+
  .145*chipHeight*chipMix-.069*polish-.106*burnish-.053*wheelVein,.701,.984);
 roughnessFactor=mix(roughnessFactor,mix(dry,.99,sealed),course);
 vec2 dx=dFdx(site),dy=dFdy(site);
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 gradient=dFdx(chipHeight)*vec2(dy.y,-dy.x)+dFdy(chipHeight)*vec2(-dx.y,dx.x);
 gradient*=sign(det)/max(.0000001,abs(det));
 slope+=.34*facetSlope-.0009*chipMix*clamp(gradient,vec2(-170.),vec2(170.));
 slope*=course*(1.12-.23*polish-.42*burnish-.31*sealed);
 `;

 // Loss at the stripe edges, in transverse cracks and in hard-braking paths.
 // The original white and yellow vertex colours and polygon edges are retained.
 const marking=`
 float crossing=min(abs(site.y-4.55),abs(site.y-43.45));
 float edge=crossing<1.53 ? min(.25-abs(mod(site.x+.762,1.524)-.762),1.525-crossing) :
  (acrossRoad<.181 ? .0525-abs(acrossRoad-.1275) : abs(site.y-7.6)<.31 ? .305-abs(site.y-7.6) : .05);
 float flake=mottling(site*vec2(11.,22.))*.38+mottling(turn*site*32.)*.25+spot*.22+chips*.15;
 float edgeWear=crossing<1.53 ? .19 : .14;
 float scuff=.135*polish+edgeWear*(1.-smoothstep(.0,.045,edge))+.45*abrasionLine;
 float filmLeft=flake-scuff+.073*grainRelay;
 if(filmLeft<.222)discard;
 float exposure=smoothstep(.22,.39,filmLeft);
 float pigment=clamp(.81+.37*(flake-.50)+.14*(spot-.5)+.56*grainRelay+.43*(chips-.32),.48,1.2);
 // Fine salt-and-pepper gaps show the bond coat before a whole flake
 // wears through. Preserve the full bar silhouette across the junction.
 diffuseColor.rgb*=mix(.20,.86,exposure)*pigment*(1.-.18*polish);
 roughnessFactor+=.093+.12*grainRelay-.061*polish;
 slope=.43*slope+.24*facetSlope;
 `;

 const concrete=`
 float wash=smoothstep(.41,.68,spot*.62+cloud*.38);
 float pock=.27*(chips-.32)+.40*powder-.34*pore+.092*quartz;
 float sand=gritBed*.66+grit.a*.34;
 diffuseColor.rgb*=max(.23,.97+pock+.37*(sand-.5)+.28*(spot-.5)+.27*(cloud-.5));
 float darkJoint=0.;
 float deposit=0.;
 #ifdef VERVE_WALK
  vec2 plane=vec2(acrossRoad-8.,site.y-7.);
  vec2 bay=vec2(1.76,1.70);
  vec2 slab=floor(plane/bay);
  vec2 joint=abs(mod(plane+bay*.5,bay)-bay*.5);
  // Flush seam behind the separate 165 mm curb blocks.
  if(site.y>=7.&&site.y<=41.)joint.x=min(joint.x,abs(plane.x-.165));
  float gap=min(joint.x,joint.y);
  float age=hash21(slab+sign(site.x)*27.);
  float nick=.0035+.018*max(.0,sand-.56)+.011*pore*(1.-age);
  vec2 pixel=fwidth(plane);
  darkJoint=max(verveJoint(joint.x,nick,pixel.x),verveJoint(joint.y,nick,pixel.y));
  float gritLine=(1.-smoothstep(.004,.052,gap))*smoothstep(.28,.71,.68*sand+.32*spot);
  deposit=.47*gritLine+.37*wash*smoothstep(3.70,4.,plane.x)+.28*(1.-age)*wash;
  diffuseColor.rgb*=mix(vec3(.76,.69,.61),vec3(1.14,1.13,1.10),age);
  slope*=.64;
 #elif defined(VERVE_CURB)
  float gap=abs(mod(site.y+2.,4.)-2.);
  float age=hash21(vec2(floor(site.y*.25),sign(site.x)*9.));
  float radius=abs(stoneUV.x-8.15);
  float arris=1.-smoothstep(.012,.035,radius+.012*(gritBed-.5));
  float broken=smoothstep(.52,.76,.65*gritBed+.35*spot);
  float edgeChip=broken*max(arris,1.-smoothstep(.006,.036,gap));
  darkJoint=verveJoint(gap,.004+.008*edgeChip,fwidth(site.y));
  float splash=1.-smoothstep(.002,.104,vWP.y+.05*(sand-.5)+.068*(spot-.5));
  float seamDirt=1.-smoothstep(.004,.048,gap+.022*(sand-.5));
  deposit=clamp(.78*splash+.26*wash+.40*seamDirt+.34*edgeChip,0.,1.);
  diffuseColor.rgb*=mix(vec3(.88,.79,.71),vec3(1.15,1.11,1.04),age);
  diffuseColor.rgb*=1.+.16*arris+.12*quartz-.45*edgeChip;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.81,.55),seamDirt*splash*wash);
  slope*=.74+.58*arris+1.25*edgeChip;
 #elif defined(VERVE_GUTTER)
  vec2 delta=site-(site.x<0.?verveDrains.xy:verveDrains.zw);
  float crumble=.069*(spot-.5)+.051*(gritBed-.5)+.032*(chips-.33);
  float frame=bedding(site);
  float bank=1.-smoothstep(-.01,.113,8.-acrossRoad+crumble);
  float silt=1.-smoothstep(.012,.23,frame+2.*crumble);
  float fan=1.-smoothstep(.23,.69,8.-acrossRoad+abs(delta.y)*.38+2.4*crumble);
  deposit=min(1.,bank+.23*silt+.29*wash+.41*fan);
  darkJoint=1.-smoothstep(.004,.023,min(acrossRoad-7.55+crumble,frame+.29*crumble));
  diffuseColor.rgb*=vec3(1.11,1.06,.99)*(.93+.26*chips);
  float trapped=max(bank,fan);
  diffuseColor.rgb+=vec3(.18,.108,.044)*trapped*smoothstep(.44,.69,sand);
  diffuseColor.rgb+=vec3(.19,.15,.08)*trapped*smoothstep(.76,.87,crush.r);
  slope*=.78;
 #endif
 diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.42,.34),deposit)*(1.-.56*darkJoint);
 roughnessFactor-=deposit*.045;
 `;
 const warning=`
 vec2 pad=vec2(acrossRoad-(site.y<24.?6.39:8.34),min(site.y,48.-site.y)-4.55);
 vec2 d=mod(pad+.025,.05)-.025;
 float rim=length(d);
 float aa=clamp(.5*fwidth(rim),.0005,.009);
 float dotTop=1.-smoothstep(.010-aa,.011+aa,rim);
 float rimBand=1.-smoothstep(.0,.006+aa,abs(rim-.012));
 float margin=1.-smoothstep(.28,.30,abs(pad.x));
 diffuseColor.rgb*=(.84+.26*dotTop-.25*rimBand)*(.77+.38*spot+.12*chips);
 diffuseColor.rgb*=.59+.41*margin;
 slope=slope*.2+margin*rimBand*d*39.;
 `;

 // Anisotropic material field for receding pavement. Generate albedo,
 // roughness, slopes and tar in world metres while loading. The close
 // field, painted stripes, displaced panels and the two junctions retain
 // their complete procedural finishes. No light, weather or shadow is stored.
 let prepared=null,surface=null;
 const useAtlas=typeof qp!=='undefined'&&qp.get('coat')==='on'&&GL2;
 function prime(){
  if(!prepared||surface||!useAtlas||!POST||renderer.capabilities.maxTextureSize<3072)return;
  const {source:m,ready,uniforms,declarations}=prepared;
  if(!ready.value||!m.map?.image||!m.roughnessMap?.image)return;
  const shader=fsq(`
   #define VERVE_ASPHALT 1
   varying vec2 vUv;
   uniform sampler2D oldCourse;
   uniform sampler2D oldRoughness;
   uniform vec3 binderTint;
   uniform float roadRoughness;
   ${declarations}
   void main(){
    vec3 vWP=vec3(248.+16.*fract(vUv.x*2.),0.,328.+48.*vUv.y);
    vec2 original=vWP.xz*vec2(1.,-1.)/7.;
    vec4 diffuseColor=sRGBToLinear(texture2D(oldCourse,original))*vec4(binderTint,1.);
    float roughnessFactor=roadRoughness*texture2D(oldRoughness,original).g;
    ${grain+carriageway+wearing}
    gl_FragColor=vUv.x<.5?vec4(sqrt(max(diffuseColor.rgb,vec3(0.))),roughnessFactor):
     vec4(slope*.9+.5,sealed,course);
   }`,{...uniforms,oldCourse:{value:m.map},oldRoughness:{value:m.roughnessMap},
     binderTint:{value:m.color},roadRoughness:{value:m.roughness}});
  const prev=renderer.getRenderTarget(),before=PP.quad.material;
  const atlas=new THREE.WebGLRenderTarget(2048,3072,{minFilter:THREE.LinearMipmapLinearFilter,
   magFilter:THREE.LinearFilter,stencilBuffer:false,depthBuffer:false});
  atlas.texture.generateMipmaps=true;atlas.texture.anisotropy=8;atlas.texture.name='Verve • pavement mix';
  try{
   pass(shader,atlas);surface=atlas;
   m.customProgramCacheKey=()=>prepared.variant+'-coat';
   m.needsUpdate=true;
  }finally{renderer.setRenderTarget(prev);PP.quad.material=before;shader.dispose();}
 }
 function receding(source){
  const near=source.replace('vec2 site=vWP.xz-vec2(256.,328.);','')
   .replace('vec2 slope=','slope=').replace('float course=','course=').replace('float sealed=','sealed=');
  return `
   vec2 site=vWP.xz-vec2(256.,328.);
   float areaStep=sqrt(abs(dFdx(site.x)*dFdy(site.y)-dFdx(site.y)*dFdy(site.x)));
   // At a distance the crystal pattern falls below the footprint of
   // one pixel. Keep the close shader through the change of samples.
   float materialLod=smoothstep(.010,.019,areaStep)*smoothstep(.48,.94,min(site.y,48.-site.y));
   vec2 slope=vec2(0.);
   float course=0.,sealed=0.;
   if(materialLod<1.){
    ${near}
   }
   if(materialLod>0.){
    vec2 at=(site+vec2(8.,0.))/vec2(32.,48.);
    vec4 groundMix=texture2D(verveCoat,at),reliefMix=texture2D(verveCoat,at+vec2(.5,0.));
    diffuseColor.rgb=mix(diffuseColor.rgb,groundMix.rgb*groundMix.rgb,materialLod);
    roughnessFactor=mix(roughnessFactor,groundMix.a,materialLod);
    slope=mix(slope,(reliefMix.xy-.5)/.9,materialLod);
    sealed=mix(sealed,reliefMix.z,materialLod);
    course=mix(course,reliefMix.w,materialLod);
   }
  `;
 }
 function materials(){
  if(palette)return palette;
  const plan=VerveWorksPlan,{cover,drains}=plan;
  const center=d=>[d.x-256,d.z-328];
  const stone=aggregate(),breaks=fractures(plan);
  // A separate copy of the same scalar field. Retain the anisotropic
  // grain normal, while keeping octave noise on its continuous mip chain.
  const values=new Uint8Array(512*512),rgba=stone.image.data;
  for(let i=0;i<values.length;i++)values[i]=rgba[(i<<2)+3];
  const noise=texture(values,512,512,GL2?THREE.RedFormat:THREE.LuminanceFormat,true);
  noise.anisotropy=1;
  // Keep the existing procedural base through loading or a failed fetch.
  // This original detail tile is shared by the road and the infill ring.
  const mixReady={value:0};
  const mineral=typeof TLD==='undefined'?stone:
   TLD.load('tex/verve/pavement-minerals.png',()=>{mixReady.value=1;});
  if(mineral!==stone){
   mineral.wrapS=mineral.wrapT=THREE.MirroredRepeatWrapping;
   mineral.anisotropy=8;mineral.minFilter=THREE.LinearMipmapLinearFilter;
  }
  const access=new THREE.Vector3(...center(cover),cover.frame.radius);
  const inlets=new THREE.Vector4(...center(drains[1]),...center(drains[0]));
  function finish(name,color,roughness,wet,code){
   const paint=name==='paint',asphalt=name==='asphalt',road=paint||asphalt;
   const m=makeWet(new THREE.MeshStandardMaterial({
    color:lin(color),roughness,envMapIntensity:road?.54:.68,vertexColors:paint,
    polygonOffset:paint,polygonOffsetFactor:-2,polygonOffsetUnits:-2
   }),{wet,road,tint:asphalt});
   // Reuse the live city's map objects, including their colour encoding and
   // filtering. The headless roadbed/physics harness has no world materials.
   if(asphalt&&typeof MAT!=='undefined'&&MAT.asphalt){
    const base=MAT.asphalt;
    m.map=base.map;m.normalMap=base.normalMap;m.roughnessMap=base.roughnessMap;
    m.color.copy(base.color);m.normalScale.copy(base.normalScale);
    m.roughness=base.roughness;m.envMapIntensity=base.envMapIntensity;
   }
   m.name='Verve '+name;
   m.defines['VERVE_'+name.toUpperCase()]=1;
   const weather=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-verve-'+name;
   m.onBeforeCompile=shader=>{
    weather(shader);
    if(road||name==='gutter')globalThis.VerveSite?.tread?.shade(shader);
    shader.uniforms.verveStone={value:stone};
    shader.uniforms.verveNoise={value:noise};
    if(road)shader.uniforms.verveBreaks={value:breaks};
    if(asphalt){
     shader.uniforms.verveCover={value:access};
     shader.uniforms.verveMix={value:mineral};
     shader.uniforms.verveMixReady=mixReady;
    }
    if(asphalt||name==='gutter')shader.uniforms.verveDrains={value:inlets};
    const declarations=shared+
     (road?'uniform sampler2D verveBreaks;\n':'')+
     (asphalt?'uniform vec3 verveCover;uniform sampler2D verveMix;uniform float verveMixReady;\n':'');
    let finishCode=grain+code,header=declarations;
    if(asphalt&&useAtlas&&!shader.verveDamage){
     if(!prepared)prepared={source:m,ready:mixReady,uniforms:{...shader.uniforms},declarations,variant:m.customProgramCacheKey()};
     if(surface){
      finishCode=receding(finishCode);
      header+='uniform sampler2D verveCoat;\n';
      shader.uniforms.verveCoat={value:surface.texture};
     }
    }
    if(asphalt){
     // One projection for the street, the exposed collar and both junctions.
     shader.vertexShader=shader.vertexShader.replace('vWP=wp4.xyz;',`vWP=wp4.xyz;
      #ifdef USE_MAP
       vUv=vWP.xz*vec2(1.,-1.)/7.;
      #endif
     `);
     // Dry aggregate scatters more light than polished stone. Keep makeWet's
     // film and snow response, including the standard grazing highlights.
     shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.specularColor*=mix(1.,.72-.24*sealed,course*(1.-max(max(pud,damp),snow)));`);
    }
    // Stage the relief before makeWet flattens normals under pools and snow.
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>','#include <common>\n'+header)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+finishCode)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       normal=normalize(normal+mat3(viewMatrix)*${name==='curb'?'vec3(sign(site.x)*slope.x,slope.x,slope.y)':'vec3(slope.x,0.,slope.y)'});`);
   };
   return m;
  }
  palette=Object.freeze({
   asphalt:finish('asphalt',0x494847,.84,1,carriageway+wearing),
   paint:finish('paint',0xffffff,.66,.8,carriageway+marking),
   sidewalk:finish('walk',0x9e978c,.92,.83,concrete),
   gutter:finish('gutter',0x736f68,.89,1,concrete),
   curb:finish('curb',0x928d83,.86,.72,concrete),
   warning:finish('warning',0xd19b4c,.81,.8,warning)
  });
  return palette;
 }
 return Object.freeze({materials,prime,atlas:()=>!!surface});
})();
