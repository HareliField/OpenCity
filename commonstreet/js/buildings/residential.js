/* Detached homes. Local u is right when looking at the front door, v runs
 * into the house. Plans and finishes use address hashes, never the city RNG. */
globalThis.Residential=(()=>{
 const pi=Math.PI,sides=[-1,1];
 function parcels(B,R){
  const lots=[],count=Math.max(1,Math.floor((R.x1-R.x0)/13)),pitch=(R.x1-R.x0)/count;
  for(const side of ['N','S'])for(let k=0;k<count;k++){
   const address=(B.i*31+B.j*19+(side==='S'?13:0))*3+k,style=(address+Math.floor(address/7))%7;
   const mid=R.x0+pitch*(k+.5)+.11*(address%3-1);
   const w=Math.min(pitch-1.73,11.24+.14*(address%4)),d=10.52+.153*(address%5);
   const setback=Math.min(4.15+.57*((address*5)%6),(R.z1-R.z0)/2-d-.21);
   const z0=side==='N'?R.z0+setback:R.z1-setback-d;
   lots.push({x0:mid-w/2,x1:mid+w/2,z0,z1:z0+d,side,style,address,setback,rear:(R.z1-R.z0)/2-d-setback,
    veranda:B.i===2&&B.j===4&&side==='S'||style===0||style===4});
  }
  return lots;
 }
 function bays(L){
  return (side,l,r,ceiling)=>{
   const front=side===L.side,end=side==='W'||side==='E',v=(L.style+(l<0?1:0))%4;
   // Leave the return of each bedroom partition on masonry.
   const w=front?[2.18,2.94,3.48,2.57][v]:end?2.04:2.4+.18*v;
   const mid=end?(l<0?l+1.61:r-1.61):(l+r)/2+(l<0?-1:1)*.09;
   return {from:mid-w/2,to:mid+w/2,top:ceiling-(front?.59+.115*v:.79)};
  };
 }
 function roof(L,h,wall){
  const {style}=L,x=(L.x0+L.x1)/2,z=(L.z0+L.z1)/2;
  const front=style===0||style===3||style===5;
  const a=((front?L.x1-L.x0:L.z1-L.z0)/2)+.41,b=((front?L.z1-L.z0:L.x1-L.x0)/2)+.41;
  const rise=[2.43,1.37,1.83,2.91,1.63,2.06,1.05][style],hip=[0,3.52,0,0,4.69,2.35,0][style];
  const M=new THREE.Matrix4().makeRotationY(front?0:pi/2).setPosition(x,h,z);
  const tile=style===3||style===6||style===0?MAT.roof:MAT.roofClay;
  // Texture follows each sloping plane in metres, including the hip ends.
  function face(mat,verts,uv){
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv.flat().map(t=>t/2.2),2));
   g.setIndex(verts.length===3?[0,1,2]:[0,1,2,0,2,3]);g.computeVertexNormals();
   addGeo(mat,g.applyMatrix4(M),true);
  }
  for(const s of sides){
   const r=b-hip,len=Math.hypot(rise,a);
   face(tile,[[s*a,0,-s*b],[0,rise,-s*r],[0,rise,s*r],[s*a,0,s*b]],[[0,0],[hip,len],[b+r,len],[2*b,0]]);
   face(hip?tile:wall,[[-s*a,0,s*b],[s*a,0,s*b],[0,rise,s*r]],[[0,0],[a*2,0],[a,Math.hypot(rise,hip)]]);
   plainBox(MAT.trim,s*a-.052,s*a+.052,-.14,.013,-b,b,{M});
   plainBox(MAT.trim,-a,a,-.14,.013,s*b-.05,s*b+.05,{M});
   if(!hip)for(const t of sides){
    const rake=new THREE.BoxGeometry(len+.14,.122,.133);
    rake.rotateZ(-t*Math.atan2(rise,a));rake.translate(t*a/2,rise/2,s*b);
    addGeo(MAT.trim,rake.applyMatrix4(M),true);
   }
   if(front&&!hip){
    // Slatted attic vent.
    plainBox(MAT.darkMetal,-.35,.35,.62,1.13,s*b-.035,s*b+.035,{M});
    for(let i=0;i<5;i++)plainBox(MAT.trim,-.38,.38,.62+i*.117,.66+i*.117,s*b-.073,s*b+.073,{M});
   }
  }
  plainBox(tile,-.083,.083,rise-.06,rise+.063,hip-b-.06,b-hip+.06,{M,uvm:1});
  plainBox(MAT.trim,-a,a,-.113,.004,-b,b,{M,uvm:2});
 }
 function porch(L){
  const {style,veranda,setback}=L,{matrix:M,width}=lotFace(L,L.side),edge=width/2;
  const m=INTERIORS.materials,paint=[m.book[2],m.darkWood,MAT.trim,m.book[3],MAT.whiteMetal,m.book[0],MAT.darkMetal][style];
  const box=(mat,a,b,y,h,v,w)=>plainBox(mat,a,b,y,h,v,w,{M,uvm:1.8});
  const solid=(a,b,y,h,v,w)=>STATIC.push({...lrect(M,a,b,-w,-v),y0:y,h});
  const half=veranda?Math.min(edge-.57,style===4?4.8:3.36):[1.29,1.63,1.41,1.2][style%4];
  const depth=veranda?Math.min(2.55,setback-.74):1.12+.17*(style%3),deck=veranda?.31:.232;
  const fascia=veranda?2.67:2.55;
  box(veranda?MAT.planks:MAT.stone,-half,half,.158,deck,0,depth);
  STREET.steps.push({...lrect(M,-half,half,-depth,0),y:deck});
  if(veranda){
   box(MAT.stone,-1,1,.161,.23,depth,depth+.31);
   STREET.steps.push({...lrect(M,-1,1,-depth-.31,-depth),y:.23});
  }
  const canopy=new THREE.BoxGeometry(half*2+.42,.137,depth+.27);
  canopy.rotateX(.119);canopy.translate(0,fascia+.08+.061*depth,depth/2+.07);
  addGeo(style%2?MAT.roofClay:MAT.roof,canopy.applyMatrix4(M),true);
  weatherCeilings.push({...lrect(M,-half,half,-depth,0),h:fascia});
  box(paint,-half-.15,half+.15,fascia-.13,fascia,depth-.12,depth+.107);
  for(const s of sides){
   const u=s*(half-.175);
   box(paint,u-.082,u+.082,deck,fascia-.08,depth-.28,depth-.104);
   box(MAT.trim,u-.135,u+.135,fascia-.28,fascia-.10,depth-.325,depth-.075);
   box(style===3||veranda?m.brick:MAT.stone,u-.16,u+.16,deck,.89,depth-.355,depth-.03);
   box(MAT.trim,u-.185,u+.185,.89,.954,depth-.382,depth-.017);
   solid(u-.16,u+.16,deck,fascia,depth-.355,depth-.03);
   if(veranda){
    const a=Math.min(u,s*1.13),b=Math.max(u,s*1.13);
    for(const y of [.45,1.01])box(paint,a,b,y,y+.073,depth-.22,depth-.136);
    for(let i=a+.08;i<b;i+=.23)box(MAT.trim,i-.028,i+.028,.52,1.016,depth-.204,depth-.149);
    solid(a,b,deck,1.083,depth-.22,depth-.136);
   }
   box(paint,s*.69-.052,s*.69+.052,.157,2.41,.03,.115);
   box(MAT.trim,s*(edge-.109)-.087,s*(edge-.109)+.087,.16,3.02,.024,.101);
  }
  box(paint,-.794,.794,2.349,2.458,.032,.127);
  box(m.rubber,-.444,.444,deck,deck+.019,.113,.65);
  if(veranda){
   const at=lpt(M,1.96,-1.17),pot=lpt(M,-2.11,-.91);
   globalThis.CityObjects?.place({kind:'stool',x:at.x,y:deck,z:at.z,yaw:SIDEANG[L.side]});
   globalThis.CityObjects?.place({kind:'pot-plant',x:pot.x,y:deck,z:pot.z,yaw:1.4});
  }
  const distance=setback-.32;
  topQuad(MAT.sidewalk,-.715,.715,.175,-setback,-depth,1.34,M,false);
  for(const s of sides){
   const row=s*(edge-.74);
   if(L.style!==6&&L.style!==2){
    for(let u=2.32;u<edge-1;u+=2.32){
     const p=lpt(M,u*s,-distance);
     PROPSPOTS.push({type:'fence',x:p.x,z:p.z,ry:SIDEANG[L.side]});
    }
   }
   const away=veranda?depth+.85:.78;
   topQuad(STREET.materials.mulch,Math.min(row,s*2.54)-.33,Math.max(row,s*2.54)+.33,.177,-away-.45,-away+.45,1.63,M,false);
   for(let i=0;i<3;i++){
    const p=lpt(M,s*(edge-.81-1.03*i),-away),scale=.48+.17*((L.address+i+s)%4);
    registerStreetFitting('garden-laurel',p.x,.178,p.z,[1.08,scale,.87],i*.97,{reach:61});
   }
  }
 }
 const papers=new Map();
 const drapes=[];
 function curtain(F,from,to,top,n){
  const hem=.998,rail=top+.126;
  plainBox(INTERIORS.materials.darkWood,from-.163,to+.163,rail,rail+.035,-.268,-.233,{M:F,shadow:false});
  const mat=drapes[n]??=new THREE.MeshStandardMaterial({color:lin([0xf6eada,0x9ea7a4,0xdaae87][n]),
   side:THREE.DoubleSide,roughness:.94,vertexColors:true});
  for(const side of sides){
   const g=new THREE.PlaneGeometry(1,1,12,4),{position,uv}=g.attributes,colors=[];
   for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i),wave=7*pi*u+.3*Math.sin(v*4);
    const w=.32+.13*(1-v)-.115*Math.sin(pi*v);
    const edge=side<0?from-.124:to+.124;
    position.setXYZ(i,edge-side*u*w,hem+v*(rail-hem)+.014*Math.sin(wave)*(1-v),-.261+.037*Math.sin(wave));
    const tint=.73+.205*Math.cos(wave);colors.push(tint,tint,tint);
   }
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
   addGeo(mat,g.applyMatrix4(F),false);
  }
 }
 function fabric(n,print=false){
  const key=n+(print?8:0);
  if(papers.has(key))return papers.get(key);
  const [c,p]=cvs(384,256);
  const [ground,light,dark]=[['#933f29','#daa05c','#43312d'],['#435968','#acc5ba','#1f3539'],
   ['#809176','#d7c6a9','#3b4c42'],['#ae8064','#ecd4b0','#683c36']][n];
  p.fillStyle=ground;p.fillRect(0,0,384,256);
  if(print){
   p.fillStyle='#ede2c9';p.fillRect(0,0,384,256);
   p.fillStyle=light;p.fillRect(24,22,336,212);
   p.fillStyle='#ffe5b3';p.beginPath();p.arc(106+54*n,92,38,0,pi*2);p.fill();
   for(let i=0;i<4;i++){
    p.fillStyle=[ground,dark,light,dark][i];p.beginPath();p.moveTo(24,234);
    for(let x=24;x<=360;x+=4)p.lineTo(x,126+i*22+14*Math.cos(x*.021+i+n)+6*Math.sin(.049*x+i));
    p.lineTo(360,234);p.fill();
   }
  }else{
   for(let k=0;k<7;k++){
    p.fillStyle=k%2?light:dark;
    const a=2+k*4,b=k===3?4:2;
    p.fillRect(a,a,384-a*2,b);p.fillRect(a,256-a-b,384-a*2,b);
    for(const x of [a,384-a-b])p.fillRect(x,a,b,256-a*2);
   }
   for(let x=64;x<384;x+=64)for(let y=64;y<256;y+=64)for(let j=0;j<5;j++){
    const a=30-j*5;p.fillStyle=[light,dark,ground][(j+n)%3];
    p.beginPath();p.moveTo(x-a,y);p.lineTo(x,y+a);p.lineTo(x+a,y);p.lineTo(x,y-a);p.fill();
   }
  }
  for(let y=0;y<256;y+=2){p.fillStyle='rgba(21,17,16,.13)';p.fillRect(0,y,384,1);}
  const mat=new THREE.MeshStandardMaterial({map:ctex(c),roughness:print?.61:.98});
  papers.set(key,mat);return mat;
 }
 function fit(house,L,wall){
  const {matrix:M,width,depth:d}=lotFace(L,L.side),e=width/2,angle=SIDEANG[L.side];
  const level=house.levels[0],ceiling=level.h,floor=.156,m=INTERIORS.materials;
  const {style,address}=L,s=address%2?1:-1,partition=d-3.07,bay=bays(L);
  roof(L,house.h,wall);
  if(house.core)perimeterBand(MAT.trim,L,ceiling-.148,ceiling+.027,.09,.075);
  // Match the exact limits used by the sliding sash builder.
  for(const side of ['S','N','W','E']){
   const {matrix:F,width:w}=lotFace(L,side),front=side===L.side,stop=front?.615:0;
   for(const [l,r] of [[-w/2,-stop],[stop,w/2]]){
    const {from,to,top}=bay(side,l,r,ceiling);
    plainBox(MAT.trim,from-.115,to+.115,.876,.958,.02,.24,{M:F});
    if(side==='S'||side==='N')curtain(F,from,to,top,address%3);
    if(!front)continue;
    plainBox(MAT.trim,from-.11,to+.11,top,top+.119,.018,.184,{M:F});
    for(const u of [from-.047,to+.047]){
     plainBox(MAT.trim,u-.047,u+.047,.958,top,.022,.156,{M:F});
     if(style===1||style===3||style===5){
      const a=u+(u<from?-.214:.214);
      plainBox(m.book[style%4],a-.15,a+.15,.978,top-.035,.033,.102,{M:F});
      for(const y of [1.11,top-.246])plainBox(m.darkWood,a-.161,a+.161,y,y+.075,.102,.114,{M:F});
     }
    }
   }
  }
  level.residential=true;level.fittings=[];level.rooms=[];level.fittedSolids=[];
  const solid=(a,b,v,w,y,h,mat,role='wall')=>{
   const r=lrect(M,Math.min(a,b),Math.max(a,b),v,w);
   level.fittedSolids.push(partBox(r,y,h,role,mat));
  };
  function fixture(id,u,v,rotation,dims,height,offset=0){
   const {x,z}=lpt(M,u,v),yaw=angle+rotation,y=floor+offset;
   const turned=Math.abs(Math.sin(yaw))>.5,w=dims[turned?2:0]/2,t=dims[turned?0:2]/2;
   const f={id,x,y,z,yaw,dims,solidHeight:height,x0:x-w,x1:x+w,z0:z-t,z1:z+t};
   const library=RoomFurniture.items[id]?RoomFurniture:id==='bookcase'?RetailFixtures:null;
   if(library)f.assembly=StreetFurniture.furnish(library,id,x,y,z,yaw,{dimensions:dims,variant:address%3});
   level.fittings.push(f);return f;
  }
  function object(kind,u,y,v,rot=0){
   const {x,z}=lpt(M,u,v);
   globalThis.CityObjects?.place({kind,x,y,z,yaw:angle+rot});
  }
  function pendant(u,v,tone){
   const f=fixture('enamel-pendant',u,v,0,[.37,.29,.37],0,ceiling-.436-floor);
   f.light={x:f.x,y:ceiling-.49,z:f.z,colour:tone,intensity:2.04,reach:7.6,floorY:floor};
  }
  // Keep both door leaves inside their private rooms. No part of a swing
  // intrudes on the switchback landing or central circulation aisle.
  const plaster=constructionFinish(m.plaster);
  for(const sign of sides){
   const u=sign*3.67,v=partition;
   for(const [a,b] of [[0,3.055],[4.285,e-.158]]){
    solid(sign*a,sign*b,v-.062,v+.062,.15,ceiling-.14,plaster);
    solid(sign*a,sign*b,v-.076,v+.076,.15,.276,m.darkWood,'trim');
   }
   solid(u-.615,u+.615,v-.062,v+.062,2.31,ceiling-.14,plaster);
   for(const x of [u-.602,u+.602])solid(x-.033,x+.033,v-.089,v+.089,.15,2.31,m.darkWood,'frame');
   solid(u-.636,u+.636,v-.088,v+.088,2.291,2.367,m.darkWood,'frame');
   registerDoor(M,u,v,.15,1.112,2.123,'wood',false,sign>0);
   pendant(sign*3.02,1.84,sign===s?0xffdfaf:0xfff4dc);
   pendant(sign*2.46,d-1.68,sign===s?0xffd7ac:0xffebc2);
  }
  solid(-.068,.068,partition+.062,d-.157,.15,ceiling-.14,plaster);
  // Keep the lintels and exposed joists below the structural soffit.
  if(style%3!==2)for(const v of [.51,3.43,partition-.18]){
   solid(-e+.16,e-.16,v-.079,v+.079,ceiling-.284,ceiling-.14,m.darkWood,'trim');
  }
  // Bedroom and linen storage.
  const bed=s*(1.65+.15*(address%3));
  fixture('apartment-bed',bed,d-1.31,0,[1.46,.844,1.98],.53);
  const stand=fixture('bedside-lamp',bed-s*1.114,d-.59,0,[.54,.98,.38],.59);
  stand.light={x:stand.x,y:1.035,z:stand.z,colour:0xffc089,intensity:1.25,reach:4.6,floorY:floor};
  fixture('bookcase',s*1.17,partition-.309,0,[1.71,1.89,.4],1.89);
  // Low chest with a keyed rail, clear of both rear sashes.
  const cx=s*(e-.472);
  solid(cx-.234,cx+.234,d-2.011,d-.741,floor,.879,m.wood,'furniture');
  solid(cx-.259,cx+.259,d-2.039,d-.712,.879,.919,m.darkWood,'furniture');
  for(const y of [.254,.462,.67]){
   solid(cx-s*.232,cx-s*.258,d-1.989,d-.764,y,y+.193,m.desk,'trim');
   for(const v of [d-1.729,d-1.018])solid(cx-s*.258,cx-s*.292,v-.047,v+.047,y+.092,y+.116,m.steel,'trim');
  }
  object(['alarm-clock','picture','cactus'][style%3],cx,.919,d-1.814,-s*pi/2);
  object(['book','phone','tissue-box'][address%3],cx,.919,d-1.391,-s*pi/2+.118);
  object(['candle','vase','mug','camera'][style%4],cx,.919,d-.956,-s*pi/2);
  object(address%2?'suitcase':'basket',s*(e-.832),floor,d-2.47);
  // Tiled washroom, with a separate supply and operating point per fixture.
  topQuad(m.tile,Math.min(-s*(e-.16),-s*.066),Math.max(-s*(e-.16),-s*.066),floor+.004,-d+.16,-partition-.062,1.1,M,false);
  const shower=fixture('shower-tray',-s*.658,d-.69,0,[.85,2,.75],.073,.004);
  shower.walkDeck=true;
  const wc=fixture('ceramic-cistern',-s*2.17,d-.626,0,[.446,.798,.60],.47,.004);
  const handle=appliancePoint(wc,0,.54);
  wc.cistern={x:wc.x,z:wc.z,y:wc.y,riserZone:0,opX:handle.x,opZ:handle.z,volume:6,emptying:false,refilling:false,discharge:0,total:0};
  const basin=fixture('flat-washstand',-s*.423,d-2.156,s*pi/2,[.50,1.68,.38],.88,.004);
  function supply(f,u,v,reach,extra){
   const tap=appliancePoint(f,u,v),hand=appliancePoint(f,u,reach);
   f.tap={...tap,y:f.y,reachX:hand.x,reachZ:hand.z,riserZone:0,time:0,...extra};
  }
  supply(shower,0,-.124,.15,{shower:true,flow:.14,start:'RUN SHOWER',stop:'TURN SHOWER OFF'});
  supply(basin,0,-.028,.50,{waterHeight:.881,flow:.105,start:'RUN BASIN TAP',stop:'TURN BASIN TAP OFF'});
  object('basket',-s*(e-.731),floor+.004,d-.675);
  const shelf=-s*1.91;
  solid(shelf-.628,shelf+.628,partition+.063,partition+.396,1.14,1.19,m.wood,'furniture');
  object('towel',shelf-.34,1.19,partition+.23,pi);
  object('soap',shelf+.042,1.19,partition+.256,.4);
  object('shampoo',shelf+.367,1.19,partition+.184,pi);
  // The kitchen faces the lounge. The refrigerator opens into a free lane.
  const turn=s*pi/2;
  const g=fixture('apartment-galley',-s*(e-.547),1.71,turn,[1.60,1.285,.62],.94);
  supply(g,-.379,.075,.57);
  const fridge=fixture('flat-refrigerator',-s*(e-.552),3.038,turn,[.60,1.65,.64],1.65);
  const hinge=appliancePoint(fridge,-.29,.255),reach=appliancePoint(fridge,.26,1.17);
  fridge.leaf={...hinge,ox:fridge.x,oz:fridge.z,opX:reach.x,opZ:reach.z,yaw:fridge.yaw,
   base:floor+.061,w:.596,h:1.59,thickness:.059,opensOut:true,phase:0,target:0,owner:level};
  // Solid oak trestle. Every loose place setting rests on the horizontal
  // slab at .896, including at the corners of the rectangular top.
  const tx=-s*2.36;
  solid(tx-.62,tx+.62,1.56,2.42,.849,.896,m.wood,'furniture');
  solid(tx-.574,tx+.574,1.609,2.371,.782,.849,m.darkWood,'trim');
  solid(tx-.449,tx+.449,1.959,2.021,.351,.42,m.darkWood,'furniture');
  for(const side of sides){
   const leg=tx+side*.483;
   solid(leg-.056,leg+.056,1.928,2.052,.209,.849,m.darkWood,'furniture');
   solid(leg-.063,leg+.063,1.676,2.304,floor,.221,m.wood,'furniture');
  }
  for(const v of [1.19,2.81])fixture('seat',-s*2.36,v,v<2?pi:0,[.48,.85,.48],.48);
  const breakfast=[
   ['plate','coffee','banana'],['book','mug','headphones'],['bowl','milk','apple'],
   ['laptop','mug','phone'],['teapot','cup','cup'],['newspaper','juice','donut'],['bowl','orange','pear']
  ][style];
  object(breakfast[0],tx,.896,1.94,.09);
  object(breakfast[1],tx-.383,.896,2.126,-.15);
  object(breakfast[2],tx+.399,.896,1.917,.16);
  // Keep the window approach and the front door clear even when mirrored.
  const across=style%2===0;
  const sofaX=s*(across?3.04:e-.821),sofaV=across?1.039:1.991;
  fixture('sofa',sofaX,sofaV,across?pi:-s*pi/2,[2.17,.88,.88],.88);
  fixture('coffee-table',across?sofaX:sofaX-s*1.32,across?2.34:sofaV,across?pi:-s*pi/2,[1.10,.54,.56],.43);
  const rugX=across?sofaX:sofaX-s*.928;
  const rug=new THREE.PlaneGeometry(2.72,2.568);
  rug.rotateX(-pi/2);rug.translate(rugX,.161,-1.974);
  addGeo(fabric(address%4),rug.applyMatrix4(M),false);
  // In single-storey homes the space normally occupied by the stair
  // becomes either a home office or a second seating area.
  if(!house.core){
   if(style%3){
    const u=s*(style%2?1.18:.12);
    const desk=fixture('workstation',u,5.99,0,[1.34,1.28,.71],.76);
    fixture('seat',u,5.12,pi,[.48,.85,.48],.48);
    const lamp=appliancePoint(desk,.435,-.096);
    desk.light={...lamp,y:1.31,colour:0xffdab0,intensity:1.05,reach:4.17,floorY:floor};
    object(['briefcase','camera-bag','backpack'][address%3],u-s*1.09,floor,5.973,.138);
   }else{
    fixture('sofa',s*1.28,5.73,-s*pi/2,[1.94,.88,.88],.88);
    fixture('coffee-table',s*.029,5.73,-s*pi/2,[1.10,.54,.56],.43);
    object('lamp',s*1.41,floor,4.395,.54);
   }
  }
  // A small counter, drawers and a framed coastal print on the hall wall.
  const a=-s*1.49;
  solid(a-1.06,a+1.06,partition-.624,partition-.113,floor,.975,m.darkWood,'furniture');
  solid(a-1.077,a+1.077,partition-.65,partition-.087,.975,1.026,m.wood,'furniture');
  for(const du of [-.777,-.259,.259,.777]){
   solid(a+du-.247,a+du+.247,partition-.65,partition-.624,.237,.953,m.cream,'trim');
   solid(a+du-.068,a+du+.068,partition-.681,partition-.65,.837,.865,m.steel,'trim');
  }
  solid(a-.802,a+.802,partition-.132,partition-.064,1.38,2.466,m.darkWood,'trim');
  const print=new THREE.PlaneGeometry(1.539,1.024);
  print.translate(a,1.92,.134-partition);
  addGeo(fabric((address+1)%4,true),print.applyMatrix4(M),false);
  object(['radio','teapot','vase','speaker'][address%4],a-.72,1.026,partition-.391,.18);
  object(['book','newspaper','tablet'][address%3],a,1.026,partition-.415,-.13);
  object(['mug','candle','bottle'][style%3],a+.65,1.026,partition-.33,.13);
  object('pot-plant',s*(e-.733),floor,4.37);
  object(['guitar','backpack','teddy','basket'][style%4],s*(e-.703),floor,6.25);
  if(L.setback>3.89)object(['parcel','watering-can','flower-pot'][style%3],-1.56,.16,-(L.veranda?L.setback-.94:2.27));
  if(L.rear>2.2){
   topQuad(STREET.materials.wornSlab,-1.846,1.846,.174,-d-2,-d,1.29,M,false);
   object(['cooler','toolbox','watering-can','basket'][style%4],1.21,.174,d+1.22,pi+.09);
   object('pot-plant',-1.49,.174,d+.52,pi);
   object(['stool','bucket','crate'][address%3],-.954,.174,d+1.455,pi-.12);
  }
 }
 return {fit,porch,bays,parcels};
})();
