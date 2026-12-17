/* The stair, wall tapers and headroom use the same metric loops exported by Blender. */
const COVE={x:W+35,z:globalThis.CompactCity?W-185.2:838.8,layout:null,solids:[],floor:[],display:null,optic:null,lit:[],running:true,phase:0};
// Keep the candidate out of ordinary play pending a walk and camera review.
function coveBeaconReview(){
 return typeof qp!=='undefined'&&qp.get('beacon')==='review'&&
  ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
}
function prepareCove(layout){
 COVE.layout=layout;
 const rows=layout.solids.slice();
 if(coveBeaconReview()){
  // The pedestal and moving frame have separate swept radii. Keep the
  // envelope in the same body, avatar and trace queries as the landing.
  for(const [r,lo,hi] of [[.314,0,.99],[.456,.99,2.045]]){
   const footprint=Array.from({length:20},(_,i)=>[r*Math.cos(i*Math.PI/10),-r*Math.sin(i*Math.PI/10)]);
   rows.push({kind:'wall',footprint,bottom:layout.gallery+lo,top:layout.gallery+hi});
  }
 }
 COVE.solids=rows.map(row=>{
  const lo=row.footprint,hi=row.upper||lo,n=lo.length;
  const verts=[...hi.map(p=>new V3(p[0],row.top,p[1])),...lo.map(p=>new V3(p[0],row.bottom,p[1]))];
  const top=hi.map((_,i)=>i);
  const faces=[top,top.map(i=>i+n).reverse()];
  for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([j,i,i+n,j+n]);}
  const bounds=new THREE.Box3().setFromPoints(verts),center=bounds.getCenter(new V3());
  const planes=faces.map(face=>{
   const plane=new THREE.Plane().setFromCoplanarPoints(verts[face[0]],verts[face[1]],verts[face[2]]);
   if(plane.distanceToPoint(center)>0)plane.negate();
   return plane;
  });
  return {kind:row.kind,lo,hi,n,verts,faces,bounds,planes,center,bottom:row.bottom,top:row.top};
 });
 COVE.floor=COVE.solids.filter(s=>s.kind==='floor');
}
function coveFloorAt(x,z,referenceY,terrain){
 x-=COVE.x;z-=COVE.z;
 if(x< -5.19||x>3.53||Math.abs(z)>3.96)return terrain;
 const limit=(referenceY??terrain)+.38;
 for(const s of COVE.floor){
  if(s.top<=terrain||s.top>limit||x<s.bounds.min.x||x>s.bounds.max.x||z<s.bounds.min.z||z>s.bounds.max.z)continue;
  let inside=true;
  for(let i=0;i<s.n;i++){
   const a=s.hi[i],b=s.hi[(i+1)%s.n];
   if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>.000013){inside=false;break;}
  }
  if(inside)terrain=s.top;
 }
 return terrain;
}
function collideCove(p,r,y){
 let x=p.x-COVE.x,z=p.z-COVE.z,hit=null;
 if(x< -5.3-r||x>3.6+r||Math.abs(z)>4+r)return null;
 for(const s of COVE.solids){
  if((s.kind==='floor'?s.top<=y+.38:s.top<=y+.14)||s.bottom>=y+1.67)continue;
  if(x<s.bounds.min.x-r||x>s.bounds.max.x+r||z<s.bounds.min.z-r||z>s.bounds.max.z+r)continue;
  const t=clamp((y+.71-s.bottom)/(s.top-s.bottom),0,1);
  let closest=Infinity,cx=0,cz=0,edge=-Infinity,nx=0,nz=0;
  for(let i=0;i<s.n;i++){
   const j=(i+1)%s.n,ax=lerp(s.lo[i][0],s.hi[i][0],t),az=lerp(s.lo[i][1],s.hi[i][1],t);
   const ex=lerp(s.lo[j][0],s.hi[j][0],t)-ax,ez=lerp(s.lo[j][1],s.hi[j][1],t)-az;
   const l2=ex*ex+ez*ez,l=Math.sqrt(l2),along=clamp(((x-ax)*ex+(z-az)*ez)/l2,0,1);
   const dx=x-ax-along*ex,dz=z-az-along*ez,d2=dx*dx+dz*dz;
   if(d2<closest){cx=dx;cz=dz;closest=d2;}
   const distance=(-(x-ax)*ez+(z-az)*ex)/l;
   if(distance>edge){edge=distance;nx=-ez/l;nz=ex/l;}
  }
  if(edge>0){
   if(closest>=r*r)continue;
   edge=Math.sqrt(closest);
   if(edge>1e-7){nx=cx/edge;nz=cz/edge;}
  }
  x+=nx*(r-edge);z+=nz*(r-edge);hit=[nx,nz];
 }
 if(hit){p.x=COVE.x+x;p.z=COVE.z+z;}
 return hit;
}
function traceCove(start,delta,padding,glass){
 const x=start.x-COVE.x,z=start.z-COVE.z;
 if(Math.min(x,x+delta.x)>3.53+padding||Math.max(x,x+delta.x)<-5.19-padding||
    Math.min(z,z+delta.z)>3.96+padding||Math.max(z,z+delta.z)<-3.96-padding)return 1;
 const local=new V3(x,start.y,z);
 let best=1;
 for(const s of COVE.solids){
  if(!glass&&s.kind==='glass'||s.kind==='guard'&&!padding)continue;
  if(traceBox(local,delta,s.bounds.min,s.bounds.max,padding)>=best)continue;
  let enter=0,leave=best;
  for(const plane of s.planes){
   const distance=plane.distanceToPoint(local)-padding,speed=plane.normal.dot(delta);
   if(Math.abs(speed)<1e-9){if(distance>0){enter=1;break;}continue;}
   const t=-distance/speed;
   if(speed<0)enter=Math.max(enter,t);else leave=Math.min(leave,t);
   if(enter>leave)break;
  }
  if(enter<=leave)best=Math.min(best,enter);
 }
 return best;
}
function coveBody(){
 const body=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
 body.position.set(COVE.x,0,COVE.z);
 for(const s of COVE.solids){
  const c=s.center,vertices=s.verts.map(p=>new CV(p.x-c.x,p.y-c.y,p.z-c.z));
  body.addShape(new CANNON.ConvexPolyhedron({vertices,faces:s.faces}),new CV(c.x,c.y,c.z));
 }
 PH.w.addBody(body);
 return body;
}
function stampCoveRoof(map){
 if(!COVE.solids.length)return;
 const bounds=new THREE.Box3();
 for(const solid of COVE.solids)bounds.union(solid.bounds);
 const top=bounds.max.y+1,down=new V3(0,-top,0),start=new V3();
 map.stamp({x0:COVE.x+bounds.min.x,x1:COVE.x+bounds.max.x,z0:COVE.z+bounds.min.z,z1:COVE.z+bounds.max.z},(x,z)=>{
  return top*(1-traceCove(start.set(x,top,z),down,0,true));
 });
}
async function loadCoveLayout(){
 const response=await fetch('models/scenery/cove-layout.json');
 if(!response.ok)throw Error('Lighthouse surface data '+response.status);
 prepareCove(await response.json());
}
function covePreview(){
 const vertices=[],colors=[],palette={floor:0x77716a,wall:0xad9b83,guard:0x403f38,glass:0x718785};
 for(const s of COVE.solids){
  const c=lin(palette[s.kind]);
  for(const poly of s.faces)for(let i=1;i+1<poly.length;i++)for(const k of [poly[0],poly[i],poly[i+1]]){
   const p=s.verts[k];vertices.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}));
 mesh.position.set(COVE.x,0,COVE.z);mesh.castShadow=mesh.receiveShadow=true;
 scene.add(mesh);return mesh;
}

// Fit the keeper's existing enamel enclosure and reuse the exported spindle
// centre. The static Frame and moving LampOptic share the opal material in
// the GLB. Only the four small fuse blocks use that material in Frame.
function fitCoveBeacon(display,optic){
 const frame=display.getObjectByName('Frame');
 const fuses=frame?.children.find(m=>m.material?.name==='Beacon filament');
 if(!fuses||!optic?.children.length)return null;
 const {batch,cube,grid}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
 const T=THREE,H=Math.PI/2,gold=0xd3a65a,aged=0x946532,iron=0x333438,cream=0xffefd0;
 const make=(name,roughness,metalness,extra={})=>new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness,...extra});
 const m={
  metal:make('Turned brass and iron',.31,.67),
  enamel:make('Keeper enamel and Bakelite',.27,.11),
  pilot:make('Beacon supply indicator',.16,.16,{emissive:0x62efaa}),
  core:make('Beacon filament',.39,.07,{color:0x88796a,envMapIntensity:.41}),
  glass:make('Pressed lamp prisms',.095,.2,{emissiveIntensity:0,transparent:true,opacity:.106,depthWrite:false,envMapIntensity:1.4})
 };
 // A thin green tint straight through the prism, stronger reflections
 // on grazing facets. No full-screen transmission pass for one fixture.
 m.glass.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
   float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
   gl_FragColor.a+=.48*edge*edge*edge;
   #include <tonemapping_fragment>`);
 };
 const panel=batch(display,m,'Keeper switch plate');
 panel.node.position.set(3.153,1.31,.53);panel.node.rotation.y=-H;
 panel.metal(aged,0,0,.005,.387,.41,.012);
 panel.add(cube,'enamel',0x364b4e,0,0,.013,.376,.399,.007);
 for(const x of [-.166,.166])for(const y of [-.177,.177]){
  panel.line(gold,[x,y,.016],[x,y,.022],.011);
  panel.metal(iron,x,y,.022,.016,.002,.001,[0,0,x*6+y]);
 }
 // Recess with open travel for the paddle and two pivot cheeks.
 panel.metal(iron,-.072,0,.017,.114,.207,.002);
 for(const d of [-1,1]){
  panel.metal(gold,-.072+d*.047,0,.026,.01,.194,.016);
  panel.metal(gold,-.072,d*.091,.026,.084,.012,.016);
  panel.metal(aged,-.072+d*.047,0,.043,.01,.034,.019);
 }
 // Raised I and O marks stay readable when both lamps are dark.
 panel.add(cube,'enamel',cream,-.072,.135,.018,.007,.032,.004);
 panel.turn('enamel',cream,-.072,-.136,.019,[[.012,0],[.016,0],[.016,.003],[.012,.003],[.012,0]],20,[H,0,0]);
 panel.turn('metal',gold,.095,.052,.016,[[.026,0],[.049,0],[.047,.011],[.041,.015],[.032,.015],[.032,0]],24,[H,0,0]);
 panel.turn('pilot',0x448067,.095,.052,.017,[[.032,0],[.032,.018],[.024,.025],[0,.03]],24,[H,0,0]);
 for(let i=0;i<4;i++)panel.metal(iron,.095,-.054-.016*i,.018,.085,.006,.004);
 const rocker=batch(panel.node,m,'Beacon rocker');
 rocker.node.position.set(-.072,0,.053);
 rocker.line(gold,[-.052,0,0],[.052,0,0],.012);
 rocker.add(cube,'enamel',0xa13825,0,0,0,.076,.151,.027);
 for(let i=0;i<4;i++)rocker.add(cube,'enamel',0xdd6947,0,-.059+.009*i,.014,.058,.003,.003);
 rocker.finish();panel.finish();

 // Fixed lantern socket and filament inside a bearing on the old pedestal.
 const bulb=batch(display,m,'Lantern socket');
 bulb.node.position.copy(optic.position);
 bulb.turn('metal',aged,0,0,0,[[0,-.5],[.267,-.5],[.267,-.493],[.09,-.493],[.066,-.199],[.081,-.199],[.081,-.148],[0,-.148]],32);
 bulb.turn('core',cream,0,0,0,[[.056,-.148],[.092,-.119],[.112,-.062],[.112,.078],[.093,.123],[.042,.158],[0,.16]],24);
 bulb.finish();
 // Two opposed stepped bull's-eyes, side condensers and upper/lower
 // crown prisms. Their section returns along a distinct inner surface.
 const cage=batch(optic,m,'Fresnel drum'),tint=0xb3d7cc;
 const lens=[[0,-.009],[.269,-.009],[.269,.002]];
 for(let i=5;i>=1;i--)lens.push([i*.045+.043,.003],[i*.045,.019],[i*.045,.003]);
 lens.push([.044,.003],[.031,.017],[0,.023]);
 for(const sign of [-1,1]){
  const rot=[0,0,-sign*H];
  cage.turn('glass',tint,sign*.299,0,0,lens,36,rot);
  cage.turn('metal',gold,sign*.299,0,0,[[.268,-.012],[.279,-.012],[.28,.007],[.274,.011],[.268,.011],[.268,-.012]],36,rot);
  for(const d of [-1,1]){
   cage.metal(aged,sign*.299,d*.279,0,.031,.028,.603);
   cage.metal(aged,0,d*.279,sign*.299,.57,.028,.031);
   const x=d*.299,z=sign*.299;
   cage.line(gold,[x,-.299,z],[x,.299,z],.019);
   for(const y of [-.296,.296])cage.line(aged,[x,y-.018,z],[x,y+.018,z],.023);
  }
  const ribs=grid(1,24,(u,v,i,j)=>[(u-.5)*.57*sign,(v-.5)*.53,sign*(.286+.019*(j%2))]);
  cage.add(ribs,'glass',tint,0,0,0);
  for(let k=0;k<4;k++){
   const h=sign>0?.045:.04,r=.39-.04*k,level=.31+h*k;
   const section=[[r-.052,0],[r,0],[r-.003,.009],[r-.039,h],[r-.052,h],[r-.052,0]];
   cage.turn('glass',tint,0,sign*level,0,section,28,sign>0?undefined:[Math.PI,0,0]);
  }
  for(const [level,r] of [[.302,.403],[sign>0?.5:.481,.275]]){
   const y=sign*level;
   cage.turn('metal',gold,0,y,0,[[r-.042,-.012],[r,-.012],[r,.012],[r-.042,.012],[r-.042,-.012]],32);
  }
 }
 cage.finish();
 // Keep the original GLB intact outside the local trial.
 frame.remove(fuses);
 for(const old of optic.children.slice())if(old!==cage.node)optic.remove(old);
 return {rocker:rocker.node,pilot:m.pilot,glass:m.glass};
}
// Keeper house review. All dimensions follow the shipped west doorway and
// the 24 sectors per turn. The ironwork fits below the original walking tops.
function coveApproach(path){
 const area=(path.x1-path.x0)*(path.z1-path.z0)+1.33*7.76+.4*3.1;
 const flow={surface:0,edge:0,absorbed:0,received:0};
 const water={value:new THREE.Vector4()},sill={value:new THREE.Vector4()};
 // Two equal reservoirs in series (slab -> rim -> sand). Rainfall at full
 // intensity is estimated at 50 mm/h, drainage time at 3 simulation seconds.
 // Integrate the coupled equations exactly for a frame of constant rain.
 function advance(dt,w){
  if(!Number.isFinite(dt)||dt<0)return;
  const rate=clamp(w.rain,0,1)*area/72,t=dt/3,e=Math.exp(-t),rest=rate*3;
  const a=flow.surface,b=flow.edge;
  flow.surface=rest+(a-rest)*e;
  flow.edge=rest+(b-rest)*e+(a-rest)*t*e;
  flow.received+=rate*dt;
  flow.absorbed+=rate*dt+a+b-flow.surface-flow.edge;
  water.value.set(flow.surface*24/area,flow.edge*24/area,w.wetness,w.snowCover);
  const d=COVE.door,p=doorwayPose(d,d.phase);
  sill.value.set(p.x-COVE.x,p.z-COVE.z,Math.cos(p.yaw),-Math.sin(p.yaw));
 }
 // Reuse normals and albedo on the existing path, apron, render and treads.
 // Work in local metres to carry the same staining across UV seams.
 function coat(source,zone){
  const m=source.clone();
  m.customProgramCacheKey=()=>'keeper-surface-'+zone;
  m.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{keeperWater:water,keeperDoor:sill});
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 keeperP;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     keeperP=(modelMatrix*vec4(transformed,1.)).xyz-vec3(${COVE.x.toFixed(2)},0.,${COVE.z.toFixed(2)});`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 keeperP;uniform vec4 keeperWater,keeperDoor;
    ${WETCODE}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    {
     vec3 q=keeperP;
     float grains=vnoise((q.xz+q.y*vec2(.47,1.31))*77.);
     float patchy=vnoise(q.xz*4.87+q.y*3.6);
     ${zone==='stair'?`
     float radius=length(q.xz);
     if(radius<1.49&&q.y<15.78){
      float stripe=smoothstep(.52,.89,radius)*(1.-smoothstep(1.17,1.43,radius));
      float polish=stripe*(.5+.5*patchy);
      float pits=smoothstep(.78,.97,grains*.73+patchy*.27)*(1.-polish);
      diffuseColor.rgb*=.74+.79*polish;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.097,.048),pits*.69);
      roughnessFactor=mix(.72,.36,polish)+.1*pits;
     }`:zone==='wall'?`
     float course=q.x+q.z;
     float streak=vnoise(vec2(course*8.7,q.y*.63));
     float stain=1.-smoothstep(.16,.58,q.y-.3*patchy-.12*grains-.25*streak);
     float salt=smoothstep(.47,.9,patchy*.4+grains*.39+streak*.25);
     float damp=keeperWater.y*stain+keeperWater.z*.28*streak;
     diffuseColor.rgb*=1.-.57*stain-.24*damp;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.54,.39),salt*stain*.52);
     roughnessFactor-=.21*damp;`:`
     if(q.y<.18){
      vec2 leaf=q.xz-keeperDoor.xy;
      float along=dot(leaf,keeperDoor.zw);
      float gap=length(leaf-keeperDoor.zw*clamp(along,-.83,.83));
      diffuseColor.rgb*=1.-.56*exp(-gap*18.);
      if(q.x< -3.449){
       float edge=${zone==='path'?'1.48-abs(q.z)':'min(3.88-abs(q.z),q.x+4.78+(.4*step(abs(q.z),1.55)))'};
       float rim=1.-smoothstep(.02,.34,edge+.19*(patchy-.5));
       float sand=rim*smoothstep(.38,.91,.62*patchy+.38*grains);
       float tread=1.-smoothstep(.23,1.12,abs(q.z+.22*(patchy-.5)));
       float stream=smoothstep(.45,.8,vnoise(vec2(q.x*5.7,q.z*.74)))*keeperWater.x;
       float damp=clamp(.48*keeperWater.z+.47*rim*keeperWater.y+.28*stream,0.,1.);
       diffuseColor.rgb*=1.-.22*rim-.18*tread*(1.-patchy)-.39*damp;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.34,.21),sand*(1.-.69*damp));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.77,.83),keeperWater.w*(1.-.4*tread));
       roughnessFactor=mix(roughnessFactor,.17,damp);
      }
     }`}
    }`);
  };
  return m;
 }
 // The original path is a single plane floating above the sand at both
 // shoulders. Give the same physics box visible returns, down to 5 mm.
 const width=path.x1-path.x0,depth=path.z1-path.z0,h=path.y-.005;
 const g=new THREE.BoxGeometry(width,h,depth),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++){
  const face=i>>3;
  uv.setXY(i,uv.getX(i)*(face?width:depth)/1.8,uv.getY(i)*(face===1?depth:h)/1.8);
 }
 const walk=new THREE.Mesh(g,coat(STREET.materials.wornSlab,'path'));
 walk.name='Keeper path and shoulders';walk.receiveShadow=true;
 walk.position.set((path.x0+path.x1)/2,path.y-h/2,COVE.z);scene.add(walk);
 function finish(display){
  const zones={'Worn limestone slab':'apron','Keeper house lime render':'wall','Tarred iron at sea':'stair'};
  display.getObjectByName('Frame').children.forEach(mesh=>{
   const zone=zones[mesh.material.name];
   if(zone==='wall'){
    // Both ends of the seaward wall meet corners. The original projective
    // unwrap picked the same U at each end, smearing the entire service
    // wall into a single column. Choose one plane per face by normal.
    // Keep the artist's horizontal surfaces, base color and normal maps.
    const g=mesh.geometry=mesh.geometry.clone();
    g.computeBoundingBox();
    const {normal,position,uv}=g.attributes,{min,max}=g.boundingBox;
    for(let i=0;i<uv.count;i++){
     if(Math.abs(normal.getX(i))>.99)uv.setX(i,(max.z-position.getZ(i))/(max.z-min.z));
     else if(Math.abs(normal.getZ(i))>.99)uv.setX(i,(position.getX(i)-min.x)/(max.x-min.x));
    }
    uv.needsUpdate=true;
   }
   if(zone)mesh.material=coat(mesh.material,zone);
  });
 }
 return {flow,advance,finish,walk};
}

function fitKeeperDoor(d){
 const {batch}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
 const wood=new THREE.MeshStandardMaterial({name:'Salt-worn red boards',vertexColors:true,roughness:.74});
 wood.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 boardP;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nboardP=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 boardP;${WETCODE}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec2 grainP=boardP.xy;
    if(abs(boardP.z)>.0305)grainP=grainP.yx;
    float weathering=fbm2(grainP*vec2(81.,5.4));
    float fibre=vnoise(grainP*vec2(320.,14.)+weathering*1.8);
    float salt=1.-smoothstep(.03,.43,boardP.y+.24*(weathering-.5));
    float chip=smoothstep(.69,.94,.68*fibre+.32*weathering+.26*salt);
    diffuseColor.rgb*=.67+.54*weathering+.19*fibre;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.224,.12),.78*chip);`);
 };
 const metal=new THREE.MeshStandardMaterial({name:'Keeper straps and lock',vertexColors:true,roughness:.42,metalness:.62});
 const m={wood,metal},iron=0x393532,oxide=0x79503a,brass=0xc09852;
 // Turn both levers on one spindle. Evaluate with the model's current
 // transform, after the shared door solver has accepted or blocked travel.
 const leaf=new class extends THREE.Group {
  updateMatrixWorld(force){
   lever.node.rotation.z=.32*Math.sin(Math.PI*Math.min(1,d.phase*5));
   super.updateMatrixWorld(force);
  }
 }();
 leaf.name='Keeper door';d.model=leaf;
 const panel=batch(leaf,m,'Ledged door'),half=d.w/2,span=d.w-.014;
 panel.box(0x34231f,0,d.h/2,0,span,d.h-.014,.038);
 for(let i=0;i<10;i++){
  panel.box([0x783e30,0x814432,0x69342b,0x78362a][i%4],span*((i+.5)/10-.5),d.h/2,0,span/10-.003,d.h-.016,.056);
 }
 const lever=batch(leaf,m,'Latch spindle'),handleX=half-.118;
 lever.node.position.set(handleX,1.08,0);
 for(const side of [-1,1]){
  for(const y of [.241,1.08,d.h-.235]){
   panel.box(0x713326,0,y,side*.034,span-.015,.128,.016);
   if(y===1.08)continue;
   panel.metal(iron,-half+.413,y,side*.047,.811,.067,.011);
   for(let i=0;i<5;i++){
    const x=-half+.067+i*.168;
    panel.line(oxide,[x,y,side*.052],[x,y,side*.061],.014);
   }
  }
  // Mortise escutcheon, keyhole and slotted fixing screws.
  panel.metal(oxide,handleX,1.037,side*.046,.083,.253,.011);
  for(const a of [-1,1])for(const b of [-1,1]){
   const x=handleX+a*.029,y=1.037+b*.112;
   panel.line(brass,[x,y,side*.05],[x,y,side*.054],.005);
   panel.metal(iron,x,y,side*.054,.007,.0016,.001);
  }
  panel.line(iron,[handleX,.993,.05*side],[handleX,.993,.053*side],.009);
  panel.metal(iron,handleX,.979,side*.052,.008,.021,.002);
  panel.line(brass,[handleX,1.08,side*.051],[handleX,1.08,side*.059],.029);
  lever.line(brass,[0,0,side*.054],[0,0,side*.078],.016);
  lever.line(brass,[0,0,side*.073],[-.154,0,side*.073],.012);
  lever.line(oxide,[-.15,0,side*.073],[-.159,0,side*.073],.014);
 }
 // The pivot lies just inside the reveal so the full 97.2 degree swing
 // clears the masonry. The entire swept lock fits inside the door body.
 d.thickness=.176;
 const frame=batch(scene,m,'Keeper door stops');
 frame.node.position.set(d.x,d.base,d.z);frame.node.rotation.y=d.yaw;
 for(const side of [0,d.w]){
  frame.metal(iron,side,d.h/2,.189,.019,d.h,.20);
  frame.metal(0x191c19,side+(side?-.018:.018),d.h/2,.049,.023,d.h,.014);
 }
 for(const y of [.241,d.h-.235]){
  for(let j=-2;j<=2;j++){
   const target=j%2===0?frame:panel,x=target===frame?0:-half;
   target.line(j%2===0?iron:oxide,[x,y+j*.039-.018,0],[x,y+j*.039+.018,0],.019);
  }
  frame.metal(iron,0,y,.049,.013,.074,.096);
 }
 frame.metal(iron,half,d.h+.016,.134,d.w,.036,.313);
 frame.metal(oxide,half,d.h-.001,.289,d.w,.04,.011);
 lever.finish();panel.finish();frame.finish();
 scene.add(leaf);syncDoorMesh(d);
}

function fitCoveStair(display,layout){
 const {batch}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
 const metal=new THREE.MeshStandardMaterial({name:'Cast tread ribs and rail sockets',vertexColors:true,roughness:.61,metalness:.54});
 const b=batch(display,{metal},'Newel brackets'),iron=0x393732,edge=0x826c52,bolt=0x9d845c;
 // Six flats and the exposed cap. Omit the cap buried against the casting.
 const nut=new THREE.CylinderGeometry(1,1,1,6);
 nut.setIndex(new THREE.BufferAttribute(nut.index.array.slice(0,54),1));
 const da=2*Math.PI/layout.stepsPerTurn,rise=(layout.gallery-layout.door.floor)/layout.steps;
 for(let i=0;i<layout.steps;i++){
  const a=Math.PI+da*i,h=layout.door.floor+rise*(i+1),under=h-.09;
  const at=(r,y,t=a+da*.5)=>[r*Math.cos(t),y,-r*Math.sin(t)];
  // Cantilevered radial rib and tapered haunch seated on a newel collar.
  b.line(iron,[0,under-.046,0],[0,under+.005,0],.207);
  b.metal(iron,...at(.791,under-.015),1.218,.031,.041,[0,a+da*.5,0]);
  b.line(edge,at(.197,under-.055),at(.828,under-.028),.015);
  for(const r of [.51,1.34]){
   b.add(nut,'metal',bolt,...at(r,under-.034),.016,.008,.016,undefined,[Math.PI,a,0]);
   b.add(nut,'metal',edge,...at(r,h+.004,a+.048),.011,.010,.011,undefined,[0,a,0]);
  }
  if(i%3===0){
   const foot=at(.37,h,a+.025),post=at(.37,h+.785,a+.025);
   b.line(iron,foot,[foot[0],h+.058,foot[2]],.035);
   b.line(edge,post,[post[0],h+.828,post[2]],.031);
  }
 }
 b.finish();
 display.updateMatrixWorld(true);
 globalThis.CityView?.screen(b.node,new THREE.Box3().setFromObject(b.node),3);
}

function lighthouse(){
 const {x,z,layout}=COVE;
 const door=layout.door,M=new THREE.Matrix4().makeRotationY(-Math.PI/2);M.setPosition(x+door.x,0,z);
 const review=coveBeaconReview();
 COVE.door=registerDoor(M,0,review?.285:0,door.floor,door.width,door.height,'wood');
 const path={x0:W+HALF+7.48,x1:x-5.18,z0:z-1.48,z1:z+1.48,y:.15};
 COVE.keeper=review?coveApproach(path):null;
 if(review)fitKeeperDoor(COVE.door);
 else topQuad(STREET.materials.wornSlab,path.x0,path.x1,path.y,path.z0,path.z1,1.8,null,false);
 STREET.steps.push(path);
 const key=cellKey(x,z);
 if(!STREET_TERRAIN.has(key))STREET_TERRAIN.set(key,[]);
 STREET_TERRAIN.get(key).push({cove:true});
 // The foyer switch is within reach of the photographed vented keeper wall's service shelf.
 worksPanel(x+2.23,door.floor,z+.52,()=>COVE.running?'SWITCH BEACON OFF':'SWITCH BEACON ON',()=>{
  COVE.running=!COVE.running;updateCoveBeacon(0);toast(COVE.running?'Lighthouse beacon enabled':'Lighthouse beacon stopped',1300);
 },1.08);
 const preview=covePreview();
 const beaconLoader=new THREE.GLTFLoader();globalThis.CityTextures?.attach(beaconLoader);
 beaconLoader.load('models/scenery/cove-lighthouse.glb',gltf=>{
  COVE.display=gltf.scene;COVE.display.position.set(x,0,z);
  COVE.optic=COVE.display.getObjectByName('LampOptic');
  if(COVE.keeper){COVE.keeper.finish(COVE.display);fitCoveStair(COVE.display,layout);}
  COVE.fitting=review?fitCoveBeacon(COVE.display,COVE.optic):null;
  COVE.lit.length=0;
  COVE.display.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=true;
   // The fitted glass only transmits and reflects. Keep emission on the
   // actual filament. The original model still has its own lighting path.
   if(mesh.material.name==='Beacon filament'||(!COVE.fitting&&mesh.material.name==='Pressed lamp prisms'))COVE.lit.push(mesh.material);
  });
  scene.add(COVE.display);scene.remove(preview);preview.geometry.dispose();preview.material.dispose();
  updateCoveBeacon(0);
 },undefined,e=>console.warn('Lighthouse detail',e));
}
function updateCoveBeacon(dt){
 COVE.keeper?.advance(dt,weather);
 if(!COVE.optic)return;
 const on=COVE.running&&cityPowerAt(COVE.x,COVE.z);
 if(COVE.fitting){
  COVE.fitting.rocker.rotation.x=COVE.running?-.26:.26;
  COVE.fitting.pilot.emissiveIntensity=on?1.4+.55*weather.daylight:0;
  if(!Number.isFinite(dt)||dt<0)dt=0;
 }
 if(on){COVE.phase=(COVE.phase+dt*.51)%(Math.PI*2);COVE.optic.rotation.y=COVE.phase;}
 for(const m of COVE.lit){
  m.emissive.setHex(0xffdf9a);
  const day=COVE.fitting?1.34:.68;
  m.emissiveIntensity=on?(m.name==='Beacon filament'?day+(4.10-day)*weather.lamps:.035+.245*weather.lamps):0;
 }
}
