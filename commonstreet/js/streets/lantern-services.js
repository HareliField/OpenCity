/* The two residential runs end on their own sides of Union Avenue.
 * Dimensions are art estimates in metres. Service follows the city's feeder. */
globalThis.LanternServices=(()=>{
 if(!globalThis.CompactCity)return null;
 const sites=[
  // x, verge, cap height above curb, wide equipment shelf
  [143,-1,9.48,false],[158,-1,9.32,true],[175,1,9.55,false],
  [208,1,9.36,false],[222,-1,9.61,true],[235,-1,9.47,false]
 ];
 const lamps=[],sources={value:sites.map(()=>new THREE.Vector4(0,0,0,0))};
 const radius=5.4,paving=new WeakSet();
 let haze;

 function tick(){
  if(!haze)return;
  const colors=haze.geometry.attributes.color;
  let visible=false;
  for(let i=0;i<lamps.length;i++){
   const p=lamps[i],level=weather.lamps>.015&&cityPowerAt(p.x,p.z)?weather.lamps:0;
   if(level>0)visible=true;
   if(p.strength===level)continue;
   p.strength=sources.value[i].w=level;
   colors.setXYZ(i,level,level*.55,level*.22);
   colors.needsUpdate=true;
  }
  haze.visible=visible;
 }

 // Local asphalt only. Keep the mirror, aggregate normals, snow, cover and
 // wetting from makeWet. Light the aggregate before its mirror is blended in.
 function illuminate(mat){
  if(paving.has(mat))return mat;
  paving.add(mat);
  const prepare=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-lantern-street';
  mat.onBeforeCompile=function(sh,renderer){
   prepare.call(this,sh,renderer);
   sh.uniforms.uLaneLamps=sources;
   sh.fragmentShader=sh.fragmentShader
    .replace('#include <common>','#include <common>\nuniform vec4 uLaneLamps['+sites.length+'];')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     if(uLamp>.015){
      for(int i=0;i<${sites.length};i++){
       vec4 source=uLaneLamps[i];
       vec3 toLamp=source.xyz-vWP;
       float d2=dot(toLamp.xz,toLamp.xz);
       if(d2<${(radius*radius).toFixed(3)} && source.w>0.){
        float pool=1.-smoothstep(0.,${(radius*radius).toFixed(3)},d2);
        vec3 bounce=(diffuseColor.rgb+.012)*pool*pool*1.12;
        // Broken highlights on damp stone between the mirrored puddles.
        float glint=0.;
        if(damp>.001){
         vec3 halfDir=normalize(normalize(toLamp)+normalize(cameraPosition-vWP));
         float spec=pow(max(0.,dot(normal,mat3(viewMatrix)*halfDir)),89.);
         glint=spec*damp*(1.-pud)*(.08+.36*aggregateRidges);
        }
        totalEmissiveRadiance+=source.w*vec3(1.,.51,.20)*(bounce+glint*pool);
        break; // The surveyed pools do not overlap.
       }
      }
     }`);
  };
  mat.needsUpdate=true;
  return mat;
 }

 // Colour, surface finish and the bell's interior share the opaque draw.
 // The fourth component is zero except inside a reflector or opal glass.
 function poleMaterial(){
  const mat=new THREE.MeshStandardMaterial({vertexColors:true});
  mat.name='Lantern Lane • cast concrete, cable, enamel and glass';
  mat.customProgramCacheKey=()=>'lantern-services';
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uLaneLamps=sources;
   sh.vertexShader=sh.vertexShader
    .replace('#include <common>',`#include <common>
     attribute vec4 laneFinish;
     varying vec3 vLaneFinish,vLanePosition;
     uniform vec4 uLaneLamps[${sites.length}];`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     vLanePosition=position;
     vLaneFinish=vec3(laneFinish.xy,laneFinish.w*uLaneLamps[int(laneFinish.z)].w);`);
   sh.fragmentShader=sh.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec3 vLaneFinish,vLanePosition;'+WETCODE)
    .replace('#include <color_fragment>',`#include <color_fragment>
     // Vertical runoff and exposed aggregate on the cast surfaces.
     if(vLaneFinish.x>.9){
      vec2 p=vec2(dot(vLanePosition.xz,vec2(.84,.54)),vLanePosition.y);
      float streak=vnoise(p*vec2(34.,1.86));
      float grit=vnoise(p*159.);
      float splash=1.-smoothstep(.21,.88,p.y+.17*streak);
      diffuseColor.rgb*=.78+.22*streak+.19*grit-.36*splash;
     }`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vLaneFinish.x;')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=vLaneFinish.y;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vLaneFinish.z*vec3(1.,.56,.21);');
  };
  return mat;
 }

 function build(lane,attachments){
  if(haze)return;
  const material=poleMaterial(),ground=lane.ground;
  const iron=0x414341,zinc=0x888981,rubber=0x232425,china=0xbfc4b8;
  const steel=[.54,.56],enamel=[.32,.18],concrete=[.91,0],jacket=[.72,.02];
  const point=a=>new THREE.Vector3(...a);
  function submit(g,tint,[rough,metal,slot=0,energy=0]){
   const count=g.attributes.position.count,c=lin(tint);
   const rgb=new Float32Array(count*3),finish=new Float32Array(count*4);
   for(let i=0;i<count;i++){
    c.toArray(rgb,i*3);
    finish[i*4]=rough;finish[i*4+1]=metal;finish[i*4+2]=slot;finish[i*4+3]=energy;
   }
   g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
   g.setAttribute('laneFinish',new THREE.BufferAttribute(finish,4));
   addGeo(material,g);
  }
  function box(tint,center,w,h,d,finish=steel){
   submit(new THREE.BoxGeometry(w,h,d).translate(...center),tint,finish);
  }
  function turned(tint,center,profile,finish=steel,n=10){
   const g=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),n);
   submit(g.translate(...center),tint,finish);
  }
  function tube(tint,path,r,steps=1,sides=5,finish=steel){
   submit(new THREE.TubeGeometry(path,steps,r,sides,false),tint,finish);
  }
  function rod(tint,a,b,r){
   tube(tint,new THREE.LineCurve3(point(a),point(b)),r);
  }
  function curve(tint,points,r,steps=10,sides=5,finish=jacket){
   tube(tint,new THREE.CatmullRomCurve3(points.map(point)),r,steps,sides,finish);
  }
  function wire(a,b,r,sag){
   const start=point(a),end=point(b),mid=start.clone().lerp(end,.5);
   mid.y-=2*sag;
   tube(rubber,new THREE.QuadraticBezierCurve3(start,mid,end),r,Math.max(6,Math.ceil(start.distanceTo(end)*.74)),4,jacket);
  }

  function lamp(at,i){
   const reach=1.19+i%3*.09,y=4.17+[.02,-.16,.1][i%3];
   const paint=i%3===1?0x395753:0x334441;
   // Twin clamps, a rolled pipe bending back down into the rain cap,
   // and a short stay take the load back to the side of the post.
   for(const h of [y-.61,y-.24])box(iron,at(h,.16),.13,.071,.146);
   curve(paint,[at(y-.62,.205),at(y-.23,.205),at(y+.16,.33),
    at(y+.41,.76),at(y+.43,reach-.13),at(y+.31,reach),at(y+.17,reach)],.041,16,8,steel);
   rod(zinc,at(y-.24,.18),at(y+.35,.64),.019);
   const bell=at(y,reach);
   turned(iron,bell,[[.084,.083],[.085,.15],[.064,.16],[.056,.236],[.034,.24]]);
   turned(paint,bell,[[.258,-.019],[.264,-.01],[.257,.007],[.133,.057],[.088,.115],[.068,.116]],enamel,16);
   turned(0xf5e9ce,bell,[[.048,.084],[.12,.041],[.252,-.018],[.258,-.019]],[.39,.12,i,1.26],16);
   turned(0xe0d9bf,bell,[[0,-.17],[.068,-.153],[.107,-.104],[.11,-.048],[.089,.004],[.056,.029],[.055,.09]],
    [.31,0,i,5.4],14);
   const [x,h,z]=at(y-.093,reach);
   lamps.push({x,y:h,z,radius,strength:0});
   sources.value[i].set(x,h,z,0);
  }

  function pole([x,side,H,shelf],i){
   const z=lane.center(x)+side*2.36;
   const at=(h,inset=0,dx=0)=>[x+dx,ground+h,z-side*inset];
   const r=h=>.17-.068*h/H;
   const collar=(h,tint=iron,height=.065,extra=.014)=>{
    const a=r(h)+extra,b=height/2;
    turned(tint,at(h),[[r(h),-b],[a,-b],[a,b],[r(h)-.004,b]],steel,12);
   };
   const base=.187;
   STATIC.push({x0:x-base,x1:x+base,z0:z-base,z1:z+base,y0:ground,h:ground+H,radius:base});
   turned([0x908f83,0xaaa698,0x9f9d92][i%3],at(0),[[.17,-.02],[.102,H],[0,H]],concrete,14);
   turned(0x55564e,at(0),[[base,-.022],[base,.085],[.177,.15],[.17,.38],[.165,.4]],concrete,14);
   if(i%3!==1){
    collar(.82,0x333332,.84,.011);
    for(const h of [.58,1.06])collar(h,i%2?0xe7cd79:0xdeaa3b,.104,.017);
   }
   // Surface conduit follows the taper. A weather hood and metal straps
   // cover the box, with one seam, latch and rain lip facing down the lane.
   const boxY=i%2?2.51:2.83,d=i%2?-.34:.34;
   for(const h of [boxY-.15,boxY+.15,3.55,5.67,6.38,H-.99])collar(h);
   box(iron,at(boxY,0,.169),.084,.48,.25);
   box(zinc,at(boxY,0,.26),.16,.47,.34);
   box(0xacaea3,at(boxY,0,.349),.026,.418,.315);
   box(iron,at(boxY,-.106,.367),.022,.1,.025);
   box(0x6f7069,at(boxY+.251,0,.264),.223,.04,.386);
   for(const dh of [-.144,-.115,-.086])box(iron,at(boxY+dh,.046,.364),.012,.011,.154);
   curve(zinc,[at(0,0,.19),at(boxY-.44,0,.169),at(boxY-.34,0,.18),at(boxY-.215,0,.247)],.025,7,6,steel);
   curve(rubber,[at(boxY+.21,0,.235),at(boxY+.4,0,.174),at(3.55,0,.16),at(5.67,0,.152),
    at(5.91,d*.35,.203),at(6.15,d,.22)],.023,12);
   for(const h of [.29,1.46,1.96,3.55,5.67])box(iron,at(h,0,r(h)+.019),.08,.036,.077);
   // Faded inspection plate riveted to a band, without text or street IDs.
   collar(1.66,zinc,.033,.008);
   box(i%2?0x3e5358:0x5b5a54,at(1.66,.165),.11,.167,.021);
   box(0xbbb7a8,at(1.643,.177),.083,.094,.005);
   for(const dx of [-.039,.039])box(zinc,at(1.72,.179,dx),.011,.011,.012);
   lamp(at,i);

   const top=H-.31;
   box(zinc,at(top,.08),.104,.114,2.24);
   for(const d of [-.78,.93])rod(iron,at(top-.68),at(top,d),.026);
   const ends=[];
   for(const d of [-.87,-.235,.31,.98]){
    const pin=at(top+.05,d);
    turned(china,pin,[[.044,0],[.044,.058],[.09,.072],[.056,.1],[.083,.135],[.041,.166],[.049,.212],[0,.212]],enamel,7);
    ends.push(at(top+.238,d));
   }
   for(const [y,w,offset] of [[shelf?7.29:7.57,1.46,.04],[6.38,1.12,-.01],[5.84,.79,0]]){
    box(iron,at(y,offset),.083,.085,w);
    for(const sign of [-1,1]){
     const d=offset+sign*(w/2-.075);
     box(zinc,at(y+.078,d),.09,.096,.089);
     ends.push(at(y+.098,d));
    }
   }
   if(shelf){
    const drum=at(7.73,-.452);
    box(zinc,at(7.666,-.39),.62,.115,.79);
    for(const dx of [-.215,.215])rod(iron,at(7.02,-.086),at(7.66,-.723,dx),.037);
    turned(0x818782,drum,[[.246,-.023],[.276,.03],[.263,.082],[.263,.75],[.294,.76],[.294,.819],[0,.82]],steel,12);
    for(const dx of [-.153,.153]){
     turned(china,at(8.53,-.45,dx),[[.057,0],[.048,.099],[.075,.114],[.038,.19]],enamel,7);
     curve(rubber,[at(8.7,-.45,dx),at(8.86,-.54,2*dx),at(8.96,-.93,2*dx),ends[0]],.019);
    }
   }
   // Splice cases sit on saddles. Both tails of the slack loop return
   // to the case. Offset it from the pole so its silhouette stays open.
   box(0x343838,at(6.21,d),.54,.29,.18,jacket);
   for(const dx of [-.19,.19])box(zinc,at(6.21,d,dx),.032,.302,.193);
   curve(rubber,[at(6.11,d,.17),at(5.91,d,.44),at(5.58,d,.39),at(5.52,d,.064),
    at(5.77,d,-.01),at(5.97,d,.23),at(6.12,d,-.096)],.021,17);
   return {x,z,side,ends};
  }

  const poles=sites.map(pole);
  const gauge=[.017,.016,.016,.017,.021,.021,.033,.026,.022,.029];
  const dip=[.36,.32,.33,.36,.6,.55,.67,.53,.44,.56];
  for(const lot of lane.lots){
   const inside=x=>x>=lot.x0&&x<=lot.x1;
   const run=poles.filter(p=>inside(p.x));
   for(let k=1;k<run.length;k++){
    const a=run[k-1],b=run[k];
    for(let n=0;n<a.ends.length;n++){
     // Preserve lateral order when the line switches verges.
     const dest=b.ends[a.side===b.side?n:n<4?3-n:n^1];
     wire(a.ends[n],dest,gauge[n],dip[n]*(b.x-a.x)/15);
    }
   }
   for(const end of attachments){
    if(!inside(end[0]))continue;
    const distance=p=>Math.hypot(end[0]-p.x,end[2]-p.z);
    const p=run.reduce((a,b)=>distance(a)<distance(b)?a:b);
    const inward=p.side*(end[2]-p.z)<0?1:0;
    wire(p.ends[8+inward],end,.016,Math.min(.47,.047*distance(p)));
   }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(lamps.flatMap(p=>[p.x,p.y-.021,p.z]),3));
  g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(lamps.length*3),3));
  haze=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:1.15,vertexColors:true,
   transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.63}));
  haze.name='Lantern Lane • warm light under enamel shades';
  scene.add(haze);
  tick();
 }

 return {build,tick,lamps,illuminate,sites};
})();
