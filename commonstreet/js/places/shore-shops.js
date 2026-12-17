/* Seabreeze Flats & Vinyl House, blocks (15,9) and (15,10).
 * See Coastal Renewal/References/{seabreeze,vinyl}.png. Unlike the photos,
 * each floor is 38.25 x 36 m, with three entrances. Origin at its NW corner.
 * Local +Z points out of a fixture. Dimensions in m, times in s.
 * Fixed millwork is bolted to the slab. The loose bays and sofa are city
 * assemblies. Labels describe display stock, not separate inventory items. */
globalThis.ShoreShops=(()=>{
 const T=THREE,pi=Math.PI,H=pi*.5,W=38.25,D=36,sides=[-1,1];
 // Keep the floor study on the loopback city and Workshop until both
 // entry routes and the listening station have passed a filmed review.
 const study=typeof location!=='undefined'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)
  &&new URLSearchParams(location.search).get('vinyl')==='review';
 const navy=0x172a40,green=0x29534b,ink=0x282829,brass=0xc59652,cream=0xf8e9c8,
  steel=0xaaa99e,oak=0xcb9556,walnut=0x925331,white=0xffffff;
 const titles=['Harbor Lights','Tidal Forest','Salt & Brass','Dune Hymns','Night Ferry','Low Sun',
  'Tide Tables','Half Past Six','The Jetty','Foam Lines','Deep Water','Cape Jasmine',
  'Shallows','Cloud Break','On the Pier','Moon Garden','Shore Leave','Flood Tide',
  'Sea Smoke','Little Lantern','Evening Tide','Rising Wind','Fire Coral','Orange Grove'];
 const genres=['ROCK','JAZZ','SOUL','FOLK','ELECTRONIC','LOCAL','USED','NEW LPs'];
 const food=['OATS','PLUM','TEA','COCOA','SALT','RYE','PASTA','FLOUR','MILK','SODA','JUICE','LIME',
  'RICE','BEANS','COFFEE','HONEY','JAM','CIDER','PEACH','OLIVE','SAGE','BASIL','SOUP','OIL'];
 const notices=['ORANGES','PEARS','LEMONS','LIMES','CARROTS','GROCERIES','FRESH','CHILLED'];
 const crops=[0xf28617,0xc5b435,0xfed23b,0x84ac33,0xe66d22];
 const card=i=>[i%8*192+3,Math.floor(i/8)*192+3,186,186];
 const tag=i=>[1540,4+68*i,504,60],grain=[4,580,504,248],paper=[540,586,52,62],
  banner=[4,836,1016,184],digits=[1032,842,476,168],mottle=[1539,579,500,244],
  ribs=[531,687,78,134],receiver=[639,582,378,120],priceList=[639,707,378,120],lines=[1028,581,500,246],logo=[1539,837,500,182];
 // A small fourth tier of the printed sheet holds price cards. They
 // belong to the shelf edge even when a product is temporarily absent.
 const price=index=>[1540+100*(index%5),549,91,23];
 const sites=[],listening={x:5,z:26},lamps=[];
 for(const x of [2.4,8.25,14.6,20.8,26.8,33.7])for(const z of [3,9,15,21,27,33]){
  if(z===9&&x<8)continue;
  lamps.push([x,2.61,z]);
 }
 function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 }
 function sheet(width,height,paint){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const g=c.getContext?.('2d');if(!g)return null;
  paint(g);
  const m=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);m.encoding=T.sRGBEncoding;m.anisotropy=4;return m;
 }
 function artwork(vinyl){
  return sheet(2048,1024,g=>{
   const rnd=random(vinyl?479:645);
   const colors=['#193557','#d85b33','#ebbf7a','#6c917d','#532f40','#e8d3b2','#25484b','#a23c26'];
   const pale='#fff2ce',dark=vinyl?'#152639':'#163d37',accent=vinyl?'#f18036':'#efd8a5';
   const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
   function label(c,t,x,y,font,w){
    g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y,w);
   }
   function oval(c,x,y,a,b=a,r=0){
    g.beginPath();g.ellipse(x,y,a,b,r,0,2*pi);g.fillStyle=c;g.fill();
   }
   function line(c,w,p){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const pt of p)g.lineTo(...pt);g.stroke();
   }
   function crop(x,y,w,h,draw){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore();
   }
   rect('#fff',0,0,2048,1024);
   // Original covers. Lithographic coastlines, sailboats, kelp, flowers,
   // and ink prints. The market has its own product wrappers and weeklies.
   for(let i=0;i<24;i++)crop(i%8*192,Math.floor(i/8)*192,192,192,()=>{
    const j=(i*5+Math.floor(i/8))%8,bg=colors[j],fg=[2,5].includes(j)?dark:pale;
    rect(bg,0,0,192,192);
    if(!vinyl&&i<20){
     rect(fg,10,10,172,2);rect(fg,10,180,172,2);
     rect(pale,2,41,188,49);label(dark,food[i],96,66,'bold 36px Georgia',167);
     label(fg,'SEABREEZE',96,25,'bold 14px Arial',143);
     for(let k=0;k<5;k++)oval(colors[(i+3)%8],96,128,13,33,k*pi/5);
     oval(pale,96,128,10);
     label(fg,'COASTAL  •  PANTRY',96,169,'bold 11px Arial',130);
    }else{
     const mode=i%6;
     if(mode===1||mode===3){
      for(let k=0;k<9;k++){
       let x=rnd()*210,y=216,a=rnd()*2-1;
       for(let n=0;n<11;n++){
        const nx=x+Math.sin(a)*15,ny=y-14;
        line(colors[(j+3)%8],2,[[x,y],[nx,ny]]);
        if(n%2)oval(mode===1?'#74a59a':'#b19e63',x+(n%4-2)*5,y,4,12,(n%4-2)*1.1);
        if(n===10||rnd()<.09){
         for(let m=0;m<5;m++)oval(mode===1?'#e9904d':'#f36534',x+7*Math.cos(1.26*m),y+7*Math.sin(1.26*m),6,5);
         oval(pale,x,y,2.8);
        }
        x=nx;y=ny;a+=rnd()-.5;
       }
      }
     }else{
      const x=36+i*31%125;
      oval(i%2?'#ffaf63':pale,x,76+i%4*9,16+i%5*3);
      for(let k=0;k<4;k++)for(let m=0;m<192;m++){
       const y=105+k*16+Math.sin(m*.037+i*2)*6+Math.cos(m*.087+k)*4+rnd()*3;
       rect(['#877864','#4d797e','#1e4966','#152d4f'][k],m,y,1,192-y);
      }
      for(let m=0;m<150;m++)rect('#fae7bd80',rnd()*192,115+rnd()*74,2+rnd()*15,rnd()*1.7);
      if(mode===4)for(const u of [34,122]){
       const y=132+(u%3)*8;
       for(let t=1;t<61;t++)rect(pale,u,y-63+t,t*.43,1);
       rect('#402a27',u-6,y,41,5);
      }
      if(mode===0)for(let m=0;m<70;m++){
       const y=132-m*.97+Math.sin(m*.3)*5+rnd()*6;
       rect('#d0995a',122+m,y,1,171-y);rect('#784e37',122+m,y+5,1,rnd()*37);
      }
     }
     if(vinyl&&i>=12){
      if(i<18){
       for(let k=0;k<14;k++)line(k%2?'#fff7deaa':'#312e2866',1.7,Array.from({length:32},(_,m)=>[6+m*6,157+k*2+4*Math.sin(m*.5+k*.52)]));
      }else{
       rect('#152639eb',4,4,184,184);
       for(let j=0;j<13;j++){
        const a=j*2*pi/13+i*.1;
        oval(colors[(i+Math.floor(j/3))%8],96+Math.cos(a)*39,106+Math.sin(a)*39,27,8,a);
       }
       oval('#f7b652',96,106,9);
      }
     }
     rect(dark,5,6,182,32);
     label(pale,vinyl?titles[i]:['WAVES','Local Food','The Coast','GARDEN'][i-20],96,23,'bold 21px Georgia',166);
    }
    for(let k=0;k<690;k++)rect(k%2?'#fff4c841':'#1c121538',rnd()*192,rnd()*192,rnd()*4,.6+rnd());
    for(const a of [3,186])rect('#f6d396a8',a,0,1,192);
   });
   (vinyl?genres:notices).forEach((s,i)=>{
    rect('#f1dfbe',1536,i*68,512,68);
    label(dark,s,1792,i*68+35,'bold 41px monospace',470);
   });
   if(vinyl&&study){
    rect('#f38636',1537,546,509,29);
    label(dark,'$14',1585,561,'bold 21px monospace',78);
    label(dark,'LISTENING   ›   SALT & BRASS   ›   33⅓',1840,561,'bold 18px monospace',388);
   }
   if(!vinyl)for(let i=0;i<5;i++){
    const u=1537+100*i;
    rect('#fcf6df',u,546,97,29);
    rect('#386350',u+4,551,6,19);
    label('#162720','$'+(1.25+i*.65).toFixed(2),u+54,561,'bold 19px Arial',68);
   }
   rect('#fae9d5',0,576,512,256);
   for(let i=0;i<830;i++){
    const x=rnd()*700-240,y=576+rnd()*256;
    line(i%3?'#4c230f36':'#603c1a21',.4+rnd()*1.8,Array.from({length:15},(_,k)=>[x+k*16,y+2.7*Math.sin(k*.83+y*.061)+rnd()*1.34+5*Math.exp(-((k-7)**2+(y-679)**2*.03)*.07)]));
   }
   for(let i=0;i<2400;i++)rect(i%2?'#ffffff88':'#55341635',rnd()*506,576+rnd()*256,1+rnd()*7,.3+rnd()*1.6);
   for(let i=0;i<8400;i++)rect(i%3?'#45362131':'#7167622b',1536+rnd()*512,576+rnd()*256,1+rnd()*3,rnd()*2);
   if(study){
    // The veneer strokes cross the edge of their swatch. Reserve a
    // neutral pad for unprinted steel and moulded resin after the grain.
    rect('#faf9f6',523,577,92,96);
    const speck=random(252);
    for(let i=0;i<1700;i++)rect(i%3?'#655f5512':'#fffefa47',527+84*speck(),579+90*speck(),.85,.62);
   }
   for(let y=682;y<831;y+=9)rect('#886648',520,y,101,1.5);
   rect('#261f18',633,578,388,128);
   for(let i=0;i<65;i++)rect('#b4c497',648+i*5.6,619,2,i%8?10:22);
   for(let i=0;i<9;i++)label(pale,String(88+i*2),650+i*44,601,'16px Arial',29);
   rect('#ef662e',846,595,4,53);
   label('#e8e0be','FM   •   S T E R E O    220',829,670,'20px monospace',345);
   rect(vinyl?'#cf6125':'#e8dac0',635,704,388,128);
   label(dark,vinyl?'LOCAL PRESSINGS':'SEASONAL FRUIT',828,743,'bold 31px Arial',355);
   label(dark,vinyl?'$14  /  LP':'$5  /  BAG',828,794,'bold 37px Georgia',351);
   for(let x=1024;x<1536;){
    const w=4+rnd()*6;
    rect(colors[Math.floor(rnd()*8)],x,576,w,256);rect('#08090a',x,576,1.9,256);
    rect(pale,x+2,593+rnd()*21,w*.47,22);x+=w;
   }
   rect(dark,0,832,1024,192);
   for(const y of [842,1013])rect(accent,10,y,1004,3);
   label(pale,vinyl?'COASTAL VINYL':'SEABREEZE MARKET',512,925,'bold 104px Arial',946);
   rect('#172421',1024,832,512,192);
   label('#a4f0b4',vinyl?'LP     $14.00':'FRUIT   $5.00',1280,932,'bold 63px monospace',465);
   rect(dark,1536,832,512,192);
   if(vinyl)for(let k=0;k<7;k++){
    const radius=35+k*19;
    line(accent,8,Array.from({length:59},(_,i)=>[1792+radius*Math.cos(i*pi/58),1005-radius*Math.sin(i*pi/58)]));
   }else for(const y of [898,954]){
    line(accent,13,Array.from({length:86},(_,i)=>[1578+5*i,y+16*Math.sin(i*pi/21)]));
   }
  });
 }
 // A repeating finish, with a separate low resolution contact map on UV2.
 function floor(root,vinyl,solids){
  const rnd=random(971),n=vinyl?48:8,u=512/n;
  const map=sheet(512,512,g=>{
   g.fillStyle=vinyl?'#9a8669':'#9a886b';g.fillRect(0,0,512,512);
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const stripe=vinyl?[1,3,44,46].includes(i)||[1,46].includes(j):(i%4===0||j%4===0)&&((i+j)%4<2);
    g.fillStyle=stripe?(vinyl?'#343231':'#6c8375'):(vinyl?'#d8c8ae':'#d8c29d');
    g.fillRect(i*u+.5,j*u+.5,u-1,u-1);
    g.fillStyle='rgba(62,47,25,'+rnd()*.15+')';g.fillRect(i*u,j*u,u,u);
   }
   for(let i=0;i<17300;i++){
    g.fillStyle=i%2?'#f9f2d153':'#2a1c103c';g.fillRect(512*rnd(),512*rnd(),.6+rnd()*2,.6+rnd());
   }
  });
  if(map){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(12,12);}
  const ao=sheet(512,512,g=>{
   g.fillStyle='#fff';g.fillRect(0,0,512,512);
   for(const b of solids){
    for(let i=0;i<7;i++){
     const p=i*.063;
     g.fillStyle='#00000014';
     g.fillRect((b.x0-p)*512/W,(b.z0-p)*512/D,(b.x1-b.x0+2*p)*512/W,(b.z1-b.z0+2*p)*512/D);
    }
   }
  });
  if(ao)ao.encoding=T.LinearEncoding;
  const geo=vinyl&&study&&globalThis.VinylLift?VinylLift.floorFinish(W,D):new T.PlaneGeometry(W,D);
  geo.setAttribute('uv2',geo.attributes.uv);geo.rotateX(-H);
  const m=new T.MeshStandardMaterial({map,aoMap:ao,roughness:vinyl?.57:.46,bumpMap:map,bumpScale:.00067,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const mesh=new T.Mesh(geo,m);mesh.name=vinyl?'Tessellated stone':'Inlaid linoleum';
  mesh.position.set(W/2,.002,D/2);mesh.receiveShadow=true;root.add(mesh);
 }
 // One matrix, linear tint and UV rectangle per instance. Appearance is
 // independent of the fixed collision plan. Farther tiers omit small parts.
 function builder(vinyl,root){
  const map=artwork(vinyl),groups=new Map(),scratch=new T.Matrix4(),local=new T.Matrix4();
  const geometries={box:new T.BoxGeometry(),plane:new T.PlaneGeometry(),round:new T.CylinderGeometry(.5,.5,1,9),
   melon:new T.SphereGeometry(.5,8,5),shadow:new T.CircleGeometry(.5,8),shade:new T.CylinderGeometry(.17,.5,1,15),sphere:new T.SphereGeometry(.5,15,10),
   band:new T.TorusGeometry(.473,.037,6,20,pi),carrot:new T.CylinderGeometry(.5,.09,1,6),
   bottle:new T.LatheGeometry([[.50,0],[.50,.198],[.164,.243],[.164,.274],[0,.274]].map(a=>new T.Vector2(...a)),6)};
  if(study){
   // One level underside and a sloping bearing face. Alter shared box
   // positions before instancing to keep the side elevations closed.
   const body=geometries.keybed=geometries.box.clone();
   const panel=body.attributes.position;
   for(let i=0;i<panel.count;i++)if(panel.getY(i)>0)
    panel.setY(i,.5+panel.getZ(i)*keys.depth*Math.tan(keys.pitch)/keys.rise);
   body.computeVertexNormals();
   const cap=geometries.keycap=new T.BoxGeometry(1,1,1,1,3,1),pos=cap.attributes.position;
   for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),scale=y>.4?.88:y>0?.98:1;
    pos.setXYZ(i,pos.getX(i)*scale,y,pos.getZ(i)*scale);
   }
   cap.computeVertexNormals();
  }
  // The pear tapers up from a full lower body.
  geometries.pear=geometries.melon.clone();
  const pp=geometries.pear.attributes.position;
  for(let i=0;i<pp.count;i++){
   const y=pp.getY(i),r=y<0?1.02:.95-.95*y;
   pp.setXYZ(i,pp.getX(i)*r,y,pp.getZ(i)*r);
  }
  geometries.pear.computeVertexNormals();
  if(study&&vinyl){
   // Strain relief, seven relaxed coils, then a straight run into the
   // cable gland. The cable stays behind the lid and stylus sweep.
   const path=[new T.Vector3(0,1.51,0),new T.Vector3(0,1.41,0)];
   for(let i=0;i<=70;i++){
    const a=i*pi/5;
    path.push(new T.Vector3(.014*Math.cos(a),1.383-i*.004,.014*Math.sin(a)));
   }
   path.push(new T.Vector3(0,1.06,0),new T.Vector3(0,.896,0));
   geometries.lead=new T.TubeGeometry(new T.CatmullRomCurve3(path),94,.00285,6,false);
   const run=[[.928,-.117],[.928,-.159],[.919,-.196],[.897,-.213],[.871,-.217]];
   geometries.feed=new T.TubeGeometry(new T.CatmullRomCurve3(run.map(([y,z])=>new T.Vector3(0,y,z))),12,.0034,6,false);
   // The spines run across each bay. Turn only the upper UV island,
   // keeping stripes vertical on the side edges of the closed copies.
   const stack=geometries.stack=geometries.box.clone(),{uv,normal}=stack.attributes;
   for(let j=0;j<uv.count;j++)if(normal.getY(j)>.5)uv.setXY(j,uv.getY(j),uv.getX(j));
  }
  // Boxes rest on solid shelves. Omit the unseen underside, rear and front
  // under the printed wrapper. The other three faces carry its paper tint.
  geometries.carton=geometries.box.clone();
  geometries.carton.setIndex(Array.from(geometries.box.index.array.slice(0,18)));
  const materials={};
  for(const [kind,roughness,metalness] of [['print',.67,.02],['metal',.36,.63],['lit',.34,.08],['fruit',.45,0],['glass',.13,.34]]){
   const m=new T.MeshStandardMaterial({map,roughness,metalness});
   if(kind==='glass')Object.assign(m,{transparent:true,opacity:.22,depthWrite:false});
   if(kind==='lit'){m.emissive.setHex(vinyl?0xff9951:0xffc481);m.emissiveMap=map;}
   m.name=kind;
   m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 printArea;')
     .replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_UV\n vUv = printArea.xy + vUv * printArea.zw;\n#endif');
   };
   materials[kind]=m;
  }
  root.userData.lens=materials.lit;
  function frame(x,z,yaw=0){
   const base=new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z);
   function add(shape,mat,color,u,y,v,w,h,d,uv=paper,tier=0,rx=0,ry=0,rz=0){
    const key=shape+'/'+mat+'/'+tier;
    if(!groups.has(key))groups.set(key,{shape,mat,tier,transforms:[],tints:[],rects:[]});
    const b=groups.get(key);
    local.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(new T.Vector3(w,h,d)).setPosition(u,y,v);
    scratch.multiplyMatrices(base,local).toArray(b.transforms,b.transforms.length);
    b.tints.push(color);b.rects.push(uv[0]/2048,1-(uv[1]+uv[3])/1024,uv[2]/2048,uv[3]/1024);
   }
   function block(c,x,y,z,w,h,d,uv=grain,t=0,rx=0){add('box','print',c,x,y,z,w,h,d,uv,t,rx);}
   function face(uv,x,y,z,w,h,t=1,rx=0,ry=0,c=white){add('plane','print',c,x,y,z,w,h,1,uv,t,rx,ry);}
   function bar(c,x,y,z,w,h,d,t=0,rx=0){add('box','metal',c,x,y,z,w,h,d,paper,t,rx);}
   function pole(c,x,y,z,w,h,t=1,rx=0,rz=0){add('round','metal',c,x,y,z,w,h,w,paper,t,rx,0,rz);}
   return {add,block,face,bar,pole};
  }
  function finish(){
   for(const [name,b] of groups){
    const g=geometries[b.shape].clone(),n=b.tints.length;
    g.setAttribute('printArea',new T.InstancedBufferAttribute(new Float32Array(b.rects),4));
    const m=new T.InstancedMesh(g,materials[b.mat],n),color=new T.Color();
    m.instanceMatrix.array.set(b.transforms);
    b.tints.forEach((c,i)=>m.setColorAt(i,color.setHex(c).convertSRGBToLinear()));
    m.name=name;m.userData.tier=b.tier;
    if(study&&name==='plane/lit/0')root.userData.readout=m;
    m.castShadow=b.tier===0&&b.mat!=='lit'&&b.mat!=='glass'&&b.shape!=='plane';
    m.receiveShadow=true;root.add(m);
   }
  }
  return {frame,finish};
 }
 function produce(a,n,rnd,counts){
  const {add,block,bar,pole,face}=a;
  for(const s of sides){
   for(const v of [-.29,.29])block(green,s*1.193,.37,v,.084,.74,.081);
   block(oak,0,.844+s*-.159,s*.385,2.64,.239,.032);
   block(walnut,0,.324,s*.289,2.458,.08,.054);
   for(let i=-2;i<=2;i++)pole(steel,i*.533,.85-s*.159,s*.407,.016,.016,2,H);
  }
  block(0x633917,0,.765,0,2.62,.049,.816,grain,0,.39);
  for(let i=0;i<6;i++)block(oak,(i-2.5)*.52,.871,0,.03,.184,.814,grain,0,.39);
  for(let i=-2;i<=2;i++){
   const x=i*.52,k=(i+2+n)%5;
   bar(brass,x,1.07,-.305,.019,.324,.018,1);
   bar(ink,x,1.178,-.305,.398,.093,.021,1);
   face(tag(k),x,1.178,-.292,.384,.085);
   for(let row=0;row<4;row++)for(let j=0;j<3;j++){
    const u=x+(j-1)*.145+(rnd()-.5)*.016,z=.259-row*.147+(rnd()-.5)*.014;
    const surface=.765+.0245/Math.cos(.39)-z*Math.tan(.39);
    const c=new T.Color(crops[k]).multiplyScalar(.86+rnd()*.14).getHex();
    const width=.133+rnd()*.011;
    const height=k===1?.166:k===4?.088:width*.974;
    const h=surface+height*.517;
    add('shadow','print',0x48240e,u,surface-.009,z+.027,.126,.112,1,paper,1,.39-H);
    if(k===4){
     add('carrot','fruit',c,u,h,z,.105,.151,.097,mottle,1,H+.39,.19);
     block(0x637234,u+.015,h-.026,z+.078,.044,.028,.021,mottle,2);
    }else{
     add(k===1?'pear':'melon','fruit',c,u,h,z,width,height,width,mottle,1,.13,rnd());
     if(k===1)bar(0x523219,u,h+.089,z+.011,.008,.027,.008,2);
    }
    counts.fruit++;
   }
   if(i%2===0){
    block(0x815630,x,.154,0,.449,.306,.438);
    face(card(12+k),x,.151,.22,.147,.14,2);
    block(ink,x,.254,.22,.175,.026,.007,paper,1);
   }
  }
 }
 function grocery(a,index,rnd,counts,cool=false){
  const {add,block,bar,face}=a,w=cool?2.34:3.38;
  const c=cool?ink:walnut;
  block(c,0,1.095,-.243,w,2.19,.051);
  for(const s of sides)block(c,s*(w/2-.034),1.095,0,.067,2.19,.538);
  block(c,0,.091,0,w,.182,.541);
  block(c,0,2.104,0,w,.179,.541);
  face(tag(cool?7:5),0,2.109,.274,.952,.141,0);
  for(let row=0;row<5;row++){
   const y=.213+.361*row,n=cool?12:17;
   block(cool?steel:oak,0,y-.019,0,w-.119,.038,.536);
   for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*(w-.149)/n,t=cool?8+(index+row+Math.floor(i/4))%4:(index+row*6+Math.floor(i/4))%20;
    if(!(i%4))face(price(t),x,y-.018,.271,.094,.025,2);
    if((17*i+row+index)%31===0)continue;
    const z=.076+rnd()*.035,h=.234+t%4*.021;
    if(cool||row===2&&index%6===0){
     const tint=[0x784433,0x737e45,0xe6953c,0xe2dcc5][t%4];
     add('bottle','fruit',tint,x,y,z,.117,1,.117,paper,1);
     face(card(t),x,y+.1,z+.059,.097,.136,1);
     counts.bottles++;
    }else{
     add('carton','print',[0xc8a36b,0x7c3b29,0x465358,0xae6654][t%4],x,y+h/2,z,.154,h,.247,paper,1);
     face(card(t),x,y+h/2,z+.125,.155,h,1);
    }
    counts.products++;
   }
  }
  if(cool){
   for(const s of sides){
    add('box','glass',0xa3cede,s*.552,1.09,.292,1.08,1.814,.016,paper,1);
    bar(ink,s*.024,1.093,.302,.035,1.857,.027);
    bar(steel,s*.102,1.148,.344,.023,.515,.036,1);
    for(const h of [.907,1.389])bar(steel,s*.102,h,.319,.02,.02,.058,1);
    add('box','lit',white,s*1.08,1.103,.246,.019,1.77,.017,paper,0);
   }
  }
 }
 function windowAlbums(a,n,counts){
  const {block,face,bar}=a;
  block(navy,0,.413,0,3.99,.825,.448);
  block(oak,0,.859,0,4.048,.068,.47);
  for(let i=0;i<8;i++){
   const x=(i-3.5)*.482,k=(i+n*7)%24;
   // Large-format sleeve posters behind standard 12-inch editions.
   block(navy,x,1.882,-.199,.465,.478,.036);
   bar(brass,x,1.28,-.199,.017,.778,.019,1);
   face(card((k+6)%24),x,1.881,-.22,.452,.452,1,0,pi);
   face(card(k),x,1.881,-.176,.452,.452,0);
   bar(brass,x,1.017,-.018,.021,.28,.024);
   bar(brass,x,.908,.107,.249,.024,.025);
   block(cream,x,1.056,.039,.321,.324,.013,paper,0,-.22);
   face(card((k+14)%24),x,1.058,.048,.321,.323,0,-.22);
   face(tag((n+i)%8),x,.857,.237,.323,.057);
   counts.sleeves+=2;
  }
  block(brass,0,1.635,-.157,3.868,.022,.053,paper);
 }
 // Record dividers sit against the central fence. A variable mix of
 // secondhand and recent pressings leans back into each supported stack.
 function recordBay(a,u,s,j,i,n,rnd){
  const {block,face,add}=a,ry=s>0?0:pi;
  const depth=.125+rnd()*.162,lean=.089+rnd()*.183;
  const split=depth*(.31+rnd()*.37),gap=rnd()<.28?.018+rnd()*.014:.003;
  let edge=.017;
  for(const d of [split,depth-split]){
   const h=.306+rnd()*.009;
   add('stack','print',white,u,.812+h/2,s*(edge+d/2),.316,h,d,lines,1);
   edge+=d+gap;
  }
  // Seat the low rear corner, then rest the upper spine on the stock.
  const sine=Math.sin(lean),cos=Math.cos(lean);
  const x=u+.009*(rnd()-.5),y=.812+.1575*cos+.0025*sine;
  const z=edge-gap+.1575*sine+.0025*cos;
  block(j%3?cream:0x9f724c,x,y,s*z,.315,.315,.005,paper,1,-s*lean);
  face(card(j),x,y+.0027*sine,s*(z+.0027*cos),.314,.314,1,-lean,ry);
  if(!(i%3)){
   const h=.359+rnd()*.009;
   block(cream,u,.812+h/2,s*.012,.304,h,.005,paper,1);
   face(tag((n+i+8)%8),u,.812+h-.023,s*.0148,.268,.034,1,0,ry);
  }
  if(j%4===1){
   const offset=.085;
   face(price(0),x+.095*s,y+offset*cos+.0031*sine,s*(z-offset*sine+.0031*cos),.07,.018,2,-lean,ry);
  }
 }
 // Collapsed kraft LP mailers. Two broad faces, folded side gussets,
 // closed foot and a shorter top lip leave the mouth open towards Ivy.
 function mailers({block,face}){
  let y=.95;
  for(let i=0;i<8;i++){
   const top=i===7,x=1.052+.006*Math.sin(i*4),z=top?-.123:-.045+.004*Math.cos(i);
   const c=[0xcba775,0xd3af7e,0xbd986a][i%3],h=top?.012:.004;
   block(c,x,y+.00045,z,.338,.0009,.342,mottle,1);
   block(c,x,y+h-.00045,z+.007,.338,.0009,.328,mottle,1);
   for(const s of sides)block(0xa27c51,x+s*.167,y+h/2,z+.007,.003,h-.0018,.328,mottle,2);
   block(0x986c42,x,y+h/2,z+.17,.336,h-.0018,.002,mottle,2);
   block(0xb38a57,x,y+h+.0002,z+.164,.336,.0004,.014,mottle,2);
   if(top){
    face(logo,x,y+h+.0002,z,.112,.046,1,-H);
    block(cream,x,y+h+.0002,z-.146,.322,.0004,.006,paper,2);
   }
   y+=h+.0004;
  }
 }
 function listeningRail({block,face,bar,pole}){
  // Through-fixed to the west return of the lift. LP-sized proof prints
  // and a direction strip face the stair aisle at the north entrance.
  block(navy,0,1.549,0,1.872,.772,.028,mottle);
  for(const s of sides){
   bar(brass,0,1.55+s*.368,.018,1.871,.012,.008,1);
   for(const d of sides)pole(steel,s*.899,1.55+d*.333,.016,.018,.006,1,H);
  }
  face(banner,0,1.792,.015,1.223,.164,0);
  for(let k=-2;k<=2;k++){
   block(cream,k*.334,1.508,.018,.315,.315,.006,paper,1);
   face(card([0,3,2,14,22][k+2]),k*.334,1.508,.0214,.312,.312);
  }
  bar(brass,0,1.351,.019,1.722,.018,.012,1);
  face([1640,549,402,23],0,1.264,.015,1.479,.088,1);
 }
 function browsable(a,n,rnd,counts){
  const {block,bar,face}=a;
  for(const u of [-1.52,0,1.52])for(const s of sides){
   bar(ink,u,.414,s*.327,.042,.828,.042);
   bar(ink,u,.18,0,.037,.037,.677,1);
  }
  block(oak,0,.789,0,3.26,.046,.907);
  block(walnut,0,.908,0,3.24,.21,.017);
  for(const s of sides){
   if(study){
    block(oak,0,.89,s*.449,3.263,.175,.026);
    block(0xbb8144,0,.981,s*.449,3.263,.007,.029,grain,1);
    for(const q of sides)bar(brass,q*1.61,.841,s*.464,.049,.061,.006,1);
   }else block(oak,0,.907,s*.449,3.263,.209,.026);
   block(oak,s*1.609,.913,0,.044,.248,.927);
   for(const q of sides)bar(brass,s*1.614,.99,q*.448,.05,.06,.039,1);
   for(let i=-4;i<=4;i++){
    const u=i*.351,j=(i*5+24+n*7+(s+1)*4)%24;
    if(i!==4)block(oak,u+.175,.92,s*.218,.012,.228,.407,grain,1);
    if(study){
     recordBay(a,u,s,j,i,n,rnd);
     counts.sleeves++;
     continue;
    }
    const d=.18+rnd()*.128;
    // Bundle the closed copies as striped edges. The lead jacket and
    // divider remain individual pieces, including their backward lean.
    const head=.286+rnd()*.031;
    block(0xe4d3b2,u,.812+head/2,s*(.017+d/2),.323,head,d,lines,1);
    for(let v=0;v<3;v++){
     const h=.307+rnd()*.028,offset=.04+rnd()*(d-.05);
     block([cream,0x966146,0x605053][v],u,.812+h/2,s*offset,.325,h,.005,paper,2);
    }
    const z=s*(.071+d);
    block(cream,u,.974,z,.322,.32,.01,paper,1,-.21*s);
    face(card(j),u,.976,z+s*.007,.322,.32,1,-.21,s===1?0:pi);
    counts.sleeves++;
    if(!(i%3)){
     block(cream,u,1.093,s*.012,.305,.161,.005,paper,1);
     face(tag((n+i+8)%8),u,1.148,s*.016,.269,.047,1,0,s===1?0:pi);
    }
    if(j%4===1)block(0xef8536,u+.097,1.088,z-s*.01,.063,.085,.012,paper,2,-.21*s);
   }
  }
 }
 // Local pressings. The lower crate rails are bolted into the trestles.
 // Use the same illustrated jackets and $14 price as the register.
 function pressings(a,n,counts){
  const {block,bar,face,pole}=a;
  for(const s of sides){
   for(const d of sides){
    const x=s*1.19,z=d*.36;
    bar(ink,x,.346,z,.037,.656,.037);
    bar(ink,x,.009,z,.065,.018,.065,1);
    bar(brass,s*1.292,.812,d*.45,.052,.08,.038,1);
   }
   bar(ink,s*1.19,.112,0,.035,.038,.718);
   block(oak,0,.15,s*.14,2.414,.038,.27);
   block(oak,s*1.292,.786,0,.039,.224,.927);
   block(oak,0,.771,s*.453,2.547,.181,.026);
   bar(ink,0,.793,s*.462,.395,.132,.014,1);
   face(priceList,0,.793,s*.47,.378,.117,1,0,s>0?0:pi);
  }
  block(oak,0,.694,0,2.548,.04,.891);
  block(walnut,0,.834,0,2.547,.24,.02);
  for(let i=-3;i<3;i++)block(oak,(i+.5)*.36,.803,0,.014,.178,.879,grain,1);
  for(const s of sides)for(let i=-3;i<=3;i++){
   const x=i*.36,cover=(i+3+7*n+(s>0?4:0))%24,ry=s>0?0:pi;
   // Alternating displayed copies and dense stock. The leading sleeve
   // bears on the deck with an angled wire stay behind its upper edge.
   const packed=Math.abs(i)%2===1,front=packed?.347:.259;
   if(packed)block(cream,x,.868,s*.163,.32,.308,.3,lines,1);
   else{
    for(const d of sides)bar(brass,x+d*.098,.839,s*(front-.0035),.009,.253,.009,1,-s*.18);
    bar(brass,x,.726,s*(front+.042),.277,.024,.012,1);
   }
   const y=.714+.16*Math.cos(.18)+.005*Math.sin(.18);
   block(cream,x,y,s*front,.322,.32,.01,paper,1,-s*.18);
   face(card(cover),x,y+.0012,s*(front+.0065),.319,.317,1,-.18,ry);
   if(i%2===0){
    block(cream,x,1.026,s*.012,.302,.148,.004,paper,1);
    face(tag(i===0?5:7),x,1.068,s*.015,.267,.047,1,0,ry);
   }
   counts.sleeves++;
  }
  for(let i=-1;i<=1;i++){
   const x=i*.776,z=.034*(i===n-1?1:-1);
   block(walnut,x,.18,z,.469,.022,.41);
   block(cream,x,.35,z,.407,.318,.335,lines,1);
   for(const s of sides){
    block(oak,x+s*.223,.298,z,.023,.214,.405);
    for(const y of [.229,.323,.413])block(oak,x,y,z+s*.197,.425,.067,.016);
    for(const d of sides)pole(ink,x+d*.197,.413,z+s*.207,.009,.005,2,H);
   }
  }
 }
 function gallery(a,vinyl,n,counts){
  const {block,bar,face}=a;
  block(vinyl?navy:green,0,1.669,0,6.356,3.338,.169,mottle);
  for(const s of sides){
   bar(brass,0,3.267,s*.087,6.221,.025,.018);
   face(banner,0,2.89,s*.093,3.516,.6,0,0,s===1?0:pi);
   face(logo,s*2.338,2.899,s*.093,1.095,.471,0,0,s===1?0:pi);
   for(let row=0;row<2;row++){
    block(oak,0,.935+row*.779,s*.117,6.154,.041,.095);
    for(let i=0;i<8;i++){
     const u=(i-3.5)*.757,y=1.284+row*.779;
     block(ink,u,y,s*.111,.656,.656,.05);
     face(card((n+i+row*8)%24),u,y,s*.139,.629,.629,0,0,s===1?0:pi);
    }
   }
  }
  block(walnut,0,.374,0,6.318,.748,.963);
  block(oak,0,.766,0,6.4,.036,1);
  for(let i=-3;i<=3;i++)for(const s of sides){
   if(vinyl)face(lines,i*.87,.422,s*.485,.811,.598,1,0,s===1?0:pi);
   else{
    block(green,i*.87,.399,s*.489,.85,.643,.029);
    bar(brass,i*.87,.645,s*.517,.22,.023,.033,1);
   }
  }
 }
 // Shared by Seabreeze and Coastal Vinyl. The tray rests entirely inside
 // the 402 × 301 mm drawer casting. +Z goes up the ramp toward the display.
 const keys={x:.081,z:-.043,base:1.024,depth:.133,rise:.036,pitch:.242};
 function mountedRegister({bar,block,add,pole}){
  const {x,z,base,depth,rise,pitch}=keys,C=Math.cos(pitch),S=Math.sin(pitch);
  const bed=base+rise;
  const casing=0x525254;
  // A flat post foot and through bolts leave room for the guarded bank.
  bar(steel,0,base+.005,.092,.102,.010,.091);
  bar(0x232e2c,0,1.255,.119,.419,.184,.001);
  // The raised retaining bead takes the knocks ahead of the display.
  for(const side of sides){
   bar(0x474748,side*.216,1.255,.12,.009,.202,.003,1);
   bar(0x474748,0,1.255+side*.097,.12,.423,.008,.003,1);
  }
  bar(steel,0,1.0845,.092,.062,.101,.055);
  for(const u of sides)for(const v of sides)
   pole(ink,u*.041,base+.011,.092+v*.034,.008,.002,2);
  add('keybed','print',casing,x,base+rise/2,z,.176,rise,depth,paper,0);
  // Face, bezel and key bottoms share a local plane, including the rims.
  function part(shape,color,u,t,w,h,d,offset,tier){
   add(shape,'print',color,x+u,bed+S*t+C*offset,z+C*t-S*offset,w,h,d,paper,tier,-pitch);
  }
  for(const side of sides){
   add('keybed','print',0x48474a,x+side*.092,base+rise/2,z,.008,rise,depth,paper,0);
   part('box',0x504f50,side*.092,0,.008,.009,depth/C,.0045,1);
   part('box',0x424446,0,side*.061,.176,.007,.013,.0035,1);
   // Recessed retaining screws above the clerk-facing lip.
   pole(steel,x+side*.075,base+.010,z-depth/2-.001,.006,.002,1,H);
  }
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
   const tint=j===0&&i===3?0x829965:j===0&&i===2?0xf0e1bd:((j+i)%3?0x97938d:0x898582);
   part('keycap',tint,(i-1.5)*.043,(j-.5)*.054,.039,.015,.049,.0075,1);
  }
  // Drawer divide and an inset grip do not extend past the worksurface.
  bar(0x191a1b,0,.978,-.120,.37,.033,.003,1);
  bar(0x686869,0,.988,-.124,.16,.007,.005,1);
  for(const s of sides)bar(0x505357,s*.137,.963,-.122,.003,.021,.001,2);
 }
 function checkout(a,vinyl){
  const {block,bar,face,add,pole}=a,c=vinyl?navy:green;
  block(c,0,.442,0,3.84,.884,.837);
  block(ink,0,.075,0,3.876,.15,.844);
  block(oak,0,.917,0,3.931,.066,.912);
  for(let i=-2;i<=2;i++){
   block(c,i*.752,.52,.427,.737,.694,.027,mottle);
   bar(brass,i*.752,.836,.453,.693,.011,.018,1);
   block(walnut,i*.752,.501,-.422,.732,.706,.023);
   bar(brass,i*.752,.738,-.451,.25,.026,.04,1);
  }
  face(banner,0,.531,.445,2.031,.402,0);
  block(ink,0,.987,.032,.402,.074,.301,paper);
  if(study)mountedRegister(a);
  else bar(steel,0,1.14,.033,.062,.246,.103);
  block(ink,0,1.257,.086,.45,.244,.065,paper);
  add('plane','lit',white,0,1.255,.12,.419,.184,1,digits);
  if(!study)for(let k=0;k<8;k++)bar(ink,.021*k,1.046,-.139,k===0?.016:.02,.016,.13,2);
  // Roll of kraft paper and slotted dispenser. Loose bags stay hooked.
  for(const s of sides){
   block(cream,s*1.354,.549,.479,.367,.511,.061,mottle);
   for(const i of [-1,1])block(cream,s*1.354+i*.092,.854,.479,.026,.187,.021,paper);
   bar(brass,s*1.354,.944,.476,.232,.018,.054,1);
   face(logo,s*1.354,.554,.512,.271,.124);
  }
  if(study&&vinyl)mailers(a);
  else for(let j=0;j<6;j++)block(0xb99a6e,.934,.965+j*.029,-.066,.266,.028,.333,mottle,1);
  if(vinyl){
   pole(brass,-1.051,.966,.044,.299,.032);
   pole(brass,-1.051,1.137,.044,.028,.339);
   add('shade','metal',brass,-1.051,1.342,.044,.386,.167,.386,paper,1);
   add('round','lit',cream,-1.051,1.258,.044,.347,.013,.347,paper,1);
  }else{
   // Compact weighing platform, a tagged packet rack and kraft bags.
   block(ink,-1.32,.983,0,.483,.066,.355,paper);
   bar(steel,-1.32,1.035,0,.495,.044,.377);
   bar(steel,-1.32,1.177,-.166,.031,.239,.027);
   block(green,-1.32,1.289,-.163,.382,.139,.049,paper);
   face(priceList,-1.32,1.289,-.135,.366,.121);
   for(let i=0;i<4;i++){
    const x=-1.38+(i%2)*.119,z=.065-Math.floor(i/2)*.119;
    add('melon','fruit',i===2?0xf69e13:0xe87313,x,1.116,z,.12,.12,.12,mottle,1);
   }
   block(green,-.686,.999,0,.494,.098,.37,grain);
   for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const x=-.855+i*.112,z=.103-j*.133;
    block(cream,x,1.13,z,.098,.164,.122,paper,1);
    face(card(5+i),x,1.13,z+.062,.098,.164);
   }
   for(let i=0;i<3;i++){
    const x=1.255+i*.153;
    block(0xd6b985,x,1.117,-.153,.151,.334,.164,mottle,1);
    face(logo,x,1.129,-.069,.137,.052);
    block(0x8c6d49,x,1.285,-.153,.139,.004,.151,paper,2);
   }
   for(let i=0;i<6;i++){
    const y=.103+i*.084;
    block(0xb22a1e,1.558,y,.86,.533,.192,.407,paper,1);
    bar(steel,1.558,y+.093,.86,.542,.013,.417,1);
   }
   for(let i=-4;i<=4;i++)bar(steel,1.558+i*.056,.342,1.072,.009,.613,.011,2);
   for(const s of sides)bar(steel,1.558+s*.18,.683,.86,.012,.117,.011,2);
   bar(steel,1.558,.739,.86,.372,.013,.011,2);
  }
 }
 function magazines(a){
  const {block,bar,face}=a;
  block(ink,0,.819,0,1.395,1.638,.14);
  for(const s of sides){
   bar(ink,.552*s,.039,0,.088,.078,.62);
   for(let r=0;r<5;r++){
    const y=.18+r*.286;
    block(walnut,0,y,s*.154,1.343,.046,.187);
    for(let k=0;k<4;k++){
     const x=(k-1.5)*.32;
     block(cream,x,y+.148,s*.147,.251,.25,.077,paper,1);
     face(card(20+(k+r)%4),x,y+.148,s*.189,.251,.25,1,0,s===1?0:pi);
    }
    bar(brass,0,y+.072,s*.202,1.332,.013,.012,1);
   }
  }
 }
 const pivot={x:-.209,y:1.047,z:.041},spindle={x:-.036,y:1.015,z:-.122},armLength=.223;
 function pickupAngle(r){
  const dx=spindle.x-pivot.x,dz=pivot.z-spindle.z,p=Math.hypot(dx,dz);
  return Math.atan2(dx,dz)-Math.acos((p*p+armLength**2-r*r)/(2*p*armLength));
 }
 // The cabinet's local +Z faces north. The pickup and wheel live directly
 // in room coordinates so their contact can be sampled by the desk clock.
 function listeningDeck(root,a){
  const {bar,pole,add}=a;
  for(const side of sides)for(const end of sides){
   pole(steel,side*.25,.988,end*.197+.112,.011,.002,2);
   bar(ink,side*.25,.9892,end*.197+.112,.006,.0005,.001,2);
  }
  pole(ink,-.223,.991,.287,.023,.006);
  add('round','lit',0xff7321,-.223,.996,.287,.014,.006,.014,paper,1);
  for(let i=0;i<3;i++){
   bar(ink,.169+i*.032,.991,.288,.029,.006,.03,1);
   bar(steel,.169+i*.032,.995,.288,.023,.006,.023,1);
  }
  // Return cradle, raised pivot bearing and lift link.
  for(const x of [-.032,-.046]){
   pole(ink,x,.928,-.114,.012,.016,2,H);
   add('feed','print',ink,x,0,0,1,1,1,paper,2);
  }
  pole(brass,-.039,.869,-.217,.042,.006);
  pole(ink,-.039,.872,-.217,.028,.003,2);
  pole(steel,.209,1.0165,.16,.011,.057);
  bar(ink,.209,1.04735,.16,.027,.006,.011,1);
  pole(steel,.209,.996,-.041,.067,.016);
  pole(ink,.209,1.016,-.041,.038,.024);
  pole(steel,.209,1.034,-.041,.028,.016);
  pole(steel,.244,1.005,-.013,.014,.034);
  bar(steel,.241,.995,-.023,.023,.011,.041,1);
  const wheel=new T.Group(),arm=new T.Group(),cue=new T.Group();
  root.add(wheel,arm,cue);
  wheel.name='Direct drive • 33⅓';arm.name='Pickup and counterweight';cue.name='Cue lever';
  wheel.position.set(listening.x+spindle.x,.988,listening.z+spindle.z);
  arm.position.set(listening.x+pivot.x,pivot.y,listening.z+pivot.z);
  cue.position.set(listening.x-.244,1.021,listening.z+.013);
  const finish=(c,r,m=0)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r,metalness:m});
  const alloy=finish(0xc5bfb1,.3,.65),shell=finish(0x292627,.36,.21),mat=finish(0x181619,.85);
  function part(parent,name,g,m,x,y,z){
   const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.name=name;parent.add(mesh);
   mesh.receiveShadow=true;
   return mesh;
  }
  const cylinder=(r,h,n=16)=>new T.CylinderGeometry(r,r,h,n);
  const plate=(r,h,y,m,name)=>part(wheel,name,cylinder(r,h,64),m,0,y,0);
  plate(.16,.019,.0095,alloy,'Machined rim');
  plate(.157,.006,.022,mat,'Rubber mat');
  // Resolve fine groove contrast only while it spans several fragments.
  // Fade into broad bands as the projected radial footprint gets wider.
  const vinyl=finish(0x242326,.255,.12);
  vinyl.onBeforeCompile=sh=>{
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 disc;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ndisc=position.xz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 disc;')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float radiusLP=length(disc);
     float footprintLP=fwidth(radiusLP);
     float sheenLP=.026*sin(radiusLP*683.)*(1.-smoothstep(.001,.004,footprintLP));
     float cutLP=.047*sin(radiusLP*7854.)*(1.-smoothstep(.00011,.00036,footprintLP));
     roughnessFactor+=sheenLP+cutLP;
     diffuseColor.rgb*=1.+2.*sheenLP+3.*cutLP;`);
  };
  plate(.1525,.002,.026,vinyl,'Salt & Brass');
  plate(.05,.00032,.02716,finish(0xcd782d,.72),'Label');
  const line=new T.RingGeometry(.0468,.048,48);
  line.rotateX(-H);
  part(wheel,'Printer’s rule',line,finish(cream,.75),0,.02734,0);
  part(wheel,'Side A',new T.BoxGeometry(.014,.0001,.0035),shell,.031,.02739,0);
  part(wheel,'Spindle',cylinder(.0036,.008),alloy,0,.0314,0);
  const shaft=(parent,name,m,r,h,z)=>part(parent,name,cylinder(r,h),m,0,0,z).rotation.x=H;
  shaft(cue,'Lifter',alloy,.0022,.028,-.014);
  shaft(cue,'Finger pad',shell,.004,.014,-.034);
  shaft(arm,'Satin arm',alloy,.0048,.237,-.0855);
  shaft(arm,'Balance weight',shell,.019,.037,.042);
  shaft(arm,'Trim ring',alloy,.0194,.004,.028);
  shaft(arm,'Collar',alloy,.0095,.016,-.196);
  part(arm,'Headshell',new T.BoxGeometry(.021,.009,.039),shell,0,-.002,-.221);
  part(arm,'Finger lift',new T.BoxGeometry(.031,.002,.004),shell,-.024,-.002,-.226);
  part(arm,'Cartridge',new T.BoxGeometry(.015,.014,.021),mat,0,-.0135,-armLength);
  part(arm,'Stylus holder',new T.BoxGeometry(.011,.005,.014),finish(brass,.32,.34),0,-.023,-armLength);
  const needle=part(arm,'Diamond',new T.CylinderGeometry(.0013,.00022,.0065,8),alloy,0,-.02875,-armLength);
  const tip=new T.Object3D();tip.position.y=-.00325;needle.add(tip);tip.name='Stylus contact';
  arm.rotation.set(.069,0,0,'YXZ');cue.rotation.x=.81;
  root.userData.deck={wheel,arm,tip,cue,elapsed:0,speed:0,playing:false,beat:-1};
 }
 function soundDesk(root,a){
  const {block,face,bar,pole,add}=a;
  block(walnut,0,.411,0,2.757,.822,.747);
  block(oak,0,.844,0,2.807,.044,.778);
  for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)face(lines,i*.893,.212+j*.378,.378,.822,.325);
  // Brushed receiver with a tuning scale, knurled volume, vents, push
  // switches and a bank of headphone jacks on the right of the walnut deck.
  block(0x5c3020,-.687,.951,.098,.638,.165,.434);
  bar(ink,-.687,1.036,.098,.609,.008,.423);
  for(let i=0;i<28;i++)bar(0x5f5a52,-.936+i*.018,1.041,.073,.011,.003,.236,2);
  bar(0xe3dbcb,-.687,.954,.318,.596,.149,.022);
  face(receiver,-.79,.989,.331,.333,.059);
  add('box','lit',0x90b785,-.583,1.008,.333,.023,.006,.003,paper,1);
  for(let i=0;i<5;i++){
   const x=-.912+i*.066;
   pole(ink,x,.922,.333,.048,.008,1,H);
   pole(steel,x,.922,.35,.042,.033,1,H);
   bar(ink,x-.005,.934,.366,.002,.012,.003,2);
  }
  pole(ink,-.463,.963,.337,.105,.015,1,H);
  pole(0xd3c8b6,-.463,.963,.363,.093,.043,1,H);
  bar(ink,-.477,.995,.386,.003,.018,.002,2);
  for(const s of sides){
   block(walnut,s*1.159,1.109,.062,.263,.486,.351);
   block(ink,s*1.159,1.109,.241,.232,.442,.013,paper);
   for(const y of [.998,1.221]){
    const r=y===.998?.2:.131;
    pole(0x584e40,s*1.159,y,.251,r,.011,1,H);
    pole(ink,s*1.159,y,.259,r*.84,.011,1,H);
    pole(0x4d473b,s*1.159,y,.27,r*.35,.017,1,H);
   }
  }
  // Broad padded hoops wrap over the wall pegs. Jack leads are routed
  // behind the case, not through the spinning platter.
  for(const s of sides)bar(ink,s*.912,1.335,-.315,.032,.939,.035);
  block(oak,0,1.719,-.315,1.883,.204,.048);
  for(const x of [-.555,0,.555]){
   pole(brass,x,1.721,-.224,.023,.153,1,H);
   pole(brass,x,1.721,-.14,.043,.016,1,H);
   add('band','metal',ink,x,1.628,-.187,.242,.242,.705,paper,1);
   for(const s of sides){
    bar(steel,x+s*.115,1.606,-.187,.011,.076,.018,1);
    pole(ink,x+s*.12,1.553,-.187,.108,.027,1,0,H);
    pole(brass,x+s*.138,1.553,-.187,.064,.008,1,0,H);
    add('sphere','print',0x3d332d,x+s*.087,1.553,-.187,.061,.134,.123,mottle,1);
   }
   if(study){
    add('lead','print',0x282320,x+.123,0,-.187,1,1,1,paper,2);
    pole(ink,x+.123,1.503,-.187,.013,.028,2);
    pole(brass,x+.123,.874,-.187,.042,.016,1);
    pole(ink,x+.123,.893,-.187,.016,.029,2);
   }else pole(ink,x+.123,1.182,-.187,.006,.664,2);
  }
  // Feet, plinth, pitch slider, power button, cue lever and arm support.
  for(const s of sides)for(const j of sides)pole(ink,s*.217,.875,.112+j*.174,.056,.018,1);
  block(0x854628,0,.928,.112,.537,.088,.441);
  bar(steel,0,.977,.112,.528,.01,.427);
  if(study)bar(0x48443f,0,.985,.112,.524,.006,.424);
  else block(ink,0,.985,.112,.524,.006,.424,paper);
  if(study)return listeningDeck(root,a);
  pole(steel,-.219,.998,.276,.052,.019,1);
  add('box','lit',0xff4935,-.221,.99,.227,.026,.003,.006,paper,1);
  bar(steel,.19,.992,.111,.009,.006,.079,1);
  bar(ink,.19,1.001,.129,.034,.014,.012,1);
  pole(steel,.209,1.023,.175,.012,.07,1);
  bar(ink,.209,1.057,.175,.039,.008,.015,1);
  const wheel=new T.Group(),arm=new T.Group();
  root.add(wheel,arm);wheel.name='Direct drive • 33⅓';arm.name='Pickup and counterweight';
  const finish=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const black=finish(0x121110,.29,.19),chrome=finish(0xb8a986,.27,.68),gold=finish(0xbf6317,.41,.22);
  function part(parent,g,m,x,y,z){
   const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  wheel.position.set(listening.x+spindle.x,.988,listening.z+spindle.z);
  part(wheel,new T.CylinderGeometry(.16,.16,.021,48),chrome,0,.011,0);
  part(wheel,new T.CylinderGeometry(.153,.153,.005,54),black,0,.0245,0);
  part(wheel,new T.CylinderGeometry(.052,.052,.002,32),gold,0,.028,0);
  part(wheel,new T.BoxGeometry(.023,.001,.007),black,.03,.0296,0);
  part(wheel,new T.CylinderGeometry(.004,.004,.011,8),chrome,0,.033,0);
  // One annulus of fine concentric groove highlights.
  const rings=new T.RingGeometry(.059,.151,56,1);
  rings.rotateX(-H);
  const groove=finish(0x393632,.37,.43);
  groove.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 disc;')
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.64+.32*sin(length(disc)*1660.);');
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 disc;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ndisc=position.xz;');
  };
  part(wheel,rings,groove,0,.02715,0);
  arm.position.set(listening.x+pivot.x,pivot.y,listening.z+pivot.z);
  pole(steel,-pivot.x,1.019,-pivot.z,.061,.062,1);
  part(arm,new T.CylinderGeometry(.005,.005,.255,10),chrome,0,0,-.093).rotation.x=H;
  part(arm,new T.CylinderGeometry(.021,.021,.046,14),black,0,0,.034).rotation.x=H;
  part(arm,new T.BoxGeometry(.024,.021,.043),black,0,-.01,-armLength);
  part(arm,new T.BoxGeometry(.014,.006,.016),gold,0,-.023,-armLength);
  const needle=part(arm,new T.CylinderGeometry(.002,.00055,.006,6),chrome,0,-.029,-armLength);
  const tip=new T.Object3D();tip.position.y=-.003;needle.add(tip);
  tip.name='Stylus contact';
  arm.rotation.set(.069,0,0,'YXZ');
  root.userData.deck={wheel,arm,tip,elapsed:0,speed:0,playing:false,beat:-1};
 }
 function lighting(a,vinyl){
  const {block,bar,add,pole}=a;
  // Cross beams bear on paired piers. No columns in the entry axes.
  for(const z of [12.97,24.25,32.55]){
   block(0xd6c8b5,W/2,3.721,z,W-.59,.39,.42,mottle);
   for(const x of [6.77,18.92,31.18]){
    block(0xe5d8bf,x,1.766,z,.442,3.532,.442,mottle);
    block(vinyl?navy:green,x,.188,z,.47,.376,.47);
    block(0xe2d6c4,x,3.44,z,.554,.185,.554,mottle);
   }
  }
  for(const [x,,z] of lamps){
   bar(ink,x,3.894,z,.192,.044,.196);
   pole(ink,x,3.491,z,.018,.816,0);
   pole(brass,x,3.115,z,.083,.111,1);
   if(vinyl){
    add('sphere','lit',cream,x,2.88,z,.552,.45,.552,ribs);
   }else{
    add('shade','metal',green,x,2.976,z,.589,.211,.589,paper);
    add('round','lit',white,x,2.866,z,.562,.018,.562,paper);
   }
  }
 }
 // All absolute offsets, including the unobstructed south lift lobby and
 // the switchback, are kept in one plan. Only the drawing phase needs WebGL.
 function layout(vinyl){
  const fixed=[],loose=[];
  function place(kind,x,z,w,h,d,yaw=0,n=0){
   const u=Math.abs(Math.cos(yaw)),v=Math.abs(Math.sin(yaw)),a=(w*u+d*v)/2,b=(d*u+w*v)/2;
   const row={kind,x,z,yaw,n,x0:x-a,x1:x+a,z0:z-b,z1:z+b,h};
   (kind==='sofa'||kind==='pantry-shelf'?loose:fixed).push(row);
  }
  for(const z of [12.97,24.25,32.55])for(const x of [6.77,18.92,31.18])place('pier',x,z,.47,3.53,.47);
  if(vinyl){
   for(const [i,z] of [3,9,15,27,33].entries())place('window',.644,z,4.05,2.25,.47,-H,i);
   for(const [i,x] of [3.4,14.6,21.4,26,34.8].entries())place('window',x,.662,4.05,2.25,.47,pi,i+2);
   place('deck',listening.x,listening.z,2.807,1.82,.778,pi);
   place('sofa',2.366,26,1.94,.88,.88,pi,2);
   for(const [i,x] of [4.85,10.98,14.11].entries()){
    for(const z of [15.48,18.96,31.73])place('records',x,z,3.28,1.18,.939,H,2*i+Math.floor(z));
   }
   for(const [i,x] of [17.12,20.54,24.02,27.44].entries()){
    for(const z of [5.09,8.67,26.47,31.68])place('records',x,z,3.28,1.18,.939,H,i+Math.floor(z));
   }
   for(const z of [16.48,24.06,31.55])place('gallery',34.6,z,6.4,3.34,1,-H,Math.floor(z));
   for(const x of [22.3,27.44])for(const z of [15.47,19.06])place('records',x,z,3.28,1.18,.939,H,Math.floor(x+z));
   place('records',11.21,25.88,3.28,1.18,.939,0,6);
   if(study){
    place('rail',9.84,6.1,1.872,1.935,.04,-H);
    place('pressings',8.65,22.65,2.64,1.1,.94);
    place('pressings',16.5,17.51,2.64,1.1,.94,H,1);
    place('pressings',32.28,4.96,2.64,1.1,.94,H,2);
   }
  }else{
   for(const [i,z] of [3,9,15,27,33].entries()){
    if(z===3||z===9)place('press',.692,z,1.395,1.638,.62,-H);
    else place('fruit',.879,z,2.66,1.241,.835,-H,i);
   }
   place('fruit',4.15,17.08,2.66,1.241,.835,-H,0);
   place('fruit',4.15,26.19,2.66,1.241,.835,-H,1);
   place('press',31.7,26.4,1.395,1.638,.62,0);
   for(const [i,x] of [4.7,14.6,21.4,26.8,34.76].entries()){
    place('rack',x,34.965,3.38,2.19,.543,pi,i);
    place('rack',x,1.1,3.38,2.19,.543,0,i+3);
   }
   for(const [i,x] of [17,21.6,26.3,31.2,35.56].entries()){
    for(const z of [7.87])place('rack',x,z,3.38,2.19,.543,-H,2*i+Math.floor(z));
   }
   for(const [i,x] of [10.98,14.79,23.2,27.05].entries()){
    for(const z of [16.6,26.16,29.68])for(const s of sides)place('rack',x+.277*s,z,3.38,2.19,.543,H*s,i*3+(s+1)+Math.floor(z));
   }
   for(const z of [14.6,17.23,19.86,29.85])place('cool',37.349,z,2.34,2.19,.739,-H,Math.floor(z));
   place('pantry-shelf',5.45,30.5,2.02,2.15,.46,H,1);
   place('pantry-shelf',14.97,8.22,2.02,2.15,.46,-H,0);
  }
  for(const [i,z] of [17.4,28.18].entries())place('gallery',18.92,z,6.4,3.34,1,-H,7*i);
  const till={x:W-3.69,z:vinyl?9.69:D-9.69};
  place('till',till.x,till.z,3.931,1.43,.912,vinyl?pi:0);
  if(!vinyl)place('baskets',till.x+1.558,till.z+.86,.564,.75,.445);
  return {vinyl,fixed,loose,till};
 }
 // Workshop context only. The game supplies doors, flights, lift and shell.
 function shell(a,vinyl){
  const {block,add,bar}=a;
  const plaster=0xd6cbb8;
  block(plaster,W/2,3.997,D/2,W,.16,D,paper);
  for(const x of [.14,W-.14]){
   for(let j=0;j<6;j++){
    const z=3+6*j;
    block(plaster,x,3.457,z,.28,.92,6,mottle);
    if(j===3&&x<1){
     for(const s of sides)block(plaster,x,1.499,z+s*1.905,.28,2.998,2.19,mottle);
     block(plaster,x,2.755,z,.28,.49,1.626,mottle);
     continue;
    }
    block(plaster,x,.214,z,.28,.428,6,mottle);
    for(const s of sides)block(plaster,x,1.713,z+s*2.806,.28,2.57,.388,mottle);
    for(const i of [-3,-1,1,3])bar(ink,x,1.713,z+i*.864,.128,2.57,.064);
    bar(ink,x,2.619,z,.109,.05,5.25);
    add('box','glass',0xa3b8bc,x,1.712,z,.012,2.57,5.245);
   }
  }
  const span=W/7;
  for(const z of [.146,D-.146])for(let j=0;j<7;j++){
   const x=(j+.5)*span,door=(z<1)===vinyl&&(j===1||j===5);
   block(plaster,x,3.456,z,span,.922,.29,mottle);
   for(const s of sides)block(plaster,x+s*span*.47,1.5,z,span*.06,3,.29,mottle);
   if(door)continue;
   block(plaster,x,.214,z,span,.428,.29,mottle);
   for(const i of [-1,1])bar(ink,x+i*span*.15,1.713,z,.064,2.57,.139);
   add('box','glass',0xaec2c6,x,1.713,z,span*.88,2.568,.01);
  }
  for(let i=0;i<23;i++)block(0xa89c8d,2.675,.055+i*.17,4.52+i*.34,2.85,.23,.34,mottle);
  block(0x8c8274,11.6,1.959,6.65,3.48,3.918,3.478,mottle);
  for(const s of sides)bar(steel,11.6+s*.562,1.22,8.4,1.112,2.44,.047);
 }
 // Reuse the actual counter in the worker's local coordinates. This keeps
 // the shelf depth and album support surface identical to the live shop.
 function inspectTill(station){
  const counter=layout(true).fixed.find(b=>b.kind==='till');
  const root=new T.Group(),draw=builder(true,root);
  const dx=972.5+counter.x-station.x,dz=654+counter.z-station.z;
  const co=Math.cos(station.yaw),si=Math.sin(station.yaw);
  checkout(draw.frame(dx*co-dz*si,dx*si+dz*co,counter.yaw-station.yaw),true);
  draw.finish();root.name='Coastal Vinyl · checkout';
  return root;
 }
 // Isolate the real west-facing bay. Advance the stock generator in its
 // usual order, but allocate geometry only for this rack.
 function inspectRack(station){
  const row=layout(false).fixed.find(b=>b.kind==='rack'&&b.n===16&&b.yaw===-H);
  if(!row)throw Error('No matching market rack');
  const root=new T.Group(),draw=builder(false,root);
  const dx=972.5+row.x-station.x,dz=590+row.z-station.z;
  const co=Math.cos(station.yaw),si=Math.sin(station.yaw);
  const frame=draw.frame(dx*co-dz*si,dx*si+dz*co,row.yaw-station.yaw);
  const rnd=random(730),empty=()=>{};
  const blank={block:empty,face:empty,bar:empty,pole:empty,add:empty};
  const counts={fruit:0,products:0,bottles:0};
  for(const b of layout(false).fixed){
   if(b.kind==='rack'&&b.x===row.x&&b.z===row.z)break;
   if(b.kind==='fruit')produce(blank,b.n,rnd,counts);
   if(b.kind==='rack'||b.kind==='cool')grocery(blank,b.n,rnd,counts,b.kind==='cool');
  }
  grocery(frame,row.n,rnd,counts,false);
  draw.finish();root.name='Seabreeze Market · first double bay';
  return root;
 }
 function build(plan,exhibit=false,lit=null){
  const {vinyl,fixed,loose}=plan,root=new T.Group(),draw=builder(vinyl,root),rnd=random(730);
  const counts=root.userData.stock={fruit:0,bottles:0,products:0,sleeves:0};
  root.name=vinyl?'Coastal Vinyl':'Seabreeze Market';
  for(const {x,z,yaw,n,kind} of fixed){
   const a=draw.frame(x,z,yaw);
   switch(kind){
    case 'till':checkout(a,vinyl);break;
    case 'fruit':produce(a,n,rnd,counts);break;
    case 'window':windowAlbums(a,n,counts);break;
    case 'gallery':gallery(a,vinyl,n,counts);break;
    case 'records':browsable(a,n,rnd,counts);break;
    case 'pressings':pressings(a,n,counts);break;
    case 'cool':case 'rack':grocery(a,n,rnd,counts,kind==='cool');break;
    case 'press':magazines(a);break;
    case 'rail':listeningRail(a);break;
    case 'deck':soundDesk(root,a);break;
   }
  }
  lighting(draw.frame(0,0),vinyl);
  floor(root,vinyl,fixed);
  if(exhibit){
   shell(draw.frame(0,0),vinyl);
   for(const {kind,x,z,yaw,n} of loose){
    const model=(kind==='sofa'?RoomFurniture:RetailFixtures).build(kind,{variant:n,lod:1});
    model.position.set(x,0,z);model.rotation.y=yaw;root.add(model);
   }
  }
  draw.finish();
  if(lit){
   const replacements=new Map();
   const parts=study&&vinyl?root.children.flatMap(m=>m.isGroup?m.children:m):root.children;
   for(const m of parts){
    if(!m.isMesh)continue;
    const old=m.material;
    if(!replacements.has(old))replacements.set(old,roomLightMaterial(old,lit));
    m.material=replacements.get(old);
   }
   root.userData.lens=replacements.get(root.userData.lens);
  }
  setPower(root,true);
  return root;
 }
 function setPower(root,powered){
  const d=root.userData;d.powered=!!powered;
  d.lens.emissiveIntensity=powered?2.23:0;
  d.lens.color.setScalar(powered?1:.12);
  if(d.readout)d.readout.visible=!!powered;
  if(!powered&&d.deck)d.deck.playing=false;
 }
 function advance(deck,dt,audible=false){
  if(deck.playing&&deck.elapsed===0&&deck.arm.rotation.y<0)deck.playing=false;
  if(deck.playing){
   deck.elapsed+=dt;
   if(deck.elapsed>=12)deck.playing=false;
  }
  const goal=deck.playing?pi*10/9:0,delta=deck.speed-goal;
  if(deck.cue&&deck.playing){
   // Integrate constant motor torque up to lock, including a restart
   // during coast-down. Full speed precedes contact by 200 ms.
   const gain=goal/.41,ramp=Math.min(dt,Math.max(0,-delta/gain));
   const angle=deck.speed*ramp+.5*gain*ramp*ramp+goal*(dt-ramp);
   deck.speed=Math.min(goal,deck.speed+gain*ramp);
   deck.wheel.rotation.y=(deck.wheel.rotation.y-angle)%(2*pi);
  }else{
   const coast=Math.exp(-dt*(deck.playing?6:3.2));
   deck.speed=goal+delta*coast;
   deck.wheel.rotation.y=(deck.wheel.rotation.y-goal*dt-delta*(1-coast)/(deck.playing?6:3.2))%(2*pi);
  }
  // The desk faces north, so the stylus at local -Z swings toward
  // the spindle with negative yaw. Lift before returning even after a cut.
  const approach=(a,b,step)=>a+Math.max(-step,Math.min(step,b-a));
  const arm=deck.arm.rotation;
  if(deck.playing){
   const phase=Math.max(0,Math.min(1,(deck.elapsed-.61)/11.39));
   arm.y=-pickupAngle(.144-.078*phase)*Math.min(1,deck.elapsed/.41);
   arm.x=.069*Math.max(0,Math.min(1,(.61-deck.elapsed)/.2));
  }else{
   const remaining=Math.max(0,dt-(.069-arm.x)/.39);
   arm.x=approach(arm.x,.069,dt*.39);
   arm.y=approach(arm.y,0,remaining*1.49);
  }
  if(deck.cue)deck.cue.rotation.x=.81*arm.x/.069;
  const beat=Math.floor((deck.elapsed-.61)*4);
  if(deck.playing&&beat>=0&&beat!==deck.beat){
   deck.beat=beat;
   // Small original instrumental phrase through the game master only.
   if(audible&&typeof master!=='undefined'&&master?.gain.value>0){
    const note=[0,7,12,14,16,14,12,7,5,9,12,16,19,16,14,9][beat%16];
    beep(196*2**(note/12),.51,.068,'sine');
    if(beat%4===0)beep(98*2**(note/12),.77,.048,'triangle');
   }
  }
 }
 function install(r,y,kind,lit){
  const plan=layout(kind==='records'),{fixed,loose,till,vinyl}=plan;
  const site={plan,lit,y,x:r.x0,z:r.z0,root:null};
  sites.push(site);
  for(const b of fixed)STATIC.push({x0:r.x0+b.x0,x1:r.x0+b.x1,z0:r.z0+b.z0,z1:r.z0+b.z1,y0:y,h:y+b.h});
  for(const b of loose)StreetFurniture.furnish(b.kind==='sofa'?RoomFurniture:RetailFixtures,b.kind,
   r.x0+b.x,y,r.z0+b.z,b.yaw,{variant:b.n,site:kind+'-'+b.kind+'-'+b.n});
  for(const [x,h,z] of lamps)INTERIORS.emitters.push({x:r.x0+x,y:y+h,z:r.z0+z,floorY:y,
   colour:vinyl?0xffc887:0xffe2ae,intensity:1.62,reach:8.4});
  const x=r.x0+till.x,z=r.z0+till.z+(vinyl?-.99:.99);
  if(globalThis.Retail){
   const rows=fixed.filter(b=>vinyl?b.kind==='records':b.kind==='fruit'||b.kind==='rack');
   const names=vinyl?['Salt & Brass','Neon Ferry','Bayside Sessions','West of the Pier']:['Citrus','Pears','Peaches'];
   Retail.add(r,y,{x,z},rows.flatMap((b,i)=>[-1,1].map(sign=>({
    x:r.x0+b.x+Math.sin(b.yaw)*sign*.59,z:r.z0+b.z+Math.cos(b.yaw)*sign*.59,
    name:b.kind==='rack'?'Pantry box':names[i%names.length],price:vinyl?14:5}))));
  }
  if(vinyl){
   if(!globalThis.Retail)cornerCounterSale(x,y,z,'LP','Coastal Vinyl LP',14,0);
   const u=r.x0+listening.x,v=r.z0+listening.z-.94;
   worksPanel(u,y,v,()=>site.root?.userData.deck.playing?'STOP LP':'SAMPLE LP',()=>{
    if(!cityPowerAt(u,v))return toast('Turntable offline',1400);
    const deck=site.root?.userData.deck;if(!deck)return;
    if(!deck.playing&&deck.arm.rotation.y<0)return toast('Pickup returning',700);
    deck.playing=!deck.playing;deck.elapsed=0;deck.beat=-1;
    toast(deck.playing?'Salt & Brass · 33⅓ RPM':'Pickup returned',1400);
   },1.29);
  }else if(!globalThis.Retail)cornerCounterSale(x,y,z,'FRUIT','Seasonal fruit',5,8);
  return site;
 }
 function release(root){
  scene.remove(root);
  const mats=new Set(),maps=new Set();
  root.traverse(m=>{
   if(!m.isMesh)return;
   m.geometry.dispose();m.dispose?.();mats.add(m.material);
  });
  for(const m of mats){
   for(const map of [m.map,m.aoMap])if(map)maps.add(map);
   m.dispose();
  }
  for(const map of maps)map.dispose();
 }
 function update(dt,pos){
  const low=QUALITY.level===0;
  for(const site of sites){
   const x=pos.x-site.x,z=pos.z-site.z;
   const dist=Math.hypot(Math.max(0,-x,x-W),Math.max(0,-z,z-D),Math.max(0,pos.y-site.y-4));
   if(dist>(low?116:164)){
    if(site.root){release(site.root);site.root=null;}
    continue;
   }
   if(!site.root){
    if(dist>(low?69:112))continue;
    site.root=build(site.plan,false,site.lit);site.root.position.set(site.x,site.y,site.z);scene.add(site.root);
   }
   const {root}=site;
   root.visible=dist<(low?68:111);
   const tier=dist<(low?12:24)?2:dist<(low?37:58)?1:0;
   if(root.userData.tier!==tier){
    root.userData.tier=tier;
    for(const m of root.children)m.visible=(m.userData.tier??0)<=tier&&(m!==root.userData.readout||!!root.userData.powered);
   }
   const powered=cityPowerAt(site.x+site.plan.till.x,site.z+site.plan.till.z);
   if(root.userData.powered!==powered)setPower(root,powered);
   const deck=root.userData.deck;
   if(deck){
    const near=Math.hypot(x-listening.x,z-listening.z,pos.y-site.y)<3.8;
    if(!near)deck.playing=false;
    advance(deck,dt,near);
   }
  }
 }
 function tour(vinyl){
  const plan=layout(vinyl);
  const at=(x,y,z)=>[plan.till.x+(vinyl?-x:x),y,plan.till.z+(vinyl?-z:z)];
  const register=study?[
   ['Price',at(.36,1.18,.86),at(0,1.165,.041),36],
   ['Mount',at(.59,1.102,-.13),at(.063,1.054,-.028),29],
   ['Keys',at(.345,1.354,-.336),at(.075,1.063,-.04),28]
  ]:[];
  return {title:vinyl?'Coastal Vinyl':'Seabreeze Market',size:[W,4.08,D],span:39,
   lamps:lamps.filter(([x,,z])=>x<9&&z>=15&&z<=27||x>33&&z===(vinyl?9:27)),
   build:()=>build(plan,true),
   views:[
    ['Window',[-2.77,1.55,17.05],[.74,1.327,14.97],52],
    ['West door',[.89,1.64,21.08],[8.59,1.32,18.76],61],
    vinyl?['Bins',[4.016,1.43,17.42],[4.93,1.055,16.31],52]:
     ['Produce',[2.832,1.407,17.884],[4.15,.854,17.093],52],
    vinyl?['Listen',[4.32,1.47,24.8],[4.807,1.113,25.97],56]:
     ['Checkout',[32.242,1.53,28.88],[34.82,1.02,26.21],56],
    ['Gallery',[14.7,1.58,21.87],[18.92,1.485,17.4],58],
    ['Till',[32.43,1.62,vinyl?7.65:28.5],[34.57,1.15,vinyl?9.69:26.31],53],...register
   ],proof:[0,1,2,3]};
 }
 return {layouts:{seabreeze:tour(false),vinyl:tour(true)},layout,build,inspectRack,inspectTill,install,setPower,advance,update};
})();
