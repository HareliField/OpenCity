/* Tide & Stem, the glasshouse opposite St. Mary. All frames and
 * interactions use city metres. The public frontage faces north (-Z).
 * Reference for the grouped pots, climbing vines and mixed timber:
 * https://www.withinlondon.com/post/petersham-nurseries-richmond
 * No photographic textures. The botanical templates below are original. */
if(globalThis.CompactCity)globalThis.TideFlorist=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,E=pi/2,F=.15;
 const green=0x214b41,iron=0x203a36,cream=0xf9edcf,clay=0xbf6945,gold=0xc7964f,
  honey=0xc3874c,pale=0xe8bd85,rose=0xaf5654,steel=0xb1b6b1,night=0x1b2626;
 const blank=[994,989,10,10],timber=[5,4,501,124],welcome=[518,4,499,123],brand=[4,138,1016,164],
  tagline=[8,316,1008,75],shade=[519,723,482,212],tile=[6,721,492,269],till=[8,571,281,121],
  garden=[303,571,465,121],guide=[779,571,234,121],ticket=i=>[8+253*i,413,242,136];
 const {batch,grid,cube,plane,random,up,rod}=ShopGeometry.create({blank,stone:timber});
 const collections=['Sunflowers','Dahlias','White daisies','Tulips'];
 const pickup={x:355.26,z:154.16,y:1.034};
 const places=()=>[
  ['flowers','Tide & Stem',352,141.26,0],
  ['posy','Boxed posies',pickup.x,153.565,0],
  ['shades','Glasshouse blinds',354.26,146.55,pi],
  ['garden','Nursery garden',352,166.4,0],
  ['potting','Potting bench',339.86,174.61,pi]
 ].map(([id,name,x,z,yaw])=>({id:'town-'+id,name,kind:'site',x,z,yaw}));
 let site;
 const blade=[8,8,484,998],petal=[520,12,488,478],disk=[529,534,378,380];
 function epidermis(){
  const [c,g]=cvs(512,512),rand=random(138);
  const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  fill('#fff',0,0,512,512);
  const stroke=(color,width,a,b,c,d,e,f)=>{
   g.strokeStyle=color;g.lineWidth=width;
   g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(c,d,e,f);g.stroke();
  };
  // The midrib, waxy highlights and jointed secondary veins follow the
  // bent leaf surface. Texture coordinates run from petiole to tip.
  for(let i=0;i<250;i++){
   const v=i/249;
   fill('rgba(20,46,6,'+(.08+.26*v*v)+')',0,i*2.04,250,2.1);
   const t=.07+.062*Math.sin(i*.071)+.043*rand();
   fill('rgba(45,76,38,'+t+')',i,0,1,512);
  }
  for(const side of [-1,1]){
   for(let j=0;j<24;j++){
    const y=49+19*j+rand()*10;
    stroke('#0d250a43',2.8,125,y,161*side+125,y-94,125+side*123,y-146);
    stroke('#e8ffb77c',1.6,125,y-1,161*side+125,y-95,125+side*123,y-147);
    for(let k=0;k<3;k++)stroke('#bdd9894c',.9,125+side*(19+20*k),y-10-13*k,
     125+side*(52+20*k),y-56-12*k,125+side*(60+18*k),y-66-13*k);
   }
  }
  for(let k=0;k<40;k++){
   const x=260+rand()*242;
   stroke('#b4573660',rand()*2.4+1,x,0,x*.75+95,103,380+(x-380)*.22,249);
  }
  for(let j=0;j<115;j++)fill('rgba(104,34,13,'+(.0023*j)+')',257,130+j,250,1);
  for(let j=0;j<1150;j++)fill(j%2?'#301910a8':'#ffe9909c',260+rand()*200,260+rand()*193,rand()*5,rand()*5);
  for(let j=0;j<2800;j++)fill(j%2?'#fafee959':'#2b4c0b59',rand()*244,rand()*512,rand()*2.4,rand()*2.1);
  for(let j=0;j<12;j++)fill(j<6?'#e6f59c':'#849258',122+j*.43,0,.83,511);
  return ctex(c);
 }
 function masonry(b,x,y,z,w,h,depth,tint){
  // World-scale fired-clay and mortar maps are shared with city interiors.
  // Lay a different run on the long and short faces to keep true courses.
  const geo=cube.clone(),{normal,uv}=geo.attributes;
  for(let i=0;i<uv.count;i++){
   const width=normal.getX(i)?depth:w;
   uv.setXY(i,uv.getX(i)*width*.57+x*.173+z*.324,uv.getY(i)*(normal.getY(i)?depth:h)*1.14);
  }
  b.add(geo,'masonry',tint,x,y,z,w,h,depth,[0,0,1024,1024]);
 }
 function finishes(){
  const [card,g]=cvs(1024,1024),rand=random(226);
  function fill(c,...p){g.fillStyle=c;g.fillRect(...p);}
  function label(area,bg,ink,text,size,font='Georgia, serif'){
   const [x,y,w,h]=area;
   fill(bg,x-2,y-2,w+4,h+4);
   g.textBaseline='middle';g.textAlign='center';g.font=size+'px '+font;
   g.fillStyle=ink;g.fillText(text,x+w/2,y+h*.525,w*.91);
  }
  fill('#ffffff',0,0,1024,1024);
  for(let i=0;i<900;i++)fill(i%3?'#85532123':'#af63352b',rand()*460,128*rand(),48*rand(),rand()+.35);
  label(welcome,'#163f37','#f7e1b1','Welcome',85);
  label(brand,'#143d35','#fbe7b7','Tide & Stem',151);
  label(tagline,'#143d35','#f4dbac','F L O W E R S     •     P L A N T S     •     N U R S E R Y',34,'Arial');
  for(let i=0;i<4;i++){
   const [x,y,w]=ticket(i);
   label([x,y,w,56],'#fff0cf','#19382e',collections[i],32);
   label([x,y+58,w,79],'#fff0cf','#794134','POSY   $6',34,'Arial');
  }
  label(till,'#173738','#fce7a4','PAY   $6',48,'Arial');
  label(garden,'#315547','#fff1c1','Nursery garden',53);
  label(guide,'#a14e43','#fff2d5','SHADE',46,'Arial');
  fill('#b2a694',0,712,506,290);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)
   fill(['#f0e7d8','#ebdfca','#ede4d4'][Math.floor(rand()*3)],3+i*100,719+j*91,98,89);
  for(let i=0;i<14;i++)fill(i%2?'#f5e4c3':'#b95340',514+i*35.5,710,36,238);
  for(let i=0;i<2900;i++)fill('#49290e15',rand()*1008,715+rand()*224,.75,1.4);
  const map=ctex(card),brickwork=INTERIORS.materials.brick.clone();
  brickwork.name="Glasshouse brick and lime mortar";brickwork.vertexColors=true;
  const make=(name,roughness,metalness=0,o={})=>new T.MeshStandardMaterial({
   name,roughness,metalness,vertexColors:true,...o});
  return {
   masonry:brickwork,
   wood:make('Painted wood, terracotta and print',.74,0,{map}),
   metal:make('Enamelled frame',.37,.48),
   glass:make('Horticultural glass',.165,.12,{side:T.DoubleSide,transparent:true,opacity:.245,depthWrite:false}),
   leaves:make('Foliage and cut flowers',.63,0,{map:epidermis(),side:T.DoubleSide}),
   fabric:make('Woven cotton shade',.86,0,{map,side:T.DoubleSide}),
   glow:make('Opal pendants and reader',.4,0,{map,emissive:new T.Color(1,.72,.34),emissiveIntensity:.65})
  };
 }
 function solid(B,x,z,w,d,h,y0=F,more={}){
  B.bld.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,y0,...more});
 }
 function beam(b,c,a,end,w,d=w,mat='metal'){
  const p=new V(...a),v=new V(...end).sub(p),len=v.length();
  p.addScaledVector(v,.5);
  b.add(cube,mat,c,p.x,p.y,p.z,w,len,d,blank,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function sign(b,uv,x,y,z,w,h,angle=pi,mat='wood'){
  b.add(plane,mat,0xffffff,x,y,z,w,h,1,uv,[0,angle,0]);
 }
 function house(d,a,b){
  const {B}=d,span=7,rise=3.17,eave=3.66,ridge=eave+rise;
  // Both glass pitches are weather cover and inclined physical slabs.
  for(const s of [-1,1]){
   const q=new T.Quaternion().setFromAxisAngle(new V(0,0,1),-s*Math.atan2(rise,span));
   const p=new V(352+s*3.5,(eave+ridge)/2,154),normal=up.clone().applyQuaternion(q),w=Math.hypot(span,rise);
   a.add(plane,'glass',0xb1d3cd,p.x,p.y,p.z,w,17,1,blank,q.clone().multiply(
    new T.Quaternion().setFromAxisAngle(new V(1,0,0),-E)));
   solid(B,p.x,p.z,span,17,ridge+.05,eave-.05,{normal,walkIgnore:true,obb:{p,q,w,h:.052,d:17}});
   const x=352+s*span;
   masonry(a,x,.54,154,.31,.78,17,0xf9ddbe);
   a.box(cream,x,.95,154,.362,.095,17,blank);
   a.add(plane,'glass',0xaad4cb,x,2.305,154,17,2.61,1,blank,[0,E,0]);
   solid(B,x,154,.31,17,eave);
   for(let i=0;i<=5;i++){
    const xx=352+s*span*i/5;
    a.metal(green,xx,ridge-rise*i/5,154,.073,.087,17.24);
   }
   a.metal(green,x,2.788,154,.124,.089,17.11);
   a.metal(iron,x+s*.08,eave-.02,154,.244,.164,17.42);
   for(let j=0;j<=10;j++){
    const z=145.5+j*1.7;
    a.metal(green,x,2.27,z,.176,2.79,.112);
    beam(a,green,[x,eave,z],[352,ridge,z],.127,.102);
    if(j%2===0){
     beam(b,green,[x,2.76,z],[x-1.26*s,4.216,z],.065);
     b.line(gold,[x-1.26*s,eave-.17,z],[x-1.26*s,4.21,z],.022);
     b.box(cream,x,1.014,z,.243,.049,.205,blank);
    }
   }
   for(const z of [145.66,162.31]){
    b.line(iron,[x+s*.201,F,z],[x+s*.201,eave,z],.072);
    b.metal(iron,x+s*.15,F+.018,z,.356,.036,.325);
    solid(B,x+s*.201,z,.148,.148,eave);
   }
  }
  a.metal(iron,352,ridge+.022,154,.234,.184,17.45);
  for(let j=0;j<=5;j++){
   const z=145.5+3.4*j;
   a.metal(green,352,eave-.134,z,14.1,.155,.123);
   if(j&&j<5){
    b.line(gold,[352,eave-.04,z],[352,ridge-.04,z],.028);
    for(const side of [-1,1])beam(b,green,[352,eave,z],[352+side*3.5,ridge-rise/2,z],.073);
   }
  }
  for(const back of [false,true]){
   const z=back?162.5:145.5,s=back?1:-1,angle=back?0:pi;
   for(const side of [-1,1]){
    const x=352+side*4;
    masonry(a,x,.548,z,6,.796,.28,0xffead9);
    a.box(cream,x,.973,z,6,.075,.324,blank);
    a.add(plane,'glass',0xb7d6cc,x,2.304,z,6,2.61,1);
    solid(B,x,z,6,.28,eave);
    for(const y of [2.74,3.466])a.metal(green,x,y,z,6,.116,.16);
    for(let j=0;j<=5;j++){
     const xx=352+side*(1+j*1.2),h=ridge-rise*Math.abs(xx-352)/span;
     a.metal(iron,xx,(h+.922)/2,z,.092,h-.922,.153);
    }
    a.metal(iron,352+side*1.018,1.435,z,.135,2.57,.217);
    const pane=grid(1,1,(u,v)=>[352+side*span*u,eave+v*rise*(1-u),z]);
    a.add(pane,'glass',0xb6d9da,0,0,0);
   }
   a.metal(green,352,3.10,z,2.06,.89,.15);
   solid(B,352,z,2,.19,3.65,2.65);
   const M=new T.Matrix4().makeRotationY(angle);M.setPosition(352,0,z);
   registerDoor(M,0,0,F,1.874,2.5,'glass');
   // A glazed gable with a framed sign below the fanlight.
   const size=back?4.06:6.51,x=352;
   a.box(green,x,4.27,z+s*.094,size,1.59,.126,blank);
   sign(a,back?garden:brand,x,4.48,z+s*.159,size-.185,1.055,angle);
   sign(a,tagline,x,3.721,z+s*.159,size-.185,.359,angle);
   for(const edge of [-1,1]){
    a.metal(gold,x,4.27+.748*edge,z+s*.16,size-.075,.027,.027);
    a.metal(gold,x+(size/2-.056)*edge,4.27,z+s*.16,.027,1.49,.027);
    beam(b,cream,[352,5.12,z],[352+edge*2.1,5.872,z],.056,.06);
   }
   a.metal(green,352,5.902,z,.097,1.767,.128);
   b.metal(green,352,5.115,z,7.55,.132,.138);
   for(const dx of [-1.63,0,1.63]){
    b.line(green,[352+dx,5.065,z+s*.08],[352+dx,5.24,z+s*.43],.024);
    b.turn('metal',gold,352+dx,5.12,z+s*.43,[[.144,0],[.095,.077],[.033,.127],[0,.127]],12);
    b.add(rod,'glow',cream,352+dx,5.117,z+s*.43,.119,.018,.119);
   }
  }
 }
 // A handful of indexed botanical masters serve the whole nursery. Petals
 // have a cupped edge; each leaf folds along its own midrib.
 const stem=new T.CylinderGeometry(1,1,1,4,1,true);
 function botanical(i,m,far=false,cut=false){
  const root=new T.Group(),b=batch(root,m,'Nursery specimen',0),rand=random(38+41*i);
  const leaf=(p,angle,len,breadth,rise,fall,col)=>{
   const dx=Math.cos(angle),dz=Math.sin(angle);
   b.add(grid(far?1:2,far?2:5,(u,v)=>{
    const w=(2*u-1)*(.044+Math.sin(pi*v)**.73)*breadth;
    return [p.x+v*len*dx-w*dz,p.y+v*rise-v*v*fall+.384*Math.abs(w),p.z+v*len*dz+w*dx];
   }),'leaves',col,0,0,0,1,1,1,blade);
  };
  const greenTones=[0x639047,0x648244,0x84a150,0x749344,0x337247,0x90ac56];
  function stalk(start,end,r){
   const axis=end.clone().sub(start),mid=start.clone().lerp(end,.5);
   b.add(stem,'leaves',0x759447,mid.x,mid.y,mid.z,r,axis.length(),r,blank,
    new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  }
  if(i===4){
   // Three ranks of broad glossy leaves. A rising stem flares into a
   // cupped blade with different left and right shoulders and a curled tip.
   for(let j=0;j<(far?8:14);j++){
    const a=2.4*j+.2*rand(),dx=Math.cos(a),dz=Math.sin(a),age=j/(far?8:14);
    const rise=.45-.312*age+.145*rand(),span=.158+age*.264;
    const end=new V(.098*dx,.198-.109*age,.098*dz);
    stalk(new V(.42*end.x,0,.42*end.z),end,.006);
    const width=.061+.061*rand(),roll=rand()-.5,turn=.14*Math.sin(a*4);
    const shape=grid(far?2:4,far?3:9,(u,v)=>{
     const t=2*u-1,arch=Math.sin(v*pi)**.69;
     const breadth=t*width*(.055+arch*(1+.24*t*roll));
     const r=span*(v-.15*v**5),w=breadth+turn*v*v;
     const ripple=(.007*Math.sin(19*v+a)+.008*Math.sin(v*9.4))*t*t;
     return [dx*r-dz*w,rise*(1.36*v-.48*v**4)-age*age*.175*v**3+
      Math.abs(breadth)*.336+breadth*(roll+.52*v)+ripple,dz*r+dx*w];
    });
    b.add(shape,'leaves',greenTones[j%6],end.x,end.y,end.z,1,1,1,blade);
   }
  }else if(i===5){
   // Trailing vines cross the pot lip and arc down from continuous stems.
   for(let j=0;j<9;j++){
    const a=j*2*pi/9,drop=.24+rand()*.393,sway=.041*rand();
    const vine=t=>{
     const r=.179+.051*Math.sin(t*2.53),theta=a+sway*Math.sin(t*6);
     return new V(r*Math.cos(theta),.064-drop*t,r*Math.sin(theta));
    };
    const crown=vine(0);
    stalk(new V(crown.x*.6,-.012,crown.z*.6),crown,.004);
    const count=far?4:7;
    for(let k=0;k<count;k++){
     const p=vine(k/count),angle=a+(k%2?1:-1)*.96;
     stalk(p,vine((k+1)/count),.003);
     const shape=grid(far?2:4,far?3:5,(u,v)=>{
      const t=2*u-1,h=Math.sin(pi*v)**.63,w=(.056-.016*k/count)*t*h*(1.33-v);
      const r=.092*v-.027*t*t*h;
      return [Math.cos(angle)*r-w*Math.sin(angle),-.143*v**1.6+.032*h*Math.abs(t),Math.sin(angle)*r+w*Math.cos(angle)];
     });
     b.add(shape,'leaves',greenTones[(j+k)%6],...p.toArray(),1,1,1,blade);
    }
   }
  }else{
   const palette=[[0xffbe28,0xffd454,0xf49515],[0xe0546d,0xf27a86,0xe63b44],
     [0xfff9dd,0xfffefa,0xf7efce],[0xea739a,0xb53868,0xff9b89]][i];
   const stems=cut?4:i===0?6:i===1?7:i===2?11:9;
   for(let j=0;j<stems;j++){
    const a=2.4*j+.15*rand(),h=.46+.125*rand()-.069*j/stems,r=.178*Math.sqrt(j/stems);
    const p=new V(Math.cos(a)*r,h,Math.sin(a)*r);
    const start=new V(p.x*.24,0,p.z*.24);
    const q=new T.Quaternion().setFromUnitVectors(up,p.clone().sub(start).normalize());
    const v=p.clone().lerp(start,.5);
    b.add(stem,'leaves',greenTones[j%6],v.x,v.y,v.z,.0044,p.distanceTo(start),.0044,blank,q);
    for(const s of far?[1]:[-1,1])leaf(p.clone().lerp(start,s===1?.26:.54),a+s*1.23,.128,.03,.12,.139,greenTones[(j+1+s)%6]);
    // Heads face out as well as up. The front row naturally turns toward
    // the street. Two ranks of overlapping petals distinguish the dahlias.
    const n=new V(Math.cos(a),.52+rand()*.46,Math.sin(a)).normalize();
    if(i===3)n.lerp(up,.54).normalize();
    const basis=new T.Quaternion().setFromUnitVectors(up,n);
    const radius=[.093,.076,.055,.041][i]*(.86+.27*rand());
    const petals=[13,15,10,6][i],curl=[.09,.37,-.15,1.82][i];
    // Keep the same stem endpoints and seed sequence across the fade.
    // A lobed corolla replaces individual petals beyond the close aisle.
    if(far){
     const head=grid(i===3?8:12,1,(u,v,k)=>{
      const r=v?(k%2?.72:1):.09,theta=u*2*pi;
      return [Math.cos(theta)*r,v*curl,Math.sin(theta)*r];
     });
     b.add(head,'leaves',palette[j%3],...p.toArray(),radius,radius,radius,blank,basis);
     for(let k=0;k<petals;k++)rand();
     continue;
    }
    const g=grid(2,cut?3:4,(u,v)=>{
     const scale=i===3?.89:i===1?.48:.345;
     const width=scale*(2*u-1)*(.06+.94*Math.sin(v*pi*.939)**.62);
     return [width,(curl*v*v+.33*Math.abs(width)-.12*v+.046*Math.cos(9*v)*width),.104+v*(i===3?.69:.896)];
    });
    for(let k=0;k<petals;k++){
     const q=basis.clone().multiply(new T.Quaternion().setFromAxisAngle(up,k*2*pi/petals));
     const size=radius*(.96+.10*rand());
     b.add(g,'leaves',palette[(k+j)%3],p.x,p.y,p.z,size,size,size,petal,q);
     if(i===1&&k%2===0){
      const center=p.clone().addScaledVector(n,.007);
      b.add(g,'leaves',palette[1],...center.toArray(),size*.74,size*.94,size*.65,petal,q);
     }
    }
    if(i!==3){
     const r=radius*(i===0?.398:.277),center=p.clone().addScaledVector(n,.008);
     b.add(new T.SphereGeometry(1,8,4),'leaves',[0x81451b,0xffb834,0xffcf3e][i],...center.toArray(),r,.014,r,disk,basis);
    }
   }
  }
  return b.finish().children[0].geometry;
 }
 function nursery(d){
  const stems=[1,2].map(i=>botanical(i,d.m,false,true));
  const stands=Array.from({length:6},()=>[]),rand=random(946);
  function plant(i,x,y,z,s=1){
   const q=new T.Quaternion().setFromAxisAngle(up,rand()*pi*2);
   stands[i].push(new T.Matrix4().compose(new V(x,y,z),q,new V(s,s*(.9+.17*rand()),s)));
  }
  const bins=[];
  function finish(){
   for(const [i,list] of stands.entries()){
    const pair=[false,true].map(far=>{
     const mesh=new T.InstancedMesh(botanical(i,d.m,far),d.m.leaves,list.length);
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
     mesh.receiveShadow=true;mesh.name=collections[i]||['Foliage','Trailing ivy'][i-4];
     mesh.count=0;d.plants.add(mesh);return mesh;
    });
    bins.push({list,pair,lod:new Int8Array(list.length).fill(-1)});
   }
  }
  const last=new V(Infinity,0,0),oldDirection=new V(),direction=new V();
  let priorSlope=0;
  function refresh(eye,view){
   // A generously padded horizontal cone also covers wet-paving reflections.
   // Overhead and map arrivals keep all directions until the camera settles.
   if(view)direction.set(0,0,-1).applyQuaternion(view.quaternion);
   else direction.set(0,0,0);
   const horizontal=Math.hypot(direction.x,direction.z);
   const slope=view&&horizontal>.74?Math.tan(view.fov*pi/360)*view.aspect/horizontal+.16:0;
   if(eye.distanceToSquared(last)<.069&&direction.distanceToSquared(oldDirection)<.002&&
    Math.abs(slope-priorSlope)<.014)return;
   last.copy(eye);oldDirection.copy(direction);priorSlope=slope;
   for(const {list,pair,lod} of bins){
    let changed=false;
    for(let k=0;k<list.length;k++){
     const p=list[k].elements;
     const dx=p[12]-eye.x,dz=p[14]-eye.z,across=Math.abs(direction.z*dx-direction.x*dz);
     const ahead=direction.x*dx+direction.z*dz;
     const cut=slope&&(ahead< -1.7||across>Math.max(0,ahead)*slope+2.05);
     const scale=Math.min(1.46,Math.max(.81,p[5]));
     const r=(QUALITY.level===2?5.64:4)*scale+(lod[k]===0?.8:0);
     const zone=cut||dx*dx+(p[13]-eye.y)**2+dz*dz>r*r?1:0;
     if(zone!==lod[k]){lod[k]=zone;changed=true;}
    }
    if(!changed)continue;
    for(const mesh of pair)mesh.count=0;
    for(let i=0;i<list.length;i++){
     const mesh=pair[lod[i]];mesh.setMatrixAt(mesh.count++,list[i]);
    }
    for(const mesh of pair){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;}
   }
  }
  return {stems,plant,finish,refresh};
 }
 function container(b,x,y,z,s=1,metal=false){
  const points=[[0,0],[.112,0],[.117,.015],[.162,.279],[.173,.285],[.173,.321],[.156,.324],[.15,.28],[0,.28]];
  const mat=metal?'metal':'wood';
  b.turn(mat,metal?0x95a09e:clay,x,y,z,points.map(([r,v])=>[r*s,v*s]),14);
  b.add(rod,'wood',0x392f22,x,y+.295*s,z,.156*s,.012*s,.156*s);
 }
 function potted(d,b,x,y,z,i,s=1,metal=false){
  container(b,x,y,z,s,metal);
  d.flora.plant(i,x,y+.29*s,z,s);
 }
 function rack(d,b,f,x,z,i,s=1){
  // Stepped, slatted flower stands. Wider back tier for the watering cans.
  const w=2.34;
  for(const step of [0,1]){
   const y=.42+step*.398,v=z+step*.588;
   for(const sign of [-1,1]){
    b.box(iron,x+sign*1.038,(F+y)/2,v,.103,y-F,.478);
    b.box(green,x,y-.07,v+.217*sign,w,.105,.055);
   }
   for(let k=0;k<4;k++)b.box(honey,x,y-.026,v+(k-1.5)*.135,w,.052,.129);
   for(let k=-2;k<=2;k++){
    const x1=x+.438*k,v1=v+.017*Math.sin(k+i);
    potted(d,b,x1,y,v1,step?(i+(k%2===0?1:0))%4:i,s*(1+step*.1),!step);
   }
   solid(d.B,x,v,w,.546,y+.52*s);
  }
  f.line(iron,[x,.386,z-.251],[x,.714,z-.293],.014);
  f.box(cream,x,.719,z-.291,.41,.215,.023,blank);
  sign(f,ticket(i),x,.719,z-.304,.407,.215);
 }
 function pendants(d,a,b){
  for(const x of [347.66,350.19,353.81,356.34])for(const z of [148.9,154,159.1]){
   const hanging=x===347.66||x===356.34;
   if(x===347.66){
    a.metal(green,352,3.088,z,13.83,.068,.083);
    for(const k of [-1,1])b.line(green,[352+5.79*k,3.088,z],[352+5.79*k,3.59,z],.023);
   }
   if(hanging){
    const top=2.61;
    for(let i=0;i<3;i++){
     const angle=i*2*pi/3;
     b.line(iron,[x,3.08,z],[x+.167*Math.cos(angle),top,z+.167*Math.sin(angle)],.006);
    }
    container(a,x,top-.318,z,1,false);
    d.flora.plant(5,x,top-.021,z);
    d.flora.plant(4,x,top-.021,z,.61);
   }else{
    b.line(iron,[x,3.08,z],[x,2.91,z],.01);
    a.turn('metal',green,x,2.75,z,[[0,.008],[.241,0],[.237,.047],[.076,.166],[0,.174]],16);
    a.add(rod,'glow',cream,x,2.749,z,.206,.023,.206);
    b.turn('metal',gold,x,2.908,z,[[0,0],[.063,0],[.042,.073],[0,.073]],10);
   }
  }
 }
 function screens(d,a,b){
  // Motorised greenhouse screen, fastened along the high north truss.
  // The fabric gathers in the same folds as the traveller returns.
  const moving=new T.Group();moving.name='Travelling sun cloth';
  moving.position.set(352,3.362,145.8);d.root.add(moving);d.cover=moving;
  const cloth=batch(moving,d.m,'Cotton screen',1);
  const clothMesh=grid(4,100,(u,v)=>[(u-.5)*10.64,-.124*Math.sin(25*pi*v)**2-.061*Math.sin(u*pi),15.81*v]);
  cloth.add(clothMesh,'fabric',0xf5eacb,0,0,0,1,1,1,blank);
  cloth.finish();
  const end=batch(d.root,d.m,'Blind leading rail',1);
  end.metal(iron,352,3.363,0,10.756,.091,.09);
  d.rail=end.finish();
  for(const x of [346.61,357.39]){
   a.metal(green,x,3.36,154,.081,.121,16.77);
   for(const z of [145.75,162.2])a.metal(iron,x,3.443,z,.117,.27,.16);
  }
  a.metal(iron,352,3.358,145.785,10.87,.145,.184);
  a.line(green,[354.26,1.15,145.716],[354.26,3.36,145.716],.017);
  a.box(green,354.26,1.24,145.76,.375,.484,.164,blank);
  b.metal(gold,354.26,1.24,145.845,.355,.47,.015);
  sign(b,guide,354.26,1.342,145.858,.305,.153,0);
  for(const s of [-1,1])b.line(s>0?rose:green,[354.26+.076*s,1.14,145.847],[354.26+.076*s,1.14,145.878],.043);
  solid(d.B,354.26,145.755,.375,.251,1.495,.998);
  d.span=d.target=.64;
  d.cover.scale.z=d.span;d.rail.position.z=145.8+d.span*15.81;
  worksPanel(354.26,F,146.76,()=>!powered()?'SHADE OFFLINE':d.target<.5?'EXTEND SHADE':'RETRACT SHADE',()=>{
   if(!powered())return toast('Shade motor offline',1600);
   d.target=d.target<.5?1:.055;
   globalThis.commonstreetAgentEvent?.('florist',{action:'shade',extension:d.target});
  },.99);
 }
 function frontage(d,a,b){
  for(const side of [-1,1]){
   const x=352+side*4.354;
   const canopy=grid(48,5,(u,v)=>[x+5.2*(u-.5),3.23-.48*v-.043*Math.sin(14*u*pi)**2,145.295-2.23*v]);
   a.add(canopy,'fabric',0xffffff,0,0,0,1,1,1,shade);
   const hem=grid(84,1,(u,v)=>[x+5.2*(u-.5),2.703-v*(.104+.078*Math.abs(Math.sin(14*pi*u))),143.065]);
   a.add(hem,'fabric',0xffffff,0,0,0,1,1,1,shade);
   a.metal(gold,x,2.711,143.06,5.27,.074,.064);
   a.metal(green,x,3.203,145.38,5.27,.128,.245);
   for(const edge of [-1,1]){
    beam(b,green,[x+edge*2.49,3.217,145.36],[x+edge*2.49,2.7,143.06],.044);
    beam(b,green,[x+edge*2.49,2.031,145.4],[x+edge*2.49,2.7,143.06],.035);
   }
   weatherCeilings.push({x0:x-2.6,x1:x+2.6,z0:143.059,z1:145.38,h:2.96});
   const q=new T.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.atan2(.48,2.23));
   solid(d.B,x,144.18,5.2,2.25,3.24,2.7,{normal:up.clone().applyQuaternion(q),walkIgnore:true,
    obb:{p:new V(x,2.967,144.18),q,w:5.2,h:.056,d:2.288}});
   for(const j of [-1,1])rack(d,a,b,x+j*1.239,143.65,(side===1?2:0)+(j>0?1:0),.934);
   for(const u of [-1,1]){
    const px=352+side*(u===1?7.69:1.434),pz=142.93;
    potted(d,a,px,F,pz,4,2.07);
    solid(d.B,px,pz,.637,.637,1.1);
   }
   // Two striped flower tubs frame the forecourt path without touching
   // the public pavement, so both outer aisles remain accessible.
   for(let j=0;j<4;j++){
    const u=352+side*(9.56+j*1.15),z=142.31+Math.sin(j*.89)*.36;
    potted(d,a,u,F,z,j%2?4:(j+2)%4,1.51);
    solid(d.B,u,z,.506,.506,.977);
   }
  }
  a.box(green,352,3.036,145.358,1.934,.703,.075,blank);
  sign(b,welcome,352,3.036,145.318,1.807,.463);
 }
 // Die-cut paperboard with rolled corners. Each ring is a horizontal
 // section of the box, so folded edges and ribbon sit against the wall.
 const parcel=[.186,.398,.184],gripHeight=.378;
 function boxOfFlowers(d){
  const node=new T.Group(),kit=batch(node,d.m,'Pressed paper, satin and flowers',2);
  node.name='Tide & Stem · boxed posy';
  function band(color,r,y,h,outset,uv=blank){
   const shape=grid(32,2,(u,v)=>{
    const j=Math.round(u*32)%32,corner=Math.min(3,Math.floor(j/8));
    const a=(corner+Math.min(1,(j-corner*8)/7))*E;
    const width=r-.019,lip=.019+outset*v;
    return [(corner===0||corner===3?1:-1)*width+lip*Math.cos(a),
     y+h*v,(corner<2?1:-1)*width+lip*Math.sin(a)];
   });
   // The full wrap closes with the long seam at the rear center.
   kit.add(shape,'leaves',color,0,0,0,1,1,1,uv);
  }
  band(0xb98860,.072,0,.006,.003);
  band(0xe0b287,.075,.006,.156,.011);
  band(0x9d3853,.0802,.069,.0255,.0017);
  band(0xe09190,.0806,.071,.0014,0);
  band(0xf1d3a7,.087,.151,.014,.002);
  band(0x995c40,.088,.149,.002,0);
  kit.box(0x553f32,0,.145,0,.155,.014,.155,blank);
  const petalPaper=grid(36,3,(u,v)=>{
   const a=u*2*pi,r=.058+.031*v+.006*Math.cos(9*a)*v;
   return [r*Math.cos(a),.112+v*(.086+.011*Math.cos(7*a)+.007*Math.sin(12*a)),r*Math.sin(a)];
  });
  kit.add(petalPaper,'leaves',0xfff3d8,0,0,0);
  // A Stitched printed tag, tails and two curled loops meet at the knot.
  for(const side of [-1,1]){
   const loop=grid(14,2,(u,v)=>{
    const a=u*pi*2;
    return [side*(.025-.025*Math.cos(a)),.083+.015*Math.sin(a)+.006*(1-Math.cos(a)),
     -.085-.006*(1-Math.cos(a))+.012*(v-.5)];
   });
   kit.add(loop,'leaves',0xba495e,0,0,0);
   const tail=grid(2,5,(u,v)=>[side*(v*.04+.013*u),.08-.055*v+.007*Math.abs(u-.5),-.085-.004*Math.sin(5*v)]);
   kit.add(tail,'leaves',0x92374c,0,0,0);
   const card=side*.084;
   kit.box(0xf6e8c4,card,.127,0,.004,.036,.101,blank);
   sign(kit,brand,side*.0865,.126,0,.101,.028,side*E);
   // Two brass eyelets anchor a continuous waxed cord to either side.
   for(const end of [-1,1]){
    const p=[side*.084,.149,end*.041];
    kit.line(gold,[side*.081,.149,end*.041],p,.005);
    kit.line(0xd6b680,p,[side*.084,.292,end*.011],.0038,'wood');
    kit.line(0xe1c598,[side*.084,.292,end*.011],[side*.062,gripHeight,0],.0038,'wood');
   }
  }
  kit.add(new T.SphereGeometry(1,9,6),'wood',0xb53d50,0,.083,-.089,.013,.011,.01);
  kit.line(0x763e2a,[-.067,gripHeight,0],[.067,gripHeight,0],.0065,'wood');
  for(const side of [-1,1])kit.line(gold,[side*.059,gripHeight,0],[side*.068,gripHeight,0],.008);
  for(const [i,x,z,s,angle] of [[0,-.026,.021,.272,.33],[1,.026,.018,.251,.9],[0,.012,-.024,.242,2.23]]){
   kit.add(d.flora.stems[i],'leaves',0xffffff,x,.133,z,s,s,s,blank,[0,angle,0]);
  }
  kit.finish();return node;
 }
 // The city's carry solver owns the rigid body, clearance and release.
 // Work only on its live held box after the generic pose, so the ordinary
 // unpose pass restores the same actor bones when the handle is released.
 function grip(d,p,dt){
  const row=globalThis.Handling?.held;
  if(!row||row.t!=='tide-posy'||!row.body){d.hand=null;return;}
  if(!d.hand||d.hand.row!==row||d.hand.c!==p.c)
   d.hand={row,c:p.c,bones:nodeMap(p.c.model),age:0};
  const s=d.hand;
  s.age+=dt;
  const weight=Math.min(1,s.age/.325);
  const Q=T.Quaternion,B=p.c.bones,world=o=>o.getWorldPosition(new V());
  const hand=B.RightHand,knuckle=B.RightKnuckle;
  const q=new Q().copy(row.body.quaternion);
  const at=new V().copy(row.body.position).add(new V(0,gripHeight-parcel[1]/2,0).applyQuaternion(q));
  const axis=new V(-1,0,0).applyQuaternion(q),up=new V(0,1,0).applyQuaternion(q);
  const forward=new V(0,0,1).applyQuaternion(q);
  const fitted=!!globalThis.PlayerStudy?.info()?.active;
  // The one-hand retargeter adds a 41 mm lateral clearance in actor
  // space. Provide a matching source target before the display is fit.
  if(fitted){at.x+=.041*Math.cos(p.yaw);at.z-=.041*Math.sin(p.yaw);}
  const target=(x,y,z)=>at.clone().addScaledVector(axis,x).addScaledVector(up,y).addScaledVector(forward,z);
  const palm=forward.clone().addScaledVector(up,-.17).normalize();
  const wrist=target(0,fitted?.032:.020,.015).addScaledVector(palm,-world(hand).distanceTo(world(knuckle)));
  reachDriverLimb(B.RightArm,B.RightForeArm,hand,world(hand).lerp(wrist,weight),
   new V(-.57,-1,-.12).applyQuaternion(q));
  pointBone(hand,knuckle,palm,weight);
  function turn(b,around,angle){
   const local=around.clone().applyQuaternion(b.parent.getWorldQuaternion(new Q()).invert());
   b.quaternion.premultiply(new Q().setFromAxisAngle(local,angle*weight));b.updateWorldMatrix(false,true);
  }
  const finger=i=>s.bones['Bip01_R_Finger'+i];
  const across=world(finger(4)).sub(world(finger(1))).projectOnPlane(palm).normalize();
  turn(hand,palm,Math.atan2(palm.dot(across.clone().cross(axis)),across.dot(axis)));
  for(let i=1;i<=4;i++){
   const base=finger(i),mid=finger(i+'1'),tip=finger(i+'2'),x=world(base).sub(at).dot(axis);
   pointBone(base,mid,target(x,fitted?0:-.008,fitted?.045:.027).sub(world(base)),weight);
   pointBone(mid,tip,target(x,fitted?-.038:-.028,fitted?.034:.009).sub(world(mid)),weight);
   turn(tip,axis,-.81);
  }
  const thumb=finger(0),mid=finger('01'),tip=finger('02');
  pointBone(thumb,mid,target(-.045,.004,fitted?-.058:-.034).sub(world(thumb)),weight);
  pointBone(mid,tip,target(-.041,-.018,fitted?-.042:-.02).sub(world(mid)),weight);
  turn(tip,axis,.63);
 }
 function counter(d,a,b){
  const x=355.857,z=154.672,w=3.774,depth=1.436;
  const {B}=d;
  a.box(iron,x,.258,z,w-.193,.216,depth-.2,blank);
  a.box(green,x,.629,z,w-.087,.59,depth-.09,blank);
  a.box(honey,x,.969,z,w,.128,depth);
  for(let j=0;j<39;j++)b.box(0x488070,x-1.774+.093*j,.626,154.001,.046,.562,.048,blank);
  solid(B,x,z,w,depth,1.033);
  a.box(green,x,.631,153.972,1.78,.42,.034,blank);
  sign(a,brand,x,.638,153.954,1.73,.306);
  for(const dir of [-1,1])b.metal(gold,pickup.x+dir*.138,1.051,z,.026,.036,depth-.104);
  // Only the front box is released. The remaining five ride the rail
  // forward after the real body has cleared the collection point.
  d.stock=[];d.feed=0;
  // All six posies start on one moving rack. Submit one draw per finish
  // until a sale transfers that box into the city's carried objects.
  const prototype=boxOfFlowers(d);
  d.rack=[];
  prototype.traverse(part=>{
   if(!part.isMesh)return;
   const inst=new T.InstancedMesh(part.geometry,part.material,6);
   inst.name='Posies on the feed rail';inst.castShadow=part.castShadow;inst.receiveShadow=true;
   inst.instanceMatrix.setUsage(T.DynamicDrawUsage);d.details.add(inst);d.rack.push(inst);
  });
  for(let i=0;i<6;i++){
   const node=prototype.clone();node.position.set(pickup.x,pickup.y,pickup.z+i*.209);
   node.visible=false;d.stock.push(node);d.details.add(node);
  }
  feed(d);
  const u=354.551,v=154.32;
  b.box(night,u,1.056,v,.39,.046,.283,blank);
  b.metal(steel,u,1.168,v,.054,.22,.044);
  b.box(night,u,1.317,v,.463,.228,.052,blank);
  sign(b,till,u,1.317,v-.027,.432,.196,pi,'glow');
  b.box(night,u,1.096,v-.143,.146,.036,.098,blank);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
   b.metal(i===3?gold:steel,u+(j-1)*.037,1.118,v-.179+.019*i,.029,.009,.013);
  // Ribbon spool rail, stacked wrap and trimmings at the opposite end.
  for(const x of [356.52,357.477]){
   b.metal(iron,x,1.161,154.79,.03,.257,.148);
  }
  b.line(gold,[356.489,1.259,154.79],[357.521,1.259,154.79],.011);
  for(let j=0;j<9;j++){
   const xx=356.604+.098*j;
   b.add(rod,'wood',[cream,rose,gold,green,0xcc7a85][j%5],xx,1.259,154.79,.088,.08,.088,blank,[0,0,E]);
   for(const side of [-1,1])b.add(rod,'wood',pale,xx+side*.042,1.259,154.79,.095,.007,.095,blank,[0,0,E]);
  }
  for(let j=0;j<7;j++)b.box(j%2?cream:0xe7bb8a,356.91,1.038+j*.009,154.299,.731,.009,.408,blank,[0,.017*j,0]);
  potted(d,b,356.192,1.034,154.748,1,.94,true);
 }
 function bench(d,b,x,z,w){
  for(const side of [-1,1]){
   b.metal(green,x+w*side*.39,.516,z,.098,.732,.833);
   b.box(honey,x,.753,z+side*.414,w,.16,.074);
  }
  b.box(pale,x,.88,z,w,.073,.935);
  solid(d.B,x,z,w,.935,.917);
 }
 function yard(d,a,b){
  const {B}=d;
  topQuad(MAT.plaza,332,372,.154,140,180,2.98,null,false);
  // A continuous through-path joins the two door thresholds to the
  // pavement. The rear garden court remains open to the side aisles.
  for(let j=0;j<6;j++)for(let i=0;i<3;i++)
   a.add(plane,'wood',0xe8d7ba,348.11+3.89*i,.157,143.5+j*6.632,3.89,6.632,1,tile,[-E,0,0]);
  topQuad(MAT.stone,345.13,358.87,.16,145.58,162.42,2.61,null,false);
  for(const side of [-1,1]){
   const x=352+side*5.68;
   for(const z of [149.07,155.43,159.4]){
    if(side>0&&z===155.43)continue;
    a.box(iron,x,.551,z,1.02,.801,2.763,blank);
    a.box(honey,x,.959,z,1.16,.094,2.823);
    solid(B,x,z,1.16,2.82,1.422);
    for(let j=0;j<4;j++){
     potted(d,a,x+.206*side,1.006,z+(j-1.5)*.629,(j+1)%4,1.038,true);
     container(b,x-.258*side,1.005,z+(j-1.5)*.629,.753);
    }
   }
   for(const j of [0,1]){
    const u=352+side*3.731;
    rack(d,a,b,u,147.4+j*12.01,((side<0?3:0)+j)%4,.96);
   }
   // Kitchen-garden beds bordered by potting brick. Different seed rows
   // occupy different stages of growth, rather than one mirrored hedge.
   for(let j=0;j<3;j++){
    const z=148.69+j*6.377,u=352+side*11.551;
    masonry(a,u,.432,z,3.175,.554,4.42,0xe7d9cd);
    a.box(cream,u,.717,z,3.251,.086,4.485,blank);
    a.box(0x664b36,u,.765,z,2.94,.024,4.172,blank);
    solid(B,u,z,3.251,4.485,.777);
    for(let i=0;i<15;i++){
     const x1=u-1.061+(i%3)*1.063,z1=z-1.545+Math.floor(i/3)*.779;
     d.flora.plant(4,x1,.77,z1,.86+.27*((i+j)%3));
    }
    for(const edge of [-1,1]){
     const v=u+side*1.129,k=z+edge*1.88;
     a.metal(green,v,1.707,k,.094,1.86,.094);
    }
    for(let n=0;n<4;n++)b.line(green,[u+side*1.129,1.13+n*.436,z-1.88],[u+side*1.129,1.13+n*.436,z+1.88],.014);
   }
   for(const z of [144,152.6,161.6,175]){
    const u=352+side*17.311;
    topQuad(STREET.materials.mulch,u-1.11,u+1.11,.165,z-1.1,z+1.1,1.6,null,false);
    TREES.push([u,z,.82]);
    for(const t of [-1,1])potted(d,a,u+t*.95,F,z-1.27,4,1.21);
    for(const t of [-1,1])solid(B,u+t*.95,z-1.27,.41,.41,.691);
   }
  }
  // Rear pergola with slatted shadows, hose, rinse sink, potting shelves
  // and a protected public seating bay facing the growing beds.
  for(const x of [335.93,343.29,348.05,355.95,360.71,368.07]){
   for(const z of [166.68,176.12]){
    a.box(green,x,1.81,z,.232,3.32,.232,blank);
    a.box(cream,x,.37,z,.433,.427,.433,blank);
    a.metal(iron,x,3.06,z,.301,.14,.301);
    solid(B,x,z,.276,.276,3.46);solid(B,x,z,.433,.433,.585);
   }
   a.box(honey,x,3.372,171.4,.222,.217,10.03);
   for(const side of [-1,1])beam(a,green,[x,2.584,171.4+side*4.72],[x,3.28,171.4+side*3.925],.112,.108,'wood');
  }
  for(let j=0;j<19;j++){
   const z=166.6+j*.54;
   a.box(honey,352,3.536,z,32.66,.112,.123);
   solid(B,352,z,32.66,.123,3.592,3.48);
  }
  for(const x of [350.62,353.38])a.line(iron,[x,3.294,166.59],[x,3.5,166.59],.024);
  a.box(green,352,2.949,166.59,4.24,.715,.184,blank);
  sign(a,garden,352,2.95,166.493,4.14,.685);
  for(const side of [-1,1]){
   const x=352+side*8.1,z=170.84;
   masonry(a,x,.456,z,5.84,.601,3.11,0xe6d9c0);
   a.box(0x695136,x,.754,z,5.613,.033,2.876,blank);
   solid(B,x,z,5.84,3.11,.771);
   for(let j=0;j<7;j++)for(const t of [-1,1])
    d.flora.plant(j%3?4:side>0?0:1,x+(j-3)*.795,.766,z+t*.738,1.543);
   const u=352+side*11.972;
   bench(d,a,u,173.3,4.623);
   for(const t of [-1,1]){
    for(let j=0;j<3;j++)container(b,u+t*1.607,.917+j*.072,173.12,1.05);
    potted(d,b,u+t*.894,.917,173.386,4,.973);
   }
   if(side===-1){
    a.box(0x5a6d67,339.86,1.009,173.3,.82,.185,.48,blank);
    buildBasin(339.86,F,173.3);
    solid(B,339.86,173.3,.82,.48,1.13,.917);
   }else potted(d,a,u,.917,173.29,2,1.23,true);
  }
  for(const x of [349.662,354.338]){
   for(const z of [171.42,174.511]){
    a.metal(green,x,.393,z,.609,.49,1.38);
    for(let j=0;j<4;j++)a.box(honey,x+.196*(j-1.5),.665,z,.176,.101,1.834);
    solid(B,x,z,.789,1.834,.716);
   }
  }
 }
 // The dispenser has one paid collection point. Once sold, the original
 // box leaves the shelf assembly; the shared carry system owns its body.
 function feed(d){
  for(const group of d.rack)group.count=d.stock.length;
  for(const [i,node] of d.stock.entries()){
   node.updateMatrix();
   for(const group of d.rack)group.setMatrixAt(i,node.matrix);
  }
  for(const group of d.rack)group.instanceMatrix.needsUpdate=true;
 }
 function powered(){return cityPowerAt(pickup.x,pickup.z);}
 function occupied(d){
  for(const row of d.sold){
   const at=row.body?.position||row.renderPosition;
   if(Math.hypot(at.x-pickup.x,at.z-pickup.z)<.282&&Math.abs(at.y-pickup.y)<.436)return true;
  }
  return false;
 }
 function label(d){
  if(occupied(d))return 'COLLECT POSY';
  if(!powered())return 'REGISTER OFFLINE';
  if(!d.stock.length)return 'SOLD OUT';
  return d.feed?'RESTOCKING':'BUY POSY · $6';
 }
 function atTill(p){
  return p&&!p.down&&!p.car&&Math.abs(p.pos.y-F)<.42&&p.pos.z<pickup.z-.244&&
   Math.hypot(p.pos.x-pickup.x,p.pos.z-pickup.z)<1.209;
 }
 function interaction(p){
  const d=site;
  if(!d||!atTill(p))return null;
  let used=false;
  return {label:label(d),hot:true,fn:()=>{
   if(used||!atTill(p))return;
   used=true;
   if(occupied(d))return toast('Face the box at the front of the counter to pick it up',1750);
   if(!d.stock.length||d.feed)return toast(label(d),1180);
   if(!payAtCounter(pickup.x,pickup.z,'TIDE & STEM','Boxed posy',6,0))return;
   const node=d.stock.shift();scene.attach(node);node.visible=true;feed(d);
   node.userData.carryLabel='POSY';
   registerLooseFixture(node,'tide-posy',pickup.x,pickup.y,pickup.z,0,parcel,.36);
   const row=PROPS.list.at(-1);row.owner={site:'Tide & Stem'};
   streamProp(row);d.sold.push(row);d.feed=1;
   globalThis.commonstreetAgentEvent?.('florist',{action:'purchase',stock:d.stock.length});
  }};
 }
 function build(B){
  if(B.i!==5||B.j!==2)return false;
  if(site)return true;
  const root=new T.Group(),details=new T.Group(),plants=new T.Group();
  root.name='Tide & Stem';details.name='Nursery close fittings';plants.name='Growing stock';
  root.add(details,plants);
  const d={B,root,details,plants,m:finishes(),sold:[]};
  d.flora=nursery(d);
  const a=batch(root,d.m,'Glasshouse, walls and court',1);
  const b=batch(details,d.m,'Counter tools and joinery',3);
  house(d,a,b);pendants(d,a,b);screens(d,a,b);frontage(d,a,b);yard(d,a,b);counter(d,a,b);
  a.finish();b.finish();d.flora.finish();
  scene.add(root);root.updateMatrixWorld(true);site=d;
  root.visible=false;return true;
 }
 function tick(dt,p){
  const d=site;
  if(!d||!p?.pos)return;

  const eye=typeof camera!=='undefined'?camera.position:p.pos;
  const gap=v=>Math.hypot(v.x-352,v.z-160);
  const distance=Math.min(gap(eye),gap(p.pos));
  d.root.visible=distance<169;
  d.plants.visible=distance<72;
  if(d.plants.visible){
   const view=typeof camera!=='undefined'&&camera.isPerspectiveCamera&&
    eye.distanceToSquared(p.pos)<26*26?camera:null;
   d.flora.refresh(view?eye:p.pos,view);
  }
  d.details.visible=distance<48;
  const nearCounter=Math.min(Math.hypot(eye.x-pickup.x,eye.z-pickup.z),Math.hypot(p.pos.x-pickup.x,p.pos.z-pickup.z))<18;
  for(const group of d.rack)group.visible=nearCounter&&group.count>0;
  const on=powered();
  d.m.glow.emissiveIntensity=on?.28+1.15*(1-weather.daylight):0;
  if(on&&d.span!==d.target){
   const travel=dt*.208;
   d.span+=Math.max(-travel,Math.min(travel,d.target-d.span));
   d.cover.scale.z=d.span;d.rail.position.z=145.8+d.span*15.81;
  }
  if(d.feed&&on&&!occupied(d)){
   d.feed=Math.max(0,d.feed-dt/.61);
   const eased=d.feed*d.feed*(3-2*d.feed);
   for(let i=0;i<d.stock.length;i++)d.stock[i].position.z=pickup.z+(i+eased)*.209;
   feed(d);
  }
 }
 function fitHandle(dt,p){if(site)grip(site,p,dt);}
 return {build,tick,places,interaction,fitHandle};
})();
