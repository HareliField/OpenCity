/* Local material and furniture study for the two south-facing branches.
 * Coastal Renewal / References / bank, workstation and branch-fittings. Distances in metres.
 * Teller tops, displays and queue rails are fitted. Visitor chairs and files
 * use the same streaming, contact and power paths as the ordinary desks. */
globalThis.BranchDetails=(()=>{
 if(typeof location==='undefined'||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||
    new URLSearchParams(location.search).get('branch')!=='review')return null;
 const T=THREE,H=Math.PI/2,brass=0xb28a51,coal=0x272931,ivory=0xf7efdb;
 const low=typeof QUALITY!=='undefined'&&QUALITY.level===0;
 const {Batch,turn,steel,linen}=CottageFittings.joinery;

 // Both sites use the same 64 m block and 12 m setback. Decorate only
 // their existing surfaces. The portico projects 1.60 m past the setback.
 let stonework;
 function approach(mat){
  if(stonework)return stonework;
  function finish(base,foot){
   const m=base.clone();
   m.customProgramCacheKey=()=>foot?'branch-plinth':'branch-stair';
   m.onBeforeCompile=sh=>{
    sh.uniforms.branchWet=climateUniforms.uWetness;
    sh.vertexShader='varying vec3 coastPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\ncoastPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='varying vec3 coastPoint; uniform float branchWet;\n'+sh.fragmentShader.replace(
     '#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float side=abs(mod(coastPoint.x,64.)-32.);
      float reach=mod(coastPoint.z,64.)-50.4;
      float line=coastPoint.x*6.7+sin(coastPoint.x*11.2)+sin(coastPoint.z*.73);
      float streak=smoothstep(.45,.99,.54*cos(line)+.46*sin(line*2.1));
      ${foot?`
       float contact=1.-smoothstep(1.798,1.93+.074*streak,coastPoint.y);
       float film=contact*(.08+.34*max(smoothstep(-2.5,-1.,reach),smoothstep(12.,15.,side)));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.62,.56),contact*(.6+.4*streak));`:`
       float openSky=smoothstep(-.055,.055,max(reach,side-18.50));
       float film=openSky*(.59+.24*streak+.15*smoothstep(.6,2.6,reach));`}
      roughnessFactor=mix(roughnessFactor,.245,branchWet*film);
      diffuseColor.rgb*=1.-.48*branchWet*film;`);
   };
   return m;
  }
  return stonework={stone:finish(mat.stone,false),trim:finish(mat.trim,false),column:finish(mat.column,true)};
 }

 // The bevel radius is independent of board length. Project along the
 // original box face so the 5 mm corner consumes only 5 mm of stone.
 function eased(w,h,d,r,metric=false){
  const g=new T.BoxGeometry(w,h,d,3,3,3),{position:p,normal:n,uv}=g.attributes;
  const half=new T.Vector3(w,h,d).multiplyScalar(.5),v=new T.Vector3(),dir=new T.Vector3();
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j);dir.set(0,0,0);
   for(const axis of ['x','y','z']){
    const sign=Math.sign(v[axis]);
    if(Math.abs(v[axis])>half[axis]*.95)dir[axis]=sign;
    v[axis]=sign*(half[axis]-r);
   }
   dir.normalize();v.addScaledVector(dir,r);
   const dx=n.getX(j)?d:w,dy=n.getY(j)?d:h;
   const inset=(u,length)=>u<.01||u>.99?u:u<.5?r/length:1-r/length;
   uv.setXY(j,inset(uv.getX(j),dx)*(metric?dx:1),inset(uv.getY(j),dy)*(metric?dy:1));
   p.setXYZ(j,v.x,v.y,v.z);n.setXYZ(j,dir.x,dir.y,dir.z);
  }
  return g;
 }
 // Keep the work surface clear. Grain follows the narrow return boards
 // and the solid brass joint closes the shadow line between equal tops.
 function counter(a,x,h){
  const {box,add}=a;
  box(x,(h+.086)/2,5.34,2.117,h-.186,.898,0x492d20);
  for(let i=-5;i<=5;i++)
   box(x+i*.193,(h+.086)/2,4.881,.191,h-.186,.022,[0x9a6947,0x936040,0x875a3a][(i+6)%3],'timber');
  for(const s of [-1,1])for(let i=-2;i<=2;i++)
   box(x+s*1.067,(h+.086)/2,5.34+i*.186,.018,h-.186,.184,i%2?0x9d6e44:0x906039,'timber');
  box(x,(h+.086)/2,5.797,2.123,h-.186,.023,0x70472d,'timber');
  add(eased(2.168,.05,1.02,.005,true),x,h-.025,5.34,1,1,1,0xf4e8d2,'stone',0,0,[7,42,110,110]);
  if(!x)box(1.085,h-.026,5.34,.002,.048,1.014,brass,'metal');
 }

 let screen;
 function ledger(){
  if(screen)return screen;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;
  const c=canvas.getContext('2d');
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  rect(0,0,512,288,'#203441');rect(0,0,512,34,'#142734');
  rect(18,12,10,10,'#e2be84');rect(38,14,89,5,'#8ca4ae');
  for(let i=0;i<4;i++)rect(20,57+i*30,52-8*(i%3),4,'#6c8d93');
  rect(90,46,406,222,'#344e5b');
  for(let i=0;i<8;i++){
   const y=54+i*26;
   rect(98,y,390,23,i%2?'#395564':'#415f6a');
   rect(109,y+9,62+15*(i%4),4,'#95b6b8');
   rect(263,y+9,49+9*(i%3),4,'#739da7');
   rect(422,y+8,50,6,i===4?'#e1bb79':'#74aca5');
  }
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  return screen=map;
 }
 const keycap=new T.BoxGeometry();
 // Omit the underside seated in the keyboard, taper the finger pad inwards.
 keycap.setIndex([...keycap.index.array].filter((_,i)=>i<18||i>=24));
 for(let i=0,p=keycap.attributes.position;i<p.count;i++)if(p.getY(i)>0)
  p.setXYZ(i,p.getX(i)*.91,p.getY(i),p.getZ(i)*.89);
 function terminal(a,x,h){
  const {box,solid}=a,px=x-.18;
  // Display faces north. The post and hinge are entirely aft of the LCD.
  box(px,h+.009,5.247,.248,.018,.178,coal);
  box(px,h+.148,5.276,.055,.26,.041,coal);
  box(px,h+.268,5.247,.108,.107,.03,0x393b40);
  a.add(eased(.556,.331,.032,.006),px,h+.27,5.216,1,1,1,coal,'plaster');
  solid('LCD',px,5.216,.556,.331,.032,h+.1045);
  solid('display foot',px,5.247,.248,.018,.178,h);
  solid('display support',px,5.276,.055,.26,.041,h+.018);
  solid('bracket',px,5.24375,.108,.107,.0235,h+.2145);
  a.plane(px,h+.272,5.1994,.526,.298,0xffffff,'ledger',Math.PI,0);
  for(const s of [-1,1])box(px+s*.181,h+.25,5.233,.104,.056,.002,0x18191e);
  a.drum(px+.225,h+.0015,5.377,.026,.003,coal);
  const path=new T.CatmullRomCurve3([[.105,.129,5.232],[.122,.081,5.31],[.204,.041,5.37],[.225,.002,5.377]]
    .map(([u,v,w])=>new T.Vector3(u,v,w)));
  a.add(new T.TubeGeometry(path,low?4:9,.004,5,false),px,h,0,1,1,1,coal,'plaster');
  solid('keyboard',px,4.984,.405,.024,.146,h);
  box(px,h+.009,4.984,.405,.018,.146,coal);
  for(let i=0;i<5;i++)for(let j=0;j<14;j++){
   const space=i===0&&j===3;
   if(i===0&&j>3&&j<10)continue;
   const dx=.0275*(j-6.5+(space?3:0));
   a.details.push([keycap,px+dx,h+.021,4.984+(i-2)*.026,space?.190:.024,.006,.023,
    j===0&&i===4?0x85664e:0x454a51,'plaster']);
  }
  box(px-.322,h+.002,5.005,.163,.004,.206,0x414346,'textile');
  a.add(new T.SphereGeometry(1,10,4,0,2*Math.PI,0,H),px-.322,h+.004,5.005,.036,.032,.056,coal,'plaster');
 }

 // One pressed petal, with a crease down each face. Reuse it for the
 // larger leaves. The outer heads tilt away from the centre of the bunch.
 function petal(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-1,.4,1,0,.75,2,1,.4,1,0,.52,1,0,-.3,1],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([.5,0,0,.5,.5,1,1,.5,.5,.5,.5,.5],2));
  g.setIndex([0,1,4,1,2,4,2,3,4,3,0,4,1,0,5,2,1,5,3,2,5,0,3,5]);
  g.computeVertexNormals();return g;
 }
 const leaf=petal();
 // Broad, folded sepals. Keep the two faces separate from the green leaf
 // profile so the flower heads break up into smaller, overlapping lobes.
 function sepal(){
  const g=new T.BufferGeometry();
  const pts=[0,0,0,-.84,.1,.48,-.91,.28,1.39,-.29,.42,1.78,.7,.24,1.66,.81,-.05,.68];
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute([.5,0,0,.27,.01,.73,.44,.98,.88,.85,1,.36],2));
  const tri=[0,1,5,1,2,5,2,4,5,2,3,4];
  g.setIndex(tri.concat(tri.slice().reverse()));
  // Folded normals along the vein. Both sides share the meeting edge.
  g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,.22,.96,-.16,.3,.92,-.22,0,.98,-.2,-.23,.95,-.2,-.19,.98,0],3));
  return g;
 }
 const bloom=sepal();
 function bouquet(a,x,y,z){
  const profile=[[.069,0],[.084,.006],[.109,.099],[.103,.144],[.074,.178],
   [.073,.201],[.075,.206],[.064,.206],[.064,.179],[.092,.13],[.096,.099],[.071,.017]]
   .map(p=>new T.Vector2(...p));
  const jar=new T.LatheGeometry(profile,low?10:16);
  // The local height and azimuth go into unused UV space. The room's
  // plain window material cannot describe thick rolled glass or a fill line.
  const uv=jar.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,2+uv.getX(i),jar.attributes.position.getY(i));
  a.add(jar,x,y,z,1,1,1,0x71a797,'glass');
  a.drum(x,y+.0085,z,.074,.017,0x5a8073,'glass');
  a.drum(x,y+.061,z,.095,.088,0x9fad81,'glass',.75);
  const core=new T.IcosahedronGeometry(1,0);
  core.setAttribute('normal',core.attributes.position.clone());

  a.solid('vase',x,z,.206,.206,.206,y);
  for(let k=0;k<7;k++){
   const angle=2.4*k,r=k?.111+.014*Math.sin(k*8):0;
   const dx=Math.sin(angle)*r,dz=Math.cos(angle)*r,h=k?.35+.035*Math.cos(5*k):.455;
   const tip=new T.Vector3(dx,h,dz);
   const stem=new T.QuadraticBezierCurve3(new T.Vector3(-dx*.39,.017,-dz*.39),
    new T.Vector3(dx*.08,.265,dz*.08),tip);
   a.add(new T.TubeGeometry(stem,low?3:6,.004,4,false),x,y,z,1,1,1,0x425d36,'plaster');
   for(const s of [-1,1]){
    const p=stem.getPoint(s<0?.6:.74);
    a.add(leaf,x+p.x,y+p.y,z+p.z,.028,.016,.051,s<0?0x406033:0x6a803e,'plaster',angle+s*.74,-.4);
   }
   // Dense green calyx under the flower, then four sepals per floret.
   a.add(core,x+dx,y+h,z+dz,.044,.041,.044,k%2?0xebe7c8:0xe5e2b1,'plaster',angle);
   for(let i=0;i<(low?3:5);i++){
    const t=i*1.58+angle,q=i?.036+.004*Math.cos(k*3+i):0;
    const u=x+dx+Math.sin(t)*q,v=y+h+(i?.005+.008*Math.sin(5*t):.036),w=z+dz+Math.cos(t)*q;
    for(let j=0;j<4;j++){
     const yaw=t+j*H+.23*Math.sin(7*t+j),size=.019+.003*Math.sin(5*yaw+k);
     a.details.push([bloom,u,v,w,size,.018,size*1.15,[0xfff3da,0xffffef,0xe4dcb3,0xfaf3d9][(j+i+k)%4],
      'plaster',yaw,i?.88*Math.cos(yaw-t)-.21:-.31+.19*Math.sin(yaw)]);
    }
   }
  }
 }
 function queue(a,x,z){
  a.solid('queue base',x,z,.32,.052,.32);
  a.solid('queue post',x,z,.054,.798,.054,.052);
  a.solid('queue head',x,z,.104,.149,.104,.85);
  a.drum(x,.026,z,.103,.052,brass,'metal',1.55);
  a.drum(x,.451,z,.027,.798,brass);
  a.drum(x,.9245,z,.052,.149,brass);
  a.drum(x,.996,z,.054,.007,coal);
  a.drum(x,.072,z,.033,.04,brass,'metal',1.5);
  if(z>10)return;
  // A taut retractable tape, one collision segment per span.
  a.box(x,.902,z+.69,.014,.064,1.28,0x1d3039);
  a.solid('queue belt',x,z+.69,.014,.064,1.276,.87);
 }
 function partition(a,x,z,length,across){
  const axis=across?0:H;
  // Two ferrules at the lower and upper rail junctions.
  for(const s of [-1,1]){
   const u=s*(length-.061)/2;
   a.box(x+(across?u:0),.822,z+(across?0:u),.064,.042,.115,brass,'metal',axis);
   a.box(x+(across?u:0),2.995,z+(across?0:u),.072,.05,.115,brass,'metal',axis);
  }
 }
 function plaque(a,id,x,z,w,h,axis=0){
  const y=2.45-h/2-.095;
  a.sign(id,x,y,z,w,h,axis);
  const sn=Math.sin(axis),cs=Math.cos(axis);
  // Backed with dark enamel. The rear is unprinted, never mirrored.
  a.box(x-.026*sn,y,z-.026*cs,w,.001+h,.003,0x223836,'plaster',axis);
  for(const s of [-1,1])
   a.box(x+cs*.36*w*s-.018*sn,y+h/2+.063,z-sn*.36*w*s-.018*cs,.024,.102,.061,brass,'metal',axis);
 }
 function brochures(a,x,z,i){
  // A paper stack behind each coloured sleeve and a printed rule below
  // the title. Finger clearance at the front of the brass holder.
  a.box(x,1.155,z-.027,.13,.133,.027,ivory);
  a.box(x,1.111,z+.06,.156,.034,.006,brass,'metal');
  for(let j=0;j<3;j++)
   a.plane(x-.01,1.16-j*.011,z+.014,.084-.009*((i+j)%3),.003,ivory,'plaster',0,0);
 }
 function tray(a,x,z){
  a.solid('tray',x,z,.46,.081,.34,.892);
  a.box(x,.907,z,.46,.03,.34,0x583a27,'timber');
  for(const s of [-1,1])a.box(x+s*.222,.947,z,.016,.052,.34,brass,'metal');
  a.box(x,.947,z-.161,.428,.052,.018,brass,'metal');
  for(let i=0;i<3;i++){
   a.box(x+i*.006,.926+i*.009,z,.326,.008,.237,ivory);
   a.box(x+i*.006,.9305+i*.009,z,.333,.001,.24,i===2?0x536b64:0xc89454);
  }
 }

 // Each upholstered frame remains one movable 8.4 kg assembly at every
 // detail level. The eight boxes leave the knee space open.
 const seats=new Map(),files=new Map();
 function chair(lod,variant){
  const key=lod*2+variant;
  if(!seats.has(key)){
   const b=new Batch(),c=variant?0x355065:0x293f52,edge=0x4b6878;
   const boxes=[{center:[0,.44,0],size:[.478,.106,.448]},
    {center:[0,.658,-.218],size:[.452,.411,.078],rotation:[-.115,0,0]}];
   const pillow=(size,r,x,y,z,angle=0)=>{
    const g=lod===2?new T.BoxGeometry(...size):eased(...size,r);
    b.add(g,x,y,z,c,linen,turn(angle,0,0));
   };
   pillow([.478,.106,.448],.041,0,.44,0);
   pillow([.452,.411,.078],.035,0,.658,-.218,-.115);
   for(const s of [-1,1]){
    for(const q of [-1,1]){
     const x=.186*s,z=.18*q;
     boxes.push({center:[x,.194,z],size:[.032,.388,.032]});
     b.rod([x,0,z],[x,.394,z],.013,coal,steel,lod?6:10,.019);
     if(!lod){
      b.rod([x,.006,z],[x,.026,z],.015,brass);
      b.rod([x,.36,z],[x,.389,z],.022,coal);
     }
    }
    b.rod([s*.186,.39,-.18],[s*.186,.573,-.206],.014,coal,steel,6);
    pillow([.057,.162,.365],.025,s*.209,.553,-.009);
    boxes.push({center:[s*.209,.553,-.009],size:[.057,.162,.365]});
    if(!lod){
     b.box(s*.239,.44,0,.003,.004,.363,edge,linen);
     b.box(s*.226,.658,-.218,.003,.341,.004,edge,linen,turn(-.115,0,0));
     b.box(0,.44,s*.224,.398,.004,.003,edge,linen);
    }
   }
   const frame=new T.Mesh(b.geometry(),CottageFittings.finishes().finish);
   frame.name='Piped wool and tubular steel';frame.userData.physics={mass:8.4,strength:1e8,boxes};
   seats.set(key,frame);
  }
  const root=new T.Group();root.name='Advice chair';root.userData.id='advice-chair';
  root.add(seats.get(key).clone());return root;
 }
 function folder(desk,lod,variant){
  const stack=desk.getObjectByName('Tabbed client folders');
  const {center,size}=stack.userData.physics.boxes[0];
  const key=lod+'/'+variant;
  if(!files.has(key)){
   const b=new Batch(),[x,y,z]=center,top=y+size[1]/2;
   b.box(x,top,z,.24,.004,.318,0x28665b);
   b.box(x,top+.003,z,.213,.002,.289,ivory);
   b.box(x,top+.0045,z-.114,.18,.001,.022,0x315a5a);
   if(lod<2){
    for(let i=0;i<5;i++){
     const row=z-.072+i*.043;
     b.box(x,top+.0045,row,.177,.001,.002,0x819391);
     b.box(x-.079,top+.0045,row-.014,.018,.001,.007,0x819391);
    }
    b.box(x+.061,top+.005,z+.093,.057,.002,.016,0xc18f46);
   }
   const page=new T.Mesh(b.geometry(),CottageFittings.finishes().finish);
   page.name='Blank appointment sheet';files.set(key,page);
  }
  stack.add(files.get(key).clone());
  center[1]+=.003;size[1]+=.006;
 }
 // StreetFurniture keys batches by type and variant. Keep the appointment
 // variant separate from ordinary workstations (0,1,2) without changing its ID.
 const source={
  items:{'advice-chair':{size:[.478,.867,.506],mass:8.4},workstation:RoomFurniture.items.workstation},
  powerMaterial:RoomFurniture.powerMaterial,
  build(id,options){
   if(id==='advice-chair')return chair(options.lod,options.variant);
   const desk=RoomFurniture.build(id,options);
   folder(desk,options.lod,options.variant);return desk;
  }
 };
 function materials(m){
  Object.assign(m.glass,{metalness:.04,roughness:.32,opacity:.13,envMapIntensity:.44});
  const prior=m.glass.onBeforeCompile;
  m.glass.customProgramCacheKey=()=>'branch-pressed-glass';
  m.glass.onBeforeCompile=function(sh,r){
   prior.call(this,sh,r);
   sh.vertexShader='varying vec2 jarUV;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\njarUV=uv;');
   sh.fragmentShader='varying vec2 jarUV;\n'+sh.fragmentShader.replace('#include <tonemapping_fragment>',`
    if(jarUV.x>1.5){
     float h=jarUV.y;
     float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
     float rim=smoothstep(.199,.205,h)+1.-smoothstep(.008,.019,h);
     float fill=1.-smoothstep(.104,.106,h);
     float meniscus=1.-smoothstep(.0008,.0035,abs(h-.105));
     float light=pow(max(0.,cos(jarUV.x*25.13274+1.1)),26.)*.48;
     gl_FragColor.a=clamp(.17+.21*fill+.64*edge+.52*rim+.43*meniscus+.25*light,.1,.93);
     gl_FragColor.rgb*=mix(vec3(1.),vec3(.49,.62,.48),fill);
     gl_FragColor.rgb+=vec3(.82,.88,.84)*(.37*edge+.45*rim+.25*meniscus+light)*(.27+.73*branchPower);
    }
    #include <tonemapping_fragment>`);
  };
  m.ledger=new T.MeshBasicMaterial({map:ledger()});m.ledger.name='Coast ledger';
 }
 return {approach,counter,terminal,bouquet,queue,partition,plaque,brochures,tray,materials,source};
})();
