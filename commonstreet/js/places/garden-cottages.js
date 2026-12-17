/* Six Ferry Street homes flank each garden. Visuals, openings, service
 * locations and collision all come from the same local cottage plan. */
const GARDENS={blocks:new Map(),houses:[],materials:null};
function gardenMaterials(){
 if(GARDENS.materials)return GARDENS.materials;
 const {finish,tile}=CottageFittings.finishes();
 return GARDENS.materials={
  finish,glass:STREET.materials.glass,tile:makeWet(tile,{wet:.34}),
  foundation:STREET.materials.shopStone,
  wire:new THREE.MeshStandardMaterial({color:lin(0x3d3c38),roughness:.69,metalness:.47})
 };
}
function gardenRoof(B,R){
 const {cx,cz,eave,rise,run,depth}=R;
 for(const s of [-1,1]){
  const x=cx+s*run,z0=cz-depth/2,z1=cz+depth/2;
  const normal=new V3(s*rise/run,1,0).normalize(),tilt=-s*Math.atan2(rise,run),q=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),tilt);
  const roofThickness=.136,p=new V3((cx+x)/2,eave+rise/2,cz).addScaledVector(normal,-roofThickness/2);
  B.bld.push({x0:Math.min(x,cx)-.056,x1:Math.max(x,cx)+.056,z0,z1,y0:eave-.14,h:eave+rise+.02,
   normal,walkIgnore:true,obb:{w:Math.hypot(run,rise),h:roofThickness,d:depth,p,q}});
 }
}
function gardenRoofHeight(x,z,referenceY,base){
 if(referenceY===null||referenceY<2.65)return base;
 for(const r of GARDENS.blocks.get(cellKey(x,z))||[]){
  const u=Math.abs(x-r.cx);
  if(u>r.run||Math.abs(z-r.cz)>r.depth/2)continue;
  const roof=r.eave+r.rise*(1-u/r.run);
  if(referenceY>=roof-.33)return Math.max(base,roof);
 }
 return base;
}
function furnishCottage(B,R,p){
 const {cx:x,cz:z,eave}=R,{s,variant,front,door}=p,m=gardenMaterials(),floor=.262;
 const g=CottageFittings.assemble(p);
 for(const [geometry,mat] of [[g.shell,m.finish],[g.fittings,m.finish],[g.glass,p.address?CottageFittings.finishes().glass:m.glass],[g.pantiles,m.tile]])
  addGeo(mat,geometry.translate(x,0,z),geometry!==g.glass);
 const offset=r=>({...r,x0:r.x0+x,x1:r.x1+x,z0:r.z0+z,z1:r.z1+z});
 for(const c of p.colliders)B.bld.push(offset(c));
 for(const step of p.steps)STREET.steps.push(offset(step));
 STREET.steps.push({x0:R.x0,x1:R.x1,z0:R.z0,z1:R.z1,y:floor});
 const {matrix:M}=lotFace(R,front);
 registerDoor(M,door.x,.019,door.y,door.w-.061,door.h-.035,'wood');
 const gate=lpt(M,door.x,-.52);
 R.entry={x:gate.x,z:gate.z};
 // Breakfast ledge and bedroom use the same offsets as CottageFittings.rooms.
 const ledge=x-s*2.345,at=z+(s>0?-2.829:-2.108)+.316;
 const prop=(kind,x,y,z,yaw=0)=>globalThis.CityObjects?.place({kind,x,y,z,yaw});
 prop(['mug','coffee','cup','juice'][variant],ledge-.361,1.041,at+.056,.25);
 prop(['book','phone','banana','donut'][variant],ledge-.098,1.041,at-.022,-.12);
 prop('pot-plant',x-s*(p.w-.613),floor,z+p.d-1.013,.74);
 prop(['backpack','suitcase','teddy','basket'][variant],x+s*(p.w-.703),floor,z+2.84,-s*1.4);
 CottageFittings.connectKitchen(p,x,z);
 if(p.study)FittedHomes.cottage(B,p,x,z);
 installCistern(B,x-s*2.71,floor,R.z0+1.04,0);
 for(const [id,dx] of p.furniture)StreetFurniture.furnish(RoomFurniture,id,x+dx,floor,z-1.68,-s*Math.PI/2,{variant:variant%3});
 worksFurniture(B,'bookcase',x+s*2.5,floor,R.z1-.42,1.15,1.51,.4);
 for(const lampZ of [z-2.2,z+3.1]){
  INTERIORS.emitters.push({x,y:eave-.43,z:lampZ,colour:0xffecd1,intensity:1.53,reach:8.4,floorY:floor});
  worksModel('enamel-pendant',x,eave-.39,lampZ,[.31,.21,.31],0,false);
 }
 // Keep the meter clear of the east-hand door casing.
 worksModel('service-meter',x-s*(p.w+.117),.42,z+s*p.meter,[.278,.87,.162],-s*Math.PI/2,false);
}
function buildGardenCottages(B){
 const garden=[],m=gardenMaterials(),R=worksRect(B.x0+SW+.32,B.x1-SW-.32,B.z0+SW+.38,B.z1-SW-.38);
 GARDENS.blocks.set(B.i*N+B.j,garden);
 if(B.i===12&&B.j===2)installBusShelter(B,B.x1-12.3,B.z0+SW-.99,Math.PI);
 topQuad(MAT.grass,R.x0,R.x1,.161,R.z0,R.z1,1,null,false);
 const centre=(R.x0+R.x1)/2,zmid=(R.z0+R.z1)/2;
 topQuad(STREET.materials.wornSlab,centre-.57,centre+.57,.17,R.z0,R.z1,2.32,null,false);
 for(const col of [-1,1])for(let row=0;row<3;row++){
  const variant=(B.i+B.j+row+(col>0?2:0))%4,cx=centre+col*(10.61+variant*.18);
  const p=CottageFittings.plan(variant,col<0?'E':'W'),cz=lerp(R.z0+6.26,R.z1-6.26,row/2);
  const house=worksRect(cx-p.w,cx+p.w,cz-p.d,cz+p.d);
  Object.assign(house,{eave:p.eave,rise:p.rise,run:p.w+.23,depth:p.d*2+.42,cx,cz});
  if(globalThis.FittedHomes&&col<0&&(globalThis.CompactCity?B.i===2&&B.j===3:B.i===11&&B.j===2)){p.address=row+1;p.study=row===1;}
  gardenRoof(B,house);furnishCottage(B,house,p);
  // Planted strips along the outer wall leave the inward-facing gates and steps clear.
  const stripX=col<0?house.x0-.85:house.x1+.85;
  const bedLength=3.3+variant*.71,bedZ=cz+(row%2?1.07:-.63);
  topQuad(STREET.materials.mulch,stripX-.54,stripX+.54,.176,bedZ-bedLength/2,bedZ+bedLength/2,1.38,null,false);
  for(let n=0;n<3+(variant%2);n++){
   const z=bedZ-bedLength/2+.57+n*(bedLength-1.14)/(2+variant%2),x=stripX+.102*Math.sin(variant+n);
   const yaw=n*.91+variant*.38,dim=[1.13+.12*(n%2),.62+.14*((n+variant)%4),.95+.089*variant];
   const far=detailFallback('garden-laurel',x,.175,z,dim,yaw);
   placeScenery('garden-laurel',x,.175,z,yaw,dim,far);
   B.bld.push({x0:x-.039,x1:x+.039,y0:.17,h:.17+dim[1]*.67,z0:z-.039,z1:z+.039,radius:.039});
  }
  const entry=house.entry;
  topQuad(STREET.materials.wornSlab,Math.min(entry.x,centre),Math.max(entry.x,centre),.17,entry.z-.48,entry.z+.48,1.88,null,false);
  if(p.address)fitGardenPath(house,p,centre);
  garden.push(house);GARDENS.houses.push(house);
 }
 // Trees overhang the ends of the rows. Trunk positions leave doors, perimeter gates and carriageways clear.
 const streetTrees=[[R.x0+1.29,R.z0+6.61,.89],[R.x1-1.41,R.z1-5.57,.98],[centre-3.64,R.z1-2.28,.82],
  [centre+3.43,R.z0+3.11,.87],[R.x0+1.83,zmid+1.23,.76],[R.x1-1.76,zmid-4.91,.83]];
 for(const [x,z,size] of streetTrees)TREES.push([x,z,size*(.92+.035*((B.i+B.j)%3))]);
 // Perimeter walls end on either side of each garden gate.
 for(const z of [R.z0+.035,R.z1-.035])for(const [l,r] of [[R.x0,centre-1.38],[centre+1.38,R.x1]]){
  plainBox(m.foundation,l,r,.16,.68,z-.075,z+.075,{uvm:1.38});
  plainBox(MAT.trim,l-.016,r+.016,.675,.718,z-.091,z+.091,{uvm:1.18});
  B.bld.push({x0:l,x1:r,z0:z-.091,z1:z+.091,y0:.15,h:.718});
 }
 const px=R.x0+.51,pz=zmid+6.18;
 worksModel('garden-utility-pole',px,.16,pz,[1.4,7.18,.36],Math.PI/2,false);
 STATIC.push({x0:px-.139,x1:px+.139,z0:pz-.139,z1:pz+.139,y0:.16,h:7.34,radius:.139});
 STATIC.push({x0:px-.084,x1:px+.084,z0:pz-.70,z1:pz+.70,y0:6.80,h:7.045});
 for(const house of garden){
  const end=new V3(house.entry.x,house.eave+.04,house.entry.z+2.95),start=new V3(px,7.05,pz);
  const points=[];for(let j=0;j<=12;j++){const t=j/12,p=start.clone().lerp(end,t);p.y-=.57*Math.sin(t*Math.PI);points.push(p);}
  const span=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.012,5,false);
  addGeo(m.wire,span,false);
 }
}

// The west court is outside the park-only verge mask. Sample the same
// exposed-soil field at actual contacts and keep a small plot-local history.
// Marks are cosmetic. They do not change the city traction or avatar rig.
function fitGardenPath(house,p,centre){
 const at=house.entry.z,wall=house.x1;
 const plot={at,wall,centre,house,address:p.address};
 (GARDENS.paths??=[]).push(plot);
 for(const x of [house.x0-.108,wall+.108])CoastalGround.drain(x,house.z1-.22);
 weatherCeilings.push({x0:wall,x1:wall+.982,z0:at-.88,z1:at+.88,h:2.664});
 const clumps=CoastalGround.clumps();
 let seed=p.address*347;
 const sample=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 for(const s of [-1,1]){
  // Grass thins around the walked shortcut at the end of the paving.
  for(let x=wall+1.04;x<centre-.66;x+=.103){
   if(x>centre-1.96&&sample()<.67)continue;
   clumps.tuft(x,.159,at+s*(.542+.112*sample()),.041+.053*sample(),sample,.54,6);
  }
  for(let z=house.z0+.48;z<house.z1-.49;z+=.169){
   if(Math.abs(z-at)<.91)continue;
   clumps.tuft(wall+.75+.18*sample(),.159,z,.043+.05*sample(),sample,.56,4);
  }
 }
 const mesh=new THREE.Mesh(clumps.build(),GARDENS.blades??=CoastalGround.bladeMaterial());
 mesh.receiveShadow=true;mesh.name='Verge '+p.address;scene.add(mesh);plot.turf=mesh;
}
function gardenImprints(plot){
 // One batch for up to sixteen broken heel and forefoot impressions.
 const g=new THREE.BufferGeometry(),positions=[],indices=[];
 for(const [offset,w,d] of [[-.077,.036,.037],[.047,.048,.063]]){
  const k=positions.length/3;positions.push(0,0,offset);
  for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9;
   positions.push(Math.cos(a)*w,0,offset+Math.sin(a)*d);
   indices.push(k,k+1+(i+1)%9,k+1+i);
  }
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);
 const mat=new THREE.MeshBasicMaterial({color:0x422917,transparent:true,opacity:.56,depthWrite:false});
 const prints=new THREE.InstancedMesh(g,mat,16);
 prints.frustumCulled=false;prints.count=0;prints.name='Threshold '+plot.address;
 scene.add(prints);plot.marks=[];plot.prints=prints;plot.pose=new THREE.Matrix4();
}
function updateCottageGround(dt){
 if(!GARDENS.paths||!player?.pos)return;
 const p=player.pos;
 for(const plot of GARDENS.paths){
  const {at,wall,centre,house}=plot;
  const distance=Math.hypot(p.x-wall,p.z-at);
  plot.turf.visible=distance<22;
  if(plot.prints){
   for(const m of plot.marks)m.life-=dt*(m.covered?1:1+weather.rain);
   if(distance>22)plot.prints.visible=false;
   else{
    const {prints,pose,marks}=plot;prints.count=0;
    for(const mark of marks)if(mark.life>0){
     const s=mark.size*Math.min(1,mark.life*.09);
     pose.makeRotationY(mark.yaw);pose.elements[0]*=s;pose.elements[2]*=s;
     pose.elements[8]*=s;pose.elements[10]*=s;pose.setPosition(mark.x,mark.y,mark.z);
     prints.setMatrixAt(prints.count++,pose);
    }
    prints.visible=prints.count>0;prints.instanceMatrix.needsUpdate=true;
   }
  }
  if(player.car||player.down>0||p.y>.31||p.x>centre||p.x<wall-2.3||Math.abs(p.z-at)>2.2){
   plot.foot=null;continue;
  }
  const foot=plot.foot,step=foot?Math.hypot(p.x-foot.x,p.z-foot.z):Infinity;
  if(step>1.55){plot.foot={x:p.x,z:p.z,load:[0,0],side:0};continue;}
  foot.load[0]*=Math.exp(-dt/36);foot.load[1]*=Math.exp(-dt/36);
  if(step<.51+Math.min(.34,Math.abs(player.pace||0)*.054))continue;
  foot.x=p.x;foot.z=p.z;foot.side=1-foot.side;
  const yaw=player.yaw,dx=foot.side?.098:-.098,x=p.x+dx*Math.cos(yaw),z=p.z-dx*Math.sin(yaw);
  const offset=Math.abs(z-at),u=x-wall,covered=u<.99&&offset<.88;
  if(u>1.04&&x<centre-.61&&offset>.52){
   foot.load[foot.side]=Math.max(foot.load[foot.side],CoastalGround.surface({x,z,y:.161},false).mud);
  }else if(offset<.42&&u> -2.25&&u<centre-wall&&foot.load[foot.side]>.12){
   if(!plot.prints)gardenImprints(plot);
   const y=u<0?.262:u<.695?(.16<u&&u<.595?.260:.254):u<.975?.205:.17;
   if(plot.marks.length===16)plot.marks.shift();
   plot.marks.push({x,y:y+.0018,z,yaw,size:Math.sqrt(foot.load[foot.side]),life:42,covered});
   foot.load[foot.side]*=.57;
  }
 }
}
