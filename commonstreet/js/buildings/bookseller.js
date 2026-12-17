/* Paper & Pine Books. See Coastal Renewal/References/bookshop-front.png.
 * East side of block (3,5), next to the passage. Metres above street datum.
 * Local +Z faces the pavement, X=0 is the entrance. The reference is wider
 * than the actual shop. Keep the six lights, shorten the bays and preserve
 * the existing 1289 mm inward leaf and the 174 mm finished floor.
 */
globalThis.Bookseller=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,sides=[-1,1],width=8.15;
 const door={w:1.289,h:2.60,d:.058,base:.175,recess:.47};
 const lamps=[[-2.34,2.34,-.46],[2.34,2.34,-.46]];
 const title='Paper & Pine Books',white=0xffffff,paint=0x46595a,light=0x596b6b,
  shade=0x263536,ink=0x282823,gold=0xc59859,bronze=0x836247,oak=0x8b5836;
 const blank=[962,424,32,32],grain=[4,132,504,248],linen=[520,136,232,240],
  tree=[771,131,250,250],sign=[4,5,1016,118],hours=[4,389,248,118];
 const cover=i=>[128*(i%6)+4,516+256*Math.floor(i/6),120,248];
 const spine=i=>[770+32*(i%8),516+256*Math.floor(i/8),28,248];
 const bindings=[0x6a3930,0x363832,0x41565c,0xb99862,0x643f2c,0x294843,0x81563b,0x463235];
 const names=['The Passage','Tidewater','Borrowed','Ferry St.','Last Shift','Low Water',
  'Lightship','The Narrows','Cliff Walk','December','East Wind','Quayside'];
 function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 }
 // One original colour sheet. Grain runs along the long axis of joinery.
 // Edge losses are concentrated at arrises, not scattered across every face.
 function print(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext?.('2d');if(!c)return null;
  const rand=random(24887);
  function fill(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function text(col,s,x,y,font,w){
   c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=font;c.fillText(s,x,y,w);
  }
  function path(col,w,pts){
   c.strokeStyle=col;c.lineWidth=w;c.beginPath();
   for(const p of pts)c.lineTo(...p);
   c.stroke();
  }
  function oval(col,x,y,r){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();}
  function patch(x,y,w,h,fn){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn();c.restore();
  }
  fill('#fff',0,0,1024,1024);
  patch(0,128,512,256,()=>{
   fill('#eeeae4',0,0,512,256);
   for(let i=0;i<980;i++){
    const y=rand()*256,x=rand()*720-208,len=rand()*220,p=[];
    for(let j=0;j<=12;j++){
     const u=x+j*len/12;
     p.push([u,y+.74*Math.sin(u*.046+y*.2)+1.95*Math.sin(u*.021+y*.05)+rand()*.6]);
    }
    path(i%3?'#21181426':'#ffffffb7',.34+rand()*1.75,p);
   }
   for(let i=0;i<4000;i++)fill(i%2?'#4631252c':'#ffffff66',rand()*512,rand()*256,rand()**3*23+1,rand()*1.6);
   for(let i=0;i<360;i++){
    const y=rand()**4*53,x=rand()*512;
    fill('#6043315e',x,i%2?y:255-y,rand()**2*31,rand()*2.3);
   }
  });
  patch(512,128,256,256,()=>{
   fill('#e5d2af',0,0,256,256);
   for(let j=0;j<256;j++){
    fill(j%2?'#55413724':'#fffaf224',0,j,256,1);
    fill('#463223'+(18+Math.floor(11*Math.sin(j*.09)+rand()*8)).toString(16).padStart(2,'0'),j,0,1,256);
   }
  });
  patch(0,0,1024,128,()=>{
   fill('#334546',0,0,1024,128);
   for(let n=0;n<1800;n++)fill(n%3?'#f0e4c611':'#070b0e26',rand()*1200-180,rand()*128,rand()*180,rand()*1.4);
   text('#142327',title,514,68,'83px Georgia, serif',575);
   text('#fff0d2',title,512,65,'83px Georgia, serif',575);
   for(let n=0;n<900;n++)fill('#413e3a1f',rand()*1024,rand()*128,rand()*4,rand()*1.4);
  });
  patch(768,128,256,256,()=>{
   fill('#cba161',0,0,256,256);oval('#392f22',128,128,122);oval('#dcaf67',128,128,116);
   oval('#97723b',128,128,108);oval('#d6ac65',128,128,106);
   fill('#24342c',123,48,10,156);
   for(let i=0;i<7;i++)for(const s of sides){
    const y=33+i*17,w=14+i*8.5;
    path('#27362c',6,[[128,y],[128+s*w*.61,y+17],[128+s*w,y+25]]);
    for(let j=0;j<22;j++)fill('#26372b',128+s*w*j/22,y+1.15*j,3,4+rand()*8);
   }
   for(let i=0;i<2300;i++)fill(i%2?'#201b1655':'#ffdea24f',rand()*256,rand()*256,1,3*rand());
  });
  // The painted hours reproduce the source photo. This shop has no trading
  // schedule in the runtime. Access and resident visits remain independent.
  patch(0,384,256,128,()=>{
   c.clearRect(0,0,256,128);
   text('#fff5d3','Open',128,27,'italic 42px Georgia, serif',182);
   text('#fff5d3','Mon – Sat   10 – 6',128,72,'24px Georgia, serif',226);
   text('#fff5d3','Sun   11 – 5',128,105,'24px Georgia, serif',226);
  });
  ['Staff picks','Local stories','New arrivals'].forEach((s,i)=>{
   fill('#ead9b4',268+222*i,400,216,92);
   text('#302d29',s,376+222*i,446,'italic 33px Georgia, serif',196);
  });
  const tones=['#e4cea1','#913e2a','#c8ab75','#27434a','#567875','#593d31'];
  for(let i=0;i<12;i++)patch(128*(i%6),512+256*Math.floor(i/6),128,256,()=>{
   const bg=tones[i%6],fg=i%6===0||i%6===2?'#34291f':'#f9e7bd';
   fill(bg,0,0,128,256);fill(fg,11,9,106,1);fill(fg,11,246,106,1);
   fill('#ddb878',12,73,104,131);oval('#fff1ca',37+i*23%55,96+i%4*13,12);
   for(let j=0;j<3;j++)for(let k=0;k<104;k++){
    const y=128+21*j+8*Math.sin(k*.057+j+i)+2*rand();
    fill(['#998768','#4e6664','#243f45'][j],12+k,y,1,204-y);
   }
   if(i%2)for(let j=0;j<3;j++){
    const x=27+31*j,y=144+11*j;
    fill('#302c29',x,y-46,1,47);
    for(let t=1;t<36;t++)fill('#ebd8ba',x+2,y-41+t,t*.46,1);
    fill('#272727',x-8,y-2,27,4);
   }
   for(let j=0;j<270;j++)fill('#ffefca44',12+rand()*98,177+rand()*26,rand()*5,1);
   text(fg,names[i],64,42,'bold 23px Georgia, serif',107);
   text(fg,'PINE PRESS',64,227,'12px Georgia, serif',102);
   fill('#1a17172f',5,0,4,256);
  });
  for(let i=0;i<16;i++)patch(768+32*(i%8),512+256*Math.floor(i/8),32,256,()=>{
   fill('#'+bindings[i%8].toString(16),0,0,32,256);
   for(const y of [12,16,43,162,166,234,240])fill('#d2ad6a',0,y,32,2);
   for(const x of [1,2,27,28,29,30])fill('#120d0c47',x,0,1,256);
   for(let j=0;j<260;j++)fill('#f9e4bd44',rand()*32,rand()*256,rand()*2,rand()*4);
   oval('#c09d63',16,191,5);
   c.translate(16,104);c.rotate(H);text('#f7d794',names[i%12],0,0,'bold 14px Georgia, serif',103);
  });
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=8;return map;
 }

 // One indexed draw per material and viewing distance. Keep the hinged
 // assembly separate so its world transform can follow the actual door body.
 function batch(parent,materials,name,range){
  const group=new T.Group();group.name=name;group.userData.range=range;parent.add(group);
  const bins=new Map(),col=new T.Color(),p=new T.Vector3(),M=new T.Matrix4(),N=new T.Matrix3();
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10);
  function add(g,mat,tint,x,y,z,w,h,d,uv=blank,rot=null){
   M.identity();
   if(rot?.isQuaternion)M.makeRotationFromQuaternion(rot);
   else if(rot)M.makeRotationFromEuler(new T.Euler(...rot,'YXZ'));
   M.scale(p.set(w,h,d));M.setPosition(x,y,z);N.getNormalMatrix(M);
   col.setHex(tint).convertSRGBToLinear();
   if(!bins.has(mat))bins.set(mat,{position:[],normal:[],color:[],uv:[],index:[]});
   const a=bins.get(mat),base=a.position.length/3,{position,normal,uv:src}=g.attributes;
   for(let k=0;k<position.count;k++){
    p.fromBufferAttribute(position,k).applyMatrix4(M);
    a.position.push(p.x,p.y,p.z);
    p.fromBufferAttribute(normal,k).applyNormalMatrix(N);
    a.normal.push(p.x,p.y,p.z);a.color.push(col.r,col.g,col.b);
    const u=src.getX(k),v=src.getY(k),along=uv===grain&&h>w;
    a.uv.push((uv[0]+(along?v:u)*uv[2])/1024,1-(uv[1]+(along?u:1-v)*uv[3])/1024);
   }
   for(const k of g.index.array)a.index.push(base+k);
  }
  function timber(color,x,y,z,w,h,d,rot){add(box,'wood',color,x,y,z,w,h,d,grain,rot);}
  function block(color,x,y,z,w,h,d,rot){add(box,'metal',color,x,y,z,w,h,d,blank,rot);}
  function rect(mat,color,x,y,z,w,h,uv,yaw=0){add(plane,mat,color,x,y,z,w,h,1,uv,[0,yaw,0]);}
  function rod(color,a,b,r){
   const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
   const len=v.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
   add(tube,'metal',color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,2*r,len,2*r,blank,q);
  }
  function finish(){
   for(const [key,a] of bins){
    const geometry=new T.BufferGeometry();
    for(const k of ['position','normal','color','uv'])geometry.setAttribute(k,new T.Float32BufferAttribute(a[k],k==='uv'?2:3));
    geometry.setIndex(a.index);geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,materials[key]);mesh.name=materials[key].name;
    mesh.receiveShadow=true;mesh.castShadow=['wood','metal','stock'].includes(key);
    group.add(mesh);
   }
   bins.clear();return group;
  }
  return {add,timber,block,rect,rod,finish,box,plane};
 }
 function finishes(glass){
  const map=print();
  function standard(name,opts){
   const m=new T.MeshStandardMaterial({vertexColors:true,...opts});m.name=name;return m;
  }
  const wood=standard('Brushed spruce and oak',{map,bumpMap:map,bumpScale:.00055,roughness:.66});
  const metal=standard('Aged brass and iron',{roughness:.385,metalness:.66});
  const stock=standard('Cloth bindings, paper and linen',{map,roughness:.79});
  const letter=standard('Enamel lettering',{map,alphaTest:.42,roughness:.55});
  const bulb=standard('Opal pendants',{roughness:.35,emissive:0xffa859});
  const lamp=standard('Sign lamp lenses',{roughness:.29,emissive:0xffc079});
  const fascia=standard('Ivory signwriting',{map,bumpMap:map,bumpScale:.00064,roughness:.57});
  const wash={value:0};
  fascia.onBeforeCompile=sh=>{
   sh.uniforms.pineWash=wash;
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float pineWash;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec2 coord=vec2((vUv.x-.5)*8.19,(.996-vUv.y)*5.33);
     float lateral=min(abs(coord.x),abs(abs(coord.x)-2.26));
     float pool=exp(-4.8*lateral*lateral)/(1.+9.*coord.y*coord.y);
     totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.38)*pineWash*(.18+2.6*pool);`);
  };
  fascia.customProgramCacheKey=()=>'pine-lettering';
  if(!glass){
   glass=standard('Shop glazing',{color:0x9cb5be,metalness:.61,roughness:.09,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
   glass.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
     gl_FragColor.a+=.67*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
     #include <tonemapping_fragment>`);
   };
  }
  return {wood,metal,stock,letter,bulb,lamp,fascia,wash,glass};
 }

 function elevation(main,detail){
  const {timber,rect,block}=main;
  const rand=random(725);
  function scuff(x,y,w,h,n){
   for(let i=0;i<n;i++){
    const xx=x+(rand()-.5)*w,yy=y+(rand()-.5)*h;
    detail.rect('wood',[0xb7a285,0x847c65,0x797c6d,0x414037][i%4],xx,yy,.189,.004+rand()**3*.035,.002+rand()*.014,grain);
   }
  }
  // Weather cap, fascia, drip and the deep shadow line above the glass.
  timber(shade,0,3.672,-.021,width,.856,.346);
  // One board right through to the ends, tucked behind both mouldings.
  // Its front surface is clear of the backing even at long camera distances.
  rect('fascia',white,0,3.65,.165,8.126,.614,sign);
  for(const [y,z,h,d,c] of [[3.267,.14,.086,.165,shade],[3.328,.175,.048,.105,light],
    [3.953,.16,.056,.122,shade],[4.013,.165,.071,.19,paint],[4.065,.15,.039,.278,light]]){
   timber(c,0,y,z,width,h,d);
  }
  block(0x827c71,0,4.099,.108,8.138,.032,.395);
  for(const s of sides){
   // Masonry return and stepped pilaster. A projecting foot protects the bottom rail.
   const post=3.89*s;
   timber(paint,post,1.687,.022,.361,3.07,.288);
   timber(0x526364,post,1.998,.177,.283,2.308,.022);
   for(const k of sides)timber(light,post+k*.137,1.996,.191,.018,2.316,.022);
   timber(shade,post,.461,.17,.36,.576,.034);
   timber(paint,post,.479,.19,.286,.42,.017);
   for(const y of [.242,.747,.829,3.144,3.211]){
    timber(y===.747?shade:light,post,y,.193,.37,.055,.075);
   }
   scuff(post,1.951,.25,2.15,24);
   const jamb=s*.827;
   timber(shade,jamb,1.702,-.007,.172,3.046,.257);
   timber(paint,jamb,1.703,.151,.144,3.045,.059);
   timber(light,jamb,1.71,.184,.104,3.024,.008);
   scuff(jamb,.39,.086,.35,15);
   const x=2.31*s,span=2.79,pitch=span/3;
   // Six lights with narrow upper subdivisions and drawn linen roller shades.
   rect('glass',white,x,2.016,-.035,span,2.432,blank);
   for(let j=0;j<3;j++){
    const u=x+(j-1)*pitch,bottom=2.605+(rand()-.5)*.125;
    rect('stock',white,u,(3.233+bottom)/2,-.173,pitch-.016,3.233-bottom,linen);
    rect('stock',white,u,(3.233+bottom)/2,-.175,pitch-.016,3.233-bottom,linen,pi);
    detail.rod(bronze,[u-.446,bottom,-.174],[u+.446,bottom,-.174],.012);
    detail.rod(ink,[u-.45,3.227,-.174],[u+.45,3.227,-.174],.031);
    timber(paint,u,2.954,-.008,.026,.542,.084);
    if(j!==1){
     const mullion=x+(j-1)*pitch/2;
     timber(shade,mullion,2.01,-.017,.084,2.426,.136);
     timber(light,mullion,2.019,.061,.052,2.409,.021);
    }
    timber(paint,u,.48,.094,pitch-.06,.348,.046);
    timber(0x394c4d,u,.48,.119,pitch-.137,.259,.012);
    for(const dx of [-.435,.435])timber(light,u+dx,.476,.143,.06,.433,.038);
    for(const k of sides)timber(k>0?shade:light,u,.48+k*.147,.138,pitch-.091,.027,.03);
   }
   timber(paint,x,.48,-.056,span,.639,.247);
   for(const [y,h,z,d,c] of [[.219,.108,.143,.089,shade],[.702,.072,.135,.11,paint],
    [.764,.054,.115,.214,light],[.807,.03,.046,.159,shade],[2.646,.066,-.009,.164,paint],
    [2.689,.022,.019,.14,light],[3.199,.049,.002,.16,shade]])timber(c,x,y,z,span,h,d);
   scuff(x,.216,span-.04,.079,56);
   // Recess linings return to the depth of the hinge. The stops finish on
   // the street side so the full 97.2 degree inward swing clears both.
   timber(shade,s*.805,1.697,-.293,.239,3.054,.334);
   timber(paint,s*.732,1.696,-.49,.131,3.052,.06);
   timber(light,s*.661,1.476,-.422,.082,2.60,.033);
   for(const y of [.32,.72,2.709,3.10])timber(paint,s*.676,y,-.279,.023,.056,.262);
   block(bronze,s*.813,.24,.162,.16,.126,.067);
  }
  timber(shade,0,3.13,-.208,1.484,.184,.587);
  timber(paint,0,2.824,-.47,1.346,.092,.118);
  rect('glass',white,0,2.961,-.47,1.347,.182,blank);
  for(const k of [-2,-1,0,1,2])timber(light,k*.22,2.96,-.461,.023,.185,.064);
  timber(paint,0,3.059,-.468,1.346,.04,.095);
  block(0xab9067,0,.175,-.367,1.319,.002,.139);
  // Limestone nosing is flush with the shop floor on the accessible side.
  main.add(main.box,'stock',0xb9ae9e,0,.154,.085,1.42,.041,.32,grain);
  for(const y of [.448,1.425,2.514]){
   detail.rod(gold,[-.652,y-.071,-.482],[-.652,y+.071,-.482],.013);
   detail.block(bronze,-.699,y,-.521,.086,.139,.008);
   for(const k of sides)detail.rod(gold,[-.715,y+.042*k,-.524],[-.715,y+.042*k,-.529],.006);
  }
 }

 function doorLeaf(a){
  const {timber,block,rect,rod}=a,w=door.w;
  for(const s of sides){
   timber(paint,s*(w/2-.069),1.3,0,.138,2.60,.058);
   timber(light,s*.508,1.59,.001,.02,1.75,.054);
   timber(paint,0,.408,s*.018,.892,.368,.012);
   for(const x of [-.458,.458])timber(light,x,.41,s*.024,.022,.404,.012);
   for(const y of [.212,.605])timber(light,0,y,s*.024,.941,.024,.012);
   block(bronze,0,.075,s*.031,w-.046,.114,.006);
   block(0xb18c60,.563,1.028,s*.034,.092,.252,.01);
   rod(gold,[.563,1.067,s*.037],[.563,1.067,s*.092],.022);
   a.add(new T.SphereGeometry(1,14,8),'metal',gold,.563,1.067,s*.093,.044,.043,.037);
   rod(ink,[.563,.955,s*.039],[.563,.955,s*.043],.011);
   for(const x of [.535,.591])for(const y of [.927,1.127])rod(gold,[x,y,s*.039],[x,y,s*.043],.004);
  }
  timber(shade,0,.408,0,1.014,.444,.031);
  for(const [y,h] of [[.093,.186],[.674,.088],[2.531,.138]])timber(paint,0,y,0,1.014,h,.058);
  rect('glass',white,0,1.59,0,1.00,1.745,blank);
  rect('letter',white,0,1.654,.006,.445,.224,hours);
  return a.finish();
 }

 function lighting(a,trim){
  const {add,rod,block}=a;
  // Rigid brass shade arms joined to the flashed head by a surface conduit.
  rod(bronze,[-3.74,4.146,.123],[3.74,4.146,.123],.011);
  for(const x of [-3.74,-1.136,1.136,3.74]){
   block(ink,x,4.128,.122,.033,.047,.046);
  }
  for(const x of [-2.26,0,2.26]){
   rod(gold,[x,4.15,.116],[x,4.15,.20],.036);
   let last=[x,4.15,.19];
   for(let i=1;i<=10;i++){
    const t=pi*i/10,next=[x,4.15+.108*Math.sin(t),.356-.166*Math.cos(t)];
    rod(gold,last,next,.012);last=next;
   }
   rod(gold,last,[x,4.061,.522],.013);
   rod(bronze,[x,4.115,.522],[x,4.047,.522],.036);
   add(new T.CylinderGeometry(.032,.128,.075,20),'metal',gold,x,4.015,.522,1,1,1);
   rod(bronze,[x,3.978,.522],[x,3.992,.522],.131);
   add(new T.CylinderGeometry(.108,.108,.009,20),'lamp',0xffedd1,x,3.975,.522,1,1,1);
  }
  for(const [x,y,z] of lamps){
   rod(ink,[x,3.52,z],[x,3.471,z],.082);
   rod(ink,[x,3.49,z],[x,y+.12,z],.008);
   rod(bronze,[x,y+.178,z],[x,y+.10,z],.042);
   add(new T.CylinderGeometry(.049,.133,.074,12),'metal',bronze,x,y+.08,z,1,1,1);
   add(new T.CylinderGeometry(.13,.208,.127,12),'bulb',0xf5d59f,x,y-.018,z,1,1,1);
   rod(gold,[x,y-.087,z],[x,y-.075,z],.213);
   add(new T.SphereGeometry(.057,12,8),'bulb',white,x,y-.088,z,1,1,1);
  }
  // Wrought blade bracket, twin curled braces, cast oval and enamel inset.
  const x=-3.89;
  block(ink,x,3.388,.223,.115,.543,.074);
  rod(ink,[x,3.59,.244],[x,3.59,1.156],.022);
  rod(ink,[x,3.146,.244],[x,3.59,.792],.017);
  for(const [z,y,r] of [[.444,3.437,.134],[.647,3.523,.058],[1.108,3.648,.056]]){
   let last;
   for(let i=0;i<=22;i++){
    const t=-H+i*.365,R=r*(1-.035*i),p=[x,y+Math.sin(t)*R,z+Math.cos(t)*R];
    if(last)trim.rod(ink,last,p,.011);last=p;
   }
  }
  for(const z of [.766,1.007])rod(bronze,[x,3.582,z],[x,3.371,z],.011);
  add(new T.CylinderGeometry(1,1,1,36),'metal',bronze,x,3.129,.887,.29,.064,.227,blank,[0,0,H]);
  for(const s of sides)add(new T.CircleGeometry(1,36),'stock',white,x+s*.033,3.129,.887,.221,.279,1,tree,[0,s*H,0]);
 }
 // Two fitted oak cases. Each shelf bears separate cloth volumes, paper
 // edges, printed spines and a few face-out editions on stepped ledges.
 function displays(a,detail,solids){
  const rand=random(3407);
  function book(x,y,z,w,h,d,i,face){
   const color=bindings[i%8],page=0xd7c39f;
   a.add(a.box,'stock',color,x,y+h/2,z,w,h,d,grain);
   a.rect('stock',white,x,y+h/2,z+d/2+.0006,w,h,face?cover(i%12):spine(i%16));
   a.rect('stock',face?color:page,x,y+h/2,z-d/2-.0006,w-.004,h-.008,grain,pi);
   detail.add(a.plane,'stock',page,x,y+h+.0006,z,w-.005,d-.005,1,grain,[-H,0,0]);
   if(face)for(const s of sides){
    detail.rect('stock',s>0?page:color,x+s*(w/2+.0006),y+h/2,z,d-.005,h-.006,grain,s*H);
   }
  }
  for(const s of sides){
   const x=s*2.31;
   solids.push([x-1.358,x+1.358,.116,.724,.174,1.234]);
   a.timber(0x63391f,x,.469,-.436,2.616,.59,.512);
   for(const u of [-1.324,-.465,.465,1.324]){
    a.timber(oak,x+u,.501,-.423,.052,.654,.539);
    a.timber(0x724f34,x+u,1.026,-.573,.04,.348,.252);
   }
   a.timber(oak,x,.842,-.42,2.716,.046,.608);
   a.timber(0x58351f,x,.883,-.128,2.696,.036,.024);
   a.timber(oak,x,1.215,-.569,2.706,.038,.302);
   a.timber(oak,x,1.248,-.43,2.701,.028,.024);
   for(let bay=-1;bay<=1;bay++){
    const mid=x+bay*.91;
    for(let level=0;level<2;level++){
     const y=level?1.234:.865;
     const face=mid+(rand()-.5)*.233;
     const w=.192+rand()*.034,h=.253+rand()*.061;
     const z=level?-.508:-.212;
     book(face,y,z,w,h,.038,((bay+1)*2+level)+(s===1?6:0),true);
     a.timber(0x90552f,face,y+.063,z-.036,.036,.126,.033);
     for(const k of sides){
      let left=w/2+.012;
      const limit=(bay===k?.377:.404)+k*(mid-face);
      while(left+.039<limit){
       const b=.033+rand()*.024;
       if(left+b>limit)break;
       const depth=.164+rand()*.053;
       book(face+k*(left+b/2),y,z-depth/2+.035,b,.205+rand()*.103,depth,Math.floor(rand()*16),false);
       left+=b+.003;
      }
     }
    }
    if((bay+s)%2===0){
     detail.rect('stock',white,mid,.842,-.111,.18,.075,[270+(bay+1)*222,403,212,86]);
    }
   }
  }
 }

 // Workshop context only. The city keeps its real masonry, room, occupants
 // and furniture, including the window onto the passage and the stock door.
 function surround(a){
  const rand=random(1732);
  a.timber(0x97745c,0,.145,-3.3,width,.058,6.65);
  a.timber(0xb6aa94,0,3.571,-3.3,width,.10,6.66);
  a.timber(0x624f44,0,1.85,-6.6,width,3.39,.11);
  for(const s of sides)a.timber(0x816959,s*4,1.85,-3.3,.15,3.39,6.63);
  // Continuous party walls beyond the crop. Use the same running bond
  // and the floor-to-floor pitch of the surveyed upper shop.
  a.add(a.box,'stock',0x99897b,0,6.45,-.155,37,4.70,.299);
  for(const s of sides){
   a.add(a.box,'stock',0x94867b,s*11.575,2.125,-.154,15,3.95,.299);
   a.timber(0xa39783,s*11.575,.374,.045,15,.448,.211);
  }
  for(let j=0;j<72;j++)for(let k=-57;k<=57;k++){
   const x=.294*k+.147*(j%2);
   const y=.658+j*.097;
   if(y<4.10&&Math.abs(x)<4.213)continue;
   if(y>5.4&&y<7.36&&Math.abs(x-2.72*Math.round(x/2.72))<.67)continue;
   a.rect('stock',[0x995c44,0x934f3e,0x905442,0x854737,0x9d523d][Math.floor(rand()*5)],x,y,.004,.284,.088,grain);
  }
  for(let k=-6;k<=6;k++){
   const x=k*2.716;
   a.timber(0x253136,x,6.389,.005,1.37,1.907,.012);
   for(const y of [5.391,7.39])a.timber(0xb5a190,x,y,.085,1.64,.129,.167);
   for(const u of [-.648,-.214,.214,.648])a.timber(ink,x+u,6.389,.035,.052,1.902,.055);
   for(const y of [5.91,6.379,6.852])a.timber(ink,x,y,.043,1.344,.049,.055);
  }
  for(let i=-15;i<=15;i++)for(let j=0;j<8;j++){
   a.add(a.box,'stock',[0x918d89,0x9c9590,0x9f998f][Math.floor(rand()*3)],i*1.18,.075,.584+1.18*j,1.174,.15,1.174);
  }
  for(const x of [-3.165,-1.575,.015,1.605]){
   for(const k of sides)a.timber(oak,x+k*.704,1.349,-6.11,.037,2.35,.44);
   for(let j=0;j<7;j++){
    const y=.26+.321*j;
    a.timber(oak,x,y,-6.11,1.392,.033,.435);
    for(let i=-11;i<=11;i++){
     const h=.193+.08*rand();
     a.add(a.box,'stock',bindings[Math.floor(rand()*8)],x+.058*i,y+.017+h/2,-6.079,.054,h,.23,grain);
    }
   }
  }
  a.finish();
 }
 function setPower(root,powered,dusk=0){
  const d=root.userData;
  d.powered=!!powered;d.wash.value=powered?Math.max(0,Math.min(1,dusk)):0;
  d.bulb.emissiveIntensity=powered?1.84:0;
  d.lamp.emissiveIntensity=3.4*d.wash.value;
 }
 function setDoor(root,phase){
  const model=root.userData.leaf,angle=Math.max(0,Math.min(phase,1))*pi*.54;
  model.rotation.y=angle;
  model.position.set((Math.cos(angle)-1)*door.w/2,door.base,-door.recess-Math.sin(angle)*door.w/2);
 }
 function build({glass=null,exhibit=false,shadeStock=null}={}){
  const root=new T.Group(),materials=finishes(glass);
  if(shadeStock)materials.stock=shadeStock(materials.stock);
  const main=batch(root,materials,'Fixed joinery and glazing',1);
  const light=batch(root,materials,'Pendant pair and street fittings',2);
  const detail=batch(root,materials,'Ironwork, wear and shelf cards',3);
  const cases=batch(root,materials,'Window libraries',2);
  const solids=[];
  elevation(main,detail);lighting(light,detail);displays(cases,detail,solids);
  for(const a of [main,light,cases,detail])a.finish();
  const leaf=doorLeaf(batch(root,materials,'Inward door with painted hours',1));
  root.name=title;
  Object.assign(root.userData,{leaf,solids,wash:materials.wash,bulb:materials.bulb,lamp:materials.lamp});
  if(exhibit)surround(batch(root,materials,'Workshop context',1));
  setDoor(root,0);setPower(root,true);
  return root;
 }
 const layout={
  title,size:[width,4.14,1.89],span:6.5,lamps:[...lamps,[-1.87,2.77,-5.05],[1.87,2.77,-5.05]],
  build:()=>build({exhibit:true}),
  views:[
   ['Front',[0,1.84,8.06],[0,2.42,0],42],
   ['Oblique',[-4.81,1.65,4.72],[-1.42,2.17,0],48],
   ['Window',[1.19,1.471,.979],[2.173,1.196,-.231],40],
   ['Entry',[1.11,1.654,2.24],[-.085,1.493,-.363],58],
   ['Inside',[.952,1.609,-2.312],[-.48,1.408,-.41],58]
  ],proof:[0,1,2,3]
 };
 return {build,layout,door,lamps,setDoor,setPower};
})();
