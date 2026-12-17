/* Paper & Pine, passage shop (3,5). From atlas-desk.png and bookshop-front.png.
 * Origin between Mavis's shoes, +Z to the street. The atlas and its turning
 * sheet belong to the worker. Her desk and the four boxes stay after closing. */
globalThis.AtlasDesk=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,sides=[-1,1],F=.174,offset=-2.43,depthAt=3.39;
 const title='Paper & Pine · atlas desk',top=.915,mid=.715,travel=.135;
 const ink=0x1c2423,paint=0x3f5357,edge=0x536973,shade=0x27383c,oak=0x955630,
  nut=0x653c25,honey=0xb17b50,brass=0xdfac64,bronze=0x855834,ivory=0xf5e1bc,white=0xffffff;
 const blank=[973,981,32,32],grain=[6,5,1009,164],hide=[6,182,623,437],wear=[7,638,1007,78],
  rug=[643,183,373,433],tag=[381,934,133,82],pages=[526,940,246,77],
  contact=[795,937,154,82];
 const review=typeof qp!=='undefined'&&qp.get('staff')==='trial';
 const height=review?1152:1024;
 const {batch,grid,cube,plane,random}=ShopGeometry.create({blank,stone:grain,height});
 const entries=[['Charts','Verve Street','B 5'],['Ports','Harbour Bakery','C 2'],['Rivers','Breakwater Way','C 3']];
 const bindings=['The Passage','Tidewater','Low Water'];
 // One sheet of original textures. The runner is a finish on the
 // existing floor and does not change the shop's pedestrian datum.
 function print(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=height;
  const c=canvas.getContext?.('2d');if(!c)return null;
  const rnd=random(6147);
  function fill(color,...a){c.fillStyle=color;c.fillRect(...a);}
  function line(col,w,...pts){
   c.strokeStyle=col;c.lineWidth=w;c.beginPath();
   for(const pt of pts)c.lineTo(...pt);
   c.stroke();
  }
  function text(col,str,x,y,font,w){
   c.fillStyle=col;c.font=font;c.textBaseline='middle';c.textAlign='center';c.fillText(str,x,y,w);
  }
  fill('#fff',0,0,1024,1024);
  for(let i=0;i<760;i++){
   const y=6+rnd()*163,f=rnd()*.09,a=1+3*rnd();
   line(i%3?'#3e150615':'#5f2a0c20',.25+1.4*rnd(),...Array.from({length:45},(_,j)=>
    [j*23.3,y+a*Math.sin(f*y+.42*j)+.54*Math.sin(j)+rnd()*.9]));
  }
  fill('#b97645',0,178,634,446);
  fill('#384d52',0,632,1024,93);
  fill('#fae6c5',0,930,515,94);
  for(let i=0;i<23500;i++){
   const x=rnd()*631,y=181+rnd()*441;
   fill(i%2?'#34150325':'#ffdfb02b',x,y,.5+2.7*rnd(),.46+rnd()*1.8);
   if(i<6000){
    fill(i%3?'#06182732':'#ecddab20',rnd()*1024,635+rnd()*86,1+rnd()**4*22,.85);
    fill('#875c3223',rnd()*511,935+rnd()*84,1+rnd()*5,1.25);
   }
   if(i<1500){
    fill('#edc7877f',rnd()*1024,(i%2?638:714)+(i%2?1:-1)*11*rnd()**5,1+12*rnd()**3,1.2);
    fill('#efc79159',rnd()*625,(i%2?191:610)+(i%2?1:-1)*31*rnd()**4,1+rnd()*6,.92);
   }
  }
  for(let i=0;i<130;i++){
   const x=40+548*rnd(),y=218+rnd()*365;
   line('#ffe3c62e',.7,[x,y],[x+27*rnd(),y-15*rnd()]);
   fill('#7943292d',519,934+86*rnd(),258,.28+rnd()*.95);
  }
  // Faded madder ground, stepped medallions and two guard borders.
  const rust='#834331',wool='#d6ae76',indigo='#334347',sand='#ae8053';
  fill('#984e38',639,179,382,441);
  for(let i=0;i<9;i++){
   const t=i*4;
   line([indigo,wool,rust,sand][i%4],4.6,[644+t,184+t],[1015-t,184+t],[1015-t,616-t],[644+t,616-t],[644+t,184+t]);
  }
  for(let j=-6;j<=6;j++)for(let k=-2;k<=2;k++){
   const x=830+k*60,y=399+j*28;
   for(let b=0;b<4;b++){
    const r=24-b*6;
    line([j%2?wool:indigo,sand,j%2?indigo:rust,wool][b],3.5,[x-r,y],[x,y-r*.5],[x+r,y],[x,y+r*.5],[x-r,y]);
   }
  }
  for(let j=0;j<437;j++)fill(j%2?'#250c1240':'#ffcb9221',640,181+j,381,1);
  for(let k=0;k<4;k++){
   const x=256*k;
   fill('#f6e1bc',x,730,256,107);
   for(const y of [740,824])fill('#946d48',x+12,y,232,2);
   text('#604125','PAPER & PINE',x+128,760,'bold 21px Georgia',209);
   text('#443223','Old stock   /   0'+(k+1),x+128,796,'italic 29px Georgia',220);
  }
  for(let k=0;k<3;k++){
   const x=k*338;
   fill(['#503124','#51563f','#364848'][k],x,842,335,81);
   for(const dx of [15,22,312,319])fill('#d6af63',x+dx,849,2,68);
   for(const y of [855,910])fill('#ae8b52',x+43,y,249,1);
   text('#f6d285',bindings[k],x+167,882,'bold 30px Georgia',246);
  }
  text('#634426','$4',458,978,'italic 53px Georgia',83);
  const cards=['Essays','Fiction','Poetry','Gardens','History','Travel','Charts','Ports','Rivers'];
  cards.forEach((name,i)=>text('#3d2b20',name,61+122*(i%3),947+30*Math.floor(i/3),'bold 22px Georgia',105));
  // Contact fades over the outer 15%, without a baked direction or colour.
  c.clearRect(788,928,166,96);
  for(let i=0;i<24;i++)fill('#1e0f0830',792+i,932+i*.6,160-i*2,93-i*1.2);
  if(review)entries.forEach(([name,place,ref],i)=>{
   const x=340*i;
   fill('#ebd8ae',x,1024,340,128);
   for(let k=0;k<180;k++)fill('#85512422',x+rnd()*339,1024+127*rnd(),1.2+rnd()*4,1.25);
   fill('#9e664c',x+16,1070,308,2);
   text('#71452c',name+'  /  Shore register',x+170,1050,'italic 25px Georgia',300);
   text('#302e29',place+'    '+ref,x+170,1105,'bold 30px Georgia',301);
  });
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=8;
  return map;
 }
 function finishes(room){
  const map=print(),feed={value:0};
  function surface(name,roughness,metalness,options={}){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...options});
   m.name=name;
   return m;
  }
  const m={
   wood:surface('French polish and milk paint',.42,0,{map,bumpMap:map,bumpScale:.00059}),
   fabric:surface('Kraft, book cloth and wool',.81,0,{map,bumpMap:map,bumpScale:.00056}),
   metal:surface('Aged brass',.24,.58),
   enamel:surface('Cased green glass',.16,.11,{side:T.DoubleSide,emissive:0x4b904f}),
   bulb:surface('Opal diffuser',.31,0,{emissive:0xffba63}),
   glass:surface('Pressed pencil glass',.13,.55,{transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}),
   contact:surface('Contact shade',1,0,{transparent:true,opacity:.62,map,depthWrite:false})
  };
  // Small pool on the writing surface only. Do not add a seventh global
  // point-light candidate or leave a highlight during a district outage.
  m.wood.onBeforeCompile=sh=>{
   sh.uniforms.binderFeed=feed;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 binderAt;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nbinderAt=position;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 binderAt;uniform float binderFeed;')
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
     vec2 delta=(binderAt.xz-vec2(-.537,.484))*vec2(1.52,2.36);
     float cone=1.-smoothstep(.0,1.,dot(delta,delta));
     reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(.49,.31,.14)*binderFeed*cone
       *smoothstep(.902,.914,binderAt.y)*(1.-smoothstep(.916,.925,binderAt.y));`);
  };
  if(room)for(const key of Object.keys(m))m[key]=roomLightMaterial(m[key],room);
  m.feed=feed;
  return m;
 }
 function shadow(a,x,y,z,w,d){
  a.add(plane,'contact',white,x,y,z,w,d,1,contact,[-H,0,0]);
 }
 // A continuous rounded moulding around all four edges, milled down
 // through a bead and a narrow hollow. A separate cap closes the bevel.
 function rim(a){
  const profile=[[.853,.023],[.86,.012],[.866,.012],[.872,.018],[.877,.01],[.883,.008],
   [.886,.006],[.887,.002],[.893,0],[.904,0],[.91,.003],[.915,.009]];
  const surface=grid(24,profile.length-1,(_,v,i,j)=>{
   i%=24;
   const k=Math.floor(i/6),t=-H*(k+i%6/5),[y,r]=profile[j],radius=.031-r;
   return [(k===0||k===3?.929:-.929)+radius*Math.cos(t),y,
    (k<2?-.384:.384)+radius*Math.sin(t)];
  });
  a.add(surface,'wood',nut,0,0,mid,1,1,1,grain);
  const cover=new T.Shape();
  const p=surface.attributes.position;
  for(let i=0;i<24;i++){
   const k=p.count-25+i;
   if(i)cover.lineTo(p.getX(k),-p.getZ(k));else cover.moveTo(p.getX(k),-p.getZ(k));
  }
  const cut=new T.Path();
  cut.moveTo(-.494,-.382);cut.lineTo(-.494,.382);cut.lineTo(.494,.382);cut.lineTo(.494,-.382);
  cover.holes.push(cut);
  const cap=new T.ShapeGeometry(cover);
  const uv=cap.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/1.902,.5+uv.getY(i)/.812);
  a.add(cap,'wood',0x804f32,0,top,mid,1,1,1,grain,[-H,0,0]);
  a.box(nut,0,.8835,mid,1.862,.061,.777);
  a.add(plane,'wood',white,0,top,mid,.988,.764,1,hide,[-H,0,0]);
 }
 function base(a,b,c){
  a.box(shade,0,.0595,mid,1.785,.119,.677);
  a.box(paint,0,.119,mid,1.835,.042,.716);
  a.box(ink,0,.355,.393,1.73,.43,.036);
  a.box(shade,0,.574,mid,1.785,.037,.685);
  a.box(paint,0,.724,.398,1.748,.277,.05);
  a.box(paint,0,.792,mid,1.83,.132,.73);
  for(const s of sides){
   a.box(paint,s*.882,.351,mid,.048,.427,.69);
   b.box(shade,s*.91,.348,mid,.011,.37,.527);
   b.box(0x36484c,s*.919,.348,mid,.008,.329,.487);
   for(const k of sides){
    const x=s*.865,z=mid+k*.317;
    a.box(paint,x,.44,z,.096,.806,.103);
    for(const [y,h,w,col] of [[.064,.128,.111,paint],[.141,.018,.116,edge],[.158,.016,.106,shade],
      [.534,.022,.105,shade],[.558,.026,.117,edge],[.586,.022,.108,paint],[.721,.024,.114,shade],[.839,.029,.115,edge]])
     b.box(col,x,y,z,w,h,w);
    for(let i=-1;i<=1;i++){
     c.line(i===-1?honey:edge,[x+i*.024,.167,z+k*.052],[x+i*.024,.525,z+k*.052],.006,'wood');
     c.line(edge,[x+s*.049,.167,z+i*.024],[x+s*.049,.525,z+i*.024],.006,'wood');
    }
    b.box(shade,x,.649,z+k*.052,.074,.092,.009);
    c.turn('metal',brass,x,.649,z+k*.057,[[.021,0],[.012,.003],[.009,.006],[0,.009]],8,[k*H,0,0]);
   }
  }
  for(const [y,h] of [[.075,.068],[.576,.042],[.725,.022],[.792,.106],[.851,.014]])
   b.box(white,0,y,1.077,1.614,h,.016,wear);
  for(const s of sides)for(const y of [.144,.55,.723,.85])b.box(edge,s*.905,y,mid,.016,.016,.578);
  for(const y of [.59,.722]){
   b.box(paint,0,y,1.047,1.65,.017,.058);
   for(const s of sides)b.box(paint,s*.882,y,mid,.058,.017,.575);
  }
  const spindle=[[.018,0],[.019,.009],[.012,.013],[.009,.023],[.012,.035],[.018,.051],
   [.018,.063],[.014,.076],[.009,.091],[.009,.109],[.016,.115],[.018,.125]];
  for(let i=-14;i<=14;i++)c.turn('wood',paint,.056*i,.594,1.047,spindle,8);
  for(const s of sides)for(let i=-4;i<=4;i++)c.turn('wood',paint,s*.882,.594,mid+.058*i,spindle,8);
  rim(a);
  for(const s of sides){
   for(const x of [.503,.51])b.box(honey,s*x,.913,mid,.002,.005,.77);
   for(const z of [.329,1.101])b.box(honey,s*.255,.913,z,.51,.004,.002);
   for(let i=0;i<12;i++)c.turn('metal',brass,s*.507,top,.35+i*.066,[[.0036,0],[.002,.0014],[0,.0016]],7);
  }
  const rnd=random(1483);
  for(let i=0;i<124;i++){
   const x=(rnd()-.5)*1.842,z=i%2?1.13:.300;
   c.box(i%4?honey:ivory,x,.894+rnd()*.009,z,.003+.024*rnd()**3,.0009+rnd()*.0016,.0008);
  }
  shadow(b,0,.001,mid,2.39,1.216);
 }
 function boxes(a,b,c){
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.396,h=[.347,.357,.335,.349][i],z=[1.012,1.029,1.021,1.016][i];
   const card=[0xce9f73,0xb48760,0xc3956b,0xbd8d62][i];
   a.add(cube,'fabric',card,x,.14+h/2,z-.268,.37,h,.536,grain);
   b.add(cube,'fabric',0x876244,x,.14+h-.068,z-.268,.372,.012,.538,grain);
   b.add(cube,'fabric',0xd1a479,x,.14+h-.022,z-.268,.382,.079,.548,grain);
   for(const s of sides){
    c.box(0xb17c51,x+s*.173,.14+h-.023,z+.006,.002,.077,.001);
    b.metal(bronze,x+s*.084,.32,z+.003,.006,.08,.006);
    b.metal(brass,x,.32+s*.041,z+.003,.174,.006,.007);
    c.line(brass,[x+s*.091,.32,z],[x+s*.091,.32,z+.004],.004);
   }
   b.add(plane,'fabric',white,x,.32,z+.002,.163,.08,1,[i*256+5,735,246,96]);
   shadow(b,x,.141,z-.267,.417,.647);
  }
 }
 // Catalogue face looks down the counter (+X). A through runner under the
 // top river index leaves 75 mm of bearing at full extension. No drawer
 // travels beyond the worktop or through the bookbinder's sweep.
 function catalogue(root,m,a,b,c){
  const x=-.803,z=.855,face=-.691;
  const trays=[];
  a.box(nut,x-.109,1.062,z,.014,.258,.414);
  for(const dy of [0,.272]){
   a.box(nut,x,top+dy+.011,z,.246,.022,.43);
   b.box(oak,x,top+dy+.011,z,.249,.009,.435);
  }
  for(const dz of [-.202,-.066,.066,.202])
   a.box(nut,x,1.062,z+dz,.224,.25,.012);
  for(const y of [1.02,1.104])a.box(nut,x,y,z,.224,.006,.402);
  for(let row=0;row<3;row++)for(let col=-1;col<=1;col++){
   const v=z+col*.133,y=.979+row*.083,moving=row===2&&(review||col===1);
   const f=moving?batch(root,m,'Sliding index · '+entries[col+1][0],2):b;
   f.box((row+col)%2?0x8a522d:0x955f3b,face-.007,y,v,.014,.075,.117);
   f.box(nut,face+.001,y,v,.003,.064,.108);
   f.box(oak,face+.003,y,v,.002,.06,.103);
   f.metal(0xbc8a4c,face+.006,y+.009,v,.004,.03,.071);
   f.add(plane,'wood',white,face+.0082,y+.009,v,.062,.022,1,[4+(col+1)*122,934+30*row,114,26],[0,H,0]);
   for(const s of sides){
    f.metal(brass,face+.01,y-.012,v+s*.021,.018,.005,.006);
    f.metal(0xf6cf8b,face+.009,y+.009+s*.014,v,.003,.003,.069);
   }
   f.line(brass,[face+.019,y-.012,v-.026],[face+.019,y-.012,v+.026],.004);
   if(moving){
    if(review){
     // Side guides flank the box. A heel dog butts against the fixed stop
     // after 135 mm of travel. The back still bears on 75 mm of hardwood.
     for(const s of sides){
      b.box(honey,face-.113,y-.018,v+s*.058,.194,.008,.003);
      b.metal(bronze,face-.049,y+.008,v+s*.058,.008,.009,.003);
      f.metal(bronze,face-.192,y+.008,v+s*.057,.008,.009,.002);
      f.line(bronze,[face+.011,y-.012,v+s*.021],[face+.019,y-.012,v+s*.021],.0035);
      f.line(brass,[face+.019,y-.012,v+s*.011],[face+.019,y-.012,v+s*.019],.00425);
     }
     // A loose guide card rests on the staggered tabs, below the upper board.
     f.box(ivory,face-.064,y+.0299,v,.078,.0008,.096,pages);
     f.add(plane,'wood',white,face-.064,y+.0304,v,.091,.052,1,
      [3+340*(col+1),1027,334,122],[-H,H,0]);
    }
    f.box(nut,face-.112,y-.033,v,.196,.009,.112);
    f.box(oak,face-.204,y,v,.012,.064,.112);
    for(const s of sides)f.box(oak,face-.112,y-.007,v+s*.053,.196,.052,.006);
    for(let i=0;i<25;i++){
     const u=face-.023-i*.0064;
     f.box(i%5?ivory:0xe2bc78,u,y-.003,v,.006,.051,.094);
     if(i%5===0)f.box(i%10?0xab7746:0x985841,u,y+.025,v+(i%10?.024:-.024),.006,.009,.042);
    }
    const node=f.finish();
    trays.push({node,z:v,name:entries[col+1][0]});
   }
  }
  root.userData.indices=trays;
  shadow(b,x,.9158,z,.328,.571);
  // Linen thread spools, a bone folder and two blank registration slips.
  for(const [u,v,r,h,tint] of [[-.854,.935,.031,.078,ivory],[-.799,.985,.029,.062,0xb78752]]){
   c.turn('wood',honey,u,1.209,v,[[r,0],[r,.004],[.01,.005],[.01,h-.005],[r,h-.004],[r,h],[0,h]],14);
   c.turn('fabric',tint,u,1.209,v,[[r*.83,.004],[r*.78,h-.004]],16);
   for(let i=1;i<7;i++)c.line(tint,[u,.004+1.209+(h-.008)*i/7,v],[u,1.214+(h-.008)*i/7,v],r*.84,'fabric');
  }
  c.box(ivory,-.803,1.216,.743,.129,.014,.087,pages,[0,.07,0]);
  c.box(0xe1c7a0,-.797,1.226,.736,.021,.006,.14,grain,[0,.23,0]);
  return trays[trays.length-1].node;
 }
 function lamp(b,c){
  const x=-.797,z=.485;
  shadow(b,x,.9159,z,.24,.227);
  b.turn('metal',brass,x,top,z,[[.081,0],[.081,.011],[.075,.015],[.074,.024],[.06,.028],[.057,.036],
   [.042,.039],[.03,.046],[.027,.067],[.019,.078],[.014,.118],[.019,.128],[.019,.135],
   [.011,.141],[.011,.276],[.019,.286],[.017,.30],[.01,.308]],22);
  for(const [h,r] of [[.017,.078],[.074,.027],[.12,.018],[.146,.015],[.27,.016]])
   c.line(bronze,[x,top+h,z],[x,top+h+.004,z],r);
  // Curved neck, two pivots and cap. Elongate the lathed glass along Z.
  let last=[x,top+.308,z];
  for(let i=1;i<=11;i++){
   const t=i*H/11,p=[x+.109*(1-Math.cos(t)),top+.308+.109*Math.sin(t),z];
   b.line(brass,last,p,.009);last=p;
  }
  b.line(brass,last,[-.597,top+.417,z],.009);
  const cx=-.597,cy=1.208;
  b.turn('metal',brass,cx,cy,z,[[.02,.112],[.018,.124],[.011,.133],[.008,.137],[0,.137]],16);
  const dome=[[.086,0],[.085,.024],[.081,.044],[.074,.064],[.061,.083],[.042,.099],[.017,.112],[0,.114]];
  function oval(material,tint,profile){
   const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32);
   b.add(g,material,tint,cx,cy,z,1,1,1.54);
  }
  oval('enamel',0x286446,dome);
  oval('metal',brass,[[.081,.006],[.081,-.004],[.088,-.004],[.088,.005],[.084,.006]]);
  oval('bulb',ivory,[[0,.018],[.079,.018],[.081,.004]]);
  b.add(new T.SphereGeometry(1,16,10),'bulb',ivory,cx,cy+.007,z,.031,.029,.046);
  c.line(bronze,[-.656,cy+.015,z],[-.656,cy-.078,z],.0018);
  c.turn('metal',brass,-.656,cy-.086,z,[[0,0],[.006,.003],[.003,.015],[0,.016]],9);
  // Cord disappears through the brass grommet behind the lamp, clear
  // of Mavis and the passage window. No loose lead across the floor.
  c.line(ink,[x-.056,.922,z],[x-.097,.922,.444],.003,'wood');
  c.line(ink,[x-.097,.922,.444],[-.894,.916,.444],.003,'wood');
  c.turn('metal',bronze,-.894,top,.444,[[.012,0],[.012,.003],[.004,.003]],12);
 }
 function pencils(c){
  const x=-.571,z=.601;
  shadow(c,x,.9159,z,.139,.134);
  c.turn('glass',0xc6e5dd,x,top,z,[[0,0],[.042,0],[.046,.007],[.045,.098],[.042,.105],
   [.046,.108],[.046,.114],[.041,.114],[.038,.105],[.041,.012],[0,.012]],20);
  for(let i=0;i<9;i++){
   const a=i*2.4,r=.019+.011*(i%3)/2,h=.173+.029*Math.sin(4*i);
   const pos=(y)=>[x+(r+.071*y)*Math.cos(a),top+.012+y,z+(r+.071*y)*Math.sin(a)];
   c.line([0x8b472a,0xf6ac38,0x9e6430,0xb98c43,0x552f21][i%5],pos(0),pos(h),.0041,'wood');
   c.turn('wood',ivory,...pos(h),[[.0041,0],[.0013,.012]],7);
   c.turn('wood',ink,...pos(h),[[.0013,.012],[0,.016]],7);
  }
 }
 function editions(b,c){
  let y=top;
  shadow(b,.711,.9159,.567,.438,.354);
  for(let i=0;i<3;i++){
   const x=.712-.012*i,z=.567+.005*i,h=[.053,.042,.047][i],w=.31-.02*i,d=.205-.008*i;
   const tilt=[.06,-.091,.028][i],r=[0,tilt,0],col=[0x513327,0x55583d,0x384d49][i];
   const place=(dx,dy,dz)=>[x+dx*Math.cos(tilt)+dz*Math.sin(tilt),y+dy,z-dx*Math.sin(tilt)+dz*Math.cos(tilt)];
   for(const s of sides)b.box(col,...place(0,s===1?h-.002:.002,0),w,.004,d,grain,r);
   b.add(cube,'fabric',ivory,...place(0,h/2,0),w-.01,h-.008,d-.009,pages,r);
   b.box(col,...place(0,h/2,d/2-.003),w,h,.006,grain,r);
   c.add(plane,'fabric',white,...place(0,h/2,d/2+.0006),w-.003,h-.001,1,[338*i+3,845,328,75],r);
   for(const k of [-.43,-.39,.39,.43])c.box(honey,...place(w*k,h/2,d/2+.001),.003,h,.002,blank,r);
   y+=h;
  }
  // Detached price ticket, snipped corners and a reinforced hole.
  const x=.587,z=.823,r=-.31;
  const g=grid(2,1,(u,v)=>[u===0?-.043:u===.5?-.035:.043,0,(.5-v)*(u?.051:.032)]);
  const uv=g.attributes.uv;
  uv.setX(1,.093);uv.setX(4,.093);
  c.add(g,'fabric',white,x,.9158,z,1,1,1,tag,[0,r,0]);
  c.turn('metal',bronze,x-.031*Math.cos(r),.9159,z+.031*Math.sin(r),[[.004,0],[.004,.0009],[.002,.0009],[.002,0]],10);
  c.line(ink,[x-.031*Math.cos(r),.9159,z+.031*Math.sin(r)],[x-.031*Math.cos(r),.9161,z+.031*Math.sin(r)],.002,'wood');
 }
 function build(room=null,study=false){
  const root=new T.Group(),m=finishes(room);
  const a=batch(root,m,'Bookbinder’s standing desk',1);
  const b=batch(root,m,'Archival boxes and brass reading light',2);
  const c=batch(root,m,'Turned spindles, lettering and supplies',3);
  base(a,b,c);boxes(a,b,c);lamp(b,c);pencils(c);editions(b,c);
  const tray=catalogue(root,m,a,b,c);
  if(room||study){
   b.add(plane,'fabric',white,2.43,.0015,0,1.482,4.05,1,rug,[-H,0,0]);
   if(study){
    const rnd=random(710);
    for(let i=-14;i<38;i++)a.box([0x955e38,0x80502e,0x75452c,0x8e5e38][Math.floor(4*rnd())],
     i*.126,-.026,0,.124,.052,6.56,grain);
   }
  }
  for(const part of [a,b,c])part.finish();
  Object.assign(root.userData,{feed:m.feed,bulb:m.bulb,shade:m.enamel,tray,target:0,phase:0});
  root.name=title;setPower(root,true);
  return root;
 }
 function setPower(root,power){
  const d=root.userData;
  d.powered=!!power;d.feed.value=Number(d.powered);
  d.bulb.emissiveIntensity=power?2.13:0;
  d.shade.emissiveIntensity=power?.42:0;
 }
 function setDoor(root,t){
  const d=root.userData;
  d.phase=Math.max(0,Math.min(t,1));
  d.tray.position.x=travel*d.phase;
 }
 // A claim belongs to one actual drawer pull and one live shift.
 const chartTrial=review&&qp.get('charts')==='review'&&typeof location!=='undefined'&&
  ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 let site,claim;
 function chartReader(){
  const id='AH-R0061',shifts=globalThis.ShopShifts;
  if(!shifts?.available(id))return null;
  const live=shifts.records.find(s=>s.id===id)?.live;
  return live?.ready&&live.bounds&&!live.released?live.actor:null;
 }
 function takeCharts(actor){
  if(!claim?.opened)return false;
  const picked=claim.actor;
  claim=null;
  return actor===picked&&actor===chartReader();
 }
 const local=new T.Vector3();
 function interaction(pos,yaw=typeof player==='undefined'?undefined:player.yaw){
  if(!site||!pos||Math.abs(pos.y-F)>.36||Math.abs(pos.x-site.position.x)>2||Math.abs(pos.z-site.position.z)>2)return null;
  site.worldToLocal(local.copy(pos));
  const d=site.userData;
  // Approach the pull from the front. Never reach through the case,
  // across Mavis's hands, or through the glass of the passage window.
  if(local.z<1.13||local.x<-.68)return null;
  const trays=d.indices;
  // The case faces local +X. Project an oblique approach onto the line of
  // brass pulls. Once engaged, only the current slider can take the next cue.
  let entry=trays[trays.length-1];
  if(d.target||d.phase)entry=trays.find(t=>t.node===d.tray);
  else if(review&&Number.isFinite(yaw)){
   const angle=yaw-site.rotation.y,dx=Math.sin(angle);
   if(dx<-.05){
    const aim=local.z+(-.672-local.x)*Math.cos(angle)/dx;
    for(const t of trays)if(Math.abs(aim-t.z)<Math.abs(aim-entry.z))entry=t;
   }
  }
  if(Math.hypot(local.x+.672-travel*d.phase,local.z-entry.z)>.845)return null;
  const action=d.target?'CLOSE':'OPEN';
  return {label:action+(review?' '+entry.name.toUpperCase():'')+' INDEX DRAWER',fn:()=>{
   if(site.userData!==d||((d.target||d.phase)&&d.tray!==entry.node))return;
   if(chartTrial){
    const actor=!d.target&&!d.phase&&entry.name==='Charts'&&chartReader();
    claim=actor?{actor,opened:false}:null;
   }
   d.tray=entry.node;d.sweep=entry.sweep;d.target=1-d.target;
  }};
 }
 function update(dt){
  if(!site)return;
  const d=site.userData;
  if(d.phase===d.target)return;
  const step=dt*1.9;
  const next=d.phase+Math.max(-step,Math.min(step,d.target-d.phase));
  // During an outward pull, refuse to advance into a loose object.
  // The axis-aligned case is on the east frontage, so travel is due north.
  if(next>d.phase&&typeof PROPS!=='undefined'){
   const {min,max}=d.sweep;
   for(const {body} of PROPS.active){
    if(!body)continue;
    if(body.aabbNeedsUpdate)body.updateAABB();
    const {lowerBound:lo,upperBound:hi}=body.aabb;
    if(hi.x>min.x&&lo.x<max.x&&hi.y>min.y&&lo.y<max.y&&
       hi.z>min.z+(1-next)*travel&&lo.z<min.z+travel){
     claim=null;d.target=0;return;
    }
   }
  }
  setDoor(site,next);
  if(claim&&next===1)claim.opened=true;
 }
 function inspectStation(station){
  const root=build(),dx=244-depthAt-station.x,dz=344.975-offset-station.z;
  const co=Math.cos(station.yaw),si=Math.sin(station.yaw);
  root.position.set(dx*co-dz*si,F-(station.y??F),dx*si+dz*co);
  root.rotation.y=H-station.yaw;
  return root;
 }
 function place(block,M,u0,u1,depth,lighting){
  const u=(u0+u1)/2+offset,root=site=lighting.atlasDesk=build(lighting);
  root.position.copy(lpt(M,u,depthAt));root.position.y=F;
  root.rotation.y=Math.atan2(M.elements[8],M.elements[10]);
  claim=null;
  scene.add(root);root.updateMatrixWorld(true);
  // Fixed case, slab and supported desktop inventory. The pull and
  // pencils are below the rigid-body resolution used for shop fixtures.
  const solid=(l,r,z0,z1,y0,y1)=>addRoomCollider(block,M,u+l,u+r,depthAt-z1,depthAt-z0,F+y1,F+y0);
  solid(-.915,.915,.346,1.085,0,.853);
  solid(-.96,.96,.300,1.13,.853,top);
  solid(-.926,-.691,.64,1.07,top,1.209);
  solid(-.878,-.711,.404,.566,top,1.225);
  solid(-.685,-.509,.35,.62,1.204,1.345);
  solid(.552,.872,.457,.682,top,1.057);
  solid(-.617,-.525,.555,.647,top,1.029);
  for(const part of root.children){
   const box=new T.Box3().setFromObject(part);
   const entry=root.userData.indices.find(t=>t.node===part);
   if(entry){
    box.union(box.clone().translate(new T.Vector3(travel,0,0).applyQuaternion(root.quaternion)));
    entry.sweep=box;
    if(part===root.userData.tray)root.userData.sweep=box;
   }
   globalThis.CityView?.screen(part,box,part.userData.range);
  }
  return root;
 }
 const layout={
  title,size:[1.92,1.345,.83],span:2.45,build:()=>build(null,true),
  lamps:[[-1.12,2.65,1.78],[1.37,2.43,-.51]],
  views:[
   ['Counter',[1.604,1.388,2.684],[0,.676,.713],42],
   ['Desk',[-.032,1.55,-.712],[0,.985,.656],45],
   ['Index',[.063,1.369,1.253],[-.682,1.064,.83],38],
   ['Lamp',[-.029,1.275,.132],[-.597,1.242,.485],43],
   ['Old stock',[.225,.45,2.344],[0,.379,1.031],42],
   ['Price',[.773,1.358,.893],[.615,.922,.76],35]
  ],proof:[0,1,2,4]
 };
 return {layout,place,inspectStation,interaction,update,setPower,setDoor,drawer:true,chartTrial,takeCharts};
})();
