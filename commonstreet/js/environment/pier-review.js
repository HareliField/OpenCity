/* Pier Beach, local swell trial only. The beach builder remains responsible
 * for every pile, rail, deck, staircase and its walkable height. */
if(globalThis.CoastalSwellReview)globalThis.PierReview=(()=>{
 const start=W+40,z0=W*.42,stations=19;
 const marks=Array.from({length:stations*2},()=>new THREE.Vector2(-1,-1));
 const samples={},towels=[];
 let installed=false,path;
 function onDeck(x,z){return path&&x>=path.x0&&x<=path.x1&&z>=path.z0&&z<=path.z1;}
 function tide(dt,w,t,eye){
  if(!installed)return;
  // Lay out or collect beach linen only out of sight. Chairs, cleanup
  // point, the crossing and their collision remain in place overnight.
  if(Math.hypot(eye.x-W-27,eye.z-z0)>110)
   for(const cloth of towels)cloth.visible=busy(w);
  if(!globalThis.CoastalSea||Math.abs(eye.z-z0)>200)return;
  for(let i=0;i<marks.length;i++){
   const x=start+6*(i>>1),z=z0+(i%2?3.6:-3.6);
   const v=CoastalSea.sample(x,z,t,w,samples),h=v.depth>0?v.y:-1;
   const m=marks[i];
   // Immediate wetting, slow drainage of the porous concrete.
   m.set(h,Math.max(h,m.y-.032*dt));
  }
 }
 function pile(mat){
  const compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'pier-porous-concrete';
  mat.onBeforeCompile=sh=>{
   compile(sh);
   const sampled=!!globalThis.CoastalSea;
   sh.uniforms.pileTide={value:marks};
   if(!sampled){
    // Older builds only expose the analytic wave in the material. Use
    // current and recent phases for discoloration, never collision.
    Object.assign(sh.uniforms,climateUniforms,{pileClock:WATERT});
    sh.fragmentShader='uniform float pileClock;\n'+shoreGLSL+`
     float tideAt(vec2 p,float t){
      float d=p.x-shoreLine(p.y,t);
      if(d<0.)return -1.;
      float rise=swell(p,t),offshore=smoothstep(7.,18.,d);
      return .057+(1.-offshore)*clamp(rise,0.,.095)+offshore*(-.30+rise)
         +(.16+.12*seaState())*breaker(p,d,t);
     }\n`+sh.fragmentShader;
   }
   sh.fragmentShader='uniform vec2 pileTide[38];\n'+sh.fragmentShader
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float bay=clamp(floor((pilePoint.x-1064.)/6.+.5),0.,18.);
     ${sampled?'vec2 contact=pileTide[int(2.*bay+step(430.08,pilePoint.z))];':`
     float now=tideAt(pilePoint.xz,pileClock);
     vec2 contact=vec2(now,max(now,max(tideAt(pilePoint.xz,pileClock-.61),tideAt(pilePoint.xz,pileClock-1.52))));`}
     float faceY=pilePoint.y+.089*(aggregate-.48);
     float damp=1.-smoothstep(contact.y-.01,contact.y+.154,faceY);
     float soaked=1.-smoothstep(contact.x-.01,contact.x+.043,faceY);
     diffuseColor.rgb*=1.-.23*damp-.16*soaked;
     roughnessFactor=mix(roughnessFactor,.31,.51*damp+.49*soaked);`);
  };
 }
 function busy(w){return w.hour>=8&&w.hour<18.5&&w.rain<.2&&w.temperature>12;}
 function landing(timber){
  // The jetty cut is level for four metres either side. Meet the last
  // boardwalk step at 54 mm and stop against the first 196 mm riser.
  path={x0:W+15.48,x1:W+35.86,z0:z0-1.19,z1:z0+1.19,y:.054,soffit:-.019};
  registerDeckBoards(path,false);STREET.steps.push(path);
  plainBox(timber,path.x0,path.x1,path.soffit,path.y-.009,path.z0,path.z1,{uvm:2.7});
  PROPSPOTS.push({type:'bin',x:W+12.86,z:z0+4.32,ry:-Math.PI/2});
  const canvas=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide});
  for(const [dx,offset,tint] of [[24.6,-2.94,0x4f8584],[30.8,2.84,0xb56241]]){
   const x=W+dx,z=z0+offset;
   beachUmbrella(x,z,tint);
   // A low-detail chair holds the silhouette until its canvas model loads.
   const seat=new THREE.Group(),sx=x+.83;
   seat.position.set(sx,coastalSandHeight(sx,z),z);
   const {batch}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
   const b=batch(seat,{metal:canvas},'Distant canvas chair');
   b.metal(tint,0,.396,.05,.536,.038,.413);
   b.metal(tint,0,.709,-.22,.536,.673,.042,[-.292,0,0]);
   for(const a of [-.296,.296])for(const s of [-1,1])
    b.metal(0x997150,a,.30,s*.06,.039,.91,.042,[-s*.84,0,0]);
   b.finish();scene.add(seat);
   beachChair(sx,z,tint,0,seat);
   // Follow the sampled sand at every vertex, including curled hems.
   const g=new THREE.PlaneGeometry(.848,1.61,10,30).rotateX(-Math.PI/2);
   const pos=g.attributes.position,colors=[];
   for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getZ(i),px=x-1.12+u+.06*v,pz=z+v-.06*u;
    pos.setXYZ(i,px,coastalSandHeight(px,pz)+.004+.009*(1+Math.sin(v*8+u*17))*Math.exp(-((v+.49)**2)*46),pz);
    const c=lin(Math.abs(Math.abs(v)-.65)<.063?tint:0xe6d6bd);
    colors.push(c.r,c.g,c.b);
   }
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
   const mesh=new THREE.Mesh(g,canvas);mesh.name='Pier bathing towel';mesh.receiveShadow=true;
   mesh.visible=busy(weather);towels.push(mesh);scene.add(mesh);
  }
 }
 // Cut at the actual stringer centres, rather than three equal spans
 // ending in open air. Reuse the fitted eased boards and their screw heads.
 function boards(deck){
  STATIC.push({x0:deck.x0,x1:deck.x1,z0:deck.z0,z1:deck.z1,y0:deck.soffit,h:deck.y});
  const count=Math.ceil((deck.x1-deck.x0)/.158),width=(deck.x1-deck.x0)/count;
  const tints=[0xf4eee0,0xe4dece,0xeee1d8,0xd7ceba,0xe6dfd7],seams=[-4,-1.8,0,1.8,4];
  for(let i=0;i<count;i++){
   const x=deck.x0+(i+.5)*width;
   for(let j=0;j<4;j++){
    const a=seams[j],b=seams[j+1];
    const fresh=j===2&&x>deck.x1-6.5&&x<deck.x1-5.1;
    const tint=fresh?0xffefcc:tints[(i*17+j*7+Math.floor(i/7))%5];
    registerStreetFitting('pier-board',x,deck.soffit,z0+(a+b)*.5,
     [b-a-.004,.073,width-.006],Math.PI/2,{reach:24,highReach:12,tint});
   }
  }
 }
 function build(deck,timber){
  installed=true;
  landing(timber);
  const {batch}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
  const metal=new THREE.MeshStandardMaterial({name:'Weathered zinc',vertexColors:true,metalness:.56,roughness:.48});
  const wood=new THREE.MeshStandardMaterial({name:'Salt-darkened braces',vertexColors:true,roughness:.86});
  const parts=batch(scene,{metal,wood},'Pier knees and saddles'),rail=batch(scene,{metal},'Pier rail sleeves');
  const silver=0x98978b,aged=0x787568,head=0xaaa796;
  const ends=deck.x1-.06;
  // Same post pitch as pierRail, plus the two inner posts on the end.
  const pitch=Math.ceil((ends-deck.x0)/2.76);
  for(const s of [-1,1]){
   for(let k=0;k<=pitch+1;k++){
    const end=k>pitch,x=end?ends:lerp(deck.x0,ends,k/pitch),z=z0+s*(end?3.92/3:3.92);
    const zinc=k%7===4||end?aged:silver;
    rail.line(zinc,[x,1.614,z],[x,1.68,z],.052);
    rail.line(zinc,[x,2.547,z],[x,2.65,z],.046);
    rail.line(zinc,[x,2.002,z],[x,2.094,z],.041);
    for(const a of [-1,1])for(const c of [-1,1])
     rail.metal(head,x+a*.049,1.62,z+c*.045,.016,.012,.016,[0,k*.61+a,0]);
   }
   for(let i=0;i<stations;i++){
    const x=start+6*i,z=z0+3.6*s;
    const zinc=i%4===1?aged:silver;
    parts.line(zinc,[x,.813,z],[x,.983,z],.293);
    parts.metal(zinc,x,1.173,z+s*.409,.185,.258,.02);
    for(const j of [-1,1]){
     parts.line(head,[x,1.172+j*.081,z+s*.417],[x,1.172+j*.081,z+s*.439],.019);
     parts.metal(zinc,x+j*.105,1.227,z,.026,.205,.46);
     for(const c of [-1,1])
      parts.line(head,[x+j*.117,1.235,z+c*.132],[x+j*.137,1.235,z+c*.132],.018);
     if(!i&&j===-1)continue;
     // Brace centreline runs from the band into the underside of the
     // longitudinal stringer. Register the same rotated box with Cannon.
     const angle=j*Math.atan2(.48,.81),w=Math.hypot(.81,.48),h=.106,d=.119;
     const p=new V3(x+j*.656,1.093,z),q=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),angle);
     parts.box(i%5===2?0x836851:0x735c48,p.x,p.y,p.z,w,h,d,undefined,q);
     STATIC.push({x0:p.x-.434,x1:p.x+.434,z0:z-d/2,z1:z+d/2,y0:.807,h:1.38,obb:{p,q,w,h,d}});
    }
   }
  }
  for(const [b,range] of [[parts,2],[rail,3]]){
   b.finish();globalThis.CityView?.screen(b.node,new THREE.Box3().setFromObject(b.node),range);
  }
  tide(0,weather,WATERT.value,{x:start,z:z0});
 }
 // The same vertex transform is injected on both levels and their shadow
 // passes. Preserve roots and lower stem, only vary the upper growth.
 const growth=`
    if(az.x>1039.49&&az.x<1040.51&&az.z<880.){
     float bearing=az.z*.482+az.x*.63;
     float age=.5+.5*sin(bearing);
     float taper=smoothstep(2.55,10.24,position.y);
     vec2 east=vec2(normalize(instanceMatrix[0].xz).x,normalize(instanceMatrix[2].xz).x);
     vec2 arm=position.xz-vec2(.51,-.16);
     float crown=smoothstep(.42,2.7,length(arm))*taper;
     transformed.xz+=east*taper*(.13+.54*age);
     transformed.xz+=arm*crown*(.24*age-.13-.068*dot(arm,east));
     transformed.y-=crown*(.09+.26*age+.12*sin(bearing+arm.y));
    }`;
 function planting(p){
  const z=p[1];
  if(Math.abs(z-z0)<2.2)p[1]=z0+(z>z0?2.2:-2.2);
  p[2]=Math.max(.79,Math.min(1.31,p[2]*(.958+.157*Math.sin(.69*z))));
 }
 return {build,boards,tide,pile,growth,planting,onDeck};
})();
