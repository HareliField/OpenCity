/* Paper & Pine, market shelves and coffee service. See the three retail-*
 * boards in Blender Sources/Coastal Renewal/References. Metres, +Z towards
 * the customer. All centres relative to the floor below the footprint centre.
 * Weights in kg and detachable part thresholds in J are gameplay estimates.
 * Stock travels with its shelf or tray. These are display quantities only. */
globalThis.RetailFixtures=(()=>{
 const T=THREE,PI=Math.PI,H=PI/2,sides=[-1,1],cache=new Map();
 const items={
  bookcase:{title:'Paper & Pine bookseller bay',size:[1.39,2.39,.43],mass:149},
  'pantry-shelf':{title:'Ferris grocery shelves',size:[2.02,2.15,.46],mass:181},
  'patisserie-case':{title:'Curved bakery display',size:[2.10,1.39,.85],mass:206,worktop:1.39},
  'coffee-counter':{title:'Espresso bar and till',size:[2.50,1.51,.81],mass:235,worktop:1.02,register:[.76,1.28,.18]},
  'cafe-table':{title:'Coffee and pastry for one',size:[.76,1.01,.76],mass:26,worktop:.77},
  'diner-table':{title:'Palm Street breakfast for two',size:[1.125,1,.768],mass:42,worktop:.755}
 };
 const white=0xffffff,black=0x27272a,steel=0xcacac8,brass=0xcfa463,ivory=0xf9f5e9;
 const wood=[6,6,756,500],stone=[776,8,237,240],marble=[1032,8,240,240];
 const crumb=[776,264,496,240],metal=[1288,81,148,166],chrome=[1450,81,80,166];
 const glaze=[1288,264,240,68],screen=[1542,6,500,244],foam=[1542,262,244,244],linen=[1798,262,244,244];
 const price=i=>[1282+64*(i%4),3+36*Math.floor(i/4),60,29];
 const cover=i=>[192*(i%6)+4,516+256*Math.floor(i/6),184,248];
 const spine=i=>[1154+32*(i%8),516+256*Math.floor(i/8),28,248];
 const label=i=>i>=10?[1284+(i-10)*64,345,56,155]:[1411+128*(i%5),516+256*Math.floor(i/5),122,248];
 const titles=['Salt air','NIGHT BUS','Ferry St.','Low tide','Foundry','After Rain','COVE','The Jetty','Pines','Islands','SOUTH','At Dawn'];
 const stock=['OATS','RYE','FLOUR','TEA','ROAST','OIL','PEACH','SEA SALT','PLUM','JUICE'];
 let surface,glass,on,off;
 function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 }
 // Original wrapping, bindings, local landscapes, roughness and metal swatches.
 // Everything shares one colour sheet and one lower resolution data sheet.
 function paint(c){
  const rand=random(715);
  function fill(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function text(col,s,x,y,font,w){c.fillStyle=col;c.font=font;c.textAlign='center';c.fillText(s,x,y,w);}
  function oval(col,x,y,a,b,r=0){
   c.beginPath();c.ellipse(x,y,a,b,r,0,2*PI);c.fillStyle=col;c.fill();
  }
  function line(col,w,pts){
   c.beginPath();c.strokeStyle=col;c.lineWidth=w;
   for(const [x,y] of pts)c.lineTo(x,y);
   c.stroke();
  }
  function tile([x,y,w,h],draw){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
  }
  fill('#fff',0,0,2048,1024);
  tile([0,0,768,512],()=>{
   fill('#c8a37e',0,0,768,512);
   for(let i=0;i<1800;i++){
    const x=rand()*950-390,y=rand()*550-20,d=rand()**2*700+24,p=[];
    for(let k=0;k<=24;k++){
     const a=x+d*k/24,b=(a-260)/68;
     p.push([a,y+Math.sin(a*.025+y*.02)*1.6+(y-317)*1.4*Math.exp(-b*b-(y-317)**2/1450)+rand()]);
    }
    line(i%4?'#391f142c':'#fff2d74e',rand()*1.7+.23,p);
   }
   for(let k=0;k<3500;k++)fill(k%3?'#6031154a':'#ffeec970',rand()*768,rand()*512,rand()*24,.75);
  });
  tile([768,0,512,256],()=>{
   fill('#eee6d8',0,0,512,256);
   for(let i=0;i<4700;i++)oval(i%3?'#76584239':'#ffffff84',rand()*512,rand()*256,.1+rand()**4*3,.2+rand()*1.3,rand()*PI);
  });
  tile([1024,0,256,256],()=>{
   fill('#e5dfd7',0,0,256,256);
   for(let j=0;j<15;j++){
    let y=rand()*380-120;
    const linePath=[];
    for(let x=0;x<=256;x+=2){
     y+=.91+(rand()-.5)*3.7;
     linePath.push([x,y+Math.sin(x*.084+j)*3.7]);
    }
    line('#75696113',6+rand()*9,linePath);
    line('#785a4a23',2.6,linePath);
    line(j%2?'#887e7362':'#fafff790',.98,linePath);
   }
  });
  tile([768,256,512,256],()=>{
   fill('#ffedd3',0,0,512,256);
   for(let i=0;i<4700;i++)oval(i%3?'#a5550949':'#fffbd5bf',rand()*512,rand()*256,.2+rand()*4,.2+rand()*2,rand()*PI);
  });
  for(let i=0;i<900;i++)fill(i%3?'#44382907':'#42435106',1280+rand()*126,rand()*256,rand()*29,.55);
  // A finer, high-polish region for tubes, flutes and glass edges.
  tile([1440,76,96,180],()=>{
   for(let j=0;j<96;j++)fill('rgba(45,49,58,'+(.06+.08*Math.sin(j*.36)+rand()*.063)+')',j,0,1,180);
  });
  for(let k=0;k<8;k++)tile([1280+64*(k%4),36*Math.floor(k/4),64,36],()=>{
   fill('#fff2d2',0,0,64,36);
   text('#2b2420',['1.25','2.95','1.75','2.50','3.95','1.90','2.25','3.15'][k],32,26,'bold 22px sans-serif',48);
  });
  tile([1536,0,512,256],()=>{
   fill('#142e34',0,0,512,256);
   text('#fee5c0','COFFEE BAR',256,49,'bold 33px Georgia,serif',409);
   text('#d6edea','Welcome',256,146,'64px Georgia,serif',406);
   fill('#40796d',0,191,512,65);
   text('#fff9e5','ORDER AT THE COUNTER',256,231,'bold 23px sans-serif',438);
  });
  tile([1536,256,256,256],()=>{
   fill('#9d5527',0,0,256,256);
   for(let i=0;i<2300;i++)oval(i%3?'#e7974a8a':'#75361757',rand()*256,rand()*256,rand()*3,rand()*3);
   for(let i=0;i<9;i++)for(const s of sides){
    const a=62-i*5;
    oval('#ffebc8',128+s*(a*.51),70+i*13,a*.71,12-i*.77,-s*.44);
   }
   line('#fff1d6',7,[[128,54],[128,160],[133,205]]);
  });
  tile([1792,256,256,256],()=>{
   for(const i of [0,1])for(let j=0;j<256;j++){
    const a=j%48<14?'#a85f505e':j%48===20?'#79554790':j%3?'#eee8db22':'#c9b8a689';
    if(i)fill(a,0,j,256,1);else fill(a,j,0,1,256);
   }
  });
  const palettes=[
   ['#264653','#faf1d6','#b7cbc0','#db663b'],['#26222e','#f1dec1','#cd6241','#d9a733'],
   ['#ebd9ac','#283d39','#497676','#ad441f'],['#618488','#f5e5c6','#2e4645','#da9f5c'],
   ['#a13e25','#f6e6bf','#6f201c','#f5bb69'],['#dbad69','#352724','#8a663f','#f1e5cb']
  ];
  for(let i=0;i<12;i++)tile([192*(i%6),512+256*Math.floor(i/6),192,256],()=>{
   const [a,b,d,e]=palettes[i%6];
   fill(a,0,0,192,256);
   oval(e,45+(i*29)%107,116,28+i%3*8,28+i%3*8);
   for(let layer=0;layer<3;layer++)for(let x=0;x<192;x+=2){
    const y=142+layer*22+Math.sin(x*.026+i+layer)*17+Math.sin(x*.05+layer)*4+rand()*4;
    fill([d,a,d][layer],x,y,2,232-y);
   }
   if(i%3===1)for(let j=0;j<23;j++){
    const x=rand()*192,h=18+rand()*48;
    fill(d,x,184-h,17,h);
    for(let y=192-h;y<181;y+=6)if(rand()>.5)fill(b,x+2,y,4,3);
   }
   if(i%3===2)for(let j=0;j<7;j++){
    const x=rand()*192;
    for(let y=0;y<62;y++)fill(d,x-y*.21,106+y,y*.42,1);
   }
   for(let j=0;j<170;j++)fill('#fff6d752',rand()*192,186+rand()*40,rand()*14,1);
   text(b,titles[i],96,49,i%2?'bold 32px sans-serif':'italic bold 39px Georgia,serif',165);
   text(b,'COASTAL EDITIONS',96,245,'bold 11px sans-serif',156);
   fill('#00000035',5,0,4,256);fill('#fff8c929',10,0,2,256);
  });
  for(let i=0;i<16;i++)tile([1152+32*(i%8),512+256*Math.floor(i/8),32,256],()=>{
   const a=['#34483c','#7f4131','#dabc83','#534033','#1d3745','#82634a','#964625','#433332',
    '#765142','#c3a783','#6c733f','#486068','#55262c','#453a2b','#cca466','#37372b'][i];
   const b=[2,9,14].includes(i)?'#493820':'#edd5a3';
   fill(a,0,0,32,256);
   for(let t=0;t<5;t++){
    fill('#1a0c0437',t,0,1,256);fill('#ffedc521',26+t,0,1,256);
    fill('#31110135',0,t,32,1);fill('#25160729',0,255-t,32,1);
   }
   if(i%3===2)fill('#37180734',0,28,32,151);
   for(let j=0;j<740;j++)fill(j%2?'#ae956545':'#35241441',rand()*32,rand()*256,.8,rand()*3);
   for(const y of [12,16,211,241])fill(b,0,y,32,1.4);
   oval(b,16,226,5,7);
   c.translate(11,106);c.rotate(H);
   text(b,titles[i%12],0,0,i%2?'bold 17px Georgia,serif':'bold 15px sans-serif',158);
  });
  ['WATER','SYRUP','HOT','MAPLE'].forEach((name,i)=>tile([1280+64*i,341,64,164],()=>{
   const tint=['#2d6973','#97672e','#812416','#835423'][i];
   fill('#efe8ce',0,0,64,164);
   for(const y of [12,140])fill(tint,0,y,64,3);
   text(tint,'HOUSE',32,37,'bold 10px sans-serif',51);
   oval(tint,32,66,17,18);
   text('#fff9e5','C',32,73,'bold 22px Georgia,serif',27);
   text(tint,name,32,110,'bold 15px Georgia,serif',55);
  }));
  for(let i=0;i<10;i++)tile([1408+128*(i%5),512+256*Math.floor(i/5),128,256],()=>{
   const [a,b,d,e]=palettes[(i*5+2)%6];
   fill(a,0,0,128,256);fill(b,0,36,128,155);
   for(const y of [15,22,203,210])fill(b,0,y,128,2);
   text(a,'FERRIS',64,60,'bold 13px sans-serif',98);
   text(a,stock[i],64,102,'bold 32px Georgia,serif',112);
   if(i===6||i===8||i===9){
    oval(e,64,151,25,25);oval(a,80,126,14,6,-.6);
   }else for(let j=0;j<5;j++)for(const s of sides)oval(j%2?d:a,64+9*s,125+j*10,12,4,-s*.62);
   text(b,'COASTAL GOODS',64,235,'bold 11px sans-serif',102);
  });
 }
 function materials(){
  if(surface)return;
  const matte={vertexColors:true,roughness:.63},lit={vertexColors:true,roughness:.26};
  if(typeof document!=='undefined'&&document.createElement){
   const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024;
   const c=sheet.getContext?.('2d');
   if(c){
    paint(c);
    const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(sheet)??sheet);map.encoding=T.sRGBEncoding;map.anisotropy=4;
    const mask=document.createElement('canvas');mask.width=256;mask.height=128;
    const m=mask.getContext('2d');
    for(const [x,y,w,h,color] of [[0,0,256,128,'#00bf00'],[0,0,96,64,'#008100'],[96,0,64,32,'#006f00'],
     [160,0,32,32,'#0059ba'],[180,10,12,22,'#002bee'],[160,32,32,32,'#004103'],[192,32,32,32,'#007d00']]){
     m.fillStyle=color;m.fillRect(x,y,w,h);
    }
    const data=new T.CanvasTexture(globalThis.CityTextures?.fit?.(mask)??mask);
    Object.assign(matte,{map,bumpMap:map,bumpScale:.00027,roughness:1,metalness:1,roughnessMap:data,metalnessMap:data});
    Object.assign(lit,{map,emissiveMap:map});
   }
  }
  surface=new T.MeshStandardMaterial(matte);surface.name='Oak, print and tableware';
  glass=new T.MeshStandardMaterial({color:0x92afb9,transparent:true,opacity:.22,depthWrite:false,roughness:.11,metalness:.3,side:T.DoubleSide});
  glass.name='Curved safety glass';
  // In r128 alpha is otherwise constant. Keep the reflected environment
  // visible on curved glazing at oblique angles and fade it at normal incidence.
  glass.envMapIntensity=1.8;
  glass.onBeforeCompile=shader=>{
   const output='gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
   shader.fragmentShader=shader.fragmentShader.replace(output,`
    float grazing=pow(1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0),2.0);
    diffuseColor.a=clamp(diffuseColor.a+grazing*.64,0.0,.86);
    outgoingLight += (reflectedLight.indirectSpecular+reflectedLight.directSpecular)*(.44+grazing*.88);
    ${output}`);
  };
  on=new T.MeshStandardMaterial({...lit,emissive:0xffe5c3,emissiveIntensity:.75});
  off=new T.MeshStandardMaterial({color:0x151615,roughness:.26});
  for(const mat of [on,off]){mat.userData.roomPower=true;mat.name=mat===on?'Powered':'Disconnected';}
 }
 function powerMaterial(mat,powered){return mat.userData.roomPower?(powered?on:off):mat;}
 function setPower(root,powered){
  root.userData.powered=!!powered;
  root.traverse(m=>{if(m.isMesh)m.material=powerMaterial(m.material,powered);});
 }

 const box=(center,size,rotation)=>rotation?{center,size,rotation}:{center,size};
 const pose=(p,r=[])=>new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)).setPosition(...p);
 const vec=p=>new T.Vector3(...p);
 const zero=[0,0,0];
 // Index every rigid surface separately. This preserves the names for fracture
 // while allowing the city to batch all opaque parts into a single draw.
 class Part{
  constructor(root,name,mass,strength,...boxes){
   this.node=new T.Group();this.node.name=name;root.add(this.node);
   this.node.userData.physics={mass,strength,boxes};
   this.lod=root.userData.lod;this.frame=new T.Matrix4();this.clear();
  }
  clear(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
  add(g,p,tint,rect=glaze,r,vertical=false){
   const base=this.p.length/3,col=new T.Color(tint).convertSRGBToLinear();
   g.applyMatrix4(pose(p,r).premultiply(this.frame));
   const {position:P,normal:N,uv:U}=g.attributes;
   for(let i=0;i<P.count;i++){
    this.p.push(P.getX(i),P.getY(i),P.getZ(i));
    this.n.push(N.getX(i),N.getY(i),N.getZ(i));
    const a=vertical?U.getY(i):U.getX(i),b=vertical?U.getX(i):U.getY(i);
    this.u.push((rect[0]+T.MathUtils.clamp(a,0,1)*rect[2])/2048,1-(rect[1]+T.MathUtils.clamp(1-b,0,1)*rect[3])/1024);
    const shade=g.attributes.color?.getX(i)??1;
    this.c.push(col.r*shade,col.g*shade,col.b*shade);
   }
   for(const i of g.index.array)this.i.push(i+base);
  }
  slab(p,size,color,rect,radius=0,r,vertical=false){
   const s=radius&&!this.lod?3:1,g=new T.BoxBufferGeometry(...size,s,s,s);
   if(s===3){
    const {position:P,normal:N,uv:U}=g.attributes,q=vec(zero),d=vec(zero);
    const rad=Math.min(radius,...size.map(x=>x*.43));
    for(let i=0;i<P.count;i++){
     q.fromBufferAttribute(P,i);d.set(0,0,0);
     const a=Math.abs(N.getX(i))>.5?2:0,b=Math.abs(N.getY(i))>.5?2:1;
     const cut=(t,k)=>t<.01||t>.99?t:t<.5?rad/size[k]:1-rad/size[k];
     U.setXY(i,cut(U.getX(i),a),cut(U.getY(i),b));
     for(let k=0;k<3;k++){
      const sign=Math.sign(q.getComponent(k));
      if(Math.abs(q.getComponent(k))>.45*size[k])d.setComponent(k,sign);
      q.setComponent(k,sign*(size[k]*.5-rad));
     }
     d.normalize();q.addScaledVector(d,rad);
     P.setXYZ(i,q.x,q.y,q.z);N.setXYZ(i,d.x,d.y,d.z);
    }
   }
   this.add(g,p,color,rect,r,vertical);
  }
  // A routed top needs a corner radius much larger than its thickness.
  top(p,[w,h,d],radius,color,rect){
   const shape=new T.Shape(),x=w/2,z=d/2,r=radius;
   shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);
   shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);
   shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r);
   shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z);
   const g=new T.ExtrudeBufferGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:(radius<.025?[3,1,1]:[6,3,1])[this.lod]});
   const {position:P,uv:U}=g.attributes;
   for(let i=0;i<P.count;i++)U.setXY(i,.5+P.getX(i)/w,.5+P.getY(i)/d);
   g.setIndex(Array.from({length:P.count},(_,i)=>i));g.translate(0,0,-h/2);
   this.add(g,p,color,rect,[-H,0,0]);
  }
  panel(p,w,h,rect,r,color=white){this.add(new T.PlaneBufferGeometry(w,h),p,color,rect,r);}
  drum(p,a,b,h,color,rect,r,n=12,open=false){
   this.add(new T.CylinderBufferGeometry(a,b,h,n,1,open,-PI),p,color,rect,r);
  }
  ring(p,rad,tube,color,rect,n=24){this.add(new T.TorusBufferGeometry(rad,tube,5,n),p,color,rect,[H,0,0]);}
  wire(points,r,tint,rect=metal,n=10){
   this.add(new T.TubeBufferGeometry(new T.CatmullRomCurve3(points.map(vec)),n,r,this.lod?5:7),zero,tint,rect);
  }
  fruit(p,size,color,rect=glaze,n=8){
   const g=new T.SphereBufferGeometry(1,n,Math.max(4,n/2));g.scale(...size);this.add(g,p,color,rect);
  }
  // The open ends are capped by separate circular faces where exposed.
  turn(p,points,color,rect,n){
   const g=new T.LatheBufferGeometry(points.map(a=>new T.Vector2(...a)),n,-PI);
   const {normal:N}=g.attributes;
   // Compute normals on the profile, independent of the strip triangulation.
   for(let j=0;j<points.length;j++){
    const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
    const r=b[1]-a[1],y=a[0]-b[0],k=Math.hypot(r,y);
    for(let i=0;i<=n;i++){
     const t=2*PI*i/n-PI;
     N.setXYZ(i*points.length+j,r*Math.sin(t)/k,y/k,r*Math.cos(t)/k);
    }
   }
   this.add(g,p,color,rect);
  }
  finish(mat=surface){
   const g=new T.BufferGeometry();
   for(const [k,v,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])
    g.setAttribute(k,new T.Float32BufferAttribute(v,n));
   g.setIndex(this.i);
   const m=new T.Mesh(g,mat);m.name=this.node.name+' • '+mat.name;
   m.receiveShadow=true;m.castShadow=mat!==glass;
   this.node.add(m);this.clear();
  }
 }

 // Passage branch. Each row runs left to right. Keep the same placement for
 // all three viewing distances so that a missing volume stays missing.
 // U upright, G partial run, L leaning, F front cover, numbers returns.
 const rows=[
  ['LU3UG','U4GUU','UGFUL','FUFFG','LUUUG','GULUU'],
  ['UGLU4','2UUUL','LFUUU','UFGUF','UULUG','UGUUL'],
  ['3UGUL','LU2UG','UUGUF','GUFUL','UUFUL','LUGUU'],
  ['U3GUL','GULUU','FLUUG','LUFUF','UGUU2','GULUU']
 ];
 // Locations, journeys, coast, and work. Use the printed titles on the
 // existing sheet, including the same cover art as the bindings.
 const catalogue=[[2,6,7,9,10,3],[1,2,7,8,9,11],[0,3,5,6,9,10],[4,5,8,11,1,2]];
 function stockShelf(a,bay,i,y,trim){
  const rand=random(7081+bay*37+i*991),books=catalogue[bay];
  const pick=k=>books[(k+2*i+bay)%books.length];
  const bindings=[0x34483c,0x7f4131,0xdabc83,0x534033,0x1d3745,0x82634a,
   0x964625,0x433332,0x765142,0xc3a783,0x6c733f,0x486068];
  const high=!a.lod;
  function volume(u,w,h,d,z,id,lean=0,exposed=sides){
   // Pivot at the lower loaded edge. The rear and front corners share the
   // shelf plane. A tilted copy must meet a neighbour or the upright stop.
   a.frame=pose([u,y+.5*w*Math.abs(Math.sin(lean)),z],[0,0,-lean]);
   const pages=high?h-.001:h;
   a.slab([0,pages/2,-d/2],[w,pages,d],0xd8c5a2,stone);
   a.panel([0,h/2,.0003],w,h,spine(id));
   if(high){
    for(const side of exposed)a.panel([side*(w/2+.0001),h/2,-d/2],d,h-.001,cover(id),[0,side*H,0]);
    a.slab([0,h-.0005,-d/2],[w,.001,d],bindings[id]);
   }else if(a.lod===1&&exposed.includes(-1))a.panel([-w/2-.0001,h/2,-d/2],d,h,cover(id),[0,-H,0]);
   a.frame.identity();
  }
  for(let j=0;j<5;j++){
   const x=(j-2)*.232,kind=rows[bay][i][j],base=3*j+Math.floor(rand()*6);
   if(kind==='F'){
    // Rest the rear edge on the shelf. A stop at the front and an oak
    // upright at the back support the two loaded faces of the cover.
    const tilt=.25,depth=.032,h=.257,w=.194,z=.141,id=books[(j+i*2+bay)%books.length];
    a.frame=pose([x,y+depth*Math.sin(tilt),z],[-tilt,0,0]);
    a.slab([0,h/2,-depth/2],[w,h,depth],0xe3cdac,stone);
    a.panel([0,h/2,.0002],w,h,cover(id));
    a.panel([0,h/2,-depth-.0001],w,h,cover(id),[0,PI,0]);
    if(high)a.panel([-w/2-.0001,h/2,-depth/2],depth,h,spine(id),[0,-H,0]);
    a.frame.identity();
    a.slab([x,y+.009,z+.008],[.202,.018,.016],trim,wood,.002);
    const back=z-depth*Math.cos(tilt)-.154*Math.tan(tilt)-.0001/Math.cos(tilt);
    a.slab([x,y+.077,back-.016],[.077,.154,.032],trim,wood);
   }else if(kind==='L'){
    // One thick volume stops two or three leaning copies. Their projected
    // width includes the slope, with cloth art only on exposed sides.
    const count=(bay+i)%3?3:2,sign=(bay+2*i+j)%3===0?-1:1;
    const w=.044,h=.227+.012*rand(),lean=.14+.072*rand(),stop=.059;
    volume(x+sign*(stop+.027),.054,.269,.216,.132,pick(base),0,[sign]);
    for(let k=0;k<count;k++){
     const offset=stop-.5*w*Math.cos(lean)-h*Math.sin(lean)-k*w/Math.cos(lean);
     volume(x+sign*offset,w,h,.193,.126-.003*k,pick(base+1+k),sign*lean,k===count-1?[-sign]:[]);
    }
   }else if(kind==='G'||kind==='U'){
    const n=kind==='G'?2:4;
    const width=Array.from({length:n},()=>.043+.013*rand());
    const span=width.reduce((a,b)=>a+b,0)+.00025*(n-1);
    let edge=x+(kind==='G'?(i%2?-.108:.108-span):-span/2);
    for(let k=0;k<n;k++){
     const w=width[k],h=.199+.084*rand(),d=.175+.056*rand();
     volume(edge+w/2,w,h,d,.103+.048*rand(),pick(base+k));
     edge+=w+.00025;
    }
   }else{
    let top=y;
    for(let k=0;k<Number(kind);k++){
     const id=pick(base+k),h=.04+.015*rand(),w=.215-.009*k,d=.236-.014*k;
     const u=x+.009*(rand()-.5),z=.02+.018*(rand()-.5);
     a.slab([u,top+h/2,z],[w,h,d],0xe4d4af,stone);
     a.panel([u,top+h/2,z+d/2+.0002],h,w,spine(id),[0,0,H]);
     top+=h;
     if(k===Number(kind)-1)a.panel([u,top+.0002,z],w,d,cover(id),[-H,0,0]);
    }
   }
  }
 }

 function bookcase(root,l,v,bay){
  const stain=[0x605853,0x544f50,0x71685a][v],trim=[0x8a7d70,0x776e64,0x94836a][v];
  const frame=new Part(root,'Oak carcase and cornice',47,750,
   box([0,1.18,-.179],[1.29,2.05,.031]),box([0,2.283,0],[1.39,.214,.43]),
   box([0,.111,0],[1.304,.068,.39]),
   ...sides.flatMap(s=>[box([s*.621,1.16,0],[.048,2.032,.385]),
    ...sides.map(t=>box([s*.586,.039,t*.135],[.132,.078,.116]))]));
  for(const s of sides){
   frame.slab([s*.621,1.16,0],[.048,2.032,.385],stain,wood,.006,[],true);
   if(l<2)frame.slab([s*.621,1.16,.193],[.032,2.032,.012],trim,wood,.005,[],true);
   for(const t of sides)frame.slab([s*.586,.039,t*.135],[.132,.078,.116],stain,wood,.007);
  }
  frame.slab([0,.111,0],[1.304,.068,.39],stain,wood,.005);
  frame.slab([0,1.16,-.179],[1.194,2.032,.031],0x734e37,wood,0,[],true);
  frame.slab([0,2.248,0],[1.307,.144,.394],stain,wood,.008);
  frame.slab([0,2.336,0],[1.345,.032,.406],trim,wood,.008);
  frame.slab([0,2.371,0],[1.39,.038,.43],stain,wood,.009);
  if(l<2){
   for(const y of [2.192,2.298])frame.slab([0,y,.199],[1.32,.018,.014],trim,wood,.005);
   for(const y of [.187,1.18,2.132])frame.slab([0,y,-.201],[1.23,.076,.013],stain,wood,.004);
   for(const x of [-.39,-.195,0,.195,.39])frame.slab([x,1.16,-.195],[.003,2.032,.002],black);
  }
  frame.finish();
  const rand=random(621+v*97);
  for(let i=0;i<6;i++){
   const y=.175+i*.334,featured=i===3;
   const a=new Part(root,'Editions • shelf '+(i+1),17,84,
    box([0,y-.015,.012],[1.194,.03,.351]),box([0,y+.14,.033],[1.16,.28,.27]));
   a.slab([0,y-.015,.012],[1.194,.03,.351],trim,wood,.003);
   if(l<2)a.slab([0,y-.014,.189],[.104,.024,.005],brass,metal,.002);
   if(bay!==undefined){stockShelf(a,bay,i,y,trim);a.finish();continue;}
   for(let j=0;j<5;j++){
    const x=(j-2)*.232;
    if(featured&&(j===0||j===4||v===2&&j===2)){
     const id=(v*3+j*2)%12;
     a.frame=pose([x,y+.0098,.143],[-.29,0,0]);
     a.slab([0,.132,-.015],[.189,.264,.029],ivory,stone);
     a.slab([0,.132,-.032],[.197,.264,.005],0x393a38);
     a.panel([0,.132,.0001],.197,.264,cover(id));
     if(!l)a.slab([-.095,.132,-.015],[.007,.264,.034],0x67533c,wood,.002);
     a.frame.identity();
     a.slab([x,y+.011,.153],[.208,.022,.017],trim,wood,.004);
     if(!l)a.slab([x,y+.101,.03],[.057,.202,.046],stain,wood,.003);
     continue;
    }
    if(i===1&&j===1+v){
     for(let k=0;k<4;k++){
      const h=y+.03+k*.06;
      a.slab([x,h,.023],[.211,.060,.227],ivory,stone);
      a.panel([x,h,.137],.058,.207,spine(k+v),[0,0,H]);
      if(!l&&k===3)a.panel([x,h+.0303,.023],.211,.227,cover(k+v),[-H,0,0]);
     }
     continue;
    }
    const base=(i*3+j*5+v*7+i*j*3)%16;
    if(l===2){
     a.slab([x,y+.129,.024],[.228,.258,.23],ivory,stone);
     a.panel([x,y+.129,.14],.228,.258,[1154+128*(base%2),516+256*(base>>3),124,248]);
     continue;
    }
    if(i===2&&j===v+1){
     // Three volumes lean on the next row. Align their lower corners
     // exactly with the shelf after rotating about the spine.
     const angle=.24,w=.052,h=.25;
     for(let k=0;k<3;k++){
      const u=x-.083+k*.054;
      a.frame=pose([u,y+Math.sin(angle)*w/2,.136],[0,0,-angle]);
      a.slab([0,h/2,-.106],[w,h,.212],0xe6d7ab,stone);
      a.panel([0,h/2,.0004],w,h,spine((base+k)%16));
      if(!l)a.panel([-w/2-.0004,h/2,-.106],.212,h,cover((base+k)%12),[0,-H,0]);
     }
     a.frame.identity();
     continue;
    }
    const series=.213+rand()*.056;
    for(let k=0;k<4;k++){
     const id=(base+(j===v&&i%3===1?0:k*(i%2?7:3)))%16,w=.048+rand()*.009;
     const h=series+rand()*.031,d=.182+rand()*.05,z=.116+rand()*.044;
     const u=x+(k-1.5)*.0575;
     a.slab([u,y+h/2,z-d/2],[w,h,d],0xccb494,stone);
     a.panel([u,y+h/2,z+.0006],w,h,spine(id));
     if(!l){
      const edge=[0x333934,0x443035,0x8b5f3d,0x694b36][id%4];
      for(const s of sides)a.slab([u+s*(w*.5-.0015),y+h/2,z-d/2],[.003,h+.001,d+.0008],edge);
      a.slab([u,y+h/2,z+.0002],[w,.002,.001],brass,metal);
     }
    }
   }
   a.finish();
  }
 }

 function bottle(a,x,y,z,h,r,id){
  const l=a.lod,n=[10,6,5][l],long=id===5||id>=9;
  const tint=[0xa67834,0x446337,0x945238,0xa23e22,0x694327,0x445932,0xbb7831,0xb79368,0x692838,0xcd8d34,0x4b7165,0x956330,0x972f1d,0x965310][id];
  const b=h*(long?.57:.81);
  if(l===2){
   a.drum([x,y+b*.5,z],r,r,b,tint,glaze,[],n,true);
   a.drum([x,y+(b+h)*.5,z],long?r*.36:r*.92,r,h-b,long?tint:brass,glaze,[],n,true);
   return;
  }
  a.drum([x,y+b*.5,z],r,r,b,tint,glaze,[],n,true);
  const g=new T.CylinderBufferGeometry(r+.0009,r+.0009,b*.74,n===10?4:2,1,true,n===10?-.4*PI:-PI/3,n===10?.8*PI:2*PI/3);
  a.add(g,[x,y+b*.48,z],white,label(id));
  if(long){
   if(l===1){
    a.turn([x,y,z],[[r,b],[r*.40,h*.746],[r*.40,h*.94]],tint,glaze,n);
    a.drum([x,y+h*.97,z],r*.47,r*.47,h*.06,brass,metal,[],n);
   }
   else{
    a.turn([x,y,z],[[r,b],[r*.98,h*.625],[r*.78,h*.68],[r*.43,h*.73],[r*.38,h*.94]],tint,glaze,n);
    a.drum([x,y+h*.97,z],r*.47,r*.47,h*.06,brass,metal,[],n);
   }
  }else{
   a.drum([x,y+h*.855,z],r*.88,r,h*.09,tint,glaze,[],n,true);
   a.drum([x,y+h*.95,z],r*.951,r*.951,h*.1,id===6?ivory:brass,metal,[],n);
  }
 }
 function pantry(root,l,v){
  const paint=[0x747e67,0x4f6767,0x776958][v];
  const rack=new Part(root,'Pressed enamel uprights',49,580,
   box([0,1.11,-.202],[1.95,2.01,.025]),box([0,2.132,0],[2.02,.036,.46]),
   ...sides.flatMap(s=>[box([s*.969,1.098,0],[.082,2.104,.46]),
    ...sides.map(t=>box([s*.969,.023,t*.181],[.056,.046,.056]))]));
  for(const s of sides){
   rack.slab([s*.969,1.098,0],[.082,2.104,.46],paint,metal,.006);
   for(const t of sides){
    const x=s*.969,z=t*.181;
    rack.drum([x,.011,z],.027,.031,.022,black,metal,[],l?6:10);
    rack.drum([x,.034,z],.014,.014,.024,steel,metal,[],l?6:10);
    if(!l)for(let i=0;i<16;i++)rack.drum([x,.105+i*.131,t*.231],.007,.008,.004,brass,metal,[H,0,0],6);
   }
  }
  rack.slab([0,1.11,-.202],[1.856,2.01,.025],paint,metal);
  rack.slab([0,2.132,0],[1.856,.036,.434],white,wood,.004);
  if(l<2)for(let j=0;j<4;j++)rack.slab([0,.3+j*.545,-.218],[1.93,.027,.011],paint,metal,.004);
  rack.finish();
  const rand=random(8931+v);
  const names=['Fruit and preserves','Canned goods','Dry groceries','Tea and coffee','Pantry jars','Oil and juice'];
  const heights=[.175,.56,.83,1.22,1.47,1.74,2.15];
  for(let i=0;i<6;i++){
   const y=heights[i],h=heights[i+1]-y-.085;
   const a=new Part(root,names[i],22,104,box([0,y-.016,.01],[1.856,.032,.399]),box([0,y+h*.5,.003],[1.83,h,.369]));
   a.slab([0,y-.016,.01],[1.856,.032,.399],white,wood,.003);
   if(l<2)for(let j=-4;j<=4;j++){
    a.slab([j*.203,y-.015,.211],[.079,.02,.003],ivory);
    if(!l)a.panel([j*.203,y-.015,.213],.059,.022,price((i*3+v+j+4)%8));
   }
   if(i===0){
    for(let j=0;j<2;j++){
     const x=-.62+j*.612;
     a.slab([x,y+.012,.003],[.59,.024,.354],white,wood,.003);
     for(const s of sides){
      a.slab([x+s*.285,y+.105,.003],[.02,.162,.351],white,wood,.003);
      for(const k of [0,1])a.slab([x,y+.061+k*.086,.003+s*.18],[.59,.074,.014],white,wood,.003);
     }
     const tint=[0xee9028,0xb74422,0x97b344][(v+j)%3];
     if(l===2)a.slab([x,y+.123,.003],[.54,.198,.31],tint);
     else {
      if(l)a.slab([x,y+.073,.003],[.54,.098,.31],tint);
      for(let k=0;k<5;k++)for(let b=0;b<3;b++){
       const u=x+(k-2)*.108,z=.003+(b-1)*.106;
       if(!l)a.fruit([u,y+.075,z],[.052,.052,.052],tint);
       a.fruit([u,y+.173,z],[.052,.053,.052],k%2?tint:([0xffab35,0xd65a29,0xb4bf51][(v+j)%3]),glaze,l?5:8);
       if(!l)a.drum([u,y+.228,z],.003,.004,.013,0x554d25,wood,[],5);
      }
     }
    }
    for(let j=0;j<4;j++)bottle(a,.392+j*.145,y,.073,.255,.066,7);
   }else if(i===2||i===3){
    for(let j=0;j<12;j++){
     const u=(j-5.5)*.149,id=(v+Math.floor(j/3)+i)%5,d=.178+rand()*.06,b=h*(.8+(id%3)*.086);
     const z=.136+rand()*.026-(j===3+i+v?.074:0);
     a.slab([u,y+b/2,z-d/2],[.142,b,d],[0xe8cd94,0xd9c7ac,0xf7e4c7,0x89997c,0x705944][id],stone);
     a.panel([u,y+b*.50,z+.001],.14,b*.963,i===3?[label(id)[0],label(id)[1]+34,122,158]:label(id));
     if(!l)a.slab([u,y+b-.004,z-d/2],[.143,.009,d+.006],ivory,stone);
    }
   }else{
    const count=i===5?18:16;
    for(let j=0;j<count;j++){
     const id=i===5?((Math.floor(j/6)+v)%2?5:9):[8,6,7,1][(v+i+Math.floor(j/4))%4];
     const x=(j-(count-1)*.5)*1.80/count;
     const b=h*(.88+(id%4)*.038),z=.084+.042*rand()-(j===2*v+i?.061:0);
     if(i===1&&j<8&&l<2){
      const n=l?6:10;
      a.drum([x,y+.077,z],.049,.049,.154,steel,metal,[],n);
      a.add(new T.CylinderBufferGeometry(.05,.05,.139,n,1,true,-PI),[x,y+.077,z],white,label((j<4)!==(v===1)?6:8));
      if(!l)for(const k of [.004,.150])a.drum([x,y+k,z],.051,.051,.008,steel,metal,[],n,true);
     }else bottle(a,x,y,z,b,.809/count,id);
     if(!l&&i===5&&j%3!==1)bottle(a,x,y,-.085,b,.809/count,id);
    }
   }
   a.finish();
  }
 }

 // Sweep a tapered, folded pastry in one continuous skin at all levels.
 // The bottom arc flattens on the tray. Each turn reveals a paler cut edge.
 function pastry(a,x,y,z,s=1){
  const l=a.lod,n=[10,6,5][l],folds=[18,8,3][l];
  const g=new T.CylinderBufferGeometry(1,1,2,n,folds);
  const P=g.attributes.position,shade=new Float32Array(P.count);
  const seed=Math.sin(x*25+z*19);
  for(let i=0;i<P.count;i++){
   const t=P.getY(i),k=Math.round((1-t)*.5*folds);
   const layer=l===2?1:l===1?(k%2?.78:1):[1,.80,.96][k%3];
   const r=(.044-.033*t*t)*layer*s;
   const up=-P.getX(i);
   P.setXYZ(i,t*.094*s,r*(.93+Math.max(-.93,up)),P.getZ(i)*r*1.1+(.036*t*t+.011*seed*t)*s);
   shade[i]=(.87-.30*Math.max(0,up)+seed*.045)*(layer<.9?.66:1);
  }
  g.computeVertexNormals();
  const N=g.attributes.normal,q=vec(zero),b=vec(zero);
  for(let k=0;k<=folds;k++){
   const i=k*(n+1);
   q.fromBufferAttribute(N,i).add(b.fromBufferAttribute(N,i+n)).normalize();
   for(const j of [i,i+n])N.setXYZ(j,q.x,q.y,q.z);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(shade,1));
  a.add(g,[x,y,z],seed>0?0xf39840:0xe38835,crumb);
 }
 function cup(a,x,y,z,mug=false){
  const l=a.lod,n=[22,12,7][l],r=.049,b=mug?.037:.028,h=mug?.102:.075,tint=mug?0xeed9af:ivory;
  if(!l){
   a.turn([x,y,z],[[b,0],[b,.009],[mug?.046:.035,.018],[.047,h*.58],[r,h-.003],[r-.001,h],[r-.004,h],[r-.005,h-.014]],tint,glaze,n);
   a.wire([[x+r-.006,y+h-.014,z],[x+r+.020,y+h-.019,z],[x+r+.021,y+.030,z],[x+r-.011,y+.019,z]],.005,tint,glaze);
  }else{
   a.drum([x,y+h/2,z],r,b,h,tint,glaze,[],n,true);
   if(l===1)a.add(new T.TorusBufferGeometry(.023,.005,4,8),[x+.049,y+h/2,z],tint);
  }
  if(l<2)a.drum([x,y+h-.002,z],r+.0006,r+.0006,.003,mug?0x94633c:0x295166,glaze,[],n,true);
  a.add(new T.CircleBufferGeometry(r-.003,n),[x,y+h-.009,z],mug?0x502816:white,mug?glaze:foam,[-H,0,0]);
 }
 function plate(a,x,y,z,r){
  const l=a.lod,n=[28,12,8][l];
  a.drum([x,y+.006,z],r*.69,r*.64,.012,ivory,glaze,[],n);
  if(!l){
   a.turn([x,y,z],[[r*.61,.002],[r*.87,.009],[r,.021],[r,.025],[r*.975,.026],[r*.72,.013],[r*.68,.012]],ivory,glaze,n);
   a.ring([x,y+.025,z],r*.97,.002,0x37485b,glaze,n);
  }else a.turn([x,y,z],[[r*.62,.002],[r,.023],[r*.62,.012]],ivory,glaze,n);
 }
 function breakfast(a,y,v){
  const l=a.lod;
  for(const s of sides){
   const z=s*.04;
   if(!l){
    // One irregular fried edge around each white, with a distinct yolk.
    const edge=new T.SphereBufferGeometry(1,18,8),P=edge.attributes.position;
    for(let i=0;i<P.count;i++){
     const u=P.getX(i),w=P.getZ(i);
     const r=1+.085*Math.sin(12*u+8*w+s+v)+.045*Math.cos(w*15-u*3);
     P.setXYZ(i,u*.047*r,.009*P.getY(i),w*.041*r);
    }
    edge.computeVertexNormals();
    // SphereBufferGeometry duplicates the two pole vertices at the UV seam.
    for(let i=0;i<P.count;i++)if(Math.abs(P.getY(i))>.00899)
     edge.attributes.normal.setXYZ(i,0,Math.sign(P.getY(i)),0);
    a.add(edge,[-.007,y+.009,z],0xfff9db,crumb);
   }else a.fruit([-.007,y+.008,z],[.047,.009,.042],0xfef6db,crumb,8);
   a.fruit([-.007+.008*s,y+.023,z+.004],[.024,.015,.023],s===1?0xfdb113:0xf19b09,glaze,l?8:12);
  }
  a.top([.073,y+.014,0],[.065,.028,.137],.018,0x954a23,crumb);
  a.top([.073,y+.029,0],[.054,.005,.125],.016,0xf3b962,crumb);
  if(l<2)for(let j=-2;j<=2;j++){
   a.slab([.073,y+.032,j*.021],[.052,.001,.005],0x9c5123,crumb,0,[0,.26,0]);
   if(!l)for(const d of sides)a.slab([.073,y+.0322,j*.021+d*.003],[.051,.001,.001],0xb27745,crumb,0,[0,.26,0]);
  }
  for(let j=0;j<2;j++){
   const x=-.069-j*.024;
   if(v===1&&j===0)for(let k=-2;k<=2;k++)a.fruit([x,y+.013,k*.028],[.014,.013,.016],0xca8d39,crumb,6);
   else if(l===2)a.slab([x,y+.008,0],[.020,.016,.138],0xa14326,crumb);
   else{
    const g=new T.BoxBufferGeometry(.019,.012,.142,1,1,l?5:12),P=g.attributes.position;
    const fat=[];
    for(let i=0;i<P.count;i++){
     const z=P.getZ(i),r=Math.sin(z*163+v+j);
     P.setXYZ(i,P.getX(i)+.003*r,P.getY(i)+.004*r,z);
    }
    g.computeVertexNormals();
    a.add(g,[x,y+.009,0],j?0x89371e:0xa7441a,crumb);
    for(let k=-6;k<=6;k++){
     const z=k*.0118,r=Math.sin(z*163+v+j);
     fat.push([x+.004*r,y+.016+.004*r,z]);
    }
    a.wire(fat,.0024,0xf6b87f,crumb,l?6:15);
   }
  }
 }
 function placeSetting(root,x,y,z,yaw,v,diner){
  const l=root.userData.lod,r=diner?.143:.127;
  const frame=pose([x,y,z],[0,yaw,0]);
  const shape=(u,b,w,size)=>box(vec([u,b,w]).applyMatrix4(frame).toArray(),size,[0,yaw,0]);
  const a=new Part(root,diner?'Breakfast • '+(yaw?'north':'south'):'Coffee and croissant',2,12,
   shape(0,.045,0,[r*1.85,.09,r*1.85]),shape(-.202,.014,0,[.086,.028,.222]),
   shape(.115,.058,-.222,[.13,.116,.125]),shape(-.074,.075,-.222,[.092,.15,.092]));
  a.frame=frame;
  plate(a,0,0,0,r);
  if(diner){
   a.frame=frame.clone().multiply(pose(zero,[0,(v-1)*.128+.085,0]));
   breakfast(a,.012,v);a.frame=frame;
  }else pastry(a,0,.012,-.008);
  if(!diner)plate(a,.115,0,-.222,.092);
  cup(a,.115,diner?0:.012,-.222,diner);
  const n=[16,10,6][l],juice=v===1?0xd34521:0xffb21a;
  a.drum([-.074,.056,-.222],.042,.036,.106,juice,glaze,[],n);
  if(l<2)a.drum([-.074,.109,-.222],.043,.042,.003,v===1?0x9c3920:0xffc553,glaze,[],n);
  a.slab([-.202,.003,0],[.086,.006,.222],ivory,linen,.003);
  if(l<2){
   for(const u of diner?[-.218,-.183]:[-.202]){
    a.slab([u,.011,.020],[.012,.006,.147],steel,metal,.003);
    if(!diner)a.fruit([u,.014,-.063],[.019,.005,.031],steel,metal,12);
    else if(u===-.183)a.slab([u+.004,.012,-.064],[.021,.005,.065],steel,metal,.002);
    else{
     a.slab([u,.011,-.050],[.027,.005,.018],steel,metal,.002);
     for(let j=0;j<4;j++)a.slab([u+(j-1.5)*.007,.011,-.076],[.003,.004,.038],steel,metal);
    }
   }
  }
  if(l<2){
   a.drum([-.074,.003,-.222],.038,.038,.006,0xbac5c5,glaze,[],n);
   a.ring([-.074,.149,-.222],.045,.0014,0xb4c2c5,chrome,l?10:18);
  }
  a.finish();
  if(l<2){
   a.drum([-.074,.075,-.222],.046,.038,.15,white,glaze,[],n,true);
   a.finish(glass);
  }
 }
 function table(root,l,v){
  const diner=root.userData.id==='diner-table',y=diner?.755:.77;
  const n=[28,16,8][l];
  if(diner){
   const legs=new Part(root,'Twin bolted pedestals',18,380,...sides.flatMap(s=>[
    box([s*.278,.009,0],[.203,.018,.342]),box([s*.278,.36,0],[.081,.684,.081])]));
   for(const s of sides){
    const x=s*.278;
    legs.top([x,.009,0],[.203,.018,.342],.028,steel,metal);
    legs.drum([x,.359,0],.043,.043,.682,0xe5e6e2,chrome,[],n);
    if(l<2){
     for(const y of [.028,.690])legs.drum([x,y,0],.052,.052,.020,0xa3a3a0,chrome,[],n);
     if(!l)legs.ring([x,.034,0],.05,.004,0xf2efe1,chrome,n);
    }
    if(!l)for(const u of sides)for(const t of sides)
     legs.drum([x+u*.078,.022,t*.145],.007,.009,.008,steel,metal,[],6);
   }
   legs.finish();
   const top=new Part(root,'Fluted chrome edge',18,210,box([0,.7275,0],[1.125,.055,.768]));
   top.top([0,.723,0],[1.12,.046,.764],.093,0x665f5c,metal);
   if(l<2)for(let i=0;i<4;i++)top.top([0,.706+i*.011,0],[1.125,.007,.768],.095,0xf7f1e7,chrome);
   top.top([0,.7505,0],[1.125,.009,.768],.095,[white,0xe1eae7,0xffebdc][v],stone);
   top.finish();
   const mode=root.userData.service;
   if(mode==='used'){
    const a=new Part(root,'Used plate',.65,6,box([-.29,y+.014,.091],[.27,.028,.27]));
    plate(a,-.29,y,.091,.143);
    if(l<2)for(let j=0;j<8;j++)a.drum([-.29+.052*Math.cos(j),y+.014,.091+.047*Math.sin(2*j)],
     .002+j*.0006,.004,.004,0xa7682b,glaze,[],6);
    a.finish();
   }else if(mode!=='wiped'){
    placeSetting(root,-.289,y,.123,0,v,true);
    if(mode!=='single')placeSetting(root,.289,y,-.123,PI,(v+1)%3,true);
   }
  }else{
   const legs=new Part(root,'Cast iron claw base',13,287,box([0,.41,0],[.081,.60,.081]),box([0,.707,0],[.15,.04,.15]),
    ...sides.flatMap(s=>sides.flatMap(t=>[
     box([s*.193,.018,t*.193],[.054,.036,.054]),box([s*.097,.086,t*.097],[.046,.061,.257],[0,s*t*PI/4,0])])));
   const paint=[0x373638,0x364641,0x5d4b41][v];
   legs.turn(zero,l===2?[[.067,.101],[.03,.207],[.025,.645],[.09,.727]]:
    [[.069,.101],[.067,.132],[.039,.168],[.03,.208],[.047,.244],[.032,.279],[.025,.349],[.021,.635],[.04,.662],[.042,.685],[.088,.727]],paint,metal,n);
   if(!l)for(const h of [.134,.17,.207,.282,.369,.385,.593,.663])
    legs.ring([0,h,0],h===.134?.059:h===.663?.041:h>.31?.026:.034,.006,paint,metal);
   for(const s of sides)for(const t of sides){
    legs.wire([[0,.119,0],[s*.082,.121,t*.082],[s*.151,.055,t*.151],[s*.193,.04,t*.193]],.022,paint,metal,l?4:12);
    legs.fruit([s*.193,.04,t*.193],[.025,.026,.025],paint,metal,l?6:10);
    legs.drum([s*.193,.012,t*.193],.025,.027,.024,paint,metal,[],l?6:12);
   }
   legs.finish();
   const top=new Part(root,'Brass skirt and marble',10,191,
    ...[0,H,PI/4,-PI/4].map(r=>box([0,.7485,0],[.714,.043,.284],[0,r,0])));
   top.drum([0,.743,0],.38,.38,.032,brass,metal,[],n*2);
   top.drum([0,.7645,0],.377,.38,.011,white,marble,[],n*2);
   if(!l)top.ring([0,.765,0],.379,.002,brass,metal,48);
   top.finish();
   placeSetting(root,-.038,y,-.09,PI,v,false);
  }
  const x=diner?0:.237,z=diner?0:.157;
  const sauces=new Part(root,diner?'Condiments and napkins':'Corked water bottle',diner?2:1,9,
   box([x,y+.12,z],diner?[.229,.24,.147]:[.078,.24,.078]));
  if(diner){
   sauces.slab([.062,y+.081,0],[.112,.162,.144],steel,metal,.015);
   for(const s of sides)sauces.slab([.062,y+.079,s*.072],[.089,.109,.011],ivory,stone,.005);
   for(const s of sides){
    bottle(sauces,-.048,y,s*.041,.245,.034,s>0?12:13);
    if(l<2){
     sauces.drum([-.111,y+.039,s*.035],.021,.025,.078,s===1?ivory:0x58402e,glaze,[],10);
     sauces.drum([-.111,y+.085,s*.035],.017,.023,.014,steel,metal,[],10);
    }
   }
  }else bottle(sauces,x,y,z,.240,.038,10);
  sauces.finish();
 }

 // Both counters are serviced from the back. The toe space and feet leave
 // real clearance under the cabinet instead of an invisible floor-length box.
 function cabinet(root,l,v,bar){
  const x=bar?1.139:.986,z=bar?.278:.365,h=bar?.966:.578,w=bar?2.44:2.099,d=bar?.681:.832;
  const a=new Part(root,bar?'Tambour counter and rail':'Refrigerated base',bar?119:110,799,
   box([0,(h+.067)/2,0],[w,h-.067,d]),
   ...sides.flatMap(s=>sides.map(t=>box([s*x,.0335,t*z],[.065,.067,.065]))));
  const tint=[0x896a56,0x74564b,0x775f52][v];
  for(const s of sides)for(const t of sides){
   a.drum([s*x,.012,t*z],.032,.034,.024,black,metal,[],l?6:12);
   a.drum([s*x,.0455,t*z],.019,.019,.043,steel,metal,[],l?6:12);
  }
  if(bar){
   a.top([0,(h+.067)/2,0],[w,h-.067,d],.074,0x664938,wood);
   if(l<2){
    for(let j=-24;j<=24;j++)
     a.slab([j*.0469,.52,.345],[.042,.889,.018],j%3?tint:0x87644d,wood,.003,[],true);
    for(const s of sides)for(let j=-5;j<=5;j++)
     a.slab([s*1.222,.52,j*.047],[.018,.889,.042],j%3?tint:0x87644d,wood,.003,[],true);
   }
   a.drum([0,.175,.384],.019,.019,2.22,brass,metal,[0,0,H],l?6:16);
   for(const u of [-1.08,0,1.08]){
    a.drum([u,.175,.357],.015,.015,.054,brass,metal,[H,0,0],l?6:12);
    a.drum([u,.088,.384],.014,.014,.174,brass,metal,[],l?6:12);
    a.drum([u,.009,.384],.021,.021,.018,brass,metal,[],l?6:12);
    a.node.userData.physics.boxes.push(box([u,.088,.384],[.028,.176,.028]));
   }
   a.node.userData.physics.boxes.push(box([0,.175,.384],[2.22,.038,.038]));
  }else{
   a.slab([0,(h+.067)/2,0],[w,h-.067,d],tint,wood,.008);
   a.slab([0,.589,0],[2.1,.022,.85],brass,metal,.005);
   a.node.userData.physics.boxes.push(box([0,.589,0],[2.1,.022,.85]));
   if(l<2)for(const s of sides){
    a.slab([s*1.034,.323,.416],[.025,.51,.012],brass,metal,.004);
    for(let i=0;i<6;i++)a.slab([s*.495,.161+i*.042,.417],[.908,.023,.004],black);
   }
  }
  if(l<2){
   const vent=bar?-.726:.637;
   a.slab([vent,.271,-d/2-.01],[.475,.218,.005],0x372f2a,metal);
   for(let k=0;k<8;k++)a.slab([vent,.179+k*.026,-d/2-.013],[.477,.011,.006],bar?steel:tint,bar?metal:wood);
  }
  for(let j=-1;j<=1;j++){
   const u=j*(bar?.726:.637);
   a.slab([u,h/2+.029,-d/2-.003],[bar?.708:.619,h-.146,.009],bar?steel:tint,bar?metal:[8,12+(1+j)*158,746,151],.004,[],true);
   if(l<2){
    a.slab([u+.234,h-.142,-d/2-.011],[.055,.08,.006],black,metal);
    a.slab([u+.234,h-.142,-d/2-.014],[.046,.067,.005],steel,metal);
   }
  }
  a.finish();
 }
 function bakery(root,l,v){
  cabinet(root,l,v,false);
  const count=[12,6,3][l],profile=[];
  for(let j=0;j<=count;j++){
   const a=H*j/count;
   profile.push([.60+.769*Math.sin(a),.052+.354*Math.cos(a)]);
  }
  const wrap=new Part(root,'Bent glazing and brass rails',54,126,
   box([0,1.368,-.177],[2.09,.042,.478]),box([0,.98,-.399],[2.038,.758,.02]),
   ...sides.map(s=>box([s*1.025,.981,-.04],[.042,.762,.741])));
  // Fix the collision curve independently of the tessellation level.
  for(let i=0;i<4;i++){
   const t=i*H/4,b=(i+1)*H/4;
   const h=.769*(Math.sin(b)-Math.sin(t)),d=.354*(Math.cos(t)-Math.cos(b));
   wrap.node.userData.physics.boxes.push(box([0,.60+.769*Math.sin(t)+h/2,.052+.354*Math.cos(t)-d/2],
    [2.073,Math.hypot(h,d),.021],[-Math.atan2(d,h),0,0]));
  }
  for(const s of sides){
   const x=s*1.022;
   wrap.wire([[x,.60,-.392],[x,1.344,-.392],[x,1.369,-.389]],.019,black,metal,4);
   wrap.wire(profile.map(([y,z])=>[x,y,z]),.020,brass,metal,count+3);
   if(l<2)wrap.wire(profile.map(([y,z])=>[s*.999,y,z]),.005,0xd1e3de,chrome,count);
   wrap.slab([x,1.369,-.169],[.04,.041,.448],brass,metal,.007);
   wrap.slab([x,.614,0],[.04,.028,.803],black,metal,.004);
   wrap.slab([s*.024,.982,-.395],[.022,.761,.02],steel,metal,.004);
   if(l<2)wrap.slab([s*.077,.986,-.412],[.026,.174,.021],steel,metal,.006);
  }
  for(const z of [-.389,.052])wrap.slab([0,1.369,z],[2.036,.041,.036],steel,metal,.004);
  wrap.slab([0,.625,-.389],[2.036,.05,.036],steel,metal,.004);
  wrap.slab([0,.61,.4],[2.036,.02,.023],brass,metal,.004);
  if(l<2){
   wrap.slab([0,.624,.406],[2.01,.006,.007],0xa2cac8,chrome);
   wrap.slab([0,1.366,.081],[2.01,.006,.007],0xcfeaea,chrome);
  }
  wrap.finish();
  wrap.panel([0,1.367,-.169],2.05,.441,glaze,[-H,0,0]);
  wrap.panel([0,.982,-.395],2.05,.745,glaze);
  // Evaluate normals on the elliptic arc so the grazing reflection rolls
  // continuously around the bend even when the mesh is simplified.
  const bent=new T.PlaneBufferGeometry(2.05,1,1,count);
  const {position:P,normal:N}=bent.attributes;
  for(let i=0;i<P.count;i++){
   const j=count-(i>>1),angle=H*j/count;
   const a=.354*Math.sin(angle),b=.769*Math.cos(angle),r=Math.hypot(a,b);
   P.setXYZ(i,P.getX(i),...profile[j]);N.setXYZ(i,0,a/r,b/r);
  }
  wrap.add(bent,zero,white);
  const shape=new T.Shape();shape.moveTo(-.392,.602);for(const [y,z] of profile)shape.lineTo(z,y);
  shape.lineTo(-.392,1.365);shape.closePath();
  for(const s of sides)wrap.add(new T.ShapeBufferGeometry(shape),[s*1.022,0,0],white,glaze,[0,-H,0]);
  wrap.finish(glass);
  for(const z of [-.37,.055])wrap.slab([0,1.343,z],[1.95,.019,.027],0xffc172);
  wrap.finish(on);
  for(let i=0;i<3;i++){
   const y=.63+.242*i,z=-.008-i*.05,d=.69-i*.114;
   const a=new Part(root,['Berry tarts','Layer cakes','Butter pastries'][i],14,48,
    box([0,y-.015,z],[2.018,.03,d]),box([0,y+.056,z],[1.87,.112,d*.9]),
    ...(i>0?sides.map(s=>box([s*.995,y-.025,-.179],[.034,.041,.432])):[]));
   a.slab([0,y-.015,z],[2.018,.03,d],steel,metal,.003);
   // Side brackets return into the posts at the back of the display.
   if(i>0)for(const s of sides){
    a.slab([s*.995,y-.025,-.179],[.034,.041,.432],steel,metal,.004);
    if(l<2)a.slab([s*.995,y-.048,-.314],[.026,.048,.153],steel,metal,.003);
   }
   if(l<2){
    a.slab([0,y-.014,z+d/2],[2,.022,.009],brass,metal,.002);
    if(i>0){
     a.slab([0,y-.03,z+d/2-.022],[1.968,.003,.027],black,metal);
    }
   }
   for(const s of sides){
    a.slab([s*.486,y+.006,z],[.941,.012,d-.054],ivory,stone,.004);
    if(l<2){
     a.slab([s*.486,y+.027,z+d*.46],[.12,.054,.006],ivory,stone,0,[-.25,0,0]);
     a.panel([s*.486,y+.028,z+d*.46+.0035],.089,.043,price((v+i*2+(s===1?1:0))%8),[-.25,0,0]);
    }
    for(let j=0;j<4;j++)for(const row of sides){
     const x=s*.486+(j-1.5)*.226,b=z+row*d*.196,k=(v+(s===1?1:0))%3;
     if(i===2)pastry(a,x,y+.012,b,.93+.062*Math.sin(9*j+row*3+s));
     else if(i===1){
      const cake=[0x542817,0xc99655,0x8c4929][k],h=.088+.010*Math.sin(2*j+row);
      a.frame=pose([x,y+.012,b],[0,.15*Math.sin(j+s+row),0]);
      if(l===2)a.slab([0,h/2,0],[.154,h,.149],cake,crumb);
      else{
       const w=.148+.008*Math.cos(j*4+row);
       a.top([0,h/2,0],[w,h,.143],.021,cake,crumb);
       for(const r of [.42,1])a.top([0,h*r,0],[w+.003,.009,.146],.022,r===1&&k===0?0x3f2319:0xffdfb6,crumb);
       if(!l){
        a.fruit([.016,h+.014,.013],[.023,.014,.021],k===0?0xa82a26:0x46271a,glaze,8);
        for(const u of [-.028,.018])a.slab([u,h+.006,0],[.005,.004,.112],k===1?0x844121:0xd59560,crumb,0,[0,.339,0]);
       }
      }
      a.frame.identity();
     }else{
      const n=[12,8,5][l];
      a.drum([x,y+.032,b],.089,.077,.04,0xbb6a2a,crumb,[],n);
      a.drum([x,y+.061,b],.078,.08,.018,ivory,glaze,[],n);
      const tint=[0xa21e27,0x322339,0xc0621f][k];
      if(l)a.drum([x,y+.082,b],.053,.068,.024,tint,glaze,[],n);
      else for(let t=0;t<7;t++){
       const theta=t*PI/3+.32*j+.95*row,r=t?.045:0;
       a.fruit([x+r*Math.cos(theta),y+.087+.003*Math.cos(theta),b+r*Math.sin(theta)],[.021,.022,.021],t===0&&k===1?0x893a48:tint,glaze,6);
      }
     }
    }
   }
   a.finish();
   if(i>0&&l<2){
    a.slab([0,y-.037,z+d/2-.022],[1.96,.013,.023],0xffc578);
    a.finish(on);
   }
  }
 }

 function coffeeBar(root,l,v){
  cabinet(root,l,v,true);
  const top=new Part(root,'Rounded stone worktop',39,350,box([0,.993,0],[2.5,.054,.81]));
  top.top([0,.993,0],[2.5,.054,.81],.112,[0x484746,0x5e5850,0x45494a][v],stone);
  top.finish();
  const enamel=[0x30473d,0x704335,0x485966][v],n=[16,9,6][l];
  const machine=new Part(root,'Twin espresso groups',54,131,
   box([-.272,1.085,-.009],[.91,.13,.509]),box([-.272,1.288,-.157],[.91,.278,.214]),
   box([-.272,1.385,0],[.91,.116,.51]),
   ...sides.map(s=>box([-.272+s*.18,1.286,.165],[.124,.086,.246])),
   ...sides.map(s=>box([-.272+s*.378,1.258,.148],[.029,.153,.04])),box([-.272,1.476,0],[.72,.066,.31]));
  machine.frame=pose([-.272,1.02,0]);
  for(const x of sides)for(const z of sides)machine.drum([x*.389,.025,z*.201],.027,.024,.05,steel,metal,[],n);
  machine.slab([0,.084,0],[.91,.068,.51],enamel,metal,.017);
  machine.slab([0,.126,.102],[.864,.016,.27],steel,metal,.006);
  machine.slab([0,.214,-.149],[.91,.193,.212],enamel,metal,.016);
  machine.slab([0,.366,0],[.91,.116,.51],enamel,metal,.021);
  if(l<2){
   for(let j=-3;j<=3;j++)machine.slab([0,.221+j*.021,-.256],[.702,.012,.004],black,metal);
   for(let j=-11;j<=11;j++)machine.slab([j*.035,.135,.101],[.012,.003,.23],black,metal);
   for(const z of [-.207,.207])machine.slab([0,.434,z],[.858,.021,.008],brass,metal,.003);
  }
  for(const s of sides){
   const u=s*.18;
   machine.drum([u,.292,.118],.063,.056,.032,brass,metal,[],n);
   machine.drum([u,.265,.118],.049,.045,.022,steel,metal,[],n);
   machine.drum([u,.244,.118],.013,.01,.02,brass,metal,[],n);
   machine.drum([u,.265,.216],.014,.011,.137,black,metal,[H,0,0],n);
   machine.drum([u,.366,.257],.041,.041,.012,brass,metal,[H,0,0],n);
   machine.drum([u,.366,.265],.034,.034,.006,ivory,glaze,[H,0,0],n);
   if(!l)machine.slab([u+.007,.376,.269],[.003,.03,.002],black,metal,0,[0,0,-.6]);
   machine.drum([s*.371,.369,.267],.024,.023,.034,black,metal,[H,0,0],n);
   if(l<2)machine.wire([[s*.369,.312,.132],[s*.363,.26,.136],[s*.386,.217,.156],[s*.389,.165,.164]],.006,steel,metal);
  }
  for(let j=0;j<5;j++){
   machine.frame=pose([-.532+j*.128,1.444,.018],[0,j*.2,0]);
   machine.drum([0,.032,0],.044,.036,.064,ivory,glaze,[],n);
   if(l<2)machine.drum([0,.062,0],.0445,.0445,.004,0xa59274,glaze,[],n,true);
   if(!l)machine.add(new T.TorusBufferGeometry(.016,.004,5,10),[.048,.034,0],ivory);
  }
  machine.finish();
  machine.frame=pose([-.272,1.02,0]);
  for(const s of sides)machine.drum([s*.097,.366,.257],.007,.007,.007,0xa5e586,glaze,[H,0,0],n);
  machine.finish(on);
  const till=new Part(root,'Customer display and register',13,46,
   box([.76,1.046,.043],[.363,.052,.297]),box([.76,1.185,.078],[.068,.226,.096]),
   box([.76,1.28,.155],[.341,.189,.046],[-.22,0,0]));
  till.slab([.76,1.046,.043],[.363,.052,.297],black,metal,.009);
  till.slab([.76,1.174,.069],[.061,.204,.065],black,metal,.008);
  till.slab([.76,1.28,.112],[.072,.051,.086],black,metal,.007);
  till.frame=pose([.76,1.28,.155],[-.22,0,0]);
  till.slab(zero,[.341,.189,.046],black,metal,.013);
  till.finish();
  till.panel([0,0,.0235],.307,.152,screen);till.finish(on);
  const extras=new Part(root,'Syrups and takeaway cups',10,31,
   box([-.956,1.171,.015],[.343,.302,.146]),box([.345,1.154,.061],[.247,.268,.125]),box([-.944,1.092,.199],[.151,.144,.12]));
  for(let i=0;i<3;i++){
   const x=-1.072+i*.116;
   bottle(extras,x,1.02,.015,.277,.049,i===v?13:11);
   if(l<2){
    extras.drum([x,1.319,.015],.006,.006,.044,black,metal,[],n);
    extras.slab([x+.015,1.345,.015],[.047,.009,.013],black,metal,.003);
   }
  }
  for(let j=0;j<2;j++){
   const x=.276+j*.138,h=.195+j*.083;
   extras.drum([x,1.02+h/2,.061],.049,.034,h,ivory,glaze,[],n);
   if(l<2)extras.drum([x,1.018+h,.061],.05,.05,.004,0xa59274,glaze,[],n,true);
   if(!l)for(let k=0;k<6+j*5;k++)extras.ring([x,1.02+h-.011*k,.061],.049-k*.00058,.002,ivory,glaze,14);
  }
  // Brushed milk pitcher in front of the syrup pumps.
  if(l===2)extras.drum([-.931,1.0915,.199],.047,.058,.143,steel,metal,[],6);
  else{
   extras.turn([-.931,1.02,.199],[[.058,0],[.058,.012],[.047,.143],[.043,.143],[.044,.116]],steel,metal,n);
   extras.drum([-.931,1.027,.199],.057,.057,.014,steel,metal,[],n);
   extras.wire([[-.978,1.141,.199],[-1.018,1.134,.199],[-1.021,1.078,.199],[-.983,1.062,.199]],.006,steel,metal,8);
  }
  extras.finish();
 }
 const models={bookcase,'pantry-shelf':pantry,'patisserie-case':bakery,'coffee-counter':coffeeBar,'cafe-table':table,'diner-table':table};
 function build(id,{lod=0,variant=0,powered=true}={}){
  if(!Object.prototype.hasOwnProperty.call(models,id))throw new RangeError('Unknown retail fixture '+id);
  if(![0,1,2].includes(lod)||!Number.isInteger(variant))throw new RangeError('Invalid detail level or variant');
  const bay=id==='bookcase'&&variant>=100&&variant<104&&typeof qp!=='undefined'&&qp.get('staff')==='trial'?
   variant-100:undefined;
  const service=id==='diner-table'&&globalThis.HospitalityReview?.tableMode(variant);
  const v=bay===undefined?(variant%3+3)%3:bay%3,key=id+'/'+lod+'/'+(bay===undefined&&!service?v:variant);
  if(!cache.has(key)){
   materials();
   const root=new T.Group();
   root.name=items[id].title;root.userData={id,lod,variant:v};
   if(bay!==undefined)root.userData.passageBay=bay;
   if(service)root.userData.service=service;
   models[id](root,lod,v,bay);
   cache.set(key,root);
  }
  const model=cache.get(key).clone();
  if(id==='coffee-counter'||id==='patisserie-case')setPower(model,powered);
  return model;
 }
 return {items,build,powerMaterial,setPower};
})();
