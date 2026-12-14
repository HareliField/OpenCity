/* Exterior sightlines from the two surveyed lots. Keep these shells out of
 * the city registries, ground queries, traffic and resident streaming. All
 * positions in world metres. The survey itself retains its original cut. */
globalThis.VerveSightlines=(()=>{
 const stone=0xc9bfaf,iron=0x35383a,slate=0x635f59;
 const fabric=[0x214741,0x78463f,0x273544,0x504032,0x6a3540];
 const tones=[0xd2af99,0xe6d8bf,0xc0c4be,0xb3907e,0xdad5cd,0xa4b5bd];
 const white=[1,1,1];
 const linear=hex=>new THREE.Color(hex).convertSRGBToLinear().toArray();

 // One indexed buffer per finish, including the existing city window
 // shader's metric bay coordinates. No per-window meshes or new atlases.
 function batch(parent,name,material,cast=false){
  const xyz=[],uv=[],index=[],colors=[],fac=[],fac2=[];
  function face(points,color=white,coords=null,bay=null){
   const start=xyz.length/3;
   for(let i=0;i<points.length;i++){
    xyz.push(...points[i]);
    if(coords)uv.push(...coords[i]);
    if(material.vertexColors)colors.push(...color);
    if(bay){fac.push(...bay[0]);fac2.push(...bay[1]);}
    if(i>1)index.push(start,start+i-1,start+i);
   }
  }
  function top(x0,x1,y,z0,z1,scale=1,color){
   const p=[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]];
   face(p,color,scale?p.map(([x,,z])=>[x/scale,-z/scale]):null);
  }
  function finish(){
   const g=new THREE.BufferGeometry();
   for(const [key,arr,size] of [['position',xyz,3],['color',colors,3],['uv',uv,2],['fac',fac,4],['fac2',fac2,2]]){
    if(arr.length)g.setAttribute(key,new THREE.Float32BufferAttribute(arr,size));
   }
   g.setIndex(index);g.computeVertexNormals();
   const mesh=new THREE.Mesh(g,material);
   mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=cast;
   parent.add(mesh);
  }
  return {face,top,finish};
 }
 function install(district){
  if(!globalThis.VerveReview||!globalThis.VerveSite||district?.key!=='verve'||district.count!==2)return null;
  const group=new THREE.Group();group.name='Verve • beyond the crossings';
  const low=QUALITY.level===0,B=district.bounds,curb=STREET_DESIGN.curb;
  const asphalt=batch(group,'Street margins',MAT.asphalt),walk=batch(group,'Walks',MAT.sidewalk);
  const grass=batch(group,'Lawns',MAT.grass),paint=batch(group,'Beyond the stop bars',PAVING.paint);
  const front=batch(group,'Facing blocks',MAT.fac.brick_tan,true);
  const distant=batch(group,'Roofline',MAT.fac.panels);
  const metal=batch(group,'Street fittings',new THREE.MeshStandardMaterial({roughness:.77,vertexColors:true}),true);
  const sheen=batch(group,'Enamel and glazing',new THREE.MeshStandardMaterial({roughness:.27,metalness:.38,vertexColors:true}));
  const trees=[];
  let seed=79541;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=list=>list[Math.floor(random()*list.length)];
  function box(hex,x0,x1,y0,y1,z0,z1,finish=metal){
   const c=linear(hex),a=[x0,y0,z0],b=[x1,y0,z0],d=[x0,y0,z1],e=[x1,y0,z1];
   const A=[x0,y1,z0],C=[x1,y1,z0],D=[x0,y1,z1],E=[x1,y1,z1];
   for(const p of [[a,A,C,b],[b,C,E,e],[e,E,D,d],[d,D,A,a],[A,D,E,C],[a,b,e,d]])finish.face(p,c);
  }
  // Tapered branches, arched lamp arms, conductors and the civic basin.
  function rod(hex,a,b,r,R=r,n=5){
   const axis=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize();
   const u=new THREE.Vector3(0,0,1);
   if(Math.abs(axis.z)>.9)u.set(1,0,0);
   u.cross(axis).normalize();
   const v=new THREE.Vector3().crossVectors(axis,u),c=linear(hex),lo=[],hi=[];
   for(let i=0;i<n;i++){
    const t=i*2*Math.PI/n,d=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t)).toArray();
    lo.push(d.map((x,j)=>a[j]+x*r));hi.push(d.map((x,j)=>b[j]+x*R));
   }
   for(let i=0;i<n;i++){const k=(i+1)%n;metal.face([lo[i],lo[k],hi[k],hi[i]],c);}
   if(R>.12)metal.face(hi,c);
  }
  function tree(x,z,size){
   const angle=random()*Math.PI*2;
   trees.push([x,z,size,angle]);
   const bark=pick([0x655144,0x796256,0x665944]);
   const base=[x,curb,z],fork=[x+.18*size,curb+2.35*size,z];
   rod(bark,base,fork,size*.22,size*.14,7);
   for(let i=0;i<3;i++){
    const t=angle+2.095*i;
    rod(bark,fork,[x+Math.sin(t)*size,curb+(4.4+i*.19)*size,z+Math.cos(t)*size],size*.13,size*.046);
   }
  }
  function canopies(){
   // Share one local crown across the street and park. Use the same
   // wind, snow and cutout shadow shader as the city's starter canopy.
   const cards=[],count=low?21:34;
   for(let i=0;i<count;i++){
    const t=2.4*i,f=i/count,r=1.56*Math.sqrt(1-(1.82*f-.87)**2);
    const g=new THREE.PlaneGeometry(2.2+.26*Math.sin(i),1.97+.17*Math.cos(i));
    g.rotateX(f-.47);g.rotateY(t);g.translate(Math.sin(t)*r,3.74+f*2.67,Math.cos(t)*r);
    cards.push(g);
   }
   const map=TLD.load('tex/avenue-foliage.webp');map.encoding=THREE.sRGBEncoding;map.anisotropy=2;
   const mat=new THREE.MeshStandardMaterial({map,roughness:.89,side:THREE.DoubleSide,alphaTest:.44});
   const crowns=new THREE.InstancedMesh(mergeGeos(cards),mat,trees.length);
   trees.forEach(([x,z,s,t],i)=>{
    const m=new THREE.Matrix4().makeRotationY(t);
    m.scale(new THREE.Vector3(s,s*(.96+.07*Math.sin(t)),s)).setPosition(x,curb,z);
    crowns.setMatrixAt(i,m);crowns.setColorAt(i,new THREE.Color(.84+.14*Math.sin(t),.92,.76+.18*Math.cos(t)));
   });
   bindFallbackCanopy(crowns,mat,false);
   crowns.name='Street canopy';crowns.castShadow=true;crowns.receiveShadow=true;
   group.add(crowns);
  }
  // Closed coping follows the tangent points of the round curb. The
  // game's crossings and curb extensions already project past the cut.
  function pavement(x,z,close){
   const L=CELL/2-HALF,r=STREET_DESIGN.radius,points=[],steps=close?6:1;
   for(let j=0;j<4;j++){
    const start=j*Math.PI/2,sx=j===1||j===2?-1:1,sz=j<2?1:-1;
    for(let k=0;k<=steps;k++){
     const t=start+k*Math.PI/(2*steps);
     points.push([x+sx*(L-r)+r*Math.cos(t),curb,z+sz*(L-r)+r*Math.sin(t)]);
    }
   }
   const p=points.reverse();
   walk.face(p,white,p.map(([x,,z])=>[x/3.2,-z/3.2]));
   for(let k=0;k<p.length;k++){
    const a=p[k],b=p[(k+1)%p.length];
    metal.face([a,[a[0],-.009,a[2]],[b[0],-.009,b[2]],b],linear(0xaaa49a));
   }
  }
  // Outer skin uses the game's brick, stone, plaster and glass bay
  // families. Return walls face the connecting streets and the camera
  // can see roof coping, shelf angles and projecting lintels in profile.
  function shell(x0,x1,z0,z1,h,style,base=curb,shops=false){
   const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
   const near=x1>=B.x0-50&&x0<=B.x1+50&&z1>=B.z0-50&&z0<=B.z1+50;
   const layer=near?front:distant,tint=linear(pick(tones)),id=random();
   const sill=shops?4.1:base,floors=Math.max(1,Math.round((h-sill)/(style===2?3.8:3.36)));
   const fh=(h-sill)/floors;
   for(const [ax,az,dx,dz,length] of [[x0,z1,1,0,w],[x1,z1,0,-1,d],[x1,z0,-1,0,w],[x0,z0,0,1,d]]){
    const point=(u,y,v=0)=>[ax+u*dx-v*dz,y,az+u*dz+v*dx];
    const n=Math.max(1,Math.round(length/(style===2?2.06:2.88))),bay=length/n;
    layer.face([point(0,base),point(length,base),point(length,h),point(0,h)],tint,
     [[0,base],[length,base],[length,h],[0,h]],[[id,style,fh,bay],[h,sill]]);
    if(!near||(256-ax)*(-dz)+(352-az)*dx<=0)continue;
    function ledge(hex,a,b,y0,y1,depth){
     const [u,,v]=point(a,y0),[U,,V]=point(b,y1,depth);
     box(hex,Math.min(u,U),Math.max(u,U),y0,y1,Math.min(v,V),Math.max(v,V));
    }
    if(shops){
     const cloth=pick(fabric);
     ledge(cloth,.07,length-.07,3.18,4.02,.17);
     ledge(stone,.02,length-.02,4.03,4.19,.29);
     const bays=Math.ceil(length/5.6);
     for(let k=0;k<bays;k++){
      const a=k*5.6,b=Math.min(length,(k+1)*5.6);
      ledge(slate,a,Math.min(a+.27,b),.16,3.16,.21);
      if(b-a<3||random()>.55)continue;
      const p=[point(a+.36,3.2,.14),point(a+.36,2.77,1.22),point(b-.27,2.77,1.22),point(b-.27,3.2,.14)];
      metal.face(p,linear(cloth));metal.face([...p].reverse(),linear(0x383631));
      ledge(cloth,a+.36,b-.27,2.58,2.77,1.22);
     }
    }
    if(style===1)for(let k=0;k<Math.min(floors,low?2:5);k++)for(let j=0;j<n;j++){
     const y=sill+(k+.15)*fh;
     ledge(stone,(j+.23)*bay,(j+.77)*bay,y-.1,y,.19);
     if(!low&&random()<.09)ledge(0x888780,(j+.4)*bay,(j+.65)*bay,y,y+.34,.38);
    }
    if(style===2)for(let k=1;k<floors;k++)ledge(0x757874,0,length,sill+k*fh-.14,sill+k*fh,.14);
   }
   metal.top(x0,x1,h,z0,z1,0,linear(slate));
   if(!near&&h<12)return;
   box(style===2?0x788181:stone,x0-.11,x1+.11,h,h+.34,z0-.11,z1+.11);
   if(style===4&&h<=6.4)return;
   box(0x787674,x-w*.14,x+w*.06,h+.34,h+1.65,z-d*.17,z+d*.04);
   if(near||h>24)box(0x5d6060,x+w*.23,x+w*.34,h+.34,h+1.28,z+d*.08,z+d*.23);
   if(h>62&&id<.56)rod(slate,[x,h+1.65,z],[x,h+9,z],.13,.052);
  }
  function square(x,z){
   grass.top(x-20,x+20,.17,z-20,z+20,4);
   for(const s of [-1,1]){
    const p=[[x-20,.19,z-20*s],[x-18,.19,z-20*s],[x+20,.19,z+18*s],[x+20,.19,z+20*s],
     [x+18,.19,z+20*s],[x-20,.19,z-18*s]];
    if(s===1)p.reverse();
    metal.face(p,linear(stone));
    for(const k of [-1,1]){
     tree(x+16*s,z+7*k,1.35);tree(x+7*s,z+16*k,1.56);
     tree(x+11*s,z+4*k,1.16);
     box(slate,x+9*s-.34,x+9*s+.34,.18,.62,z+2*k-1,z+2*k+1);
    }
   }
   rod(stone,[x,.17,z],[x,.22,z],8.5,8.5,28);
   rod(0x9e9586,[x,.22,z],[x,.8,z],4.6,4.3,28);
   rod(0x475860,[x,.8,z],[x,.83,z],3.95,3.95,28);
   rod(stone,[x,.83,z],[x,2.5,z],.68,.5,10);
   rod(stone,[x,2.5,z],[x,2.92,z],.48,1.5,16);
  }
  function houses(x,z){
   grass.top(x-20,x+20,.16,z-20,z+20,4);
   for(const s of [-1,1])for(let j=-1;j<=1;j++){
    const X=x+j*40/3,Z=z+s*10.5,h=random()<.5?3.4:6.4,L=X-5.85,R=X+5.85;
    shell(X-5.46,X+5.46,Z-4.5,Z+4.5,h,4);
    const roof=linear(pick([0x864c3b,0x65534b,0x56504a]));
    const a=[L,h+.34,Z-5],b=[L,h+2.7,Z],c=[L,h+.34,Z+5];
    const A=[R,a[1],a[2]],D=[R,b[1],b[2]],C=[R,c[1],c[2]];
    for(const p of [[a,b,D,A],[b,c,C,D],[a,c,b],[A,D,C]])metal.face(p,roof);
    box(0x8d6453,X+3,X+3.6,h+.34,h+2.91,Z-.8,Z);
    box(iron,X-.57,X+.57,.16,2.4,Z+4.5*s-.07,Z+4.5*s+.07);
    metal.top(X-.8,X+.8,.172,Math.min(Z+4.5*s,z+20*s),Math.max(Z+4.5*s,z+20*s),0,linear(stone));
   }
  }
  function parcel(i,j){
   const x=(i+.5)*CELL,z=(j+.5)*CELL,kind=districtOf(i,j),key=i+','+j;
   const close=i>=2&&i<=5&&j>=4&&j<=6;
   pavement(x,z,close);
   // Surveyed footprints from streets.js, city-works.js and world.js.
   if(key==='4,4'){square(x,z);return;}
   if(key==='4,6'){
    for(const [a,b,h] of [[-19.8,-6.14,12.42],[-6.14,2.62,11.05],[2.62,11.22,11.05],[11.22,19.82,11.05]]){
     shell(x-b,x-a,396,413.5,h,1,curb,true);
    }
    shell(268.18,307.8,421.9,435.75,10.28,1);return;
   }
   if(key==='3,6'||key==='5,6'){
    shell(x-9,x+9,396,410,5.4,1,curb,true);
    if(i===5){
     shell(332,342,396,411,8.6,3);
     shell(362,372,396,411,9.2,3);
     shell(332,372,412,436,11.4,3);return;
    }
    shell(204,214,396,411,17.9,0,curb,true);
    shell(234,244,396,411,21.5,1,curb,true);
    shell(204,221.5,412,436,31.5,1,curb,true);
    shell(223,244,412,436,24.8,0,curb,true);return;
   }
   if(key==='5,4'||key==='5,5'){
    const market=j===5,r=market?CITY_WORKS.market:CITY_WORKS.station;
    shell(r.x0,r.x1,r.z0,r.z1,market?CITY_WORKS.levels[3]:4.42,market?1:3,curb,market);return;
   }
   if(key==='4,3'){
    shell(269,307,210,237,16,0);
    shell(273,303,204,209.87,92,2);
    for(let n=0;n<7;n++)box(stone,269+n*.1,307-n*.1,curb+n*.235,curb+(n+1)*.235,236.98,245.25-n*.56);
    for(let n=272;n<306;n+=4)rod(stone,[n,1.79,239],[n,12.6,239],.58,.47,8);
    box(stone,269,307,12.6,14.1,236.9,240);return;
   }
   if(key==='3,4'){
    // Downtown podiums and inset office towers, north-west of Studio.
    for(const [a,b,c,d,h,style] of [[204,222,268,285,102.6,2],[223,244,268,285,76,0],
     [204,222,286,308,60.8,2],[223,244,286,308,49.4,0]]){
     shell(a,b,c,d,7.7,0,curb,true);
     shell(a+1,b-1,c+1,d-1,h,style,8.04);
    }
    return;
   }
   if(SPECIAL[key]?.kind==='park'||SPECIAL[key]?.kind==='plaza'||SPECIAL[key]?.kind==='court'){
    if(SPECIAL[key].kind==='park')grass.top(x-20,x+20,.17,z-20,z+20,4);
    for(const a of [-1,1])for(const b of [-1,1])tree(x+a*16,z+b*12,1.2);
    return;
   }
   if(kind==='suburb'&&i>=1&&j>=3&&j<=6){houses(x,z);return;}
   // Further out, reduce lots to a pair of massing envelopes. Heights
   // follow the two commercial cores and fall toward the freight sheds.
   const core=kind==='downtown',shed=kind==='docks';
   const count=close||core||!low?2:1;
   for(let k=0;k<count;k++){
    const a=x-20+k*21,b=count===1?x+20:a+18+random(),c=z-20+random(),d=z+20-random()*4;
    const h=core?38+3.8*Math.floor(random()*17):shed?8+random()*6:
     kind==='suburb'?5+3*random():4.1+3.4*Math.floor(3+random()*(kind==='midtown'?9:4));
    shell(a,b,c,d,h,core?pick([0,2,2]):shed?3:pick([0,1,4]),curb,close&&!shed);
    if(core&&h>75)shell(a+3,b-3,c+6,d-6,h+11.4,2,h+.34);
   }
  }
  // The active world already owns each approach's crosswalk, stop line
  // and pole. Only continue its paint after the crossing. Further nodes
  // use the same spacing and lane hierarchy without adding controllers.
  function road(ns,line,block){
   const axis=ns?'ns':'ew',section=streetSection(axis,line,block),D=STREET_DESIGN;
   const center=line*CELL,origin=block*CELL;
   const cross=D.crossing,half=D.crossWidth/2,start=cross+half+.08,end=CELL-start;
   const rect=(a,b,l,r,c=LINE_WHITE)=>{
    if(ns)paint.top(center+l,center+r,.004,origin+a,origin+b,1,c);
    else paint.top(origin+a,origin+b,.004,center+l,center+r,1,c);
   };
   for(const s of [-1,1]){
    if(section.rank)rect(start,end,.1275*s-.0525,.1275*s+.0525,LINE_YELLOW);
    if(section.outer){
     for(let t=start+2;t+3<=end;t+=9)rect(t,t+3,s*3.57-.055,s*3.57+.055);
     rect(start,end,s*7.25-.055,s*7.25+.055);
    }
    if(section.parking)for(const t of [21.5,28.5,35.5,42.5]){
     const u=s*(section.parking-1.12);
     rect(t-.46,t+.46,u-.055,u+.055);
     rect(t-.06,t+.06,u+.39*s-.39,u+.39*s+.39);
    }
    const n=block+(s===1?1:0),i=ns?line:n,j=ns?n:line;
    if(district.node(i,j))continue;
    const t=s===1?CELL-cross:cross,control=junctionControl(i,j);
    if(section.rank||control==='signal'){
     for(let k=-4;k<=4;k++)rect(t-half,t+half,k*1.524-.25,k*1.524+.25);
    }else for(const side of [-1,1])rect(t+side*half-.07,t+side*half+.07,-HALF,HALF);
   }
  }
  // A few immutable, unoccupied parking silhouettes. Set well back from
  // the boundary, on the right shoulder, facing the direction of travel.
  function parked(x,z,dir,coat){
   const rings=[[-2.19,.76,.67],[-1.91,.91,.87],[-1.43,.91,.92],[-.69,.77,1.46],
    [.63,.76,1.48],[1.43,.91,.89],[1.99,.89,.77],[2.21,.72,.61]];
   const at=(u,y,t)=>[x+dir*u,y,z+dir*t],painted=linear(coat),glass=linear(0x30414a);
   for(let i=1;i<rings.length;i++){
    const [a,w,h]=rings[i-1],[b,W,H]=rings[i];
    const A=at(-w,h,a),B=at(w,h,a),C=at(-W,H,b),D=at(W,H,b);
    sheen.face([A,C,D,B],i===3||i===5?glass:painted);
    for(const s of [-1,1]){
     const side=[at(s*.83,.23,a),at(s*.83,.23,b),at(s*W,H,b),at(s*w,h,a)];
     if(s===1)side.reverse();
     sheen.face(side,painted);
     if(i===4)for(const [p,q] of [[a+.05,-.08],[.01,b-.06]]){
      const pane=[at(s*.82,.91,p),at(s*.82,.91,q),at(s*.79,1.4,q),at(s*.79,1.4,p)];
      sheen.face(s===1?pane.reverse():pane,glass);
     }
    }
   }
   for(const s of [-1,1]){
    const [t,w,h]=rings[s===1?7:0],end=[at(-.83,.23,t),at(.83,.23,t),at(w,h,t),at(-w,h,t)];
    sheen.face(s===1?end:end.reverse(),painted);
    for(const k of [-1,1]){
     const Z=z+t*dir,X=x+.57*k;
     box(s===1?0xc9c7ad:0xb52e25,X-.15,X+.15,.44,.59,Z-.024,Z+.024,sheen);
     rod(0x1c1d20,[x+s*.68,.325,z+k*1.41],[x+s*.936,.325,z+k*1.41],.334,.334,10);
     rod(0x878881,[x+s*.936,.325,z+k*1.41],[x+s*.948,.325,z+k*1.41],.199,.199,9);
    }
   }
  }
  function lamppost(x,z,dx,dz){
   const at=(a,y)=>[x+dx*a,y,z+dz*a];
   rod(iron,at(0,curb),at(0,.77),.18,.12,7);
   rod(iron,at(0,.77),at(0,6.75),.105,.065,7);
   rod(iron,at(0,6.75),at(.42,7.02),.069);
   rod(iron,at(.42,7.02),at(1.64,7.02),.062);
   rod(iron,at(1.64,7.02),at(1.64,6.78),.08,.29,8);
   rod(0xe4d3ac,at(1.64,6.69),at(1.64,6.78),.15,.26,8);
  }
  function route(x,start){
   const sections=low?5:9;
   for(let i=0;i<=5;i++){
    const z=start+32*i;
    rod(0x5b493b,[x,curb,z],[x,8.42,z],.18,.109,7);
    box(0x554d44,x-1.05,x+1.05,7.94,8.08,z-.09,z+.09);
    for(const d of [-.85,.85]){
     rod(iron,[x+d,8.08,z],[x+d,8.32,z],.086);
     if(!i)continue;
     const p=t=>[x+d,8.32-(d>0?2.56:2.29)*t*(1-t),z-32+32*t];
     for(let k=0;k<sections;k++)rod(iron,p(k/sections),p((k+1)/sections),.022,.022,3);
    }
   }
  }
  // Four strips abut worksGroundMesh exactly. A single large ground
  // plane would cap the open trench and show through the section camera.
  const {x0,x1,z0,z1}=B;
  asphalt.top(-192,832,-.009,-320,z0,7);
  asphalt.top(-192,832,-.009,z1,960,7);
  asphalt.top(-192,x0,-.009,z0,z1,7);
  asphalt.top(x1,832,-.009,z0,z1,7);
  for(let i=0;i<9;i++)for(let j=0;j<11;j++){
   seed=4242+i*7381+j*7793+i*j*127;
   if(!district.block(i,j))parcel(i,j);
  }
  seed=79541;
  for(const ns of [true,false])for(const line of ns?[3,4,5]:[5,6]){
   for(let b=0;b<(ns?11:9);b++){
    if(district.road(ns?'ns':'ew',line,b))continue;
    road(ns,line,b);
    const c=line*CELL,a=b*CELL;
    if(Math.abs(a+32-(ns?352:256))>185)continue;
    for(const s of [-1,1]){
     const across=c+s*(HALF+1.04),along=a+32+11*s;
     if(ns)lamppost(across,along,-s,0);
     else lamppost(along,across,0,-s);
     if((ns?line===4:line===5)||random()<.48){
      const t=a+32-6*s;
      if(ns)tree(across,t,1+random()*.23);
      else tree(t,across,1+random()*.22);
     }
    }
   }
  }
  route(246.6,403);route(265.4,141);
  const lane=ROAD_SECTIONS.collector.parking;
  for(const [z,dir,coat] of [[288,1,0xa4a8a8],[295,-1,0x49595d],[228,1,0x784943],
    [416,-1,0xb7ac95],[423,1,0x294152],[480,-1,0x763836],[487,1,0x959ca2],[544,1,0x334a4a]]){
   parked(256-dir*lane,z,dir,coat);
  }
  // Break the grid beyond its vanishing points. The west ridge, north
  // pass, distant Midtown and the industrial south remain inland here.
  for(let i=0;i<2;i++)for(let k=0;k<22;k++){
   const offset=34*k-21+i*17+random()*2,width=22+random()*9;
   const x=-65-64*i,z=-56-79*i;
   shell(x,x+32,offset,offset+width,10+random()*23,1,0);
   shell(offset,offset+width,z,z+31,13+random()*56,pick([0,1,2]),0);
   shell(617+64*i,652+64*i,offset,offset+width,27+random()*62,pick([0,2]),0);
   shell(offset,offset+width,762+64*i,797+64*i,10+random()*21,3,0);
  }
  for(const layer of [asphalt,walk,grass,paint,front,distant,metal,sheen])layer.finish();
  canopies();
  scene.add(group);
  return group;
 }
 return {install};
})();
