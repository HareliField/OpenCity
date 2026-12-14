/* Verve Wash House only. The same fixture owns water, power and cycle
 * progress when its high-detail artwork leaves the streaming radius. */
globalThis.WashTrial=(()=>{
 // This script loads before core.js creates qp.
 const query=typeof location!=='undefined'&&new URLSearchParams(location.search);
 if(!query||query.get('district')!=='verve'||query.get('laundry')!=='trial')return null;
 const T=THREE,pi=Math.PI,{smoothstep,clamp}=T.MathUtils;
 // The pickup and set-down clips each cover nearly a metre in under
 // half a second. Give the entire body time to accept and lower the load.
 function transfer(action,name){
  const rate=name==='PickUp'?.52:name==='SetDown'?.42:1;
  if(rate!==1)action.setEffectiveTimeScale(rate);
  return rate;
 }
 // The catalog drum face ends 10 mm behind the glazing. Recess it
 // 12 mm inside the existing steel reveal. All dimensions here are
 // local to the GLB, before modelInstance sizes the complete appliance.
 const radius=.219;
 function shell(drum,state){
  const frame=drum.parent,oldZ=drum.position.z,restX=frame.position.x;
  drum.position.z-=.012;
  const inset=new T.Group();
  inset.name='Wash House | Behind glass';
  inset.position.set(0,drum.position.y,0);
  frame.add(inset);
  function part(name,geometry,material,z){
   const mesh=new T.Mesh(geometry,material);
   mesh.name=name;mesh.position.z=z;
   inset.add(mesh);return mesh;
  }
  // Stagger three crumpled pieces through the visible depth. The
  // bounding ellipses stay within the rubber boot at every angle.
  const bundles=[];
  const dyes=[[0x295b70,0xf4edda,0xd8934e],[0x993e31,0xe7c4a4,0x375571],
              [0x729892,0x9d8047,0xe1d3b9]][state.index%3];
  for(let i=0;i<3;i++){
   const geo=new T.SphereGeometry(1,24,16),p=geo.attributes.position;
   for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
    const fold=.10*Math.sin(12*x+5*y+i)+.06*Math.cos(7*x-13*y);
    p.setXYZ(k,x*.063,y*(1+fold)*.043,z*(1+fold)*.0027);
   }
   geo.computeVertexNormals();
   const mat=new T.MeshStandardMaterial({roughness:.88,color:dyes[i]});
   const mesh=part('Cotton '+(i+1),geo,mat,.428+i*.0066);
   bundles.push({mesh,colour:mat.color.clone()});
  }
  // A circular segment has a horizontal free surface. The level
  // is an art fit to 12 L, not a volume calculation for a real tub.
  const slices=36,verts=new T.BufferAttribute(new Float32Array((slices+2)*3),3);
  const panel=new T.BufferGeometry(),indices=[];
  panel.setAttribute('position',verts);
  for(let i=1;i<=slices;i++)indices.push(0,i,i+1);
  panel.setIndex(indices);
  const water=part('Wash liquor',panel,new T.MeshBasicMaterial({
   color:0x8dced9,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide
  }),.4448);
  water.frustumCulled=false;
  const beads=[];
  for(let i=0;i<25;i++){
   const g=new T.SphereGeometry(.0023+.0025*(1+Math.sin(i*3.7)),7,5);
   g.scale(1,1,.11);g.translate((i-12)*.017,.002*Math.sin(i*7.3),0);beads.push(g);
  }
  const foam=part('Suds',mergeGeos(beads),new T.MeshStandardMaterial({color:0xebeede,roughness:.34}),.446);
  for(const g of beads)g.dispose();
  const wetSeal=part('Damp seal',new T.TorusGeometry(.221,.0018,5,36,pi*1.14),
   new T.MeshStandardMaterial({color:0x537677,transparent:true,roughness:.12,depthWrite:false}),.4447);
  wetSeal.rotation.z=.93*pi;
  let previous='';
  function draw(){
   const key=[state.loaded,state.finished,state.fill,state.wet,state.spin,state.turn,state.tumble,state.wobble].join('/');
   if(previous===key)return;
   previous=key;
   frame.position.x=restX+state.wobble;
   inset.visible=state.loaded||state.fill>0;
   if(!inset.visible)return;
   const level=state.level,alpha=Math.acos(-level/radius);
   water.visible=state.fill>.001;
   foam.visible=water.visible&&state.fill>.065;
   wetSeal.visible=state.wet>.01;wetSeal.material.opacity=state.wet*.68;
   if(water.visible){
    verts.setXYZ(0,0,level,0);
    for(let i=0;i<=slices;i++){
     const a=alpha*(2*i/slices-1);
     verts.setXYZ(i+1,radius*Math.sin(a),-radius*Math.cos(a),0);
    }
    verts.needsUpdate=true;
    water.rotation.z=state.tumble*.085;
    foam.rotation.z=water.rotation.z;
    foam.scale.x=radius*Math.sin(alpha)/.216;
    foam.position.x=-level*Math.sin(water.rotation.z);
    foam.position.y=level*Math.cos(water.rotation.z);
   }
   bundles.forEach(({mesh,colour},i)=>{
    const spread=(i-1)*.72;
    const a=spread+state.tumble*(1+.12*i);
    const spin=state.turn+i*2*pi/3;
    const x=Math.sin(a)*(i===1?.119:.142),y=-Math.cos(a)*(i===1?.119:.142);
    mesh.position.x=x+(Math.sin(spin)*.145-x)*state.spin;
    mesh.position.y=y+(-Math.cos(spin)*.145-y)*state.spin;
    mesh.rotation.z=a+.18*Math.cos(i+state.tumble*3);
    mesh.scale.y=1-.24*state.spin-(state.finished?.27:0);
    mesh.material.color.copy(colour).multiplyScalar(1-.31*state.wet);
   });
  }
  draw();
  return {draw,dispose(){
   frame.remove(inset);frame.position.x=restX;drum.position.z=oldZ;
   inset.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }};
 }
 function load(machine,index){
  // Some neighbours have left dry loads or damp collections. No cycle,
  // water use or charging occurs until the ordinary control is pressed.
  const done=index%4===2;
  const s={index,loaded:index%4===1||done,finished:done,fill:0,wet:done?.86:0,
   spin:0,tumble:0,turn:0,wobble:0,level:-radius};
  let art,last=machine.phase,remaining=machine.remaining;
  return {state:s,
   bind(drum){art=shell(drum,s);},
   unbind(){art?.dispose();art=null;},
   draw(){art?.draw();},
   advance(dt){
    const turn=machine.phase-last;
    last=machine.phase;
    if(!(dt>0))return;
    if(machine.remaining>0){s.loaded=true;s.finished=false;}
    if(remaining>0&&!machine.remaining&&turn)s.finished=true;
    remaining=machine.remaining;
    s.fill=clamp(machine.water/12,0,1);
    s.level=radius*(s.fill*1.13-1);
    s.wet=s.fill>0?Math.min(1,s.wet+dt*1.4):Math.max(0,s.wet-dt*.005);
    const spin=smoothstep(Math.abs(turn)/dt,6,15);
    s.spin+=(spin-s.spin)*(1-Math.exp(-dt*6));
    s.turn=machine.phase;
    const tumble=turn?Math.sin(machine.phase)*.65+.34*Math.sign(turn):0;
    s.tumble+=(tumble-s.tumble)*(1-Math.exp(-dt*7));
    s.wobble=.0019*s.spin*Math.sin(machine.phase);
    if(!turn&&Math.abs(s.tumble)<.001&&s.spin<.001)s.spin=s.tumble=s.wobble=0;
   }};
 }
 function furnish(room){
  const {M,u0,u1,depth,block}=room;
  const inv=M.clone().invert();
  let number=0;
  for(const m of CITY_MACHINES.washers){
   const at=new T.Vector3(m.x,m.y,m.z).applyMatrix4(inv);
   if(at.x>u0&&at.x<u1&&Math.abs(at.z+depth-.74)<.01)m.laundry=load(m,number++);
  }
  // Opposite the spare basket on the other counter, outside Ida's
  // home-to-machine lane. One static colour batch for the folding bay.
  const geos=[];
  function put(g,x,y,z,colour){
   const c=new T.Color(colour).convertSRGBToLinear(),count=g.attributes.position.count;
   const rgb=new T.BufferAttribute(new Float32Array(count*3),3);
   for(let i=0;i<count;i++)rgb.setXYZ(i,c.r,c.g,c.b);
   g.setAttribute('color',rgb);g.translate(x,y,z);geos.push(g);
  }
  const x=u1-2.1,y=.172+.93-.025,z=-3.40;
  // A striped towel curls back onto itself halfway along the counter.
  for(let j=0;j<5;j++){
   const g=new T.PlaneGeometry(.56,.078,44,5),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const t=p.getX(i)+.28,v=p.getY(i);
    const a=clamp((t-.332)/.017,0,pi);
    const u=Math.min(t,.332)+.017*Math.sin(a)-Math.max(0,t-.332-.017*pi);
    p.setXYZ(i,u,.006+.017*(1-Math.cos(a))+.003*Math.sin(u*45+v*4+j*.312),v);
   }
   g.computeVertexNormals();
   put(g,x-.22,y,z+(j-2)*.078,j===1?0x285d73:0xe3dcc1);
  }
  const sock=new T.SphereGeometry(1,16,10).scale(.054,.014,.127);
  put(sock,x+.38,y+.013,z,0xc16a4a);
  put(new T.SphereGeometry(1,12,8).scale(.07,.013,.042),x+.34,y+.012,z+.085,0xc16a4a);
  const cx=u1-.63,cz=-3.4;
  const steel=0x838f92;
  for(const i of [-1,1])for(const j of [-1,1]){
   put(new T.CylinderGeometry(.054,.054,.031,12).rotateZ(pi/2),cx+i*.225,.228,cz+j*.272,0x373739);
   put(new T.CylinderGeometry(.012,.012,.66,8),cx+i*.225,.581,cz+j*.272,steel);
  }
  for(let i=0;i<5;i++){
   const h=.377+.13*i;
   for(const side of [-1,1]){
    put(new T.BoxGeometry(.458,.014,.014),cx,h,cz+side*.272,steel);
    put(new T.BoxGeometry(.014,.014,.55),cx+side*.225,h,cz,steel);
   }
  }
  put(new T.BoxGeometry(.45,.025,.547),cx,.365,cz,steel);
  for(let i=0;i<4;i++)put(new T.SphereGeometry(1,16,9).scale(.186,.088,.216),
   cx+.026*Math.sin(i*2),.453+i*.102,cz+.022*Math.cos(i),[0x4e6978,0xc0ad86,0x994d33,0xdcd5c1][i]);
  addRoomCollider(block,M,cx-.249,cx+.249,-cz-.29,-cz+.29,.92,.174);
  const bx=u1-.62,bz=-2.79;
  put(new T.CylinderGeometry(.139,.115,.35,20,1,true),bx,.349,bz,0x52707a);
  put(new T.TorusGeometry(.139,.008,5,20).rotateX(pi/2),bx,.524,bz,steel);
  put(new T.CylinderGeometry(.13,.13,.04,20),bx,.421,bz,0x625c58);
  addRoomCollider(block,M,bx-.15,bx+.15,-bz-.15,-bz+.15,.532,.174);
  const batch=new T.Mesh(mergeGeos(geos),new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide}));
  for(const g of geos)g.dispose();
  batch.name='Folding station | Half-fold, sock, sorting cart and lint bin';
  batch.applyMatrix4(M);
  const p=lpt(M,x,3.4);
  shadeFixture(batch,p.x,.174,p.z);batch.receiveShadow=true;
  scene.add(batch);
 }
 return {transfer,furnish};
})();
