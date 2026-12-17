/* St. Mary Hospital. Editable metres measured from the middle of the lobby,
 * +Z toward the entrance. See Coastal Renewal / References / st-mary-*.
 * The existing shell owns the street windows, door, stairs and upper floors.
 * The fitted counters, beam seats and glazed partitions carry fixed bounds.
 * The task chairs and tables use the ordinary loose-prop solver.
 */
globalThis.CivicLobby=(()=>{
 const review=globalThis.HospitalityReview;
 const T=THREE,pi=Math.PI,H=pi/2,sides=[-1,1],title='St. Mary Hospital';
 const white=0xfffdf5,cream=0xf3eee2,steel=0xafb5b5,graphite=0x373e42,ink=0x22272a,
  oak=0xd7ae7f,honey=0xb9814c,green=0x163637,blue=0x345b68,sage=0x89a599,mustard=0xd69842;
 const blank=[1273,233,8,8],wood=[4,4,504,504],stone=[516,4,504,504],cloth=[1027,3,240,245],
  shadow=[1027,259,250,250],brand=[4,517,1016,150],mapPrint=[4,676,1016,344],
  register=[1284,4,380,232],flyer=[1670,4,115,179],keys=[1283,244,370,143],
  accessibility=[1788,4,124,124],reader=[1668,193,252,310],canLabel=[1926,193,118,309];
 const {batch:makeBatch,grid,random,cube,plane,rod}=ShopGeometry.create({blank,stone,width:2048});
 const signs=['↑   Admissions         ↑   Central stair','←   Waiting             Visitor services   →',
  'Admissions','Patient accounts','Staff office','Visitor services','Reception','Exit   ↑','Drinks   ·   $2','Check in'];
 if(review){
  signs[1]='←   Waiting        Drinks & check-in   →';
  signs[9]='←    Reception   ·   Exit    →';
 }
 const signUV=i=>[1028+i%2*512,518+Math.floor(i/2)*100,504,88];
 // Small rails and stems have captured ends. Eliminate their invisible
 // caps and share an open tube for the bends of each brushed steel arm.
 const tube=new T.CylinderGeometry(1,1,1,5,1,true),up=new T.Vector3(0,1,0);
 function batch(...args){
  const g=makeBatch(...args),v=new T.Vector3(),q=new T.Quaternion();
  g.line=(color,a,b,r,mat='metal')=>{
   v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=v.length();
   q.setFromUnitVectors(up,v.normalize());
   g.add(tube,mat,color,a[0]+v.x*len/2,a[1]+v.y*len/2,a[2]+v.z*len/2,r,len,r,blank,q);
  };
  return g;
 }
 let sheet=null;
 function atlas(){
  if(sheet||typeof document==='undefined')return sheet;
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const g=c.getContext?.('2d');if(!g)return null;
  const rnd=random(3645),rect=(color,...p)=>{g.fillStyle=color;g.fillRect(...p);};
  function label(color,text,x,y,font,width){
   g.textAlign='center';g.textBaseline='middle';g.font=font;g.fillStyle=color;g.fillText(text,x,y,width);
  }
  rect('#fff',0,0,2048,512);
  // Quarter-sawn veneer and dispersed terrazzo chips. Changing their scale
  // independently keeps the aggregate small even on the 42 m floor.
  rect('#f9eeda',0,0,512,512);
  for(let k=0;k<1750;k++){
   const x=rnd()*510,y=rnd()*540-36,h=rnd()**2*460+44;
   g.beginPath();g.strokeStyle=k%3?'#7c452924':'#fffff663';g.lineWidth=.3+1.6*rnd();
   for(let j=0;j<=18;j++){
    const v=y+j*h/18;
    g.lineTo(x+2*Math.sin(.025*v+x*.11)+4*Math.sin(v*.009+.046*x)+.52*rnd(),Math.min(511,v));
   }
   g.stroke();
  }
  rect('#f3f0e9',512,0,512,512);
  for(let k=0;k<24700;k++){
   const x=515+rnd()*506,y=3+rnd()*506,d=.46+2.45*rnd()**4;
   rect(['#7d665451','#776d6530','#ffffffde','#b3b5ab96'][k%4],x,y,d,d*(.4+.8*rnd()));
  }
  rect('#f6f3eb',1024,0,244,250);
  for(let i=0;i<250;i+=2){
   rect('#533b253e',1024,i,244,1);rect('#633d3431',1024+i,0,1,250);
  }
  for(let k=0;k<1800;k++)rect(k%2?'#fff9ed6b':'#4136233c',1028+236*rnd(),247*rnd(),3*rnd(),1);
  rect('#fff',1271,225,10,22);
  rect('#000',1024,256,256,256);
  for(let y=-64;y<64;y++)for(let x=-64;x<64;x++){
   const a=Math.max(0,1-(x*x+y*y)/4096);
   if(a)rect('rgba(255,255,255,'+(a*a)+')',1152+2*x,384+2*y,2,2);
  }
  // The type is cut from the alpha channel. The feature wall is visible
  // through its counters and the rear relief casts a fine shadow.
  label('#fff9e9',title,512,599,'500 136px Helvetica, sans-serif',992);
  for(const [i,s] of signs.entries()){
   const [x,y,w,h]=signUV(i);rect(i===8?'#963f27':'#213c41',x-3,y-3,w+6,h+6);
   label('#fffdf4',s,x+w/2,y+46,(i<2?'600 26':'500 49')+'px Helvetica, sans-serif',w-40);
  }
  // An original panorama of the coastal hills as seen from the water.
  rect('#bcd4d6',0,670,1024,354);
  for(let i=0;i<1050;i++)rect('#fffceb3b',rnd()*1024,675+140*rnd(),32*rnd(),2);
  for(let x=0;x<1024;x++){
   const rise=790-45*Math.cos(x*.008)+19*Math.sin(x*.017)+4*Math.sin(x*.10);
   rect('#798c8a',x,rise,1,212);
   rect('#526b68',x,rise+26+16*Math.sin(x*.031),1,176);
  }
  for(let j=0;j<9;j++)for(let i=0;i<69;i++){
   const x=16*i+13*rnd(),y=790+j*11+36*Math.sin(.008*x)+15*rnd();
   rect(['#deba88','#b57557','#ede4ce','#e9cba9'][i%4],x,y,15,22);
   rect('#914c39',x-1,y,17,3);rect('#435358',x+3,y+5,3,7);rect('#435358',x+10,y+5,3,7);
  }
  rect('#588495',0,918,1024,106);
  for(let i=0;i<2400;i++)rect(i%2?'#fef0cd66':'#16354745',rnd()*1024,919+104*rnd(),rnd()*25,1+rnd());
  for(let i=0;i<7;i++){
   const x=80+137*i,y=923+rnd()*56;
   rect('#313535',x,y,48,5);rect('#f1e3c8',x+14,y-55,2,55);rect('#e5dcce',x+8,y-9,20,9);
  }
  // Four companion prints on two otherwise unused sign strips.
  for(let k=0;k<4;k++){
   const x=1028+k*256,y=818;
   rect(['#dba472','#7cadba','#decb94','#85b3b9'][k],x,y,248,90);
   rect(['#465d65','#1f5969','#337578','#487f96'][k],x,y+55,248,35);
   g.beginPath();g.arc(x+56+39*k,y+30,13,0,2*pi);g.fillStyle='#ffedbd';g.fill();
   for(let i=0;i<248;i++){
    const d=Math.pow((k%2?i:247-i)/247,3);
    const r=d*(41+7*Math.sin(i/12)+3*rnd());
    rect('#32473e',x+i,y+58-r,1,2+r);
   }
   for(let j=0;j<133;j++)rect('#e6dabb95',x+237*rnd(),y+61+27*rnd(),11*rnd(),1);
   if(k%2){
    rect('#1c3339',x+81,y+66,59,4);rect('#fff',x+106,y+21,2,46);
    g.beginPath();g.moveTo(x+110,y+27);g.lineTo(x+110,y+62);g.lineTo(x+138,y+62);g.fill();
   }else{
    rect('#eae3cd',x+30,y+17,9,22);rect('#22383c',x+28,y+13,13,5);
   }
  }
  rect('#dee9eb',1280,0,387,240);rect('#275d76',1280,0,387,36);
  label('#fff',title,1381,18,'bold 17px Helvetica',175);
  for(let j=0;j<11;j++){
   if(j%2)rect('#bed2d7',1284,41+j*17,380,17);
   for(let k=0;k<6;k++)rect('#648296',1295+61*k,46+j*17,19+rnd()*33,4);
  }
  rect('#fffefa',1669,0,118,188);rect('#365967',1670,6,115,42);
  label('#fff','St. Mary',1727,25,'bold 20px Arial',98);rect('#84aba5',1676,55,103,62);
  for(let j=0;j<7;j++)rect('#527175',1679,121+j*9,43+rnd()*51,4);
  rect('#131921',1280,241,381,152);
  for(let j=0;j<6;j++)for(let k=0;k<18;k++){
   rect('#394043',1286+k*20,246+j*23,18,20);rect('#a3b2b5',1291+k*20,251+j*23,4,5);
  }
  rect('#103462',1787,0,126,130);
  label('#fff','♿︎',1850,69,'96px Arial',107);
  rect('#104250',1665,190,260,318);
  label('#fdfaf0',title,1794,243,'24px Helvetica',218);
  rect('#e1e9db',1682,312,225,66);label('#22565b','Check in',1794,346,'bold 33px Helvetica',190);
  rect('#508c91',1682,411,225,56);label('#fff','Visitor desk',1794,439,'24px Helvetica',196);
  rect('#347493',1926,190,122,316);
  for(let j=0;j<4;j++)label('#fff','BAY',1984,230+74*j,'bold 41px Arial',105);
  // Cut leaflets, alternating length and vein direction on each side.
  g.clearRect(1281,394,379,116);
  rect('#dfeda4',1281,449,379,6);
  for(let i=0;i<32;i++)for(const s of sides){
   const t=i/32,x=1280+t*366,r=42+11*rnd();
   const a=16+42*t+17*rnd();
   g.beginPath();g.moveTo(x,452);
   g.lineTo(x+a*.49,452+s*r*.66);g.lineTo(x+a,452+s*r);
   g.lineTo(x+10+a*.473,452+s*r*.53);g.lineTo(x+9,452);
   g.closePath();g.fillStyle=i%3?'#eaeed9':'#b3cf8b';g.fill();
  }
  rect('#afb6b6',1916,0,132,176);
  label('#243235','♻︎',1982,80,'88px Arial',110);
  label('#243235','CANS',1982,143,'bold 22px Arial',104);
  sheet=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);sheet.encoding=T.sRGBEncoding;sheet.anisotropy=4;
  return sheet;
 }
 // One small LCD sheet per site. Status text follows service transitions,
 // never the animation clock. No visit data is recorded.
 const screens={desk:[8,8,1008,496],feed:[1032,8,1008,496],office:[8,520,1008,496],
  ticket:[1032,520,496,496],vend:[1544,520,496,496]};
 function lcd(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=2;
  return map;
 }
 function refreshScreens(d){
  const map=d.materials.display.map;
  if(!map)return;
  const ticket=d.ticket===null?'Check in':d.ticket<printed?'Printing':'Take ticket';
  const vend=d.elapsed===null?(d.stock?'$2':'Empty'):d.elapsed<delivered?'Wait':'Ready';
  const key=[ticket,vend,d.stock,d.number].join('/');
  if(d.lastScreen===key)return;
  d.lastScreen=key;
  const g=map.image.getContext?.('2d');if(!g)return;
  const paper='#ecf1ed',navy='#183b49',teal='#18796e';
  function rect(color,...r){g.fillStyle=color;g.fillRect(...r);}
  function text(color,msg,x,y,w,size){
   g.fillStyle=color;g.font='bold '+size+'px Helvetica, sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillText(msg,x,y,w);
  }
  rect(paper,0,0,1024,512);
  for(const [x,y,name] of [[0,0,'Reception'],[512,0,'Ticket printer'],[0,256,'Documents']]){
   rect(navy,x,y,512,59);text(paper,name,x+256,y+32,452,33);
  }
  text(navy,d.number?String(d.number).padStart(2,'0'):'—',256,137,384,118);
  text(teal,'Last ticket',256,220,430,29);
  rect(teal,538,85,460,88);
  text(paper,d.ticket===null?'Standby':ticket,768,132,418,57);
  text(navy,'Visitor desk',768,210,385,29);
  for(let i=0;i<4;i++){
   rect(i%2?'#d7e5e2':'#f5faf6',18,323+i*44,476,39);
   rect(teal,31,334+i*44,18,17);
   rect(navy,65,338+i*44,137+i%3*50,8);
   rect('#9fb9b9',352,338+i*44,121,8);
  }
  rect(navy,512,256,512,256);
  text(paper,title,640,304,221,23);
  rect(paper,531,348,218,62);text(navy,ticket,640,380,204,34);
  text(paper,'Visitor desk',640,459,212,24);
  rect('#173239',768,256,256,256);
  text('#98f5d5',vend,896,345,223,94);
  text(paper,d.stock+' left',896,446,205,50);
  map.needsUpdate=true;
 }
 function finishes(variant){
  const map=atlas(),feed={value:1};
  function finish(name,roughness,metalness=0,extra={}){
   const mat=new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness,side:T.DoubleSide,...extra});
   // Local diffuse return from the ceiling rows and five downlights above
   // reception. The city supplies three movable point lights for highlights.
   mat.onBeforeCompile=sh=>{
    sh.uniforms.lobbySupply=feed;
    if(review&&name==='Honed terrazzo'){
     // Vary polish at individual slab boundaries. A mild polished path
     // follows the brass inlay between reception and visitor services.
     sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 slab=floor(hall.xz/1.75);
      float scatter=fract(52.982*fract(dot(slab,vec2(.06711,.00584))));
      float worn=1.-smoothstep(.18,1.04,min(abs(abs(hall.x)-5.),abs(hall.z-8.)));
      roughnessFactor=.42+.11*scatter-.085*worn;`);
    }
    sh.vertexShader='varying vec3 hall;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nhall=position;');
    sh.fragmentShader='varying vec3 hall;uniform float lobbySupply;\n'+sh.fragmentShader.replace('#include <aomap_fragment>',`
     ${review?`
     // Diffuse overlap of the actual strip grid and three lower rafts.
     vec2 pitch=vec2(4.71,4.89);
     vec2 cell=floor((hall.xz-vec2(0.,.4))/pitch+.5);
     vec2 offset=hall.xz-cell*pitch-vec2(0.,.4);
     float missing=step(length(cell),.5)+step(abs(cell.y-2.),.1)*
       (step(abs(cell.x),.1)+step(abs(abs(cell.x)-3.),.1));
     float row=.265+(1.-missing)*.27*(1.-smoothstep(.14,5.52,dot(offset,offset)));
     vec2 center=(hall.xz-vec2(0.,11.15))/vec2(5.25,3.48);
     vec2 waiting=(vec2(abs(hall.x),hall.z)-vec2(13.6,11.66))/vec2(6.63,3.92);
     row+=.30*(1.-smoothstep(.12,1.62,min(dot(center,center),dot(waiting,waiting))));`:`
     vec2 offset=mod(hall.xz+vec2(2.5,0.),5.)-2.5;
     float row=.155+.49/(1.+.41*dot(offset,offset));`}
     float drop=3.4-hall.y;
     float across=mod(hall.x+.78,1.56)-.78;
     float pool=(1.-smoothstep(.015,.06,abs(hall.z-8.62)))*step(abs(hall.x),3.85)
       *smoothstep(0.,.31,drop)*(1.-smoothstep(.04,.24+drop*.44,abs(across)))/(1.+2.*drop*drop);
     float edge=1.-.43*(1.-smoothstep(.0,.45,min(20.83-abs(hall.x),hall.z+17.33)));
     float depth=mix(.93,.64,smoothstep(1.,13.,17.5-hall.z));
     reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*edge*depth+
       material.diffuseColor*lobbySupply*(row*edge+1.6*pool)*vec3(1.,.93,.81);
     ${name==='Brushed stainless and aluminium'?`
     // Grazing reflections from the tall windows, softened by brushing.
     vec3 ray=reflect(normalize(-vViewPosition),normal);
     float streak=pow(.5+.5*cos(ray.x*12.+ray.z*4.),8.);
     reflectedLight.indirectSpecular+=diffuseColor.rgb*(.025+.38*streak)*(.44+.56*lobbySupply);`:''}
     ${name==='Honed terrazzo'?`
     vec2 lines=abs(fract(hall.xz/1.75+.5)-.5)*1.75;
     vec2 aa=max(fwidth(hall.xz),vec2(.001));
     float grout=max((1.-smoothstep(0.,aa.x+.003,lines.x))*.005/(aa.x+.005),
                     (1.-smoothstep(0.,aa.y+.003,lines.y))*.005/(aa.y+.005));
     reflectedLight.indirectDiffuse*=1.-.44*grout;
     vec3 worldRay=inverseTransformDirection(reflect(normalize(-vViewPosition),normal),viewMatrix);
     ${review?`
     vec2 bounce=vec2(dot(worldRay.xz,hallAxis),dot(worldRay.xz,vec2(-hallAxis.y,hallAxis.x)));
     vec2 delta=bounce*3.68/max(.05,worldRay.y);`:`
     vec2 delta=worldRay.xz*3.68/max(.05,worldRay.y);`}
     vec2 cells=mod(hall.xz+delta+vec2(2.355,2.045),vec2(4.71,4.89))-vec2(2.355,2.445);
     float b=1.-smoothstep(.04,.43,abs(cells.y));
     ${review?`
     vec2 gridCell=floor((hall.xz+delta-vec2(0.,.4))/pitch+.5);
     float gap=step(length(gridCell),.5)+step(abs(gridCell.y-2.),.1)*
       (step(abs(gridCell.x),.1)+step(abs(abs(gridCell.x)-3.),.1));
     b*=1.-gap;
     b*=(1.-smoothstep(20.1,20.83,abs(hall.x+delta.x)))*
       (1.-smoothstep(16.6,17.35,abs(hall.z+delta.y)))*smoothstep(.08,.21,worldRay.y)*
       (.72-.27*scatter+.12*worn);`:''}
     reflectedLight.indirectSpecular+=lobbySupply*b*(1.-smoothstep(.82,1.31,abs(cells.x)))*vec3(.143,.126,.096);
     ${review?`
     vec2 under=hall.xz+delta*(3.366/3.68);
     float wing=step(6.8,abs(under.x));
     vec2 pos=vec2(abs(under.x),under.y)-mix(vec2(0.,11.15),vec2(13.6,11.66),wing);
     vec2 oval=pos/mix(vec2(4.65,2.46),vec2(5.96,2.74),wing);
     float band=1.-smoothstep(.025,.255,abs(mod(pos.x+.76,1.52)-.76));
     reflectedLight.indirectSpecular+=lobbySupply*band*(1.-smoothstep(.8,1.,dot(oval,oval)))*
       smoothstep(.08,.21,worldRay.y)*vec3(.081,.061,.039);`:''}`:''}
     #include <aomap_fragment>`);
    if(review&&name==='Honed terrazzo'){
     sh.vertexShader='varying vec2 hallAxis;\n'+sh.vertexShader.replace('hall=position;',
      'hall=position;hallAxis=modelMatrix[0].xz;');
     sh.fragmentShader='varying vec2 hallAxis;\n'+sh.fragmentShader;
    }
   };
   mat.customProgramCacheKey=()=>'st-mary-ceiling'+(name==='Brushed stainless and aluminium'?'-steel':name==='Honed terrazzo'?'-terrazzo':'');
   return mat;
  }
  const textured={map,bumpMap:map,bumpScale:.00049};
  const m={feed,
   wood:finish('Quarter-sawn oak and printed wayfinding',.57,.02,{map}),
   enamel:finish('Solid surface, plaster and ceramics',.32,.04,textured),
   floor:finish('Honed terrazzo',review?.46:.26,review?.032:.115,textured),
   metal:finish('Brushed stainless and aluminium',.31,.57),
   fabric:finish('Woven upholstery and mesh',.83,0,textured),
   leaves:finish('Waxy foliage',.46,.045,{map,alphaTest:review?0:.35}),
   glass:finish('Laminated partition glazing',.14,.23,{transparent:true,depthWrite:false,opacity:.148}),
   opal:new T.MeshBasicMaterial({name:'Opal diffusers',vertexColors:true,side:T.DoubleSide}),
   display:new T.MeshBasicMaterial({name:'LCD panels',map:review?lcd():map,vertexColors:true,side:T.DoubleSide}),
   lettering:finish('Cut ivory lettering',.34,.09,{map,alphaTest:.48}),
   contact:new T.MeshBasicMaterial({name:'Contact shade',alphaMap:map,color:0x190f09,transparent:true,depthWrite:false,opacity:.51}),
   trim:finish('District colour',.64,0,{color:variant?0x2d4558:green}),
   accent:finish('Seat covers',.81,.01,{...textured,color:variant?0x905943:mustard})};
  return m;
 }
 function setPower(root,value){
  const d=root.userData,m=d.materials;
  d.powered=!!value;m.feed.value=+d.powered;
  d.counter.children[0].visible=d.powered;
  m.opal.color.setScalar(d.powered?2.86:.24);
  m.display.color.setScalar(d.powered?.86:.009);
 }
 // Rounded solids use a common indexed lattice. The displaced corner normals
 // give both the vinyl seat edges and the rolled worktop a continuous highlight.
 const forms=new Map();
 function soft(b,mat,tint,x,y,z,w,h,d,r,uv=stone,rot){
  const key=[w,h,d,r].join('/');
  if(!forms.has(key)){
   const shape=new T.BoxGeometry(w,h,d,3,3,3),{position:p,normal:n}=shape.attributes;
   const q=new T.Vector3(),o=new T.Vector3(),extent=new T.Vector3(w,h,d).multiplyScalar(.5);
   for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i);
    for(const axis of ['x','y','z']){
     const full=extent[axis],sign=Math.sign(q[axis]);
     o[axis]=sign*(full-r);
     q[axis]=Math.abs(q[axis])>full*.7?sign*full:o[axis];
    }
    q.sub(o).normalize();n.setXYZ(i,q.x,q.y,q.z);o.addScaledVector(q,r);p.setXYZ(i,o.x,o.y,o.z);
   }
   forms.set(key,shape);
  }
  b.add(forms.get(key),mat,tint,x,y,z,1,1,1,uv,rot);
 }
 const face=(b,uv,x,y,z,w,h,rotation,mat='wood')=>b.add(plane,mat,0xffffff,x,y,z,w,h,1,uv,rotation);
 const pad=(b,x,z,w,d,y=.004)=>face(b,shadow,x,y,z,w,d,[-H,0,0],'contact');
 function solid(d,name,x,z,w,h,depth,lo=0){
  d.bounds.push({name,x0:x-w/2,x1:x+w/2,z0:z-depth/2,z1:z+depth/2,y0:lo,h});
 }
 function panel(b,id,x,y,z,w,h,r=0){
  b.metal(graphite,x,y,z,w+.036,h+.036,.044,[0,r,0]);
  face(b,signUV(id),x+.023*Math.sin(r),y,z+.023*Math.cos(r),w,h,[0,r,0]);
 }
 function picture(b,x,y,z,w,h,r=0,i=0){
  const at=t=>[x+t*Math.sin(r),y,z+t*Math.cos(r)],angle=[0,r,0];
  b.box(honey,...at(0),w,h,.063,wood,angle);
  b.box(white,...at(.032),w-.068,h-.068,.005,blank,angle);
  face(b,i?[1029+256*((i-1)%4),819,246,88]:mapPrint,...at(.035),w-.196,h-.184,angle);
 }
 // Deeply folded, arching leaves use opaque two-sided surfaces. Shade
 // each blade along the midrib and into the crown without alpha cutouts.
 const chip=review?new T.CylinderGeometry(.52,1,1,5):null;
 const soil=review?new T.CylinderGeometry(.274,.274,.038,18):null;
 function plant(b,x,z,seed,byMural){
  const rnd=random(seed+Math.round(407*x)),phase=rnd()*2*pi;
  b.add(soil,'wood',0x37291e,x,.636,z);
  for(let i=0;i<8;i++){
   const a=i*2.4+phase,r=.119+rnd()*.105;
   b.add(chip,'wood',i%3?0x684733:0x917252,x+r*Math.cos(a),.655,z+r*Math.sin(a),
    .016+rnd()*.011,.012,.013+rnd()*.009,blank,[.14,a,.28]);
  }
  for(let j=0;j<11;j++){
   const a=phase+2.4*j,v=Math.cos(a),u=Math.sin(a),base=.972+rnd()*.273;
   const root=.037+.085*rnd(),width=.088+rnd()*.049;
   const span=Math.min(.54-j*.029+.038*rnd(),byMural&&u<0?.28:.53);
   const rise=.65+.068*j+.20*rnd(),bend=.36+.72*span;
   b.line(0x547339,[x+root*v,.64,z+root*u],[x+.155*v,base,z+.155*u],.012,'leaves');
   const blade=grid(7,2,(t,s)=>{
    const wave=Math.sin(.018+(pi-.026)*t),side=(2*s-1)*width*wave**.72;
    const r=.155+span*t**1.6,twist=.54*Math.sin(a+t*3);
    return [x+r*v+u*side,base+rise*t-bend*t**3-.54*Math.abs(side)+twist*side,z+r*u-v*side];
   });
   const colors=[],uv=blade.attributes.uv;
   for(let i=0;i<uv.count;i++){
    const r=.53+.47*uv.getX(i);
    colors.push(...(uv.getY(i)===.5?[1.24*r,1.27*r,.93*r]:[.76*r,.83*r,.78*r]));
   }
   blade.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   b.add(blade,'leaves',[0x528144,0x678847,0x82a658,0x496d34][j%4],0,0,0);
  }
 }
 function palm(b,c,d,x,z,seed,byMural=false){
  const rnd=random(seed);
  solid(d,'steel planter',x,z,.587,.711,.587);
  pad(b,x,z,1.47,1.24);
  b.turn('metal',steel,x,0,z,[[.243,0],[.243,.016],[.288,.02],[.295,.686],[.296,.706],[.279,.71],[.274,.65]],18);
  if(review)return plant(b,x,z,seed,byMural);
  b.add(rod,'wood',0x463831,x,.642,z,.276,.036,.276);
  for(let j=0;j<14;j++){
   const a=2.4*j,v=Math.cos(a),u=Math.sin(a),L=.45+rnd()*.47;
   const rise=1.65+rnd()*.92-.842*L,base=.82+.34*rnd();
   b.line(0x546931,[x+.087*v,.66,z+.087*u],[x+.16*v,base,z+.16*u],.018,'leaves');
   const frond=grid(6,2,(t,s)=>{
    const edge=(s-.5)*.421*Math.sin(.035+3.08*t)**.68;
    const r=.16+t*t*L*.88,tilt=.98*t*t*t*L;
    return [x+v*r+u*edge,base+t*rise-tilt-.09*Math.abs(s-.5)*Math.sin(pi*t),z+u*r-v*edge];
   });
   b.add(frond,'leaves',[0x516e2b,0x688736,0x95aa53,0x3a5429][j%4],0,0,0,1,1,1,[1285,400,367,104]);
   if(j%2)continue;
   const pts=t=>[x+v*(.16+t*t*L*.88),base+t*rise-.98*t*t*t*L,z+u*(.16+t*t*L*.88)];
   for(let k=0;k<3;k++)c.line(0x849345,pts(k/3),pts((k+1)/3),.004,'leaves');
  }
 }
 const leaf=grid(2,3,(u,t)=>[(u-.5)*(.14+Math.sin(t*pi)),t-.5,.21*Math.abs(u-.5)-.32*t*t]);
 function flowers(b,x,y,z){
  b.turn('enamel',cream,x,y,z,[[.074,0],[.11,.17],[.107,.18],[.086,.18]],12);
  for(let j=0;j<16;j++){
   const a=j*2.396,top=y+.26+.13*Math.cos(.33*j)**2,dx=.172*Math.sin(a),dz=.143*Math.cos(a);
   b.line(0x5d703c,[x,y+.059,z],[x+dx,top,z+dz],.008,'leaves');
   b.add(leaf,'leaves',j%4?0x5a7b35:0xe5c448,x+dx,top,z+dz,.091,.151,.067,blank,[.78,a,0]);
  }
 }
 function envelope(a,b,c,d){
  const floor=(x,z,w,h)=>a.add(plane,'floor',review?0xd2c9bc:0xe5e0d7,x,0,z,w,h,1,stone,[-H,0,0]);
  for(let i=0;i<24;i++)for(let j=0;j<20;j++)floor(-20.125+i*1.75,16.625-j*1.75,1.75,1.75);
  for(const s of sides){
   for(const [x,z,len] of [[1.42,15.506,3.918],[5.37,3.15,28.32],[19.68,2.48,29.66]]){
    a.box(0x365c5e,s*x,.0015,z,.054,.002,len,blank);
    a.metal(0xc3995d,s*(x+.04),.0015,z,.019,.002,len);
   }
   for(const z of [15.88,6.62,-4.21,-12.35])a.box(0x467477,s*12.52,.0015,z,14.21,.002,.046,blank);
   // Interior liner backed by the street shell. No ledge crosses the front glass.
   a.box(cream,s*20.82,1.868,0,.026,3.736,34.65,blank);
   b.metal(0x777a73,s*20.795,.06,0,.025,.12,34.64);
   a.box(cream,s*11.605,3.731,0,18.41,.018,34.65,blank);
   a.box(cream,0,3.731,s*9.316,4.78,.018,16.02,blank);
   for(let j=-27;j<=27;j++){
    const gap=Math.abs(j)<=2?2.405:0;
    b.box(0xbcb9af,s*(20.79+gap)/2,3.718,j*.612,20.79-gap,.005,.011,blank);
   }
   for(let j=-33;j<=33;j++){
    const gap=Math.abs(j)<=3?1.32:0;
    b.box(0xc0bcb2,j*.612,3.717,s*(17.31+gap)/2,.01,.005,17.31-gap,blank);
   }
  }
  a.box(cream,0,1.868,-17.318,41.64,3.736,.026,blank);
  b.metal(steel,0,.06,-17.293,41.6,.12,.024);
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
   const x=i*4.71,z=j*4.89+.4;
   if(!i&&(!j||j===2)||Math.abs(i)===3&&j===2)continue;
   b.metal(steel,x,3.701,z,2.05,.032,.166);
   a.add(cube,'opal',0xfff4e2,x,3.68,z,2.008,.018,.128);
   if(i%2===0||j===3)d.lamps.push([x,3.43,z]);
  }
  a.box(0x365c5e,0,.0015,13.547,2.895,.002,.053,blank);
  a.metal(0xc3995d,0,.0015,13.503,2.939,.002,.018);
  // Landing wall is tucked under the fixed half-turn, outside both
  // approaches. The live building provides all the steps and railings.
  const mid=-1.7875;
  solid(d,'landing support',mid,0,1.19,1.798,2.51);
  const stair=batch(d.root,d.materials,'Half landing support',3);
  stair.box(oak,mid,.899,0,1.19,1.798,2.51,wood);
  for(const s of sides){
   stair.metal(steel,mid,.067,s*1.253,1.19,.134,.037);
   for(let k=-6;k<=6;k++)stair.box(honey,mid+k*.088,.964,s*1.258,.054,1.661,.028,wood);
  }
  stair.finish();
  // Slatted elliptical ceiling rafts on four hangers with recessed light channels.
  for(const [x,z,rx,rz] of [[0,11.15,4.65,2.46],[-13.6,11.66,5.96,2.74],[13.6,11.66,5.96,2.74]]){
   for(const s of sides)for(const t of sides)b.line(steel,[x+rx*s*.56,3.53,z+rz*t*.5],[x+rx*s*.56,3.73,z+rz*t*.5],.014);
   a.add(new T.CylinderGeometry(1,1,1,60),'wood',honey,x,3.544,z,rx,.147,rz,wood);
   const n=Math.floor(rx/.095);
   for(let k=-n;k<=n;k++){
    const dx=k*.095,len=2*(rz-.055)*Math.sqrt(1-(dx/rx)**2);
    if(len<.23)continue;
    if(k%16===0){
     a.add(cube,'opal',0xffe4bc,x+dx,3.422,z,.071,.112,len);
     if(k%32===0)d.lamps.push([x+dx,3.24,z]);
    }else b.box(oak,x+dx,3.428,z,.057,.098,len,wood);
   }
  }
  if(review){
   // Reinforce the turn at the end of the uninterrupted aisle. Both
   // suspension rods terminate on the slab outside the oak rafts.
   for(const u of [4.64,6.36])b.line(ink,[u,3.718,8.81],[u,2.993,8.81],.011);
   panel(b,1,5.5,2.83,8.81,2.32,.36);
  }
  for(const x of [-4.53,4.53]){
   for(const s of sides)b.line(ink,[x+s*1.09,3.728,12.11],[x+s*1.09,3.019,12.11],.011);
   panel(b,x<0?0:1,x,2.844,12.11,2.73,.39);
  }
 }
 // Indexed, bent counter sections. Widths are measured normal to the fascia.
 // Two 90° returns, a lower station and the open side staff entrances
 // leave separate, continuous paths around the desk.
 function reception(a,b,c,d){
  const lowEnd=review?2.85:2.45;
  const curve=t=>{
   const start=t>0?lowEnd:2.45,turn=Math.max(0,Math.abs(t)-start),s=Math.sign(t);
   return [s*(Math.min(Math.abs(t),start)+1.04*Math.sin(turn)),12.86-1.04*(1-Math.cos(turn)),s*turn];
  };
  function ribbon(out,mat,tint,left,right,front,rear,y,h){
   const n=Math.abs(left)>2.449&&Math.abs(right)>2.449&&left*right>0?15:1;
   const sample=(u,v)=>{
    const [x,z,r]=curve(left+u*(right-left));
    const t=front+(rear-front)*v;
    return [x+Math.sin(r)*t,y,z+Math.cos(r)*t];
   };
   const surface=(lo,hi,f)=>out.add(grid(lo,hi,f),mat,tint,0,0,0,1,1,1,stone);
   for(const i of [0,1]){
    surface(n,1,(u,v)=>{const p=sample(u,v);p[1]+=i*h;return p;});
    surface(n,1,(u,v)=>{const p=sample(u,i);p[1]+=v*h;return p;});
    surface(1,1,(u,v)=>{const p=sample(i,u);p[1]+=v*h;return p;});
   }
  }
  for(const [l,r] of [[-2.45-H,-2.45],[-2.45,1.93],[1.93,lowEnd],[lowEnd,lowEnd+H]]){
   const high=l<1.93,h=high?1.06:.786;
   if(review&&l===1.93){
    // A 920 mm clear bay. The recessed oak modesty panel ties the
    // returns together. No drawer or plinth extends under the overhang.
    ribbon(b,'enamel',0xece8df,l,r,.053,-.876,.717,.069);
    b.box(oak,2.39,.393,12.311,.92,.648,.044,wood);
    b.metal(ink,2.39,.039,12.224,.92,.078,.171);
    continue;
   }
   ribbon(b,'metal',ink,l,r,-.06,-.38,0,.121);
   ribbon(b,'wood',0x9c724a,l,r,-.034,-.127,.118,h-.18);
   ribbon(b,'enamel',0xece8df,l,r,.053,-.393,h-.069,.069);
   ribbon(b,'enamel',cream,l,r,-.124,-.876,.719,.058);
   ribbon(b,'wood',0xe3cba5,l,r,-.128,-.152,.519,h-.585);
   const n=Math.round((r-l)/.057);
   for(let i=0;i<n;i++){
    const [x,z,t]=curve(l+(i+.5)*(r-l)/n);
    b.box(i%3?oak:0xe7c49a,x-.015*Math.sin(t),.118+(h-.18)/2,z-.015*Math.cos(t),.045,h-.18,.043,wood,[0,t,0]);
   }
  }
  soft(b,'enamel',cream,1.912,.92,12.688,.075,.28,.445,.017);
  solid(d,'reception desk',-.26,12.444,4.38,1.06,.934);
  if(review){
   solid(d,'low top',2.39,12.4485,.92,.786,.929,.717);
   solid(d,'inset panel',2.39,12.311,.92,.717,.044,.078);
   solid(d,'inset foot',2.39,12.224,.92,.078,.171);
  }else solid(d,'lower station',2.19,12.444,.52,.786,.934);
  for(const s of sides){
   if(review&&s>0){
    for(let i=0;i<9;i++){
     const a=i*H/9,b=(i+1)*H/9;
     const left=lowEnd+1.093*Math.sin(a),right=lowEnd+1.093*Math.sin(b);
     const back=Math.sqrt(Math.max(0,.164**2-(right-lowEnd)**2));
     const front=1.093*Math.cos(a);
     solid(d,'curved return',(left+right)/2,11.82+(front+back)/2,right-left,.786,front-back);
    }
   }else{
    solid(d,'curved return',s*2.766,12.285,.632,s>0?.786:1.06,1.026);
    solid(d,'curved return',s*3.264,12.176,.364,s>0?.786:1.06,.70);
   }
   pad(b,s*2.5,12.312,3.32,2.41);pad(b,s*1,12.444,5.1,2.27);
  }
  if(review)face(c,accessibility,2.011,.7515,12.914,.061,.061);
  else face(c,accessibility,2.297,.5,12.873,.143,.143);
  // Queue display reads the same local counter as the self-service kiosk.
  // A ticket is optional. It never replaces the hospital's regular action.
  soft(c,'metal',graphite,0,1.129,12.769,.302,.138,.09,.014,blank);
  c.metal(ink,0,1.132,12.816,.276,.116,.008);
  const digits=batch(d.root,d.materials,'Reception ticket number',3);
  for(const x of [-.044,.044]){
   for(const dy of [-1,0,1])digits.add(plane,'opal',0x9cdbad,x,1.132+dy*.041,12.822,.049,.007,1);
   for(const dx of sides)for(const dy of sides)digits.add(plane,'opal',0x9cdbad,x+dx*.027,1.132+dy*.021,12.822,.007,.032,1);
  }
  d.counter=digits.finish();
  const slat=(x,z,w,h,y)=>b.box(oak,x,y,z,w,h,.435,wood);
  for(const x of review?[-2.19,0]:[-2.19,0,2.195]){
   slat(x,12.241,.481,.688,.374);
   for(let j=0;j<(x===0?1:3);j++){
    const y=.163+j*.216;
    b.box(0xe3c091,x,y,12.01,.46,.207,.046,wood);b.metal(steel,x,y+.055,11.961,.159,.015,.046);
   }
   for(const t of sides)b.box(oak,x+t*.218,.38,12.007,.025,.673,.049,wood);
  }
  b.box(ink,0,.484,11.976,.411,.418,.06,blank);
  soft(c,'enamel',cream,0,.452,12.091,.356,.246,.345,.033);
  c.metal(ink,0,.512,11.917,.291,.045,.013);
  c.box(0xf5f4ef,0,.496,11.889,.218,.004,.076,blank);
  for(const s of sides){
   workstation(c,s*1.22,.777,12.338,s,s<0?'desk':'feed');
   taskChair(d,s*1.235,11.264,pi-.15*s);
   for(let k=0;k<2;k++){
    const x=s*1.677+k*.086,y=1.06;
    c.add(cube,'glass',white,x,y+.063,12.761,.093,.126,.06);
    face(c,flyer,x,y+.105,12.766,.079,.159,[-.152,0,0]);
   }
  }
  flowers(c,-2.51,1.06,12.71);
  const cardX=review?2.719:2.52;
  face(c,flyer,cardX,.887,12.714,.104,.197,[-.155,0,0]);
  c.add(cube,'glass',white,cardX,review?.847:.85,12.72,.123,.122,.057);
  // Feature wall and bracketed uplighters.
  solid(d,'reception backdrop',0,8.51,8.83,3.72,.22);
  a.add(cube,'trim',0xffffff,0,1.86,8.51,8.83,3.72,.22);
  for(let i=0;i<4;i++)face(b,brand,.003*i,2.164,8.625+i*.006,4.163,.594,null,'lettering');
  for(const s of sides)picture(b,s*3.341,1.795,8.66,1.216,.884,0,s>0?4:3);
  for(let j=-2;j<=2;j++){
   b.metal(steel,1.56*j,3.492,8.803,.154,.444,.154);
   b.add(rod,'opal',white,1.56*j,3.26,8.803,.061,.02,.061);
  }
  b.metal(graphite,0,.074,8.63,8.83,.148,.025);
  picture(b,0,1.932,8.361,5.01,1.78,pi);
  if(review)panel(b,9,0,3.101,8.375,2.308,.367,pi);
 }
 // Work surfaces face the visitors. Keyboards and screens face staff.
 function workstation(c,x,y,z,s,screen='office'){
  const bezel=0x2b3035,t=x+s*.412;
  c.metal(bezel,t,y+.024,z+.121,.119,.048,.108);
  c.line(graphite,[t,y+.033,z+.121],[t,y+.397,z+.121],.024);
  c.line(graphite,[t,y+.39,z+.121],[x,y+.487,z+.131],.026);
  soft(c,'metal',bezel,x,y+.493,z+.09,.537,.322,.044,.012,blank);
  face(c,review?screens[screen]:register,x,y+.493,z+.067,.506,.287,[0,pi,0],'display');
  c.metal(steel,x,y+.493,z+.114,.088,.04,.009);
  c.metal(bezel,x,y+.012,z-.221,.391,.024,.136);
  face(c,keys,x,y+.025,z-.221,.387,.127,[-H,pi,0]);
  soft(c,'metal',graphite,x-.284,y+.017,z-.239,.065,.034,.10,.015,blank);
  c.metal(graphite,x+.331,y+.038,z-.164,.153,.076,.124);
  for(let j=0;j<3;j++)for(let k=0;k<4;k++)
   c.box(steel,x+.303+j*.022,y+.08,z-.19+k*.019,.016,.008,.014,blank);
  soft(c,'metal',ink,x+.381,y+.101,z-.164,.043,.052,.163,.018,blank);
  // Cable strain relief, pencil cup and a sheet of incoming correspondence.
  c.line(ink,[x+.034,y+.43,z+.106],[t,y+.112,z+.105],.005);
  c.line(ink,[t,y+.112,z+.105],[t,y+.005,z+.106],.005);
  const px=x-s*.496;
  c.add(rod,'metal',graphite,px,y+.048,z-.195,.037,.096,.037);
  for(let j=-1;j<=1;j++)c.line(j?mustard:blue,[px,y+.035,z-.195],[px+.037*j,y+.178,z-.189+.02*j],.005);
  c.box(white,px,y+.007,z+.052,.141,.014,.215,blank);face(c,flyer,px,y+.015,z+.052,.141,.215,[-H,pi,0]);
  if(s>0){
   const px=x+(review&&screen==='feed'?.604:.70);
   soft(c,'enamel',cream,px,y+.076,z-.184,.16,.152,.169,.024);
   c.add(rod,'enamel',white,px,y+.154,z-.16,.044,.11,.044,blank,[0,0,H]);
   c.box(white,px,y+.147,z-.245,.093,.138,.005,blank,[.31,0,0]);
   for(let j=0;j<6;j++)c.metal(ink,px,y+.107+j*.011,z-.263+.0035*j,.058,.002,.002);
  }
 }
 function loose(d,node,name,x,z,yaw,size,mass){
  node.position.set(x,0,z);node.rotation.y=yaw;
  d.loose.push({node,name,size,mass});
 }
 function taskChair(d,x,z,yaw){
  // One rigid body including caster base. Estimated mass and box envelope.
  const b=batch(d.root,d.materials,'Five-star mesh task chair',3);
  for(let k=0;k<5;k++){
   const p=k*2*pi/5,u=Math.sin(p)*.291,v=Math.cos(p)*.291;
   b.line(graphite,[0,.156,0],[u,.077,v],.029,'fabric');
   b.add(rod,'fabric',ink,u,.036,v,.036,.051,.036,blank,[0,p,H]);
  }
  b.line(steel,[0,.111,0],[0,.426,0],.043,'fabric');
  soft(b,'fabric',graphite,0,.455,0,.491,.096,.46,.044,cloth);
  soft(b,'fabric',0x535a5c,0,.761,-.221,.472,.529,.064,.031,cloth,[-.122,0,0]);
  for(const s of sides){
   b.line(ink,[s*.259,.426,-.052],[s*.259,.657,-.052],.018,'fabric');
   b.add(cube,'fabric',ink,s*.259,.661,-.052,.052,.032,.231);
   b.line(ink,[s*.215,.402,-.171],[s*.215,.971,-.268],.02,'fabric');
  }
  loose(d,b.finish(),'seat',x,z,yaw,[.652,1.031,.662],13.4);
 }
 function table(d,x,z){
  const b=batch(d.root,d.materials,'Oak occasional table',2);
  b.turn('wood',oak,0,0,0,[[.329,.454],[.345,.463],[.345,.496],[.338,.501],[.001,.501]],24);
  for(const s of sides)for(const t of sides)b.line(steel,[s*.191,0,t*.191],[s*.191,.455,t*.191],.017,'wood');
  b.box(cream,0,.51,0,.226,.018,.304,blank,[0,.32,0]);face(b,flyer,0,.52,0,.213,.297,[-H,.32,0]);
  loose(d,b.finish(),'coffee-table',x,z,0,[.69,.521,.69],11);
 }
 function linked(b,c,d,x,z,sign,offset,count=3){
  const w=count*.61,paint=[blue,blue,blue,sage,sage,sage,blue,'accent',sage];
  if(review){
   // Seat and rear incline occupy adjacent strips. The narrow arm ends
   // stop a loose item falling between adjacent upholstered seats.
   solid(d,'seat backs',x,z-.232*sign,w+.047,.951,.166);
   for(let j=0;j<count;j++)
    solid(d,'seat cushion',x+(j-(count-1)/2)*.61,z+.072*sign,.57,.468,.442);
   for(let j=0;j<=count;j++)
    solid(d,'arm end',x-w*.5+j*.61,z+.045*sign,.040,.677,.388);
  }else solid(d,'linked seats',x,z,w+.047,.951,.63);
  pad(b,x,z,w*1.84,1.52);
  for(const t of sides)b.metal(steel,x,.301,z+.182*t,w+.021,.059,.041);
  for(let j=0;j<count;j++){
   const at=x+(j-(count-1)/2)*.61,color=paint[(offset+j)%9],mat=color==='accent'?'accent':'fabric',tint=mat==='accent'?0xffffff:color;
   soft(b,mat,tint,at,.399,z+.043*sign,.565,.138,.499,.053,cloth);
   soft(b,mat,tint,at,.693,z-.216*sign,.565,.516,.113,.048,cloth,[-sign*.174,0,0]);
   b.metal(steel,at,.319,z,.054,.046,.454);
   for(const s of sides)c.line(graphite,[at+s*.213,.32,z-.181*sign],[at+s*.213,.656,z-.253*sign],.012);
  }
  for(let j=0;j<=count;j++){
   const u=x-w*.5+j*.61;
   for(const s of sides){
    const end=j===0||j===count;
    b.line(steel,[u,end?.01:.289,z+.222*s],[u,.604,z+.222*s],.018);
    if(end)b.add(rod,'metal',review?graphite:steel,u,.006,z+.222*s,review?.023:.035,.012,review?.023:.035);
    if(!review||!end)c.add(tube,'metal',graphite,u,.302,z+.241*s,.01,.008,.01,blank,[H,0,0]);
    const p=t=>[u,.604+.051*Math.sin(t),z+s*(.171+.051*Math.cos(t))];
    for(let i=0;i<3;i++)b.line(steel,p(i*H/3),p((i+1)*H/3),.018);
   }
   b.line(steel,[u,.655,z-.171],[u,.655,z+.171],.018);
   if(review){
    const tint=(offset+j)%3===0?0xa89981:0x626664;
    b.metal(tint,u,.672,z+.021*sign,.032,.01,.211);
    if(j===0||j===count)for(const s of sides){
     // Washer and bolt head at the outboard rail splice, with a
     // powder-coated isolation pad around each exposed foot.
     const side=j===0?-1:1;
     b.metal(graphite,u+side*.015,.304,z+s*.206,.007,.044,.042);
     c.metal(steel,u+side*.021,.304,z+s*.206,.005,.019,.019);
    }
   }
  }
 }
 function lounges(b,c,d){
  for(const s of sides){
   for(const [i,x] of [7.301,10.16,13.184,16.55].entries()){
    linked(b,c,d,x*s,13.956,1,[6,3,0,3][i]);
    linked(b,c,d,x*s,10.866,-1,[0,6,3,6][i]);
   }
   table(d,s*14.86,13.86);
   for(const [x,z] of [[18.56,13.695],[8.74,10.898],[11.66,13.95]])palm(b,c,d,s*x,z,Math.round(x*100));
   if(review){
    // The tall harbor panorama is visible behind the dispenser. Hang
    // smaller companion prints on the return so the same image never
    // meets itself across a corner. Keep their ink at its native aspect.
    for(const k of [-1,1]){
     const print=(s>0?1:3)+(k>0?1:0);
     picture(b,s*20.761,1.706,11.19+k*.979,1.794,.755,-s*H,print);
    }
   }else picture(b,s*20.761,1.851,11.19,3.875,1.391,-s*H);
   for(const z of [1.91,-3.702,-7.216]){
    linked(b,c,d,s*7.162,z,1,6,2);
    palm(b,c,d,s*7.188,z-.836,Math.floor(100*z));
   }
  }
 }
 function office(a,b,c,d,x,z,index){
  // Two visitor seats, a writing surface with a work lamp and a storage run.
  solid(d,'admissions desk',x,z,2.51,.797,.86);
  pad(b,x,z,4.15,1.94);
  b.box(oak,x,.768,z,2.51,.058,.86,wood);
  b.box(oak,x,.408,z+.361,2.4,.664,.044,wood);
  for(const s of sides)b.box(oak,x+s*1.187,.37,z,.042,.74,.826,wood);
  workstation(c,x-.302,.797,z,1);
  linked(b,c,d,x,z+1.434,-1,index%2?0:3,2);
  // An armless desk chair sits in the knee space.
  solid(d,'office chair',x-.25,z-1.059,.621,1,.614);
  b.line(steel,[x-.25,.083,z-1.059],[x-.25,.46,z-1.059],.04);
  for(const s of sides)for(const t of sides)
   b.line(ink,[x-.25,.127,z-1.059],[x-.25+s*.228,.014,z-1.059+t*.22],.027);
  soft(b,'fabric',graphite,x-.25,.465,z-1.059,.524,.102,.487,.04,cloth);
  soft(b,'fabric',graphite,x-.25,.707,z-1.28,.491,.567,.077,.034,cloth);
  const u=x+.942;
  c.add(rod,'metal',graphite,u,.812,z+.06,.116,.03,.116);
  c.line(steel,[u,.819,z+.06],[u+.165,1.22,z+.08],.012);
  c.line(steel,[u+.165,1.22,z+.08],[u-.112,1.466,z+.06],.012);
  c.add(rod,'metal',graphite,u-.112,1.464,z+.06,.112,.044,.112);
  c.add(rod,'opal',white,u-.112,1.437,z+.06,.103,.012,.103);
  solid(d,'document storage',x,z-2.722,3.032,.914,.54);
  b.box(oak,x,.465,z-2.722,3.032,.878,.512,wood);
  b.box(cream,x,.895,z-2.722,3.044,.038,.548);
  for(let j=-2;j<=2;j++){
   b.box(0xdfbf91,x+j*.594,.464,z-2.458,.583,.794,.018,wood);
   c.metal(steel,x+j*.594+.176,.68,z-2.429,.019,.135,.037);
   for(let k=0;k<4;k++){
    const u=x+j*.594-.125+k*.074;
    if(j===1||j===0)continue;
    c.box([blue,graphite,cream][(k+index)%3],u,1.077,z-2.65,.067,.321,.284,blank);
    c.box(white,u,1.104,z-2.507,.044,.133,.004,blank);
   }
  }
  flowers(c,x+.401,.914,z-2.719);
  if(review&&index<3)panel(b,2+index,x,1.91,z-3.364,2.16,.376);
 }
 function offices(a,b,c,d){
  const frame=(x,z,w,l,label)=>{
   const along=w>l,len=along?w:l;
   solid(d,label?'glazed screen':'partition',x,z,w,3.72,l);
   if(!label){
    a.box(0xded8cc,x,1.86,z,w,3.72,l,blank);
    b.metal(0x777a73,x,.066,z,w,.132,l+.037);
    for(const s of sides)b.box(0xeae2d2,x+s*w*.3,1.87,z+l*.51,.021,3.70,.011,blank);
    return;
   }
   a.add(cube,'glass',0xa7d1ce,x,1.861,z,along?w:.014,3.71,along?.014:l);
   for(const y of [.071,2.731,3.641])a.metal(graphite,x,y,z,w,.112,l);
   for(const y of [1.083,1.161])a.add(cube,'glass',white,x,y,z,along?w:.026,.043,along?.026:l);
   const n=Math.ceil(len/1.61);
   for(let i=0;i<=n;i++){
    const off=len*(i/n-.5);
    b.metal(graphite,along?x+off:x,1.86,along?z:z+off,.055,3.72,.055);
   }
  };
  for(const s of sides){
   const x=s*15.43;
   for(let j=0;j<3;j++){
    const z=1.654-7.035*j;
    office(a,b,c,d,x,z,j);
    frame(s*15.545,z-3.441,10.512,.107,false);
    frame(s*10.33,z-.837,.096,5.098,true);
    for(const q of sides){
     const u=x+q*3.25;
     picture(b,u,1.801,z-3.351,1.63,1.07,0,1+(j+(q>0?1:3)+(s>0?1:0))%4);
     if(q===s)palm(b,c,d,u,z-2.531,j*71);
    }
    panel(b,2+j,s*10.21,2.256,z-.916,2.08,.379,-s*H);
   }
   frame(s*13.426,5.21,6.236,.101,true);
   frame(s*19.591,5.21,2.402,.101,false);
   // The two corridors also serve walk-through records and visitor bays.
   for(let j=-1;j<=1;j++){
    const k=s*4.64+2.33*j;
    solid(d,'archive run',k,-16.914,2.307,2.21,.652);
    b.box(oak,k,1.105,-16.914,2.307,2.21,.652,wood);
    for(let i=-1;i<=1;i++){
     b.box(i===0?green:cream,k+i*.751,1.096,-16.571,.738,2.141,.027,blank);
     c.metal(steel,k+i*.751+.245,1.102,-16.541,.028,.27,.046);
    }
   }
   a.box(cream,s*5.67,1.86,-9.916,6.4,3.72,.14,blank);
   solid(d,'visitor office',s*5.67,-9.916,6.4,3.72,.14);
   office(a,b,c,d,s*5.63,-13.583,3);
   panel(b,s>0?5:3,s*5.67,2.05,-9.819,2.77,.493);
   picture(b,s*20.761,1.812,-5.315,2.11,1.26,-s*H,1);
  }
 }
 const vendX=13.7,kioskX=14.9,front=6.21,capacity=24;
 // Batch in shelf order, six per colour. On payment the last visible
 // tin moves from the indexed rack to an identical one-tin draw range.
 const tinColors=[0x3d8163,0xce613a,0xedab43,0x446c98],tinHalf=.0985;
 const slot=i=>vendX-.374+i%6*.119,shelf=i=>.620+Math.floor(i/6)*.309;
 const canBody=review?new T.CylinderGeometry(1,1,1,16,1,true):null;
 const canRim=review?new T.CylinderGeometry(1,1,1,16):null;
 const band=review?grid(4,1,(u,v)=>[Math.sin(H*(u-.5)),v-.5,Math.cos(H*(u-.5))]):null;
 function tin(out,x,y,z,row){
  out.add(canBody,'wood',tinColors[row],x,y,z,.042,.181,.042);
  for(const s of sides)out.add(canRim,'metal',steel,x,y+s*.0945,z,.042,.008,.042);
  out.add(band,'wood',0xffffff,x,y,z,.0425,.036,.0425,[1927,190,118,72]);
 }
 function lift(c,d,x,z){
  // An empty carriage rises in the clear channel between the stock
  // and glass. The last 101 mm of shelf travel feeds the selected tin.
  for(const s of sides)c.metal(steel,x-.07+s*.375,.855,z+.344,.012,1.47,.027);
  c.metal(graphite,x-.07,.11725,z+.344,.726,.0345,.096);
  c.metal(ink,x-.07,.544,z+.224,.81,.100,.11);
  const tray=batch(d.root,d.materials,'Dispenser carriage',3);
  tray.metal(steel,0,-.009,0,.738,.018,.096);
  tray.metal(graphite,0,-.011,.047,.737,.011,.004);
  d.tray=tray.finish();
  const can=batch(d.root,d.materials,'Vending lift',3);
  for(let i=0;i<4;i++)tin(can,0,0,0,i);
  d.can=can.finish();
 }
 function moveTin(d){
  const t=d.elapsed??0,i=Math.min(capacity-1,d.stock),row=Math.floor(i/6);
  // The loaded cosine descent is 0.90 s. Peak downward acceleration
  // from the highest shelf is 8.5 m/s² so the can stays on the tray.
  const ease=v=>.5-.5*Math.cos(pi*Math.max(0,Math.min(1,v)));
  const rise=ease(t/.36)-ease((t-.56)/(delivered-.56));
  const level=.1525+(shelf(i)-.1525)*rise;
  d.tray.position.set(vendX-.07,level,front-.060);
  d.can.position.set(slot(i),(t<.56?shelf(i):level)+tinHalf,front-.161+.101*ease((t-.36)/.20));
  for(const {geometry:g} of d.can.children)g.setDrawRange(row*g.index.count/4,g.index.count/4);
  refreshScreens(d);
 }
 function machines(b,c,d){
  const x=vendX,z=front-.404;
  solid(d,'drinks',x,z,1.048,1.963,.813);
  pad(b,x,z,2.14,1.41);
  b.metal(ink,x,.99,z-.115,1.03,1.933,.564);
  for(const s of sides){
   b.metal(graphite,x+.493*s,.994,z+.245,.043,1.922,.277);
   b.add(cube,'opal',0xdaf2ff,x-.082+s*.361,1.20,z+(review?.215:.294),.014,1.286,.018);
  }
  b.metal(steel,x+.414,.982,z+.329,.163,1.945,.131);
  for(const dy of review?[.051,1.877]:[.051,.544,1.877])b.metal(ink,x-.069,dy,z+.273,.826,.10,.251);
  for(const dx of [-.411,.411])b.metal(ink,x+dx,.049,z,.128,.098,.663);
  b.metal(ink,x-.07,.294,z+.231,.809,.392,.09);
  if(review)lift(c,d,x,z);
  else{
   for(const s of sides)b.metal(ink,x-.07+s*.346,.299,z+.331,.107,.399,.135);
   b.metal(graphite,x-.07,.128,z+.31,.598,.049,.176);
  }
  b.add(plane,'glass',0xbbdbdf,x-.067,1.191,z+.394,.822,1.322);
  b.metal(ink,x+.406,1.216,z+.394,.12,.447,.017);
  face(c,review?screens.vend:register,x+.406,1.346,z+.404,.102,.081,null,'display');
  for(let i=0;i<12;i++)c.metal(steel,x+.375+i%3*.031,1.04+Math.floor(i/3)*.051,z+.407,.024,.023,.009);
  const stock=batch(d.root,d.materials,'Chilled drinks',3);
  for(let i=0;i<4;i++){
   const y=.608+i*.309;
   if(review)c.metal(graphite,x-.07,y,z+.230,.77,.024,.124);
   else c.metal(graphite,x-.07,y,z+.281,.77,.024,.225);
   for(let j=0;j<6;j++){
    if(review){tin(stock,slot(i*6+j),shelf(i*6+j)+tinHalf,z+.243,i);continue;}
    const u=x-.374+j*.119;
    stock.add(rod,'glass',0xc3efff,u,y+.131,z+.27,.047,.233,.047);
    stock.add(rod,'wood',[0x3d8163,0xce613a,0xedab43,0x446c98][i],u,y+.116,z+.27,.048,.147,.048,blank);
    stock.add(rod,'metal',steel,u,y+.242,z+.27,.029,.023,.029);
    face(stock,[1927,190,118,72],u,y+.119,z+.319,.063,.042);
   }
  }
  d.rack=stock.finish();
  panel(c,8,x-.072,1.878,z+.387,.633,.101);
  const u=kioskX;
  solid(d,'ticket terminal',u,z+.091,.548,1.63,.519);
  pad(b,u,z,1.3,.95);
  b.metal(steel,u,.028,z+.091,.54,.056,.519);
  soft(b,'enamel',cream,u,.59,z+.112,.509,1.118,.328,.022,blank);
  soft(b,'enamel',cream,u,1.363,z+.043,.516,.532,.28,.026,blank,[-.24,0,0]);
  b.metal(ink,u,1.398,z+.181,.438,.419,.027,[-.24,0,0]);
  face(c,review?screens.ticket:reader,u,1.401,z+.196,.401,.375,[-.24,0,0],'display');
  b.metal(ink,u,.944,z+.28,.194,.051,.078);
  if(!review){
   const can=batch(d.root,d.materials,'Vending lift',3);
   can.add(new T.CylinderGeometry(.047,.047,.19,16),'wood',white,0,0,0,1,1,1,canLabel);
   for(const s of sides)can.add(rod,'metal',steel,0,s*.093,0,.047,.008,.047);
   d.can=can.finish();d.can.position.set(x-.07,.254,z+.341);
  }
  const paper=batch(d.root,d.materials,'Thermal feed',3);
  paper.box(white,0,-.064,.026,.097,.131,.004,blank,[-.365,0,0]);
  for(let j=0;j<8;j++)paper.box(graphite,0,-.018-.011*j,.014+.0042*j,.057,.002,.003,blank);
  d.paper=paper.finish();d.paper.position.set(u,.937,z+.315);
  palm(b,c,d,12.44,5.873,67,true);
  b.turn('metal',steel,11.539,0,5.844,[[.229,0],[.231,.822],[.22,.861],[.146,.861],[.136,.727]],18);
  b.add(rod,'metal',ink,11.539,.728,5.844,.147,.02,.147);
  face(c,[1918,8,128,157],11.539,.592,6.078,.151,.178);
  for(const y of [.042,.782])b.turn('metal',graphite,11.539,y,5.844,[[.232,0],[.232,.018]],16);
  b.metal(steel,u+.16,.944,z+.283,.069,.087,.028);
  b.metal(ink,u+.16,.954,z+.29,.053,.056,.022);
  b.add(cube,'opal',0x74c79a,u+.162,.921,z+.304,.038,.006,.008);
  solid(d,'return bin',11.539,5.844,.46,.861,.46);
  for(const s of sides){
   b.box(cream,s*13.432,1.863,5.277,6.185,3.716,.028,blank);
   picture(b,s*13.437,2.166,5.325,5.983,2.225);
  }
 }
 // Select whole segments by retaining the shared vertex streams. Each
 // branch changes at most 84 tiny indices when a ticket is collected.
 function ticketDisplay(d){
  const shown=['1011111','0000011','1111001','1110011','0100111',
   '1110110','1111110','0010011','1111111','1110111'];
  const text=String(d.number).padStart(2,'0').slice(-2);
  const g=d.counter.children[0].geometry,indices=[];
  for(let i=0;i<14;i++)if(shown[text[i<7?0:1]][i%7]==='1'){
   const j=i*4;indices.push(j,j+2,j+1,j+2,j+3,j+1);
  }
  if(!g.index||g.index.count!==84)g.setIndex(new T.Uint16BufferAttribute(new Uint16Array(84),1));
  g.index.array.set(indices);g.index.needsUpdate=true;g.setDrawRange(0,indices.length);
 }
 const delivered=1.46,printed=.85;
 function pose(d){
  // Only the internal lift is driven. No protruding door sweeps the player.
  for(const {geometry:g} of d.rack.children)g.setDrawRange(0,d.stock*g.index.count/capacity);
  d.can.children.forEach(m=>m.visible=d.elapsed!==null);
  if(review)moveTin(d);
  else{
   const f=Math.min(1,Math.max(0,((d.elapsed??0)-.75)/.71));
   d.can.position.y=.372-.121*f*f;
   d.can.position.z=front-.074+.013*f;
  }
  d.paper.scale.y=d.paper.scale.z=Math.max(.001,Math.min(1,(d.ticket??0)/printed));
  d.paper.children.forEach(m=>m.visible=d.ticket!==null);
 }
 function advance(d,dt){
  if(!d.powered)return false;
  let dirty=false;
  if(d.elapsed!==null&&d.elapsed<delivered){d.elapsed=Math.min(delivered,d.elapsed+dt);dirty=true;}
  if(d.ticket!==null&&d.ticket<printed){d.ticket=Math.min(printed,d.ticket+dt);dirty=true;}
  if(dirty)pose(d);return dirty;
 }
 const sites=[],local=new T.Vector3();
 function update(dt){
  for(const root of sites){
   const d=root.userData,p=root.position,on=cityPowerAt(p.x,p.z);
   if(d.powered!==on)setPower(root,on);
   advance(d,dt);
   for(const {node} of d.loose)node.userData.screenBounds.setFromCenterAndSize(node.position,d.extents);
  }
 }
 function interaction(pos){
  for(const root of sites){
   const d=root.userData;
   if(Math.abs(pos.y-root.position.y)>.81||Math.abs(pos.x-root.position.x)>18||Math.abs(pos.z-root.position.z)>21)continue;
   root.worldToLocal(local.copy(pos));
   if(local.z<front-.06||local.z>front+1.21)continue;
   const drink=Math.abs(local.x-vendX)<.59;
   if(!drink&&Math.abs(local.x-kioskX)>.59)continue;
   const ready=drink?d.elapsed===delivered:d.ticket===printed;
   const busy=drink?d.elapsed!==null:d.ticket!==null;
   const label=ready?(drink?'TAKE DRINK':'TAKE TICKET'):!d.powered?'NO POWER':busy?
    (drink?'DISPENSING':'PRINTING'):drink?(d.stock?'BUY DRINK · $2':'SOLD OUT'):'CHECK IN';
   // A repeated callback from one press cannot buy the next item.
   let handled=false;
   return {label,fn:()=>{
    if(handled)return;
    handled=true;
    if(drink&&d.elapsed===delivered){
     d.elapsed=null;player.hp=Math.min(100,player.hp+3);toast('Cool drink',1300);
    }else if(!drink&&d.ticket===printed){
     d.ticket=null;d.number=d.number%99+1;ticketDisplay(d);
     toast('Ticket '+String(d.number).padStart(2,'0')+' · Reception',1800);
    }else if(!cityPowerAt(root.position.x,root.position.z))return toast('Awaiting power',1100);
    else if(drink){
     if(d.elapsed!==null||!d.stock)return;
     if(!payAtCounter(root.position.x,root.position.z,'DRINK','Cold drink',2,0))return;
     d.elapsed=0;d.stock--;
    }else if(d.ticket===null)d.ticket=0;
    pose(d);
   }};
  }
  return null;
 }
 // The Workshop needs a street wall and the first flight. The live shell
 // already contains both and owns the operating door and the twelve sashes.
 function studyShell(d){
  const a=batch(d.root,d.materials,'Workshop street wall and stair',1);
  for(const s of sides){
   a.box(cream,10.945*s,3.545,17.413,20.11,.417,.16);
   for(const x of [1.106,20.79])a.box(cream,x*s,1.872,17.414,.416,3.744,.16);
   for(let i=0;i<=12;i++)a.metal(graphite,s*(1.315+i*19.265/12),1.681,17.439,.051,3.297,.102);
   a.add(plane,'glass',0xafd0d5,s*10.948,1.689,17.444,19.26,3.307);
  }
  a.box(cream,0,2.95,17.414,1.79,1.545,.16);
  a.box(0xbebcba,0,-.057,20.49,42,.109,6);
  for(let j=0;j<11;j++){
   const y=(j+1)*1.945/11;
   a.box(0xbbb9b3,2.23-j*.325,y-.129,-.681,.325,.245,1.248);
   a.box(0xbbb9b3,-1.02+j*.325,y+1.816,.681,.325,.245,1.248);
  }
  a.box(cream,-1.7875,1.868,0,1.21,.142,2.61);
  for(const s of sides)for(const t of sides){
   const z=.681*s+.589*t;
   a.line(graphite,[2.3925,1.869+(s>0?2.918:-.972),z],[-1.1825,2.843,z],.031);
   a.line(graphite,[2.3925,s>0?4.168:.279,z],[-1.1825,2.228,z],.018);
   if(t>0)a.box(cream,.605,s>0?2.803:.857,.681*s,4.071,.178,1.206,blank,[0,0,s*.498]);
  }
  // Ceiling support around the first flight. The upper floor isn't
  // present in the inspection scene, so close the view up to sky.
  a.box(cream,0,6.9,0,12,.16,12,blank);
  for(const s of sides){
   a.box(cream,0,5.349,2.18*s,6.22,3.19,.091,blank);
   a.box(cream,3.06*s,5.349,0,.091,3.19,4.34,blank);
   for(const t of sides)for(const j of [0,4,8,10]){
    const x=s>0?-1.02+j*.325:2.23-j*.325;
    const y=(s>0?1.945:0)+(j+1)*1.945/11;
    a.metal(graphite,x,y+.403,.681*s+.589*t,.036,.837,.036);
   }
   a.metal(graphite,-2.349,2.394,s*1.24,.043,.923,.043);
  }
  a.metal(graphite,-2.349,2.84,0,.051,.049,2.536);
  a.finish();
  const leaf=batch(d.root,d.materials,'Glass entrance',1);
  for(const s of sides){
   leaf.metal(graphite,.864+s*.819,1.079,0,.085,2.158,.058);
   leaf.metal(graphite,.864,1.079+s*1.027,0,1.56,.102,.058);
  }
  leaf.metal(steel,1.546,1.071,0,.042,.396,.105);
  leaf.add(plane,'glass',0xaad0e6,.864,1.079,0,1.56,1.966);
  d.door=leaf.finish();d.door.position.set(-.864,-.006,17.485);
 }
 function setDoor(root,phase){root.userData.door.rotation.y=phase*pi*.54;}
 let template;
 function build(city=false,variant=0){
  const root=new T.Group(),m=finishes(variant),d=root.userData;
  root.name=title;
  Object.assign(d,{root,materials:m,bounds:[],loose:[],lamps:[],extents:new T.Vector3(2,2,2)});
  if(city&&template){
   // Only the colour, service record, placement and moving parts differ.
   // Each copy keeps its own transforms and shares the full indexed buffers.
   const src=template.userData;
   function copy(o){
    const node=new T.Group();node.name=o.name;node.userData.range=o.userData.range;
    for(const part of o.children){
     const mesh=part.clone();
     mesh.material=m[Object.keys(src.materials).find(k=>src.materials[k]===part.material)];
     node.add(mesh);
    }
    root.add(node);return node;
   }
   for(const node of template.children)if(node!==src.can&&node!==src.paper&&node!==src.rack&&node!==src.counter&&node!==src.tray)copy(node);
   d.rack=copy(src.rack);d.counter=copy(src.counter);
   d.can=copy(src.can);d.can.position.set(vendX-.07,.254,front-.063);
   if(review)d.tray=copy(src.tray);
   // Draw ranges are per dispenser. The underlying buffers remain shared.
   for(const mesh of [...d.rack.children,...d.counter.children,...(review?d.can.children:[])]){
    const src=mesh.geometry,g=new T.BufferGeometry();
    for(const [k,a] of Object.entries(src.attributes))g.setAttribute(k,a);
    if(mesh.parent!==d.counter)g.setIndex(src.index);g.boundingSphere=src.boundingSphere;
    mesh.geometry=g;
   }
   d.paper=copy(src.paper);d.paper.position.set(kioskX,.937,front-.089);
   d.bounds=src.bounds.map(b=>b.name==='landing support'&&b.x0>0?{...b,x0:-b.x1,x1:-b.x0}:b);
   d.lamps=src.lamps;
   for(const f of src.loose)loose(d,copy(f.node),f.name,f.x,f.z,f.yaw,f.size,f.mass);
  }else{
   const a=batch(root,m,'Terrazzo, partitions and luminous ceiling',2);
   const b=batch(root,m,'Oak reception, indexed seating and fittings',3);
   const c=batch(root,m,'Service equipment and appointments',3);
   envelope(a,b,c,d);reception(a,b,c,d);lounges(b,c,d);offices(a,b,c,d);machines(b,c,d);
   for(const part of [a,b,c])part.finish();
   if(city)template=root;else studyShell(d);
  }
  if(variant){
   root.getObjectByName('Half landing support').rotation.y=pi;
   d.bounds=d.bounds.map(b=>b.name==='landing support'?{...b,x0:-b.x1,x1:-b.x0}:b);
  }
  d.elapsed=null;d.ticket=null;d.stock=capacity;d.number=0;
  delete d.root;ticketDisplay(d);setPower(root,true);pose(d);return root;
 }
 function fits(r,settings){
  const core=settings.structure?.core;
  return !!(settings.hospital&&settings.rooms!==false&&['E','W'].includes(settings.selected?.[0])&&
   Math.abs(r.x1-r.x0-35)<.001&&Math.abs(r.z1-r.z0-42)<.001&&
   Math.abs(settings.ceiling-4.04)<.001&&Math.abs(settings.base-.15)<.001&&
   core&&!core.alongX&&Math.abs(core.run-3.575)<.001);
 }
 function place(block,r,settings){
  if(!fits(r,settings))return false;
  const side=settings.selected[0],yaw=SIDEANG[side];
  const root=build(true,side==='W'?1:0),d=root.userData;
  root.position.set((r.x0+r.x1)/2,settings.base+.006,(r.z0+r.z1)/2);root.rotation.y=yaw;
  scene.add(root);sites.push(root);root.updateMatrixWorld(true);
  const M=root.matrixWorld;
  for(const b of d.bounds)addRoomCollider(block,M,b.x0,b.x1,-b.z1,-b.z0,b.h+root.position.y,b.y0+root.position.y);
  for(const [x,y,z] of d.lamps){
   const p=new T.Vector3(x,y,z).applyMatrix4(M);
   INTERIORS.emitters.push({x:p.x,y:p.y,z:p.z,colour:0xfff2de,reach:7.3,intensity:1.02,floorY:settings.base});
  }
  for(const f of d.loose){
   const node=f.node;
   f.x=node.position.x;f.z=node.position.z;f.yaw=node.rotation.y;
   scene.attach(node);
   const p=node.position;
   registerLooseFixture(node,f.name,p.x,p.y,p.z,f.yaw+yaw,f.size,f.mass);
   node.userData.screenBounds=new T.Box3().setFromObject(node);
   globalThis.CityView?.screen(node,node.userData.screenBounds,3);
  }
  for(const node of root.children){
   const box=review&&(node===d.can||node===d.tray)?
    new T.Box3(new T.Vector3(vendX-.45,.13,front-.21),new T.Vector3(vendX+.32,1.75,front)).applyMatrix4(M):
    new T.Box3().setFromObject(node);
   globalThis.CityView?.screen(node,box,node.userData.range);
  }
  setPower(root,cityPowerAt(root.position.x,root.position.z));
  return true;
 }
 const layout={
  title,size:[42,3.78,35],span:26,build:()=>build(),
  lamps:[[0,3.22,11.54],[13.9,3.13,12.48],[13.77,3.12,7.61],[15.2,3.22,1.19]],
  views:[
   ['Entrance',[0,1.575,17.18],[0,1.504,10.42],66],
   ['Counter',[3.823,1.516,15.692],[.302,1.289,12.187],57],
   ['Reverse',[.14,1.611,9.934],[0,1.248,12.605],66],
   ['Window',[15.164,1.612,21.433],[15.114,1.362,12.232],57],
   ['Seats',[9.028,1.112,9.291],[7.812,.712,10.866],51],
   ['Drinks',[15.842,1.479,9.549],[13.361,1.206,5.796],51],
   ['Office',[15.079,1.583,4.453],[15.43,1.187,1.821],59],
   ['Stair',[6.183,1.657,5.66],[1.75,1.369,.316],60]
  ],proof:[0,1,3,5],
  advance(root,dt,index){
   const d=root.userData;
   if(index===5&&d.elapsed===null&&d.powered){d.elapsed=0;d.ticket=0;d.stock--;pose(d);}
   if(index!==5&&d.elapsed!==null){d.elapsed=d.ticket=null;d.stock++;pose(d);return true;}
   return advance(d,dt);
  }
 };
 return {fits,place,layout,interaction,update,setPower,setDoor};
})();
