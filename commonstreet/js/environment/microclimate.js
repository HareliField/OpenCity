// Cover, time and contact are in the same world coordinates as the street terrain.
// No extra collision plane. Wear is transient and changes shading and blade posture.
globalThis.CoastalGround=(()=>{
 const clamp=t=>Math.min(1,Math.max(0,t));
 function ramp(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}
 const drains=[];
 function drain(x,z){drains.push([x,z]);}
 function stampDrains(map){for(const [x,z] of drains)map.stampDrain(x,z);}

 // Estimated 1.4 m air and surface temperatures in C. A downwind wake recovers
 // with distance. Surface heating is strongest on dry sand in unobstructed sun.
 function air(p,w=weather,map=weatherCover){
  const {x,y,z}=p,roof=map?.heightAt(x,z)||0,exposed=y>=roof-.25;
  const speed=Math.hypot(w.windX,w.windZ),inv=1/Math.max(.01,speed);
  const upwind=d=>map?.heightAt(x-d*w.windX*inv,z-d*w.windZ*inv)||0;
  const wake=Math.max(.79*ramp(1.4,5,upwind(5)-y),.49*ramp(2.4,9,upwind(13)-y));
  const shelter=exposed?1-wake:.09,wind=speed*shelter;
  const sun=w.sun,shade=!!map&&map.heightAt(x+5*sun.x,z+5*sun.z)>y+.35+Math.max(0,5*sun.y);
  const heat=exposed&&!shade?w.direct*Math.max(0,sun.y):0;
  const skin=w.temperature+(heat*13-(exposed?w.wetness*2.1:0))/(1+.16*wind);
  const airC=w.temperature+(skin-w.temperature)*.19/(1+.11*wind);
  return {exposed,shade,windX:w.windX*shelter,windZ:w.windZ*shelter,wind,airC,skinC:skin};
 }
 // Match intertidalEdge/shoreLine in coast.js. Positive distance is submerged.
 function shoreDistance(x,z,t,gust){
  const offset=(z-W*.42)/43;
  const edge=W+61.4-3.8*Math.exp(-offset*offset);
  const state=Math.max(.43,Math.min(2.2,.43+.084*gust));
  return x-(edge+Math.sin(z*.044)*.96+Math.sin(z*.092+.4)*.48+
   state*(Math.sin(t*.61+z*.023)*1.05+Math.sin(t*.91-z*.051)*.29));
 }
 // Same low spots as the turf shader. Only the shallowest depressions pond.
 function hollow(x,z){
  return .47+.23*Math.sin(x*1.12+Math.sin(z*2.1))+.16*Math.sin(z*1.69-x*.56)+.11*Math.cos(x*3.9+z*1.85);
 }
 function surface(p,sand,w=weather,map=weatherCover,t=WATERT.value){
  const {x,z}=p,a=air(p,w,map);
  const snow=a.exposed?w.snowCover:0;
  const shore=sand?shoreDistance(x,z,t,w.gust):-10;
  const tide=ramp(-4.6,-.28,shore);
  const wet=a.exposed?w.wetness:0;
  const hollowDepth=hollow(x,z);
  const soil=a.exposed?(a.shade?w.shadedSoilWater:w.soilWater):0;
  const mud=sand?0:ramp(.46,.80,hollowDepth)*ramp(.42,.83,soil)*(1-snow)*ramp(-2,2,a.skinC);
  const standing=sand?ramp(-.24,.17,shore):ramp(.73,.90,hollowDepth)*ramp(.62,.96,wet);
  const compact=Math.max(tide,wet*.62);
  // Relative to the existing tyre solver. Damp compact sand carries load
  // better than loose dry sand. Water over the tread reduces grip again.
  const traction=sand?.58+.12*compact-.23*standing-.16*snow:.77-.11*wet-.27*mud-.30*snow;
  const resistance=sand?.46-.18*compact+.25*standing:.16+.28*mud;
  const pace=sand?.76+.11*compact-.18*standing:.995-.17*mud-.035*wet;
  return {sand,traction,resistance,pace,mud,standing,compact,snow,air:a};
 }
 function ground(p,wheelSand){
  const {x,y,z}=p;
  if(x>W+13&&x<=W+64&&z<HARBOR.basin.z0&&wheelSand!==false&&!globalThis.PierReview?.onDeck(x,z)&&
    Math.abs(y-coastalSandHeight(x,z))<.035)return surface(p,true);
  if(y<.12||y>.18||x<0||x>=W||z<0||z>=W)return null;
  return onVerge(blockOf(x,z),x,z)?surface(p,false):null;
 }
 function onVerge(b,x,z,pad=0){
  if(!b?.park||Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z)<SW+pad)return false;
  const dx=Math.abs(x-(b.x0+b.x1)*.5),dz=Math.abs(z-(b.z0+b.z1)*.5);
  if(b.diagonalPaths){
   if(Math.abs(dx-dz)<(1.3+pad)*Math.SQRT2||Math.hypot(dx,dz)<8.5+pad)return false;
  }else if(b.i!==13){
   const mosaic=b.i===9&&b.j===7||b.i===5&&b.j===10;
   if(Math.hypot(dx,dz)<(mosaic?3.62:4.48)+pad||(!mosaic&&Math.min(dx,dz)<1.5+pad))return false;
  }
  return true;
 }
 function pace(p){return ground(p)?.pace??1;}

 // A single bounded world-space pressure field. Rebuild when a sole lands,
 // tyres roll, or old marks fade. The retained stamps outlive tile streaming.
 const RES=512,SPAN=6.4,SCALE=RES/SPAN,MAX_MARKS=192;
 class Impressions {
  constructor(){
   this.marks=[];this.patterns=new Map();this.age=0;this.next=0;this.dirty=false;
   this.data=new Uint8Array(RES*RES*4);
   const tex=new THREE.DataTexture(this.data,RES,RES,THREE.RGBAFormat);
   tex.minFilter=tex.magFilter=THREE.LinearFilter;
   tex.generateMipmaps=false;tex.needsUpdate=true;
   this.uniforms={trackMap:{value:tex},trackOrigin:{value:new THREE.Vector2()},hasTracks:{value:0}};
  }
  add(x,z,yaw,side,depth,sand,exposed=true){
   if(this.marks.length>=MAX_MARKS)this.marks.shift();
   const pattern=this.pattern(yaw,side);
   this.marks.push({x,z,pattern,depth,sand,exposed});this.dirty=true;
  }
  // Store only occupied texels. Quantization is finer than one texel at
  // the toe and bounds the cache at 64 directions per sole or tread.
  pattern(yaw,side){
   const bin=Math.round(yaw*32/Math.PI)&63,key=bin+64*(side+1);
   if(this.patterns.has(key))return this.patterns.get(key);
   const c=Math.cos(bin*Math.PI/32),s=Math.sin(bin*Math.PI/32),pixels=[];
   for(let j=-14;j<=14;j++){
    for(let i=-14;i<=14;i++){
     const dx=i/SCALE,dz=j/SCALE;
     let a=dx*c-dz*s,b=dx*s+dz*c,edge,tread;
     if(side){
      // Heel, medial arch, broad ball and rounded toe of a 28 cm shoe.
      a*=side;
      const heel=Math.hypot(a/.053,(b+.091)/.061);
      const toe=Math.hypot((a+.006)/.064,(b-.059)/.096);
      const waist=Math.hypot((a-.012)/.041,(b+.024)/.064);
      edge=(Math.min(heel,toe,waist)-1)*.055;
      const groove=Math.cos((b+.5*Math.abs(a))*115);
      tread=edge>-.012||groove>.05?1:.56;
     }else{
      if(Math.abs(b)>.068)continue;
      edge=Math.abs(a)-.103;
      const rib=Math.cos((b+Math.abs(a)*.74)*Math.PI/.0625);
      const shoulder=Math.abs(a)>.074,groove=Math.abs(Math.abs(a)-.062)<.008;
      tread=groove?.22:(shoulder?Math.cos(b*100):rib)>.03?1:.41;
     }
     if(!side)edge+=.004*Math.sin(77.*a+142.*b);
     if(edge>.021)continue;
     const pressure=255*(1-ramp(-.012,.007,edge));
     const ridge=255*(1-ramp(.002,.012,Math.abs(edge-.009)));
     pixels.push(i,j,pressure*tread,ridge,pressure);
    }
   }
   const shape=new Int16Array(pixels);
   this.patterns.set(key,shape);return shape;
  }
  stamp(m){
   const origin=this.uniforms.trackOrigin.value;
   const u=Math.floor((m.x-origin.x)*SCALE),v=Math.floor((m.z-origin.y)*SCALE);
   const shape=m.pattern,data=this.data;
   for(let i=0;i<shape.length;i+=5){
    const x=u+shape[i],z=v+shape[i+1];
    if(x<0||x>=RES||z<0||z>=RES)continue;
    const k=(z*RES+x)*4;
    for(let n=0;n<3;n++){
     const value=shape[i+2+n]*m.depth;
     if(value>data[k+n])data[k+n]=value;
    }
   }
  }
  update(p,dt,rain,wash,wind=0){
   if(!this.marks.length&&!this.dirty)return;
   this.age+=dt;
   if(this.age>=.22){
    let n=0;
    for(const m of this.marks){
     m.depth-=this.age*((m.sand?.022:.032)+(m.exposed?rain*.072:0));
     if(m.sand&&wash){
      const edge=wash(m.x,m.z);
      m.depth-=this.age*3*ramp(-.16,.08,edge);
      // Airborne grains fill a dry exposed impression faster than a damp one.
      if(m.exposed&&wind>0)m.depth-=this.age*.047*ramp(3,18,wind)*(1-ramp(-5,-.4,edge))*(1-rain);
     }
     if(m.depth>0)this.marks[n++]=m;
    }
    this.marks.length=n;this.age=0;this.dirty=true;
   }
   const o=this.uniforms.trackOrigin.value;
   if(Math.abs(p.x-o.x-SPAN/2)>1.45||Math.abs(p.z-o.y-SPAN/2)>1.45){
    this.dirty=true;
   }
   this.next-=dt;
   if(!this.dirty||this.next>0)return;
   this.next=.075;this.dirty=false;
   o.set(Math.round(p.x)-SPAN/2,Math.round(p.z)-SPAN/2);
   this.data.fill(0);
   let count=0;
   for(const m of this.marks){
    if(m.x<o.x-.2||m.x>o.x+SPAN+.2||m.z<o.y-.2||m.z>o.y+SPAN+.2)continue;
    this.stamp(m);count++;
   }
   this.uniforms.hasTracks.value=count;
   if(count)this.uniforms.trackMap.value.needsUpdate=true;
  }
  dispose(){this.uniforms.trackMap.value.dispose();}
 }
 let tracks=null,foot=null;
 const cityTracks=()=>tracks||(tracks=new Impressions());
 const lastContact=new WeakMap();
 function wheel(w,p,sand){
  if(typeof W==='undefined')return null; // Standalone workshop with no city.
  const patch=ground(p,sand);
  if(!patch){lastContact.delete(w);return null;}
  if(!tracks||w.suspensionForce<30||typeof player==='undefined'||!player?.pos||
    Math.abs(p.x-player.pos.x)>6||Math.abs(p.z-player.pos.z)>6){
   lastContact.delete(w);return patch;
  }
  const last=lastContact.get(w);
  if(!last){lastContact.set(w,{x:p.x,z:p.z});return patch;}
  const dx=p.x-last.x,dz=p.z-last.z,d=Math.hypot(dx,dz);
  if(d>1.5){lastContact.delete(w);return patch;}
  const n=Math.floor(d/.125);
  for(let i=0;i<n;i++){
   last.x+=dx/d*.125;last.z+=dz/d*.125;
   tracks.add(last.x,last.z,Math.atan2(dx,dz),0,patch.sand?.84:.39+.6*patch.mud,patch.sand,patch.air.exposed);
  }
  return patch;
 }
 function step(actor,dt){
  const p=actor.pos;
  if(actor.car||globalThis.CycleRide?.current||actor.down>0||actor.hp<=0)foot=null;
  else{
   const d=foot?Math.hypot(p.x-foot.x,p.z-foot.z):Infinity;
   if(d>1.6)foot={x:p.x,z:p.z,side:1};
   else if(d>=.51+Math.min(.34,Math.abs(actor.pace||0)*.054)){
    foot.x=p.x;foot.z=p.z;foot.side*=-1;
    const patch=ground(p);
    if(patch){
     const a=actor.yaw,dx=.098*foot.side;
     cityTracks().add(p.x+dx*Math.cos(a),p.z-dx*Math.sin(a),a+foot.side*.08,foot.side,
      patch.sand?.89+.11*patch.compact:.53+.47*patch.mud,patch.sand,patch.air.exposed);
    }
   }
  }
  globalThis.PierReview?.tide(dt,weather,WATERT.value,p);
  tracks?.update(p,dt,weather.rain,(x,z)=>shoreDistance(x,z,WATERT.value,weather.gust),globalThis.PierReview?weather.gust:0);
 }

 const trackGLSL=`
  uniform sampler2D trackMap;
  uniform float hasTracks;
  uniform vec2 trackOrigin;
  vec3 pressureAt(vec2 xz){
   vec2 uv=(xz-trackOrigin)/${SPAN.toFixed(1)};
   if(hasTracks<.5||max(abs(uv.x-.5),abs(uv.y-.5))>.496)return vec3(0.);
   return texture2D(trackMap,uv).rgb;
  }`;
 function sandFinish(deck){return `
    vec2 shoreP=vGround.xz;float irregular=fbm2(shoreP*vec2(.34,.16));
    float seaDistance=shoreP.x-shoreLine(shoreP.y,uGroundClock);
    float tide=smoothstep(-4.6,-.28,seaDistance+(irregular-.5)*.83);
    float gloss=smoothstep(-2.1,-.33,seaDistance+(irregular-.5)*.73);
    float wet=max(tide,exposed*uWetness*(.49+.23*irregular));
    float wrack=1.-smoothstep(.16,.87,abs(shoreP.x-(intertidalEdge(shoreP.y)-4.75+sin(shoreP.y*.068)*.94+irregular*2.35)));
    float wash=fbm2(shoreP*vec2(.63,.12)+irregular*1.4);
    float grit=smoothstep(.49,.78,fbm2(shoreP*vec2(13.,8.))+irregular*.12);
    diffuseColor.rgb*=mix(.82,1.13,irregular)*mix(vec3(1.05,1.01,.94),vec3(.34,.33,.31),wet);
    ${deck}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.066,.043),wrack*grit*smoothstep(.37,.60,wash)*.82);
    float snow=smoothstep(.16,.79,uSnowCover+irregular*.27-.14)*exposed*(1.-tide);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.83,.90)*(.86+.13*irregular),snow);
    roughnessFactor=mix(mix(.92,.27,wet),.077,gloss);
    float puddle=gloss;
    `;}
 const turfFinish=`
    float low=.47+.23*sin(p.x*1.12+sin(p.y*2.1))+.16*sin(p.y*1.69-p.x*.56)+.11*cos(p.x*3.9+p.y*1.85);
    float flecks=fbm2(p*8.1);
    float wet=exposed*uWetness;
    float shade=step(vGround.y+.35+max(0.,5.*uSun.y),coverHeight(p+5.*uSun.xz));
    float skin=uGroundTemp+((1.-shade)*uGroundSun*13.-wet*2.1)/(1.+.16*uWindSpeed);
    float thaw=smoothstep(-2.,2.,skin);
    float soft=smoothstep(.42,.83,mix(uSoilWater,uShadedSoil,shade))*exposed*thaw;
    float hollow=low+.18*(flecks-.5)+.095*(fbm2(p*2.8)-.5);
    float mud=soft*smoothstep(.49,.75,hollow);
    float fill=.818+.18*(1.-wet)-.10*press.r;
    float puddle=smoothstep(fill-.037,fill+.044,hollow)*smoothstep(.62,.92,wet)*thaw;
    float meniscus=(1.-smoothstep(.0,.032,abs(hollow-fill)))*wet*thaw;
    float snow=smoothstep(.16,.79,uSnowCover+flecks*.27-.14)*exposed;
    vec3 turf=mapTexelToLinear(texture2D(map,p*.77)).rgb;
    vec3 crossed=mapTexelToLinear(texture2D(map,mat2(.77,-.64,.64,.77)*p*.54)).rgb;
    vec3 bare=mapTexelToLinear(texture2D(fieldSoil,p*1.16)).rgb;
    vec3 grass=mix(turf,crossed,smoothstep(.27,.70,fbm2(p*.46)));
    float field=fbm2(p*.11)+.24*(fbm2(p*.73)-.5);
    grass*=mix(vec3(.24,.48,.28),vec3(.58,.81,.53),smoothstep(.29,.71,field+.38*(flecks-.5)));
    float patches=max(smoothstep(.51,.75,field)*.68,smoothstep(.53,.78,hollow)*.71);
    #ifdef TENDED_GRASS
     // Cut direction changes on adjacent passes. Keep exposed soil in the
     // wet hollows and under real footsteps, with fewer isolated dry holes.
     float cutDirection=sin(2.65*p.x+1.14*p.y+.18*flecks);
     float tips=vnoise(p*vec2(35.,129.)+vec2(31.*flecks,9.*field));
     float thatch=smoothstep(.31,.81,field+.14*cutDirection+.16*(1.-wet)-.27*soft);
     grass*=mix(vec3(.93,1.14,1.05),vec3(1.48,1.21,.84),thatch);
     grass*=.81+.071*cutDirection+.38*tips;
     patches*=.32+.41*soft;
    #endif
    float exposedSoil=max(patches,max(mud,press.b*(.17+.47*soft)));
    vec3 earth=mix(vec3(.45,.385,.31),vec3(.26,.192,.144),soft)*bare;
    diffuseColor.rgb*=mix(grass*(1.-.23*wet),earth,exposedSoil);
    // Keep the silty bottom visible through a few millimetres of runoff.
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.053,.029)*(1.+flecks*.15),puddle*.49);
    diffuseColor.rgb*=1.-.095*meniscus;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.83,.90)*(.86+.13*flecks),snow);
    roughnessFactor=mix(mix(.91,.33+.15*flecks,mud),.095,puddle);`;
 const sandMap=`
    vec2 baseUV=p*vec2(.87,-1.27)+vec2(.18*vnoise(p*.23),.16*vnoise(p.yx*.19));
    vec4 sampleA=mapTexelToLinear(texture2D(map,baseUV));
    vec2 crossed=mat2(.82,.57,-.57,.82)*baseUV*.71+vec2(.36,.71);
    vec4 sampleB=mapTexelToLinear(texture2D(map,crossed));
    vec4 sandGrains=mix(sampleA,sampleB,smoothstep(.22,.77,fbm2(p*.42)));
    sandGrains.rgb=mix(sandGrains.rgb,vec3(.58,.42,.265),.39+.34*press.b);
    diffuseColor*=sandGrains;`;
 function cityContext(){
  return {marks:cityTracks(),climate:climateUniforms,clock:WATERT,cover:COVER_SHADER,noise:WETCODE,mirror:REFL.uniforms};
 }
 function substrate(mat,soil,shore,deck,ctx){
  const sand=!soil;
  if(!sand&&!ctx.studio&&globalThis.CompactFoliage)mat.defines={...mat.defines,TENDED_GRASS:1};
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,ctx.climate,ctx.marks.uniforms,ctx.mirror,{uGroundClock:ctx.clock,fieldSoil:{value:soil}});
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
    .replace('#include <fog_vertex>','#include <fog_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vGround;
    uniform float uGroundClock,uWetness,uSnowCover,uSoilWater,uGroundTemp,uRain,uShadedSoil,uGroundSun;
    ${sand?'':'uniform vec3 uSun;uniform float uWindSpeed;'}
    uniform sampler2D fieldSoil;
    ${ctx.mirror?'uniform sampler2D tRefl;uniform float reflOn;uniform mat4 reflMat;':''}
    ${ctx.cover+ctx.noise+trackGLSL+shore}`)
    .replace('#include <map_fragment>',`
    vec2 p=vGround.xz;
    float exposed=step(coverHeight(p)-.25,vGround.y);
    vec2 printPoint=p;
    if(hasTracks>.5&&length(p-trackOrigin-vec2(${(SPAN/2).toFixed(1)}))<4.6){
     printPoint+=(vec2(vnoise(p*56.),vnoise(p.yx*49.+3.))-.5)*.011;
    }
    vec3 press=pressureAt(printPoint);
    ${sand?sandMap:''}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    ${sand?sandFinish(deck):turfFinish}
    // Narrow displaced rims catch light, compressed grains darken in the hollows.
    float grain=vnoise(p*76.);
    float crumb=smoothstep(.12,.77,grain);
    float printShade=press.r*(.23+.16*grain)+press.b*.093;
    diffuseColor.rgb*=max(.54,1.-printShade*(1.-.39*puddle)+press.g*(.091+.26*crumb)*(1.-.5*puddle));
    // Scattered fragments, angular stone chips and curled leaves, in metres.
    // Use the substrate's own coordinates so they remain attached when streaming.
    vec2 gritSlope=vec2(0.);
    if(length(cameraPosition-vGround)<12.){
     vec2 tile=floor(p*4.3);
     float pick=vnoise(tile*3.26+.6);
     if(pick>.48){
      vec2 centre=vec2(vnoise(tile+4.35),vnoise(tile-3.61));
      vec2 q=fract(p*4.3)-.5-(centre-.5)*.68;
      float a=pick*21.+centre.y*5.;
      mat2 rotation=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec2 chip=rotation*q;
      float size=.032+.094*centre.x;
      float leaf=${sand?'0.':'step(.68,pick)'};
      chip.x*=1.32+.47*leaf;
      float r=length(chip)+leaf*.37*abs(chip.x)+grain*.015;
      float visible=(1.-smoothstep(size*.72,size,r))*(1.-snow)*(1.-.76*puddle);
      vec3 mineral=${sand?'mix(vec3(.10,.065,.042),vec3(.91,.815,.63),step(.77,pick))':'mix(vec3(.063,.052,.042),vec3(.41,.31,.195),centre.y)'};
      vec3 litter=mix(mineral,vec3(.29,.105,.035)*(.61+grain),leaf);
      diffuseColor.rgb=mix(diffuseColor.rgb,litter,visible*.84);
      gritSlope=visible*vec2(dot(chip,rotation[0]),dot(chip,rotation[1]))*.46/size;
     }
    }
    roughnessFactor=mix(roughnessFactor,.92,snow);
    roughnessFactor=mix(roughnessFactor,.39,press.b*(1.-puddle));`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(mix(normal,normalize(vNormal),max(max(puddle*.998,snow*.68),${sand?'.49+press.b*.39':'press.b*.72'})));
    normal=normalize(normal+mat3(viewMatrix)*vec3(gritSlope.x,0.,gritSlope.y));
    if(press.r+press.g>.001){
     vec2 dx=vec2(${(1/SCALE).toFixed(6)},0.);
     vec2 grade=vec2(dot(pressureAt(printPoint+dx).rg-pressureAt(printPoint-dx).rg,vec2(.63,-.28)),
      dot(pressureAt(printPoint+dx.yx).rg-pressureAt(printPoint-dx.yx).rg,vec2(.63,-.28)));
     normal=normalize(normal+mat3(viewMatrix)*vec3(grade.x,0.,grade.y)*(1.-puddle)*(.71+.28*crumb));
    }
    if(puddle*uRain>.01){
     vec2 cell=floor(p*3.8);
     vec2 q=fract(p*3.8)-.5;
     q-=.34*(vec2(vnoise(cell+12.5),vnoise(cell-17.6))-.5);
     float age=fract(uGroundClock*1.78+vnoise(cell*1.36)*13.);
     float crest=(length(q)-.45*age)*73.;
     vec2 slope=q/max(.04,length(q))*cos(crest)*exp(-abs(crest)*.29)*(1.-age)*uRain*puddle;
     normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*.31);
    }`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
    #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    if(puddle>.01&&snow<.98${ctx.mirror?'&&reflOn<.5':''}){
     vec3 worldN=inverseTransformDirection(normal,viewMatrix);
     vec3 eye=normalize(cameraPosition-vGround);
     vec3 reflected=textureCubeUV(envMap,reflect(-eye,worldN),.09).rgb;
     float grazing=pow(1.-clamp(dot(eye,worldN),0.,1.),4.);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,reflected,clamp(.11+.83*grazing,0.,.89)*puddle*(1.-snow)*(1.-.48*press.b));
    }
    #endif
    #include <tonemapping_fragment>`);
   if(ctx.mirror)sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
    if(reflOn>.5&&puddle>.01&&snow<.98){
     vec3 eye=normalize(cameraPosition-vGround);
     float coefficient=(.064+.87*pow(1.-clamp(eye.y,0.,1.),4.))*puddle*(1.-snow)*(1.-.48*press.b);
     vec4 projected=reflMat*vec4(vGround,1.);
     projected.xy+=(normal-normalize(vNormal)).xy*projected.w*.013;
     gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2DProj(tRefl,projected).rgb,coefficient);
    }
    #include <tonemapping_fragment>`);
  };
  mat.customProgramCacheKey=()=> (ctx.studio?'sample-':'city-')+(sand?'shore':'verge');
  return mat;
 }
 function beachMaterial(mat,shore,deck){return substrate(mat,null,shore,deck,cityContext());}
 function fieldMaterial(mat,soil){return substrate(mat,soil,'','',cityContext());}
 // Only leaf tips and blades above the root move. A downwind canopy above a
 // roof still receives wind, while the same wind at pavement level is reduced.
 const windGLSL=`
  uniform vec2 uWind;
  vec2 windAt(vec3 p){
   vec2 dir=uWind/max(.01,length(uWind));
   float nearWake=.79*smoothstep(1.4,5.,coverHeight(p.xz-dir*5.)-p.y);
   float farWake=.49*smoothstep(2.4,9.,coverHeight(p.xz-dir*13.)-p.y);
   return uWind*(1.-max(nearWake,farWake))*mix(.09,1.,step(coverHeight(p.xz)-.25,p.y));
  }`;
 function bladeMaterial(ctx=cityContext(),centre=null,spacing=.2){
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide,envMapIntensity:.25});
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,ctx.climate,ctx.marks.uniforms,{uGroundClock:ctx.clock,vergeCentre:{value:centre}});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    uniform float uGroundClock;
    uniform vec2 vergeCentre;
    attribute vec3 bladeRoot;
    ${ctx.cover+trackGLSL+windGLSL}`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 root=(modelMatrix*${centre?'instanceMatrix*':''}vec4(bladeRoot,1.)).xyz;
     float blade=position.y-bladeRoot.y;
     float bend=pressureAt(root.xz).b;
     vec2 breeze=windAt(root);
     float phase=sin(uGroundClock*3.1-root.x*.65-root.z*1.65);
     ${centre?`breeze=vec2(dot(breeze,normalize(instanceMatrix[0].xz)),dot(breeze,normalize(instanceMatrix[2].xz)));`:''}
     vec2 shoots=position.xz-bladeRoot.xz;
     vec2 heading=shoots/max(.002,length(shoots));
     transformed.y-=blade*.83*bend;
     transformed.xz+=blade*(breeze*(.022+.013*phase)*(1.-bend)+bend*heading*.55);
     ${centre&&!ctx.studio?`transformed*=1.-smoothstep(2.16,3.45,length(root.xz-vergeCentre)*${(.2/spacing).toFixed(5)});`:''}`);
  };
  mat.customProgramCacheKey=()=>centre?'close-verge-wind':'verge-wind';
  return mat;
 }
 function clumps(){
  const vertices=[],colors=[],faces=[],roots=[];
  function tuft(x,y,z,h,sample,spread=1,count=11){
   const shift=sample();
   for(let j=0;j<count;j++){
    const az=sample()*6.283,r=(.03+.14*sample())*spread;
    const width=.004+.004*sample();
    const xx=x+Math.cos(az)*r,zz=z+Math.sin(az)*r,vx=Math.sin(az)*width,vz=-Math.cos(az)*width;
    const reach=h*(.37+sample()*.5),rise=h*(.64+sample()*.46),tx=xx+Math.cos(az)*reach,tz=zz+Math.sin(az)*reach,id=vertices.length/3;
    vertices.push(xx-vx,y,zz-vz,xx+vx,y,zz+vz,xx+vx*.49+Math.cos(az)*reach*.29,y+rise*.68,zz+vz*.49+Math.sin(az)*reach*.29,tx,y+rise,tz);
    for(let n=0;n<4;n++)roots.push(xx,y,zz);
    const hue=shift+.19*sample();colors.push(.027,.037,.010,.027,.037,.010,.067+hue*.055,.119+hue*.052,.025,.127+hue*.091,.186+hue*.075,.046);
    faces.push(id,id+1,id+2,id,id+2,id+3);
   }
  }
  function build(){
   if(!faces.length)return null;
   const g=new THREE.BufferGeometry();
   for(const [key,values] of [['position',vertices],['color',colors],['bladeRoot',roots]])g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
   g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=.25;
   return g;
  }
  return {tuft,build};
 }

 // A single reusable instance buffer. Quantize the window, never the roots:
 // each 20 cm cell has an independent seed even when its neighbours stream out.
 function nearVerge(ctx=cityContext(),turf=null,reserved=null){
  const centre=new THREE.Vector2(),patch=clumps();
  let seed=813;
  const sample=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  if(!turf)patch.tuft(0,0,0,.096,sample,.56,8);
  const radius=ctx.studio?10:20,spacing=turf?.userData.spacing??.2;
  const mesh=new THREE.InstancedMesh(turf||patch.build(),bladeMaterial(ctx,centre,spacing),radius*radius*4);
  mesh.name='Rooted meadow grasses';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.visible=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const m=new THREE.Matrix4(),scale=new THREE.Vector3();
  let x0,z0;
  function update(pos){
   const b=ctx.studio?null:blockOf(pos.x,pos.z);
   if(!ctx.studio&&(!b?.park||pos.y>4)){mesh.visible=false;return;}
   centre.set(pos.x,pos.z);
   const cx=Math.round(pos.x),cz=Math.round(pos.z);
   if(cx===x0&&cz===z0){mesh.visible=mesh.count>0;return;}
   x0=cx;z0=cz;
   const y=ctx.studio?0:b.i===13?.16:.17;
   let count=0;
   const column=Math.round(cx/spacing),row=Math.round(cz/spacing);
   for(let i=column-radius;i<column+radius;i++)for(let j=row-radius;j<row+radius;j++){
    seed=Math.imul(i+71,73856093)^Math.imul(j-11,19349663);
    const x=(i+.03+.94*sample())*spacing,z=(j+.03+.94*sample())*spacing;
    if(ctx.studio?Math.max(Math.abs(x),Math.abs(z))>1.84:
     ((x-cx)**2+(z-cz)**2>(21.5*spacing)**2||!onVerge(b,x,z,.19)||reserved?.(x,z,.26)))continue;
    const low=hollow(x,z);
    if(low>.8||sample()<.12+.78*ramp(.43,.78,low))continue;
    const height=(.47+.97*sample())*(1-.35*ramp(.34,.68,low));
    m.makeRotationY(sample()*Math.PI*2);
    m.scale(scale.set(.65+.54*sample(),height,.58+.63*sample()));
    m.setPosition(x,y,z);
    mesh.setMatrixAt(count++,m);
   }
   mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update};
 }

 // Near-shore capillary wave slopes and the foamy, perforated leading edge.
 // Reuse the existing cove mask. No screen-space pass or extra foam plane.
 const surfGLSL=`
  vec2 rippleSlope(vec2 p,float t){
   float phase=vnoise(p*vec2(8.3,4.9)+vec2(.41*t,-.12*t));
   float a=sin(p.x*29.+p.y*12.+t*5.1+1.1*sin(p.y*4.2-t)+phase*7.);
   float b=sin(p.y*41.-p.x*17.-t*3.7+1.3*sin(p.x*7.1+t)-phase*9.);
   return vec2(.091*a-.046*b,.045*a+.087*b);
  }
  float foamEdge(vec2 p,float d,float t,float lace){
   float broken=vnoise(p*vec2(7.7,4.6)+vec2(t*.58,0.));
   float dots=vnoise(p*vec2(61.,43.)+t*.9);
   float filaments=fbm2(p*vec2(26.,13.)+vec2(t*.33,t*.79));
   float band=exp(-abs(d-.024-.155*broken+.125*(filaments-.5))*19.);
   float fingers=(1.-smoothstep(.04,.65,d))*smoothstep(.19,.77,lace+.47*broken+.23*filaments);
   return clamp((band+.84*fingers)*smoothstep(.13,.56,dots+.29*lace),0.,1.);
  }`;
 // Same PBR maps, contact rasterizer, materials and blade geometry as the city.
 // A cropped local wave and simple light-independent cover replace the city map.
 const studioNoise=`
  float vnoise(vec2 p){
   vec2 a=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec4 n=fract(sin(dot(a,vec2(41.,289.))+vec4(0.,41.,289.,330.))*413.3);
   return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
  }
  float fbm2(vec2 p){return .55*vnoise(p)+.3*vnoise(2.1*p+7.3)+.15*vnoise(4.3*p+3.1);}
  `;
 const studioShore=`
  float intertidalEdge(float z){return 1.11+.085*sin(z*2.1);}
  float shoreLine(float z,float t){return intertidalEdge(z)+.41*sin(t*.91-z*.71)+.066*cos(t*2.1+z*3.4);}
  `;
 function exhibit(variant=0){
  const sand=Number(variant)===0,rain=Number(variant)===1;
  const root=new THREE.Group(),marks=new Impressions(),clock={value:0};
  root.name=sand?'Pier Beach · swash zone':'Coast Ridge · grass verge';
  const climate={uWind:{value:new THREE.Vector2(rain?7:3,1.4)},uWetness:{value:rain?.98:0},
   uSoilWater:{value:rain?.94:0},uRain:{value:rain?.57:0},uGroundTemp:{value:16},uSnowCover:{value:0},
   uSun:{value:new THREE.Vector3(0,1,0)},uGroundSun:{value:rain?.04:.85},uShadedSoil:{value:0},uWindSpeed:{value:rain?7:3}};
  const ctx={marks,climate,clock,noise:studioNoise,cover:'float coverHeight(vec2 p){return 0.;}\n',studio:true};
  const textures=[],loader=(globalThis.CityTextures?.artwork?.()??new THREE.TextureLoader());
  function tex(name,kind){
   const t=loader.load('tex/'+name+'_'+kind+'.webp');
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
   if(kind==='d')t.encoding=THREE.sRGBEncoding;
   textures.push(t);return t;
  }
  function add(geometry,material,name){
   const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);
  }
  const base=sand?'pier-sand':'grass';
  const mat=new THREE.MeshStandardMaterial({map:tex(base,'d'),normalMap:tex(base,'n'),
   normalScale:new THREE.Vector2().setScalar(sand?.79:.46),roughness:.96});
  const geo=new THREE.PlaneGeometry(4,4);geo.rotateX(-Math.PI/2);
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(sand?4/2.4:1),uv.getY(i)*(sand?4/2.4:1));
  add(geo,substrate(mat,sand?null:tex('pier-sand','d'),sand?studioShore:'','',ctx),sand?'Compact sand':'Patchy turf');
  const bank=new THREE.BoxGeometry(4,.18,4);
  // Leave the top open. A second horizontal lid fights the surface at a distance.
  const faces=Array.from(bank.index.array);
  faces.splice(bank.groups[2].start,bank.groups[2].count);
  bank.clearGroups();bank.setIndex(faces);bank.translate(0,-.09,0);
  add(bank,new THREE.MeshStandardMaterial({color:sand?0xa98661:0x5e493a,roughness:1}),'Soil section');
  if(sand){
   const water=new THREE.PlaneGeometry(1.65,4,22,76);water.rotateX(-Math.PI/2);water.translate(1.175,0,0);
   const foam=loader.load('tex/cove-foam.webp');foam.wrapS=foam.wrapT=THREE.RepeatWrapping;textures.push(foam);
   const sea=new THREE.MeshStandardMaterial({color:0x164246,transparent:true,roughness:.23,depthWrite:false,envMapIntensity:.73});
   sea.onBeforeCompile=sh=>{
    sh.uniforms.t=clock;sh.uniforms.foamMap={value:foam};
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
     uniform float t;varying vec3 sampleP;${studioShore}`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      float edge=shoreLine(position.z,t);
      float f=(position.x-.35)/1.65;
      transformed.x=mix(edge,2.,f);
      float d=transformed.x-edge;
      transformed.y=.012+f*(.067+.014*sin(11.*position.z-6.*t)+.018*sin(26.*f+2.*t))
        +.022*exp(-abs(d-.12)*14.);
      sampleP=vec3(transformed.x,position.z,d);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
     uniform sampler2D foamMap;
     uniform float t;varying vec3 sampleP;${studioNoise+surfGLSL}`)
     .replace('#include <color_fragment>',`#include <color_fragment>
      float lace=texture2D(foamMap,vec2(sampleP.y*.43+t*.034,sampleP.z*1.82+t*.21)).r;
      float foam=foamEdge(sampleP.xy,sampleP.z,t,lace);
      diffuseColor.rgb*=.59+.61*fbm2(sampleP.xy*vec2(13.,5.)+vec2(t*.89,0.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.85,.84),foam);
      diffuseColor.a=mix(.29,.91,smoothstep(.01,.85,sampleP.z))+.62*foam;`)
     .replace('#include <normal_fragment_maps>',`
      vec2 slope=rippleSlope(sampleP.xy,t);
      slope.x+=.07*sin(sampleP.z*22.+t*1.8+sampleP.y*1.6+fbm2(sampleP.xy*7.+t*.36)*8.);
      normal=normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));
      roughnessFactor=mix(.29,.65,foam);`);
   };
   add(water,sea,'Foam and run-up');
  }else{
   const grass=nearVerge(ctx);
   grass.update({x:0,z:0});root.add(grass.mesh);
  }
  function footfall(n){
   const side=n%2?1:-1,z=-1.64+n*.625;
   marks.add((sand?.46+.315*z:.34+.157*z)+side*.1,z,(sand?.305:.157)+.075*side,side,rain||sand?1:.63,sand);
  }
  function tread(n){
   const z=n*.125;
   marks.add(-.76+.12*z+.03*z*z,z,.12+.06*z,0,rain||sand?1:.56,sand);
  }
  const centre={x:0,z:0};
  // A complete pass wears away first. On longer inspections the next walker
  // crosses in six steps, followed by the tyre, without clearing old samples.
  const interval=sand?48:22;
  let next=interval,step=0,roll=-16;
  function update(dt){
   clock.value+=dt;
   while(step<6&&clock.value>=next+step*.47)footfall(step++);
   while(roll<=16&&clock.value>=next+3.2+(roll+16)*.036)tread(roll++);
   if(roll>16){next+=interval;step=0;roll=-16;}
   marks.update(centre,dt,climate.uRain.value,sand?(x,z)=>x-(1.11+.085*Math.sin(z*2.1)+.41*Math.sin(clock.value*.91-z*.71)+.066*Math.cos(clock.value*2.1+z*3.4)):null);
  }
  function dispose(){
   marks.dispose();
   root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
   for(const t of textures)t.dispose();
  }
  for(let i=0;i<6;i++)footfall(i);
  for(let i=-16;i<=16;i++)tread(i);
  update(0);
  return {root,update,dispose};
 }
 return {drain,stampDrains,air,shoreDistance,surface,ground,pace,wheel,step,
  windGLSL,surfGLSL,bladeMaterial,clumps,nearVerge,onVerge,fieldMaterial,beachMaterial,exhibit,
  newImpressions:()=>new Impressions(),trackGLSL};
})();
