/* 105 Verve · measured in metres from the shop centre, +Z to the pavement.
 * Survey/donuts-front and Targets/night-shift-{front,room}. The reverse
 * photograph swaps the handing. Use the street elevation, hinge on right.
 * Divisions, joinery sections and wear are design estimates. */
globalThis.NightFront=(()=>{
 const T=THREE,F=.174,H=Math.PI/2,sides=[-1,1],white=0xffffff;
 const red=0x682c27,oxide=0x542423,shadow=0x311919,bronze=0x493b31,gold=0xe3af62;
 const door={w:1.29,h:2.6,base:.180,v:.035,d:.058};
 const blank=[1960,416,40,40],grain=[18,192,710,285],stone=[771,193,523,280],
  worn=[1352,194,516,287],sign=[8,8,2032,144];
 const {batch,random,cube,plane,grid}=ShopGeometry.create({width:2048,height:512,blank,stone});
 const lamps=[-1.82,0,1.82];
 // Pane edges are also the setting-out lines for the jambs and mullions.
 const panes=[[0,1.38,2.86,3.25]];
 for(const s of sides)for(let i=0;i<3;i++){
  const x=s*(1.298+i*1.132);
  panes.push([x,1.076,.494,2.788],[x,1.076,2.86,3.25]);
 }

 function atlas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=2048;c.height=512;
  const g=c.getContext?.('2d');if(!g)return null;
  const rand=random(105);
  function rect(col,...args){g.fillStyle=col;g.fillRect(...args);}
  rect('#fff',0,0,2048,512);
  rect('#5b211f',0,0,2048,160);
  for(let j=0;j<1250;j++){
   const face=j<710,x=rand()*(face?2048:720);
   rect(j%3?'#441a131a':'#e6bc8a18',x,face?rand()*159:187+rand()*299,1+rand()**3*171,.4+rand());
  }
  // Old pin lines with squared returns. Thin warm high edge on the leaf.
  for(const y of [19,140])rect('#dfae67',35,y,1978,1.5);
  for(const x of [35,2012]){
   rect('#e2b674',x,19,1.5,122);
   for(const y of [21,130])rect('#d9a557',x===35?37:2003,y,8,8);
  }
  function letter(str,x,y,font,max){
   g.font=font;g.textAlign='center';g.textBaseline='middle';
   for(const [col,dx,dy] of [['#32110d',2,4],['#bd7e45',0,1],['#ffe2a0',0,-1]]){
    g.fillStyle=col;g.fillText(str,x+dx,y+dy,max);
   }
  }
  letter('Night Shift Donuts',1012,80,'italic 116px Georgia, serif',1036);
  letter('BAKERY & COFFEE',1778,85,'bold 29px Georgia, serif',340);
  for(let j=0;j<3800;j++){
   rect(j%3?'#5d3c292b':'#76503814',750+rand()*557,180+rand()*319,.5+rand()*2,.3+rand()*2);
   const toe=rand()**3;
   rect(j%5?'#4a241514':'#2c171340',1334+rand()*537,481-toe*288,.6+rand()*3,.5+rand()*2);
   if(j<1250)rect(j%2?'#ffc58f2b':'#28130826',rand()*2048,rand()*156,.5+rand()**4*14,.4+rand()*1.4);
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=8;
  return map;
 }
 function finishes(room){
  const map=atlas();
  function finish(name,roughness,metalness,opts={},inside=false){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...opts});
   m.name=name;
   return inside&&room?roomLightMaterial(m,room):m;
  }
  const face=finish('Gold leaf on carved oxblood fascia',.33,.16,{map,emissiveMap:map,emissive:0xffcc8a});
  // Use the three lamp positions on this board. No extra scene light or
  // permanent highlight on the sign when the circuit loses power.
  if(map){
   face.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     vec2 board=vec2((vUv.x-.5)*8.29,(.984375-vUv.y)*2.02);
     float dx=min(abs(board.x),abs(abs(board.x)-1.82));
     totalEmissiveRadiance*=.08+exp(-1.7*dx*dx-2.1*board.y*board.y);`);
   };
   face.customProgramCacheKey=()=>'night-shift-fascia';
  }
  const glass=room?shopGlazing(false,null,true):finish('Laminated entry glass',.11,.33,
   {transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide});
  glass.name='Laminated entry glass';
  return {face,glass,
   wood:finish('Walnut and painted joinery',.41,.04,{map,bumpMap:map,bumpScale:.0005},true),
   enamel:finish('Salt-glazed ceramic and dark granite',.36,.06,{map,bumpMap:map,bumpScale:.0007},true),
   metal:finish('Brass, bronze and zinc',.31,.63,{map},true),
   bulb:finish('Warm opal lamps',.27,0,{emissive:0xffab51})};
 }
 function piers(a,solids){
  // Ribbed faces lap over a continuous mortar bed. Shorter return at the
  // party wall lets the interior tiles finish against the pier, not inside it.
  const flutes=grid(36,1,(u,v,i)=>[u-.5,v-.5,i%4===0?0:i%4===2?.012:.008]);
  for(const s of sides){
   const x=s*4.405;
   a.box(0xad947a,x,2.065,.08,.49,3.83,.16);
   a.box(0xb39c82,s*4.319,2.065,-.115,.318,3.83,.23);
   for(let i=0;i<16;i++){
    const h=3.83/16,y=.15+(i+.5)*h;
    const col=i===0?0xb8a07e:[0xf3dfc3,0xead1af,0xefd7b8,0xe6ceae][i%4];
    a.add(cube,'enamel',col,x,y,.17,.488,h-.005,.020,stone);
    a.add(flutes,'enamel',col,x,y,.18,.488,h-.005,1,stone);
    a.add(cube,'enamel',col,s*4.15,y,-.025,.020,h-.005,.41,stone);
   }
   solids.push([x-.245,x+.245,-.192,0,.15,3.98],
    [s*4.309-.169,s*4.309+.169,0,.23,.15,3.98]);
   // Exposed inward cheek of the pier, including the ribbed face edge.
   solids.push([s*4.15-.01,s*4.15+.01,-.18,0,.15,3.98]);
  }
  a.box(0xd2b997,0,4.04,.013,9.3,.12,.486);
  a.box(0xbda489,0,3.994,.261,9.3,.028,.010);
  solids.push([-4.65,4.65,-.266,.23,3.98,4.10]);
  // Zinc leader and projecting iron saddles on the laundry side.
  const x=-4.345;
  a.line(0xb2afaa,[x,.15,.324],[x,4.1,.324],.043);
  for(const y of [.31,1.86,3.846]){
   a.metal(bronze,x,y,.231,.047,.032,.102);
   a.line(bronze,[x,y-.019,.324],[x,y+.019,.324],.051);
   a.line(0xd5ccc2,[x,y+.019,.324],[x,y+.027,.324],.052);
  }
  solids.push([x-.052,x+.052,-.376,-.272,.15,4.10]);
 }

 function windows(a,solids,city){
  for(const s of sides){
   const x=2.45*s;
   a.box(0x4a3c36,x,.298,-.049,3.38,.296,.302);
   for(let i=0;i<4;i++){
    const p=s*(1.1825+i*.845);
    a.add(cube,'enamel',i%2?0x403633:0x392f2b,p,.298,.117,.841,.291,.03,worn);
    a.box(0x713d27,p,.31,-.185,.84,.269,.03,grain);
   }
   a.box(red,x,.47,-.026,3.38,.048,.348,grain);
   a.metal(bronze,x,.483,.151,3.38,.01,.006);
   solids.push([x-1.69,x+1.69,-.154,.20,.15,.494]);
   for(const [p,w,lo] of [[.725,.070,F],[1.864,.056,.494],[2.996,.056,.494],[4.12,.04,.494]]){
    const y=(3.25+lo)/2,h=3.25-lo;
    a.box(oxide,s*p,y,-.035,w,h,.134,grain);
    a.box(red,s*p,y,.037,w-.012,h,.010,grain);
    a.box(0x743922,s*p,y,-.107,w-.009,h,.010,grain);
    solids.push([p*s-w/2,p*s+w/2,-.042,.112,lo,3.25]);
   }
   // Exterior weather stops cover the heel gap without occupying the swing.
   a.box(shadow,s*.6605,1.484,.008,.059,2.608,.024,grain);
   solids.push([s*.6605-.0295,s*.6605+.0295,-.02,.004,.18,2.788]);
  }
  a.metal(gold,0,.176,-.015,1.38,.004,.302);
  for(const z of [-.145,-.135,.106,.116])a.metal(bronze,0,.1785,z,1.36,.001,.003);
  // Glazing owns the horizontal rail in the city, including its distant mesh.
  if(!city)for(const [x,w,l,h] of panes){
   if(l===2.86)a.box(red,x,2.824,-.035,w,.072,.132,grain);
   a.add(plane,'glass',white,x,(l+h)/2,-.035,w,h-l);
  }
  for(const [x,w,l,h] of panes)for(const s of sides){
   // Rebates hold the pane from both sides. They stay when a lite breaks.
   const z=-.035+s*.016;
   for(const t of sides){
    a.box(red,x+t*(w/2-.007),(h+l)/2,z,.014,h-l,.020,grain);
    a.box(red,x,l+(h-l)*(t+1)/2-t*.007,z,w-.028,.014,.020,grain);
   }
  }
 }

 function signboard(a,solids){
  a.box(oxide,0,3.615,-.037,8.28,.73,.386,grain);
  a.add(plane,'face',white,0,3.615,.158,8.22,.568,1,sign);
  for(const s of sides){
   for(const [offset,h,d,col] of [[.309,.05,.055,red],[.348,.028,.079,shadow],[.289,.009,.062,0x894236]])
    a.box(col,0,3.615+s*offset,.156+d/2,8.28,h,d,grain);
   a.box(red,s*4.125,3.615,.183,.03,.568,.054,grain);
  }
  solids.push([-4.14,4.14,-.235,.23,3.25,3.98]);
  for(const x of lamps){
   const arm=new T.CatmullRomCurve3([[.286,4.018],[.368,4.03],[.451,4.08],[.558,4.06],[.58,3.983]]
    .map(([z,y])=>new T.Vector3(0,y,z)));
   a.line(bronze,[x,4.018,.255],[x,4.018,.29],.038);
   a.add(new T.TubeGeometry(arm,14,.012,7,false),'metal',bronze,x,0,0);
   a.turn('metal',0x352e2b,x,3.972,.58,[[.143,-.127],[.146,-.12],[.141,-.113],[.127,-.069],
    [.092,-.036],[.043,-.019],[.037,-.012],[.037,.021],[.012,.021]],20);
   a.turn('bulb',0xffebc7,x,3.972,.58,[[0,-.145],[.022,-.14],[.035,-.122],[.036,-.103],
    [.072,-.092],[.139,-.125]],20);
   solids.push([x-.146,x+.146,-.726,-.434,3.827,3.993],
    [x-.018,x+.018,-.59,-.266,3.993,4.10]);
  }
 }
 function entry(a,leaf){
  const {w,h,d,base,v}=door;
  // Floor pivot and concealed header closer share the actual swing axis.
  const pivot=w/2;
  a.line(bronze,[pivot,.178,-v],[pivot,base,-v],.018);
  a.line(bronze,[pivot,base+h,-v],[pivot,2.788,-v],.017);
  a.metal(bronze,.532,2.821,-.106,.26,.053,.01);
  for(const x of [.416,.65])a.line(gold,[x,2.82,-.111],[x,2.82,-.114],.005);
  for(const s of sides){
   leaf.box(red,s*(pivot-.055),h/2,0,.11,h,d,grain);
   leaf.box(oxide,s*(pivot-.103),1.38,0,.018,2.24,.069,grain);
   // Paired U pulls, bent in one piece from rod, screwed to the lock stile.
   const x=-pivot+.061;
   const path=new T.CatmullRomCurve3([[.88,.04],[.88,.085],[.901,.115],[.94,.119],
    [1.295,.119],[1.331,.115],[1.352,.085],[1.352,.04]]
    .map(([y,z])=>new T.Vector3(x,y,s*z)));
   leaf.add(new T.TubeGeometry(path,22,.014,9,false),'metal',gold,0,0,0);
   for(const y of [.88,1.352]){
    leaf.line(gold,[x,y,s*.029],[x,y,s*.043],.032);
    for(const t of sides)leaf.line(bronze,[x,y+t*.022,s*.043],[x,y+t*.022,s*.045],.003);
   }
   leaf.line(gold,[x,1.116,s*.029],[x,1.116,s*.037],.018);
   leaf.metal(shadow,x,1.116,s*.038,.004,.018,.002);
   leaf.add(cube,'metal',gold,0,.121,s*.031,1.241,.20,.004,worn);
   for(let i=0;i<7;i++)for(const y of [.038,.204]){
    const u=(i-3)*.201;
    leaf.line(bronze,[u,y,s*.033],[u,y,s*.035],.004);
   }
  }
  leaf.box(red,0,.13,0,w-.22,.26,d,grain);
  leaf.box(red,0,h-.05,0,w-.22,.10,d,grain);
  for(const y of [.26,h-.10])leaf.box(oxide,0,y,0,w-.224,.018,.069,grain);
  leaf.add(plane,'glass',white,0,1.38,0,w-.22,2.24);
  return leaf.finish();
 }

 function setPower(root,power,lampsOn=0){
  const d=root.userData;
  const dim=power?T.MathUtils.clamp(Number(lampsOn)||0,0,1):0;
  d.powered=!!power;
  d.bulb.emissiveIntensity=2.24*dim;d.face.emissiveIntensity=1.57*dim;
 }
 // Isolated preview only. Installed doors are driven by access.js.
 function setDoor(root,phase){
  const leaf=root.userData.leaf,a=-.54*Math.PI*T.MathUtils.clamp(phase,0,1);
  leaf.rotation.y=a;
  leaf.position.set(door.w/2*(1-Math.cos(a)),door.base,-door.v+door.w/2*Math.sin(a));
 }
 function build(room=null){
  const root=new T.Group(),solids=[],m=finishes(room);
  root.name='Night Shift Donuts · opening to Verve Street';
  const a=batch(root,m,'Terracotta piers, sill, jambs and fixed lights',1);
  const b=batch(root,m,'Carved fascia and three bronze goosenecks',1);
  const leaf=entry(a,batch(root,m,'Right pivot, glazed leaf, kick plates and paired brass pulls',1));
  piers(a,solids);windows(a,solids,!!room);signboard(b,solids);
  a.finish();b.finish();
  Object.assign(root.userData,{solids,leaf,bulb:m.bulb,face:m.face});
  setPower(root,true);setDoor(root,0);
  return root;
 }
 function installGlazing(block,M,center){
  const glass=Glazing.surface(shopGlazing(false,null,true));
  glass.customProgramCacheKey=()=>'night-shift-fixed-glass';
  const holder={...lrect(M,center-4.14,center+4.14,-.031,.101),y0:.494,h:3.25,
   block,glazing:true,parts:[],modified:new Map(),sashes:[]};
  block.bld.push(holder);(block.lightsGlazing||=[]).push(holder);
  const side=Math.abs(M.elements[8])>.5?(M.elements[8]>0?'E':'W'):(M.elements[10]>0?'S':'N');
  for(const [x,w,l,h] of panes){
   const u=center+x;
   const p=partBox(lrect(M,u-w/2,u+w/2,.029,.041),l,h,'glass',glass);
   p.paneKey='night-shift-'+holder.parts.length;p.side=side;holder.parts.push(p);
   const g=new T.PlaneGeometry(w,h-l).translate(u,(l+h)/2,-.035).applyMatrix4(M);
   if(!holder.glassProxy)g.aperture=holder.glassProxy={};
   collectBuildingProxy(block,architecturalGlass(true),g);
  }
  // The glazing streamer updates both proxy buffers on breakage.
  const rail=new T.MeshStandardMaterial({color:new T.Color(red).convertSRGBToLinear(),roughness:.39});
  for(const [x,w,l] of panes)if(l===2.86){
   const u=center+x;
   holder.parts.push(partBox(lrect(M,u-w/2,u+w/2,-.031,.101),2.788,2.86,'frame',rail));
   const g=new T.BoxGeometry(w,.072,.132).translate(u,2.824,-.035).applyMatrix4(M);
   if(!holder.frameProxy)g.aperture=holder.frameProxy={};
   collectBuildingProxy(block,rail,g);
  }
 }
 function place(block,M,u0,u1,room){
  const center=(u0+u1)/2,root=build(room),d=root.userData;
  root.position.copy(lpt(M,center,0));root.rotation.y=Math.atan2(M.elements[8],M.elements[10]);
  const {v,base,w,h}=door,entry=registerDoor(M,center,v,base,w,h,'glass',false,true);
  entry.model=d.leaf;entry.thickness=door.d;
  scene.add(root,entry.model);syncDoorMesh(entry);root.updateMatrixWorld(true);
  installGlazing(block,M,center);
  for(const [l,r,f,b,lo,hi] of d.solids)addRoomCollider(block,M,center+l,center+r,f,b,hi,lo);
  globalThis.CityView?.screen(entry.model,new T.Box3().setFromObject(entry.model).expandByScalar(w),1);
  for(const node of root.children)globalThis.CityView?.screen(node,new T.Box3().setFromObject(node),node.userData.range);
  return root;
 }
 return {build,place,setDoor,setPower,door,panes};
})();
