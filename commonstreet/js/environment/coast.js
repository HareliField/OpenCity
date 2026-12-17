/* A continuous beach, moving swash and a progressively coarser open-water mesh. */
const COAST_EDGE=(W+61.4).toFixed(2);
const COAST_SAND={x0:W+HALF,z0:-HALF,spacing:2,nx:35,nz:(W+2*HALF)/2,samples:null};
// Start below the last walkable sand and finish flush with the offshore slab.
// The visible triangles and the streamed Cannon heightfield share these samples.
function shelfHeight(x){
 const f=clamp((x-W-64)/2,0,7),i=Math.floor(f);
 const ease=u=>u*u*(3-2*u);
 return .02+(HARBOR.basin.bed-.02)*(ease(i/7)*(1-f+i)+ease((i+1)/7)*(f-i));
}
function sampleBeachRelief(){
 const s=COAST_SAND,heights=new Float32Array((s.nx+1)*(s.nz+1));
 for(let j=0;j<=s.nz;j++)for(let i=0;i<=s.nx;i++){
  const x=s.x0+i*s.spacing,z=s.z0+j*s.spacing,u=x-W;
  if(z>=HARBOR.basin.z0&&x>HARBOR.basin.x0){
   heights[j*(s.nx+1)+i]=HARBOR.basin.bed+.08*(1+Math.sin(z*.09+x*.14))*clamp((W+64-x)/8,0,1);continue;
  }
  if(u>64){heights[j*(s.nx+1)+i]=shelfHeight(x);continue;}
  const inlet=3.8*Math.exp(-Math.pow((z-W*.42)/43,2));
  const margin=clamp((u-16.5)/7,0,1)*clamp((59.4-inlet-u)/9.4,0,1);
  const cove=clamp((Math.abs(z-COVE.z)-19)/13,0,1);
  const jetty=clamp((Math.abs(z-W*.42)-4)/7,0,1),harbor=clamp((Math.abs(z-HARBOR.centerZ)-9)/11,0,1);
  const scallop=.056*Math.sin(z*.092+x*.35)+.031*Math.sin(z*.37-x*.57)+.020*Math.cos(x*.76+z*.19);
  heights[j*(s.nx+1)+i]=.02+margin*cove*jetty*harbor*(.119+scallop);
 }
 s.samples=heights;
}
function coastalSandHeight(x,z){
 const s=COAST_SAND;
 if(!s.samples||x<s.x0||x>s.x0+s.nx*s.spacing||z<s.z0||z>s.z0+s.nz*s.spacing)
  return z>=HARBOR.basin.z0&&x>HARBOR.basin.x0?HARBOR.basin.bed:shelfHeight(x);
 const a=(x-s.x0)/s.spacing,b=(z-s.z0)/s.spacing,i=Math.min(Math.floor(a),s.nx-1),j=Math.min(Math.floor(b),s.nz-1);
 const dx=a-i,dz=b-j,stride=s.nx+1,k=j*stride+i,h=s.samples;
 return dx<=dz?h[k]+dx*(h[k+stride+1]-h[k+stride])+dz*(h[k+stride]-h[k]):
  h[k]+dx*(h[k+1]-h[k])+dz*(h[k+stride+1]-h[k+1]);
}
function buildSandTiles(material){
 const s=COAST_SAND;
 if(!s.samples)sampleBeachRelief();
 for(let begin=0;begin<s.nz;begin+=16){
  const end=Math.min(s.nz,begin+16),p=[],uv=[],idx=[],stride=s.nx+1;
  for(let j=begin;j<=end;j++)for(let i=0;i<=s.nx;i++){
   const x=s.x0+i*s.spacing,z=s.z0+j*s.spacing,k=(j-begin)*stride+i;
   p.push(x,s.samples[j*stride+i],z);uv.push((x-s.x0)/2.4,(s.z0-z)/2.4);
   if(j<end&&i<s.nx)idx.push(k,k+stride,k+stride+1,k,k+stride+1,k+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();addGeo(material,g,false);
  const terrain={sandTerrain:true,begin,end},j0=cellKey(s.x0,s.z0+begin*s.spacing),j1=cellKey(s.x0,s.z0+end*s.spacing);
  for(let key=j0;key<=j1;key++){
   if(!STREET_TERRAIN.has(key))STREET_TERRAIN.set(key,[]);
   STREET_TERRAIN.get(key).push(terrain);
  }
 }
}
function sandTerrainBody(tile){
 const s=COAST_SAND,data=[];
 for(let i=0;i<=s.nx;i++){
  const strip=[];for(let j=tile.end;j>=tile.begin;j--)strip.push(s.samples[j*(s.nx+1)+i]);
  data.push(strip);
 }
 const shape=new CANNON.Heightfield(data,{elementSize:s.spacing});
 const body=new CANNON.Body({mass:0,material:PH.mat.sand,collisionFilterGroup:PHYS_GROUP.world});
 body.addShape(shape);body.position.set(s.x0,0,s.z0+tile.end*s.spacing);
 body.quaternion.setFromEuler(-Math.PI/2,0,0);PH.w.addBody(body);return body;
}
function shadeStructure(x,y,z,yaw,radius,height){
 const top=y+height*.975,edge=y+height*.777;
 weatherCeilings.push({x0:x-radius,x1:x+radius,z0:z-radius,z1:z+radius,h:top,radius});
 STATIC.push({x0:x-.024,x1:x+.024,z0:z-.024,z1:z+.024,y0:y,h:top,radius:.024});
 const tip=a=>new V3(x+radius*Math.cos(a),edge,z+radius*Math.sin(a));
 for(let i=0;i<8;i++){
  const a=tip(yaw+i*Math.PI/4),b=tip(yaw+(i+1)*Math.PI/4);
  const upper=[new V3(x,top,z),a,b],verts=[...upper,...upper.map(v=>new V3(v.x,v.y-.035,v.z))];
  const hull=[[0,1,2],[5,4,3],[0,3,4,1],[1,4,5,2],[2,5,3,0]];
  const center=verts.reduce((sum,p)=>sum.add(p),new V3()).divideScalar(6);
  const planes=hull.map(face=>{
   const plane=new THREE.Plane().setFromCoplanarPoints(verts[face[0]],verts[face[1]],verts[face[2]]);
   if(plane.distanceToPoint(center)>0){face.reverse();plane.negate();}return plane;
  });
  STATIC.push({x0:Math.min(x,a.x,b.x),x1:Math.max(x,a.x,b.x),z0:Math.min(z,a.z,b.z),z1:Math.max(z,a.z,b.z),
   y0:edge-.035,h:top,walkIgnore:true,convex:{verts,hull,planes,center}});
 }
}
function beachUmbrella(x,z,color){
 const y=coastalSandHeight(x,z),yaw=Math.sin(x+z)*.39,r=1.34,h=2.306;
 shadeStructure(x,y,z,yaw,r,h);
 const vertices=[],colors=[];
 for(let i=0;i<8;i++){
  const theta=yaw+i*Math.PI/4,theta2=theta+Math.PI/4;
  const a=[r*Math.cos(theta),1.80,r*Math.sin(theta)],b=[r*Math.cos(theta2),1.80,r*Math.sin(theta2)];
  const tint=lin(i%2?color:0xd9cdb0);
  const triangle=(p,q,t)=>{vertices.push(...p,...q,...t);for(let k=0;k<3;k++)colors.push(tint.r,tint.g,tint.b);};
  const lowA=[a[0],1.72,a[2]],lowB=[b[0],1.72,b[2]];
  triangle([0,2.25,0],b,a);triangle(a,b,lowA);triangle(lowA,b,lowB);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const material=COAST_SAND.canvas||(COAST_SAND.canvas=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,side:THREE.DoubleSide}));
 const farModel=new THREE.Mesh(g,material);farModel.position.set(x,y,z);farModel.castShadow=farModel.receiveShadow=true;scene.add(farModel);
 cyl(MAT.whiteMetal,x,y,z,.014,.014,2.25,6);
 registerStreetFitting('canvas-beach-parasol',x,y,z,[2*r,h,2*r],-yaw,{farModel,tint:color,tintMaterial:'Tinted sailcloth',reach:54});
}
function beachChair(x,z,color,yaw,farModel=null){
 const y=coastalSandHeight(x,z),sign=Math.cos(yaw);
 registerStreetFitting('canvas-deckchair',x,y,z,[.66,1.057,.84],yaw,{tint:color,tintMaterial:'Tinted sailcloth',...(farModel?{farModel}:null)});
 const support=(x0,x1,z0,z1,b,t)=>{
  const a=z+sign*z0,c=z+sign*z1;STATIC.push({x0:x+x0,x1:x+x1,z0:Math.min(a,c),z1:Math.max(a,c),y0:y+b,h:y+t});
 };
 for(const u of [-.296,.296]){
  for(const v of [-.39,.40])support(u-.025,u+.025,v-.024,v+.024,0,.10);
  support(u-.026,u+.026,-.14,.28,.55,.62);
 }
 support(-.267,.267,-.117,.25,.344,.447);
 for(let k=0;k<6;k++)support(-.267,.267,-.32+.20*k/6,-.32+.20*(k+1)/6,.359+.665*(5-k)/6,.403+.665*(6-k)/6);
}
function beachTowel(x,z,tint){
 const g=new THREE.PlaneGeometry(.9,1.86,6,20);g.rotateX(-Math.PI/2);
 const pos=g.attributes.position,colors=[],base=lin(tint),hem=lin(0xd6c9ab);
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i),v=pos.getZ(i),xx=x+u+.028*Math.sin(3*v+.5),zz=z+v+.015*Math.cos(7*u);
  const raised=.004+.014*(1+Math.sin(v*6+u*19))*Math.exp(-Math.pow((v+.29)*4.6,2));
  pos.setXYZ(i,xx,coastalSandHeight(xx,zz)+raised,zz);
  const ink=Math.abs(Math.abs(v)-.74)<.05?hem:base;colors.push(ink.r,ink.g,ink.b);
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 addGeo(COAST_SAND.canvas,g,false);
}
// Metres, seconds. Keep the rendered tessellation as the water contact surface:
// the open sea spans several metres per triangle even on the higher setting.
// Only evaluate the three displaced vertices below a nearby loose body.
globalThis.CoastalSea=(()=>{
 const edge=Number(COAST_EDGE),basin=HARBOR.basin;
 const {sin,cos,exp}=Math;
 const bands=[
  // Wave vector x/z, angular frequency, amplitude and optional crest curvature.
  [.76,0,1.63,.13,.86],[.38,.14,1.14,.094,0],[.24,-.17,.83,.063,0]
 ];
 const swellGLSL=bands.map(([kx,kz,f,a,b])=>
  `${a}*sin(p.x*${kx}+p.y*(${kz.toFixed(2)})+t*${f}${b?'+sin(p.y*.082+p.x*.033)*'+b:''})`).join('+');
 let mesh;
 function grid(){
  if(mesh)return mesh;
  const low=typeof QUALITY!=='undefined'&&QUALITY.level===0;
  const xs=[],zs=[W/2-1800,basin.z0-.015,basin.z0,W/2+1800];
  for(let d=0;d<42;d+=low?1.75:.95)xs.push(d);
  // One shallow lip makes the swash meet the sand while preserving
  // enough water behind it to lift and redeposit a stranded carton.
  xs.splice(1,0,.14);
  for(let d=45;d<3000;d=d*1.24+1.8)xs.push(d);
  xs.push(3002.6);
  for(let z=-180;z<=W+200;z+=low?8:4)if(z!==basin.z0)zs.push(z);
  zs.sort((a,b)=>a-b);
  mesh={xs,zs,fall:xs.map(d=>exp(-.16*d)),
   // The harbor rows start inland; the open-water rows keep the same spacing.
   harbor:xs.map(d=>edge+d-(edge-basin.x0)*exp(-.022*d))};
  return mesh;
 }
 function ramp(a,b,x){
  const f=clamp((x-a)/(b-a),0,1);return f*f*(3-2*f);
 }
 function shelter(x,z){
  return ramp(basin.z0-13,basin.z0+17,z)*(1-ramp(W+72,W+143,x));
 }
 // Match breaker() and the vertex displacement in buildCoastalWater.
 function height(x,z,d,t,state,windX,windZ){
  let rise=.046*sin((x*windX+z*windZ)*.34-t*1.03);
  for(let i=0;i<bands.length;i++){
   const b=bands[i];
   rise+=b[3]*sin(x*b[0]+z*b[1]+t*b[2]+(b[4]?sin(z*.082+x*.033)*b[4]:0));
  }
  rise*=state;
  const offshore=ramp(7,18,d),dock=shelter(x,z);
  let y=.057+clamp(rise,0,.095)*(1-offshore)+offshore*(-.30+rise);
  if(d>.38&&d<30&&dock<1){
   const bend=1.14*sin(z*.093+t*.16)+.62*cos(z*.197-t*.12);
   const phase=d*.64+t*1.23+bend+.31*sin(d*.30+z*.19-t*.29);
   const set=.55+.26*cos(z*.081+d*.22+t*.32)+.19*sin(z*.197-d*.31+t*.18);
   y+=(.16+.12*state)*(.5+.5*cos(phase))**7*ramp(.11,.81,set)
      *ramp(.38,2.4,d)*(1-ramp(8,23+7*set,d));
  }
  // At the first open-beach row, taper the last film of water down to
  // the sand. A full crest height here used to leave a floating sheet.
  if(z<basin.z0&&d<.01)y=.0215;
  return y*(1-dock)+(-.34+.30*rise)*dock;
 }
 function rowShift(z,t,gust){
  return z>=basin.z0?0:-CoastalGround.shoreDistance(edge,z,t,gust);
 }
 function column(g,i,z,shift){
  return z>=basin.z0?g.harbor[i]:edge+g.xs[i]+shift*g.fall[i];
 }
 function vertexY(x,z,i,g,t,state,wx,wz){
  return height(x,z,z>=basin.z0?x-basin.x0:g.xs[i],t,state,wx,wz);
 }
 function sample(x,z,t,w,out={}){
  const g=grid(),rows=g.zs;
  let lo=0,hi=rows.length-1;
  while(lo+1<hi){const j=(lo+hi)>>1;if(z<rows[j])hi=j;else lo=j;}
  const z0=rows[lo],z1=rows[hi],f=clamp((z-z0)/(z1-z0),0,1);
  const gust=w.gust??Math.hypot(w.windX,w.windZ),state=clamp(.43+.084*gust,.43,2.2);
  const u=rowShift(z0,t,gust),v=rowShift(z1,t,gust);
  out.edge=column(g,0,z0,u)*(1-f)+column(g,0,z1,v)*f;
  out.bed=coastalSandHeight(x,z);
  out.depth=out.slopeX=out.slopeZ=out.vx=out.vz=0;
  out.y=out.bed;
  if(x<out.edge||x>W+3064||z<z0||z>z1)return out;
  lo=0;hi=g.xs.length-1;
  while(lo+1<hi){
   const i=(lo+hi)>>1;
   if(x<column(g,i,z0,u)*(1-f)+column(g,i,z1,v)*f)hi=i;else lo=i;
  }
  // Both triangles share the diagonal A-C. Measure the remaining distance
  // along the horizontal side of the triangle containing (x,z).
  const a=column(g,lo,z0,u),c=column(g,hi,z1,v),diagonal=a*(1-f)+c*f;
  const right=x>=diagonal,b=right?column(g,hi,z0,u):column(g,lo,z1,v);
  const wx=w.windX+.001,wz=w.windZ+.001,n=Math.max(.00001,Math.hypot(wx,wz));
  const ya=vertexY(a,z0,lo,g,t,state,wx/n,wz/n);
  const yc=vertexY(c,z1,hi,g,t,state,wx/n,wz/n);
  const yb=vertexY(b,right?z0:z1,right?hi:lo,g,t,state,wx/n,wz/n);
  out.slopeX=right?(yb-ya)/(b-a):(yc-yb)/(c-b);
  out.slopeZ=(yc-ya-out.slopeX*(c-a))/(z1-z0);
  out.y=ya*(1-f)+yc*f+out.slopeX*(x-diagonal);
  out.depth=Math.max(0,out.y-out.bed);
  // Estimated shoreward orbital motion, reversing run-up and wind drift.
  // The sheltered basin still moves with its smaller swell.
  const dock=shelter(x,z),d=x-out.edge,off=ramp(7,18,d);
  const run=-state*(.6405*cos(t*.61+z*.023)+.2639*cos(t*.91-z*.051));
  const orbital=out.y-(.057-.30*off)*(1-dock)+.34*dock;
  out.vx=(run*exp(-d*.28)-.055*state)*(1-dock)-1.3*orbital+.009*w.windX;
  out.vz=.009*w.windZ-.28*orbital;
  return out;
 }
 // Isolate the same two-metre bottom samples for the small Workshop exhibit.
 function floor(x,z){
  const left=W+2*Math.floor((x-W)/2)-8,end=2*Math.ceil(z/2)+8;
  const data=Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>coastalSandHeight(left+i*2,end-j*2)));
  const body=new CANNON.Body({mass:0,material:PH.mat.sand,collisionFilterGroup:PHYS_GROUP.world});
  body.addShape(new CANNON.Heightfield(data,{elementSize:2}));
  body.position.set(left,0,end);body.quaternion.setFromEuler(-Math.PI/2,0,0);PH.w.addBody(body);
  return body;
 }
 // One oriented hull, no wake mesh or texture allocation per droplet. The
 // city picks the closest wet body. The isolated bench supplies its own.
 const contactGLSL=`
    uniform mat3 bodyBasis;uniform vec3 bodyExtent,bodyCenter;uniform vec4 contactState;
    float hullDistance(vec3 q){
     if(contactState.y>.5){
      float neck=smoothstep(.049,.08,q.y);
      vec2 delta=vec2(length(q.xz)-mix(.0335,.016,neck),abs(q.y)-.105);
      return length(max(delta,0.))+min(0.,max(delta.x,delta.y));
     }
     vec3 f=abs(q)-bodyExtent;
     return length(max(f,0.))+min(0.,max(max(f.x,f.y),f.z));
    }`;
 function contactField(x,z){
  const spin=new THREE.Matrix4(),rotation=new THREE.Quaternion();
  const uniforms={bodyCenter:{value:new THREE.Vector3()},bodyBasis:{value:new THREE.Matrix3()},
   bodyExtent:{value:new THREE.Vector3()},contactState:{value:new THREE.Vector4(0,0,0,0)}};
  function update(t,row){
   const contact=uniforms.contactState.value,b=row?.body,h=b?.shapes?.[0]?.halfExtents;
   contact.set(0,0,0,0);
   if(row?.inWater&&h&&row.sea?.fraction<.999){
    uniforms.bodyCenter.value.set(b.position.x-x,b.position.y,b.position.z-z);
    uniforms.bodyExtent.value.copy(h);
    spin.makeRotationFromQuaternion(rotation.copy(b.quaternion));
    uniforms.bodyBasis.value.setFromMatrix4(spin).transpose();
    const age=t-(row.sea.lastSplash??-10);
    contact.set(1,row.t==='sealed-bottle'?1:0,Math.min(1,b.velocity.length()),clamp(1-age*.9,0,1));
   }
  }
  return {uniforms,update};
 }
 let cityField;
 function cityContact(){return cityField??=contactField(0,0);}
 function patch(x,z,width=6,depth=5,spacing=.24){
  const nx=clamp(Math.ceil(width/spacing),2,48),nz=clamp(Math.ceil(depth/spacing),2,48);
  const geo=new THREE.PlaneGeometry(width,depth,nx,nz).rotateX(-Math.PI/2);
  const sand=geo.clone(),base=sand.attributes.position,pos=geo.attributes.position;
  const loader=(globalThis.CityTextures?.artwork?.()??new THREE.TextureLoader()),map=loader.load('tex/pier-sand_d.webp'),foam=loader.load('tex/cove-foam.webp');
  map.encoding=THREE.sRGBEncoding;map.repeat.set(width/.39,depth/.39);map.anisotropy=4;
  for(const tex of [map,foam])tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  for(let i=0;i<base.count;i++)base.setY(i,coastalSandHeight(x+base.getX(i),z+base.getZ(i)));
  sand.computeVertexNormals();
  const bed=new THREE.Mesh(sand,new THREE.MeshStandardMaterial({map,color:0xa98d70,roughness:.85}));
  bed.material.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{originXZ:uniforms.originXZ,uTime:uniforms.uTime});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',
    '#include <common>\nuniform vec2 originXZ;varying vec3 grainP;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ngrainP=position;grainP.xz+=originXZ;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nvarying vec3 grainP;uniform float uTime;')
    .replace('#include <map_fragment>',`#include <map_fragment>
    vec3 crossed=mapTexelToLinear(texture2D(map,mat2(.76,.68,-.68,.76)*vUv*.53)).rgb;
    vec3 grains=mix(diffuseColor.rgb,crossed*diffuse, .42);
    float coastD=grainP.x-${COAST_EDGE}+sin(grainP.z*.047)*.27;
    float steep=1.-smoothstep(-1.8,.02,grainP.y);
    float wet=mix(smoothstep(-2.38,1.28,coastD+crossed.g*.26),1.,steep);
    vec2 a=grainP.xz;
    float pool=sin(a.x*3.6+a.y*4.1+1.6*sin(a.y*3.2-uTime*.86)+uTime*.61);
    pool+=sin(a.y*5.5-a.x*3.1+.9*cos(a.x*4.8+uTime*.61)-uTime*.93);
    float beam=.63+.37*pow(1.-smoothstep(.0,.77,abs(pool)),2.);
    diffuseColor.rgb=mix(vec3(.40,.305,.206),grains,.57)*
     mix(vec3(1.07,1.04,1.),vec3(.56,.52,.47),wet)*
     mix(vec3(1.),vec3(.24,.78,.77)*beam,steep);`);
  };
  // Write the surface depth before drawing the PET. This occludes the part
  // below the waterline, while still admitting the attenuated view of the bed.
  const water=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x34535e,roughness:.255,
   envMapIntensity:.66,transparent:true,depthWrite:true,side:THREE.DoubleSide,opacity:.83}));
  bed.receiveShadow=water.receiveShadow=true;
  const field=contactField(x,z);
  const uniforms={uTime:{value:0},uWind:{value:new THREE.Vector2()},uWindSpeed:{value:0},
   originXZ:{value:new THREE.Vector2(x,z)},foamMap:{value:foam},...field.uniforms};
  water.material.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,uniforms);
   sh.vertexShader=sh.vertexShader.replace('#include <common>',
    '#include <common>\nuniform vec2 originXZ;varying vec2 waterP;varying vec3 localSea;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nwaterP=position.xz+originXZ;localSea=position;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec2 waterP;varying vec3 localSea;
    uniform float uTime;uniform sampler2D foamMap;
    ${shoreGLSL+contactGLSL}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
     float d=max(0.,waterP.x-shoreLine(waterP.y,uTime));
     float dock=harborShelter(waterP);
     float lace=texture2D(foamMap,vec2(waterP.y*.15,d*.34+uTime*.09)).r;
     float swash=exp(-d*3.1);
     float bubbles=(1.-dock)*max(swash,breaker(waterP,d,uTime))*smoothstep(.038,.62,lace);
     vec2 uvWind=localSea.xz-uWind*.024*uTime;
     float crinkle=texture2D(foamMap,uvWind*vec2(.54,.35)+vec2(.08,.03)*uTime).r;
     float grain=texture2D(foamMap,mat2(.72,.69,-.69,.72)*uvWind*1.64).r;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.121,.114),1.-smoothstep(3.,34.,d));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.071,.093),dock*.85);
     diffuseColor.rgb*=.76+.28*crinkle+.2*grain;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.81),bubbles*.92);
     diffuseColor.a=mix(.22,.965,max(dock,smoothstep(.1,3.,d)))+.025*bubbles;
     float rim=0.,occlusion=0.,ring=0.,trail=0.;
     vec2 radial=vec2(0.);
     if(contactState.x>.0){
      vec3 delta=localSea-bodyCenter;
      float dist=hullDistance(bodyBasis*delta);
      float reach=max(0.,dist);
      float speed=contactState.z;
      float pulse=contactState.w;
      float scale=mix(1.,.56,contactState.y);
      radial=delta.xz/max(.001,length(delta.xz));
      // Concave dark meniscus, a broken silver rim, then diminishing waves.
      float warp=.0018*(grain-.5)+.0024*(crinkle-.5);
      float edge=abs(dist+warp);
      rim=(1.-smoothstep(.00035,.005,abs(edge-.003)))*(.21+.58*grain)*(.56+.44*crinkle);
      occlusion=exp(-reach*33./scale);
      float range=mix(reach,max(0.,length(delta.xz)-.046),contactState.y*.85*smoothstep(.0,.095,reach));
      float phase=range*(74./scale)-uTime*9.2+crinkle*1.33+.58*grain;
      float fade=exp(-reach*(8.-3.1*speed)/scale);
      ring=sin(phase)*fade*(.34+.42*speed+.24*pulse);
      trail=pow(max(0.,cos(phase)),6.)*fade*(.28+.45*speed+.27*pulse);
     }`)
    .replace('#include <normal_fragment_maps>',`
     vec2 p=uvWind+.14*vec2(grain,crinkle)+.026*sin(uvWind.yx*vec2(5.4,3.1)+uTime*.36);
     vec2 slope=vec2(sin(28.*p.x+13.*p.y+4.*crinkle+uTime*1.4),
      cos(36.*p.y-15.*p.x+uTime*1.7+3.*crinkle));
     slope+=.58*vec2(sin(141.*p.x+39.*p.y+6.*grain),cos(77.*p.y-85.*p.x+grain*8.));
     slope*=.060*seaState()*(1.-.44*dock)*mix(1.,.16,smoothstep(6.,40.,length(vViewPosition)));
     slope+=radial*(ring*.39+.18*rim);
     normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));`)
    .replace('#include <tonemapping_fragment>',`
     float fres=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
     vec3 reflected=gl_FragColor.rgb;
     reflected=mix(reflected,vec3(.34,.46,.53),fres*.68);
     reflected=reflected/(1.+reflected*.88);
     reflected*=1.-.58*occlusion+.25*ring;
     reflected+=vec3(.52,.72,.75)*(rim+trail*.36);
     reflected+=vec3(.41,.47,.46)*max(bubbles,swash*(1.-dock)*(.12+.61*grain));
     gl_FragColor.rgb=gl_FrontFacing?reflected:mix(vec3(.055,.21,.22),reflected,.54);
     gl_FragColor.a=max(gl_FragColor.a,min(1.,rim+occlusion+.66*bubbles));
     #include <tonemapping_fragment>`);
  };
  const point={};
  function update(t,w,row){
   field.update(t,row);
   uniforms.uTime.value=t;uniforms.uWind.value.set(w.windX,w.windZ);
   uniforms.uWindSpeed.value=w.gust??Math.hypot(w.windX,w.windZ);
   for(let i=0;i<pos.count;i++){
    const px=x+base.getX(i),pz=z+base.getZ(i);
    sample(px,pz,t,w,point);
    // Collapse dry columns to the moving edge instead of drawing through sand.
    const wetX=Math.min(x+width/2,Math.max(point.edge,px));
    if(wetX>px)sample(wetX,pz,t,w,point);
    pos.setXYZ(i,wetX-x,point.y,pz-z);
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
  }
  function dispose(){
   for(const r of [sand,geo,map,foam,bed.material,water.material])r.dispose();
  }
  return {bed,water,update,dispose};
 }
 return {grid,sample,swellGLSL,floor,patch,cityContact,contactGLSL};
})();
const shoreGLSL=`
uniform float uWindSpeed;
uniform vec2 uWind;
float seaState(){return clamp(.43+.084*uWindSpeed,.43,2.20);}
float dockBasin(float z){return step(${(HARBOR.basin.z0-.001).toFixed(3)},z);}
float harborShelter(vec2 p){
 float entrance=smoothstep(${HARBOR.basin.z0-13}.,${HARBOR.basin.z0+17}.,p.y);
 return entrance*(1.-smoothstep(${W+72}.,${W+143}.,p.x));
}
float intertidalEdge(float z){
 float offset=(z-${(W*.42).toFixed(2)})/43.;
 return ${COAST_EDGE}-3.8*exp(-offset*offset);
}
float shoreLine(float z,float t){
 if(dockBasin(z)>.5)return ${HARBOR.basin.x0.toFixed(2)};
 return intertidalEdge(z)+sin(z*.044)*.96+sin(z*.092+.4)*.48+seaState()*(sin(t*.61+z*.023)*1.05+sin(t*.91-z*.051)*.29);
}
float breaker(vec2 p,float d,float t){
 float bend=1.14*sin(p.y*.093+t*.16)+.62*cos(p.y*.197-t*.12);
 float phase=d*.64+t*1.23+bend+.31*sin(d*.30+p.y*.19-t*.29);
 float set=.55+.26*cos(p.y*.081+d*.22+t*.32)+.19*sin(p.y*.197-d*.31+t*.18);
 return pow(max(0.,.5+.5*cos(phase)),7.)*smoothstep(.11,.81,set)
       *smoothstep(.38,2.4,d)*(1.-smoothstep(8.,23.+7.*set,d));
}
float swell(vec2 p,float t){
 vec2 dir=uWind+vec2(.001);
 float windWave=sin(dot(p,dir/max(.00001,length(dir)))*.34-t*1.03);
 return seaState()*(${CoastalSea.swellGLSL}+windWave*.046);
}`;
function beachMaterial(){
 const m=pbr('pier-sand',1,{rough:.96,ns:.79,env:.41});
 return CoastalGround.beachMaterial(m,shoreGLSL,`vec2 deckDistance=max(max(vec2(${(W+40).toFixed(2)},${(W*.42-4).toFixed(2)})-shoreP,shoreP-vec2(${(W+150).toFixed(2)},${(W*.42+4).toFixed(2)})),0.);
    diffuseColor.rgb*=1.-.29*exp(-dot(deckDistance,deckDistance)*.58);${globalThis.CoastalSwellReview?.sand??''}`);
}
function pierPileMaterial(){
 const mat=pbr('concrete',1.25,{color:0xc5b69c,rough:.85,ns:.49,env:.38});
 mat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 pilePoint;')
   .replace('#include <fog_vertex>','#include <fog_vertex>\npilePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 pilePoint;'+WETCODE)
   .replace('#include <map_fragment>',`#include <map_fragment>
    float aggregate=fbm2(pilePoint.xz*5.7+pilePoint.y*vec2(2.35,-1.87));
    float reachesTide=max(smoothstep(${(W+54).toFixed(2)},${(W+64).toFixed(2)},pilePoint.x),step(${HARBOR.basin.z0.toFixed(2)},pilePoint.z));
    float waterMark=(1.-smoothstep(.11,.53,pilePoint.y-aggregate*.22))*reachesTide;
    diffuseColor.rgb*=mix(.71,1.10,aggregate)*mix(vec3(1.),vec3(.39,.43,.33),waterMark);`);
 };
 mat.customProgramCacheKey=()=>'tidal-pier-piling';return mat;
}
function buildCoastalWater(inspection=null){
 // The harbor bench has a solid seawall and its own basin floor. It only
 // needs nearby ocean rows. Keep the real columns and triangulation.
 if(!inspection){
  buildSandTiles(STREET.materials.coastSand);
  northBeachSpit();
 }
 const foam=TLD.load('tex/cove-foam.webp');foam.wrapS=foam.wrapT=THREE.RepeatWrapping;foam.anisotropy=4;
 const review=globalThis.CoastalSwellReview;
 const m=new THREE.MeshStandardMaterial({color:lin(0x34535e),roughness:.17,metalness:0,envMapIntensity:.78,transparent:true});
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,REFL.uniforms,climateUniforms,CoastalSea.cityContact().uniforms,{uTime:WATERT,foamMap:{value:foam}});
  const varying='varying vec3 vSea;varying float vCrossShore;varying vec4 vMirror;';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+varying+'uniform float uTime;uniform mat4 reflMat;'+shoreGLSL)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    float dock=dockBasin(position.z);
    vCrossShore=position.x-mix(${COAST_EDGE},${HARBOR.basin.x0.toFixed(2)},dock);
    transformed.x+=(1.-dock)*(shoreLine(position.z,uTime)-${COAST_EDGE})*exp(-max(vCrossShore,0.)*.16);
    float offshore=smoothstep(7.,18.,vCrossShore),rise=swell(transformed.xz,uTime);
    transformed.y=.057+min(.095,max(0.,rise))*(1.-offshore)+offshore*(-.30+rise)
      +(.16+.12*seaState())*breaker(transformed.xz,vCrossShore,uTime);
    if(dock<.5&&vCrossShore<.01)transformed.y=.0215;
    transformed.y=mix(transformed.y,-.34+.30*rise,harborShelter(transformed.xz));
    vSea=transformed;vMirror=reflMat*vec4(vSea,1.);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+varying+'uniform float uTime,uDay,uFlash,uMist,reflOn;uniform sampler2D foamMap,tRefl;uniform vec3 uSun,uSunlight;uniform vec2 uDrift;'+shoreGLSL+WETCODE+CoastalGround.surfGLSL+CoastalSea.contactGLSL)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 p=vSea.xz;float d=max(vCrossShore,0.);float distanceToEye=length(cameraPosition-vSea);
    float detail=1.-smoothstep(90.,270.,distanceToEye);
    float broken=vnoise(vec2(p.y*.48+uTime*.15,p.x*.38))+vnoise(p*1.47)*.29;
    float swash=exp(-d*.50)*(.51+.49*smoothstep(.13,.61,broken));
    float breaking=breaker(p,d,uTime);
    float surge=smoothstep(.16,.82,breaking)*(.32+.68*smoothstep(.09,.73,broken));
    float wash=breaker(p,d+1.35,uTime)*smoothstep(.18,.71,broken)*.47;
    vec2 fuv=vec2(p.y*.15+sin(p.x*.63+uTime*.58)*.069,d*.34+uTime*.09);
    float lace=texture2D(foamMap,fuv).r;
    float whitecaps=smoothstep(8.,16.,uWindSpeed)*smoothstep(4.,11.,d)*smoothstep(.16,.31,swell(p,uTime)/seaState())*smoothstep(.3,.76,broken);
    float dock=harborShelter(p);
    float laceDensity=smoothstep(.19,.81,lace*.71+broken*.42);
    float bubbles=(1.-dock)*clamp(max(whitecaps,max(swash,max(surge,wash)*(.74+.33*seaState())))*(.16+.84*laceDensity),0.,1.);
    float edgeFoam=0.;
    if(d<.65&&detail>.01&&dock<.99){
     edgeFoam=foamEdge(p,d,uTime,lace)*detail*(1.-dock);
     bubbles=max(bubbles,edgeFoam);
    }
    ${review?.foam??''}
    float shallows=(1.-smoothstep(3.,34.,d))*(1.-dock);
    float sandBed=.72+.28*fbm2(p*vec2(.22,.12));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.148,.128)*sandBed,shallows);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.082,.096),dock*.85);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.33,.34,.30),vec3(.75,.81,.8),lace),bubbles*.88);
    roughnessFactor=mix(.235,.61,bubbles);`)
   .replace('#include <normal_fragment_maps>',(review?.slopes??`
    float amp=mix(smoothstep(.6,5.5,d),.30,dock);
    vec2 drift=-uDrift*.06;
    float wind=vnoise(p*vec2(1.65,.87)+drift)+detail*.28*vnoise(p*vec2(5.3,2.4)-drift*.8);
    float wx=vnoise((p+vec2(.10,0.))*vec2(1.65,.87)+drift)+detail*.28*vnoise((p+vec2(.10,0.))*vec2(5.3,2.4)-drift*.8);
    float wz=vnoise((p+vec2(0.,.10))*vec2(1.65,.87)+drift)+detail*.28*vnoise((p+vec2(0.,.10))*vec2(5.3,2.4)-drift*.8);
    float sx=(swell(p+vec2(.15,0.),uTime)-swell(p,uTime)+(.16+.12*seaState())*(breaker(p+vec2(.15,0.),d+.15,uTime)-breaking))/.15;
    float sz=(swell(p+vec2(0.,.15),uTime)-swell(p,uTime))/.15;
    vec3 seaNormal=normalize(vec3(-sx*amp+(wind-wx)*seaState()*.91,1.,-sz*amp+(wind-wz)*seaState()*.74));`)+`
    if(detail>.01&&d<12.){
     seaNormal.xz+=rippleSlope(p,uTime)*detail*(1.-dock*.7)*(1.-smoothstep(6.,12.,d));
     seaNormal=normalize(seaNormal);
    }
    float contactShade=0.;
    if(contactState.x>.5&&distanceToEye<18.){
     vec3 delta=vSea-bodyCenter;
     if(dot(delta,delta)<.81){
      float gap=max(0.,hullDistance(bodyBasis*delta));
      float fade=exp(-gap*7.5)*(1.-smoothstep(.45,.60,gap));
      float phase=gap*61.-uTime*8.4+lace*.69;
      float power=.37+.38*contactState.z+.25*contactState.w;
      float wave=sin(phase)*fade*power;
      float rim=1.-smoothstep(.001,.008,abs(gap-.005));
      seaNormal.xz+=.29*wave*delta.xz/max(.001,length(delta.xz));
      seaNormal=normalize(seaNormal);
      contactShade=.58*exp(-gap*34.)-.18*wave;
      bubbles=max(bubbles,.53*rim+.3*power*fade*pow(max(0.,cos(phase)),5.));
     }
    }
    normal=normalize((viewMatrix*vec4(seaNormal,0.)).xyz);`)
   .replace('#include <tonemapping_fragment>',`{
    vec3 eye=normalize(cameraPosition-vSea);float fres=.035+.93*pow(1.-max(dot(eye,seaNormal),0.),4.2);
    gl_FragColor.rgb*=mix(vec3(.47,.54,.58),vec3(.83,.86,.85),fres);
    ${review?.reflection??`vec4 uv=vMirror;uv.xy+=seaNormal.xz*.037*uv.w;
    if(reflOn>.5)gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2DProj(tRefl,uv).rgb,fres*.89*(1.-bubbles));`}
    gl_FragColor.rgb*=1.-contactShade;
    vec3 foamLight=vec3(.87,.91,.90)*(.032+.98*uDay+.58*uFlash);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,foamLight,bubbles*.96);
    ${review?.glint??`float sunTrail=pow(max(dot(reflect(-eye,seaNormal),uSun),0.),180.);
    gl_FragColor.rgb+=sunTrail*uSunlight*1.85*(1.-bubbles);`}
    float finger=.32+fbm2(p*vec2(1.8,.93))*.85+sin(p.y*2.9+uTime*.41)*.09;
    float shallow=smoothstep(finger*.44,3.45+finger,d);
    float waterFilm=mix(.07,.93,shallow)+.20*lace*smoothstep(.13,.72,d)*(1.-shallow);
    waterFilm=max(waterFilm,.09+.83*edgeFoam);
    gl_FragColor.a=mix(min(1.,waterFilm+.15*bubbles*shallow),1.,max(dockBasin(p.y),max(smoothstep(3.8,6.4,d),smoothstep(${(W+62.7).toFixed(2)},${(W+63.75).toFixed(2)},p.x))));
   }
   #include <tonemapping_fragment>`)
   .replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor','fogColor, fogFactor*mix(.76,1.,uMist)'));
  if(review){
   // Graphics can change without rebuilding the water material.
   sh.uniforms.uSeaRim={get value(){return QUALITY.level===2?.004:0;}};
   sh.fragmentShader='uniform vec3 uMoon;uniform float uMoonLight,uSeaRim;\n'+sh.fragmentShader;
  }
  globalThis.QuayReview?.waterContact(sh);
 };
 m.customProgramCacheKey=()=>review?'cove-crossing-swell':'cove-moving-swash';
 const {xs,zs:rows,harbor}=CoastalSea.grid(),pos=[],ind=[];
 const zs=inspection?rows.filter(z=>z>=inspection.z0-48&&z<=inspection.z1+100):rows;
 for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
  pos.push(zs[j]>=HARBOR.basin.z0?harbor[i]:Number(COAST_EDGE)+xs[i],0,zs[j]);
  if(i&&j){const k=j*xs.length+i,a=k-xs.length-1;ind.push(a,k-1,k,a,k,a+1);}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(ind);geo.computeVertexNormals();
 const ocean=new THREE.Mesh(geo,m);ocean.receiveShadow=true;scene.add(ocean);REFL.hide.push(ocean);
 REFL.waterBounds.push(new THREE.Box3().setFromObject(ocean).expandByScalar(8));
 return ocean;
}
