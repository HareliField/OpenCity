/* Maré Coffee Co. · Verve W (4,5). +Z towards the street. The reference
 * compresses the frontage. Keep the real central door, span two canopies
 * over eight lights and run the banquette along the long wall. Metres. */
globalThis.MareCoffee=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,F=.174,top=.934,bar=1.194,sides=[-1,1],title='Maré Coffee Co.';
 const white=0xffffff,cream=0xffefd6,teal=0x193c3a,moss=0x365653,ink=0x26231f,bronze=0x654931,
  brass=0xdaad68,nickel=0xd7d4ca,nut=0x885132,espresso=0x49271a;
 const blank=[976,977,28,29],sign=[6,5,1012,112],stone=[5,132,244,247],grain=[262,133,499,245],
  cane=[773,133,246,246],tile=[3,386,250,251],tin=[260,388,248,248],linen=[517,390,246,246],
  coast=[773,389,78,170],boats=[857,389,78,170],point=[941,389,78,170],beans=[776,575,239,53],
  menu=[5,647,246,335],dial=[772,644,120,119],shadow=[963,774,58,58],
  label=[900,646,118,112],chalk=[773,776,182,241],display=[4,989,242,32];
 const {batch,grid,random,cube,plane}=ShopGeometry.create({blank,stone});
 const doors=[{x:0,v:.027,base:.175,w:1.289,h:2.6,kind:'glass',name:'Bronze street door'}];
 const panes=[[0,1.376,2.86,3.25]];
 for(const s of sides)for(let j=0;j<4;j++){
  const x=(1.712+j*1.952)*s;
  panes.push([x,1.88,.61,2.786],[x,1.88,2.86,3.25]);
 }
 const lamps=[[-6.85,2.61,-1.34],[-3.06,2.66,-1.34],[.4,2.7,-1.74],[3.12,2.61,-1.34],[6.72,2.66,-1.34],
  [-7.22,2.56,-5.24],[-4.9,2.58,-5.24],[-2.55,2.56,-5.24],[.08,2.67,-4.83],
  [2.55,2.64,-3.9],[4.45,2.64,-3.9],[6.35,2.64,-3.9]];
 const tables=[[-7.57,-5.23],[-5.73,-5.23],[-3.89,-5.23],[-2.05,-5.23],
  [-6.85,-1.32],[-3.06,-1.32],[6.72,-1.32]];
 // Seamless areas of the same atlas furnish tabletops, oak, plaster,
 // pressed tiles, woven cane, canvas, paper and the fired-glaze labels.
 function atlas(review){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext?.('2d');if(!g)return null;
  const rand=random(178);
  function rect(color,...a){g.fillStyle=color;g.fillRect(...a);}
  function text(color,str,x,y,font,w){
   g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,w);
  }
  function line(color,w,...points){
   g.beginPath();g.strokeStyle=color;g.lineWidth=w;
   for(const p of points)g.lineTo(...p);
   g.stroke();
  }
  const wave=(x,y,s,col)=>line(col,s*3.7,...Array.from({length:55},(_,j)=>{
   const t=(j-27)/27;
   return [x+62*s*t,y+s*Math.sin(t*4.5)*8*(1-t*t)];
  }));
  rect('#fff',0,0,1024,1024);g.clearRect(0,0,1024,124);
  text('#ffebc8',title,512,47,'bold 103px Georgia,serif',984);
  wave(512,102,1.32,'#ffebc8');
  for(let j=0;j<34;j++){
   let y=139+rand()*228;
   for(let i=0;i<32;i++){
    const h=Math.max(131,Math.min(378,y+rand()*14-7));
    line('#5c45381f',rand()*1.1,[i*8,y],[8+i*8,h]);y=h;
   }
  }
  for(let i=0;i<14000;i++)
   rect(i%4?'#674a360c':'#6a402415',rand()*253,130+rand()*248,.8+rand()*1.4,1+rand()*1.7);
  for(let i=0;i<760;i++){
   const y=140+rand()*226;
   line(i%9?'#60311a0b':'#3c231612',.2+rand()*.9,...Array.from({length:35},(_,j)=>
    [257+j*14.9,y+Math.sin(j*.38+y*.066)*2+Math.cos(j*.24+y*.09)*1.4+rand()]));
  }
  for(let i=0;i<3200;i++)rect('#38190814',258+rand()*481,132+rand()*242,1+rand()**3*24,.5+rand());
  rect('#60371e',768,128,256,256);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const x=768+i*16,y=128+j*16;
   rect('#eabd80',x,y,16,3);rect('#d8915d',x,y,3,16);
   line('#fccb90',2,[x,y],[x+16,y+16]);line('#dea66b',2,[x,y+16],[x+16,y]);
  }
  rect('#aa9983',0,384,256,256);
  for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
   const x=64*i+32*(j%2),y=384+j*32,l=Math.max(0,x),w=Math.min(256,x+63)-l;
   if(w<=0)continue;
   rect('#ebdfca',l,y,w,31);rect(j%3?'#fff8ed':'#fcf6eb',l,y,w,29);rect('#fff',l,y,w,3);
  }
  for(const [i,col] of ['#a4937b','#fdf8ee','#c9bca7','#eee8dc','#cac0ab','#f6efe0'].entries())
   rect(col,256+i*5,384+i*5,256-i*10,256-i*10);
  for(let j=0;j<12;j++){
   const p=(r,t=0)=>[384+r*Math.cos(j*pi/6+t),512+r*Math.sin(j*pi/6+t)];
   for(const [w,col] of [[9,'#b7a88f'],[5,'#fffaf1']])
    line(col,w,p(12),p(69,-.18),p(91),p(69,.18),p(12));
  }
  for(let i=0;i<256;i++){
   rect('#18181812',512+i,384,1,256);rect(i%2?'#39302715':'#161e171d',512,384+i,256,1);
  }
  // Triptych: surf, a regatta, and the red light at the point.
  for(let i=0;i<176;i++){
   const y=384+i;
   rect(i<42?'#c3cdce':i<67?'#f0debf':i<74?'#f6e6d6':i<118?'#54686c':'#77888a',768,y,256,1);
   for(let j=0;j<8;j++)
    rect(i<74?'#fff5dc14':j%3?'#d7dcdc38':'#18273439',768+rand()*220,y,rand()*35,1);
  }
  for(let i=0;i<250;i++){
   const h=Math.max(0,25-i*.22+4*Math.sin(i*.073)+rand()*2);
   rect('#464d49',770+i,460-h,1,h);
  }
  for(let j=0;j<3;j++)for(let i=0;i<248;i++)
   rect('#fdf6e8aa',771+i,496+j*22+7*Math.sin(i*.061+j)+rand()*3,1,rand()*6);
  for(const [x,y,h] of [[872,486,32],[898,512,95],[925,473,30]]){
   rect('#392a20',x,y-h,1,h);rect('#392a20',x-h*.156,y,h*.296,4);
   for(let j=0;j<h*.91;j++){
    rect('#fff5ce',x+1,y-h+j,1+.128*j,1);
    if(j>.25*h)rect('#d5c4a6',x-.14*j,y-h+j,.14*j-1,1);
   }
  }
  rect('#dd612c56',938,385,86,176);
  for(let i=0;i<83;i++){
   const h=66-54*Math.cos(i*.037)+rand()*11;
   rect('#303d38',941+i,561-h,1,h);
  }
  rect('#fdf1bd',994,417,7,46);rect('#8d3026',993,421,9,8);
  rect('#7a3226',992,414,11,5);rect('#ffe891',995,419,5,2);
  rect('#452315',768,566,256,70);
  for(let i=0;i<370;i++)rect(i%2?'#925833':'#673921',770+rand()*242,566+rand()*61,rand()*9+2,5);
  for(const i of [0,1,2]){
   const x=128+256*i,fg=i?'#fee7b9':'#2b4343';
   rect(i?'#202324':'#efe0c6',x-128,640,256,345);
   text(fg,i===1?'Coffee':i===2?'Bakery':'Maré',x,689,'italic 47px Georgia',221);
   wave(x,735,1,fg);
   const rows=i===1?['House coffee   4','Filter   4','Espresso   4','Hot or iced']:i===2?
    ['Croissant   3','Butter   3','Almond   3','Baked here']:['Coffee   4','Croissant   3','Maré','Coffee Co.'];
   rows.forEach((str,j)=>text(fg,str,x,777+j*51,j===3?'italic 22px Georgia':'25px Georgia',224));
  }
  rect('#182321',0,986,254,38);text('#98ffaa','COFFEE   $4.00',128,1005,'bold 27px Courier',225);
  rect('#fff5dc',768,640,128,128);
  for(let i=0;i<=24;i++){
   const a=i*.19-2.28,p=r=>[832+r*Math.sin(a),704-r*Math.cos(a)];
   line(i>20?'#912722':'#212320',i%4?1.4:3,p(i%4?44:38),p(52));
  }
  text('#38403b','BAR',832,724,'bold 17px Arial',48);
  rect('#f0dbb9',896,640,128,128);text('#313a36','Maré',960,685,'italic 41px Georgia',113);
  wave(960,714,.6,'#313a36');text('#313a36','HOUSE',960,740,'bold 15px Arial',85);
  rect('#292927',768,770,192,254);
  for(const [j,t] of ['Maré','House coffee','4','Croissant','3'].entries())
   text(j?'#ffe8cd':'#fff',t,864,806+j*46,j?'italic 31px Georgia':'bold 37px Georgia',172);
  rect('#000',960,768,64,72);
  for(let j=-29;j<29;j++)for(let i=-29;i<29;i++){
   const t=Math.max(0,1-(i*i+j*j)/841)**2;
   rect('rgba(255,255,255,'+t+')',992+i,803+j,1,1);
  }
  if(review){
   rect('#fff9e9',960,842,64,126);
   text('#392b1e','Maré',992,857,'bold 15px Georgia',54);
   for(const [i,t] of ['COFFEE  4','PASTRY  3','---------','TOTAL   7','PAID'].entries())
    text('#392b1e',t,992,876+i*16,'10px Courier',55);
   // Use the strip below the menu for layers of baked dough. Narrow,
   // broken edges follow the roll via its UVs, including the underside.
   rect('#ffe8bf',258,986,508,38);
   for(let i=0;i<54;i++){
    const x=262+i*9.3+rand()*4;
    const edge=Array.from({length:14},(_,k)=>[x+2.7*Math.sin(.68*k+i)+rand()*2,986+k*3]);
    line('#7b2f098c',1+rand()*2,...edge);
    line('#fffcdb',1.7,...edge.map(([u,v])=>[u+2,v]));
   }
   for(let i=0;i<660;i++)rect(i%3?'#92370b55':'#fffeda99',260+rand()*502,987+rand()*36,rand()*4,1);
   // The exposed end cuts across the laminations and shows air pockets.
   rect('#fff0c9',258,986,41,38);
   for(let i=0;i<45;i++){
    const x=262+rand()*32,y=990+rand()*30,r=rand()*2.5+.8;
    line('#b77838ab',r,[x-r,y],[x,y-1],[x+r,y+1]);
   }
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=8;return map;
 }
 function finishes(room){
  const review=!room||globalThis.VerveSite?.revision==='street';
  const map=atlas(review),both={side:T.DoubleSide},rough={map,bumpMap:map,bumpScale:.00064};
  function make(name,roughness,metalness=0,options={},shade=true){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...options});m.name=name;
   return room&&shade?roomLightMaterial(m,room):m;
  }
  const m={
   wood:make('Oil-rubbed oak, walnut and cane',.55,.035,{...rough,...both}),
   enamel:make('Glazed earthenware, marble and tile',.32,.095,{...rough,...both}),
   metal:make('Aged brass and brushed nickel',.255,.63,both),
   fabric:make('Sewn velvet and canvas',.95,0,{...rough,...both}),
   leaves:make('Olive and palm fronds',.61,0,both),
   pastry:make('Baked pastry and fruit',.56,.02,{...rough,...both}),
   bulb:make('Opaline lamps',.42,.02,{emissive:0xff9233,...both},false),
   contact:new T.MeshBasicMaterial({alphaMap:map,color:0x180e08,transparent:true,depthWrite:false,opacity:.56}),
   lettering:make('Painted ivory letters',.35,.12,{map,emissiveMap:map,emissive:0xffdda4,alphaTest:.38},false),
   display:make('Card reader and pump lights',.24,0,{color:0x060606,emissive:0xaeffab,emissiveMap:map},false),
   glass:room?shopGlazing(false,null,true):make('Storefront glass',.12,.26,{transparent:true,opacity:.145,depthWrite:false,...both}),
   crystal:make('Carafes and patisserie glass',.072,.15,{transparent:true,opacity:.112,depthWrite:false,...both}),
   water:make('Filtered water',.07,.08,{transparent:true,opacity:.195,depthWrite:false,...both})
  };
  if(review){
   m.takeaway=!!room&&!!globalThis.CoffeePickup;
   m.glaze=make('Maré ivory glaze',.205,0,both);
   m.crystal.opacity=.064;m.water.opacity=.115;
   m.pour=make('Espresso extract',.115,.035);
   m.foam=make('Crema and meniscus',.22,.02);
   if(m.takeaway){
    // Avoid sending the entire saucer over the glow threshold under
    // the pendant. Keep a specular rim and a contact patch that follows
    // the served cup, fading as its foot leaves the well.
    m.glaze.color.setRGB(.73,.75,.77);
    m.glaze.roughness=.298;m.foam.color.setRGB(.73,.72,.71);
    const before=m.glaze.onBeforeCompile,key=m.glaze.customProgramCacheKey();
    m.foot={value:new T.Vector3(0,1,0)};
    m.glaze.customProgramCacheKey=()=>key+'-saucer-contact';
    m.glaze.onBeforeCompile=(sh,r)=>{
     before.call(m.glaze,sh,r);
     sh.uniforms.cupFoot=m.foot;
     sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wellPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nwellPosition=position;');
     sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wellPosition;uniform vec3 cupFoot;')
      .replace('#include <color_fragment>',`#include <color_fragment>
       vec3 qWell=wellPosition-vec3(${pickup.x},${pickup.y},${pickup.z});
       float rWell=length(qWell.xz);
       if(abs(qWell.y)<.012&&rWell<.092){
        float height=max(0.,cupFoot.y);
        float spot=length(qWell.xz-cupFoot.xz);
        float contact=(1.-smoothstep(.024,.046+height*.53,spot))*exp(-58.*height);
        float ring=1.-smoothstep(.0004,.002,abs(rWell-.032));
        diffuseColor.rgb*=(.73+.23*smoothstep(.055,.09,rWell))*(1.-.58*contact-.085*ring);
       }`);
    };
   }
  }
  // Local spill inside the showcase is below the room field's sampling
  // interval. Ground the plinth, chair legs and wall skirtings in both modes.
  m.current={value:1};m.contact.name='Contact falloff';
  m.seat=make('Steam-bent beech and cane',.49,.048,rough);
  const glassShader=m.crystal.onBeforeCompile,key=m.crystal.customProgramCacheKey();
  m.crystal.customProgramCacheKey=()=>key+'-mare-glass';
  m.crystal.onBeforeCompile=(sh,r)=>{
   glassShader.call(m.crystal,sh,r);
   sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
    float glassEdge=pow(1.-min(1.,abs(dot(normalize(vViewPosition),normal))),2.);
    gl_FragColor.rgb+=glassEdge*vec3(.71,.65,.56);
    gl_FragColor.a+=.54*glassEdge;
    #include <tonemapping_fragment>`);
  };
  for(const mat of [m.wood,m.enamel,m.pastry,m.fabric]){
   const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   mat.customProgramCacheKey=()=>key+'-mare-light';
   mat.onBeforeCompile=(sh,r)=>{
    before.call(mat,sh,r);sh.uniforms.mareOn=m.current;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 mc;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nmc=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 mc; uniform float mareOn;')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     if(abs(mc.x-2.856)<.913 && abs(mc.z+3.84)<.411 && mc.y>1.20 && mc.y<1.83){
      float gap=mc.y>1.507?1.82-mc.y:1.507-mc.y;
      totalEmissiveRadiance+=mareOn*vec3(1.,.58,.25)*diffuseColor.rgb*exp(-3.2*gap);
     }
     if(mc.z<0. && mc.y<3.55){
      float edge=min(9.03-abs(mc.x),6.47+mc.z);
      float sky=.38+.54*exp(.33*mc.z);
      float area=clamp(1.-.28*exp(-2.7*max(edge,0.)),0.,1.);
      vec2 pool=vec2(mod(mc.x+1.28,2.56)-1.28,mc.z+5.89);
      float r=dot(pool,pool)+.45*pow(abs(mc.y-2.5),2.);
      float warm=.43*exp(-1.04*r);
      if(mc.x>.719&&mc.z< -5.84&&mc.y>1.04&&mc.y<2.362)
       warm+=.31*exp(-4.*mod(2.362-mc.y,.44));
      if(abs(mc.x)>8.4)warm+=.37*exp(-2.4*abs(mc.y-2.49)-1.6*abs(mc.z+3.18));
      diffuseColor.rgb*=area*mix(vec3(1.),vec3(1.,.88,.74),mareOn);
      diffuseColor.rgb*=sky+mareOn*.089;
      totalEmissiveRadiance+=mareOn*diffuseColor.rgb*vec3(1.,.53,.15)*warm;
     }
     if(mc.z<0. && mc.y<.176){
      vec2 offset=abs(mc.xz-vec2(4.4,-3.84))-vec2(2.63,.436);
      float d=min(length(max(vec2(0.),offset)),min(9.04-abs(mc.x),6.47+mc.z));
      if(mc.x< -1.2&&mc.x> -8.47)d=min(d,mc.z+5.756);
      diffuseColor.rgb*=1.-.68*exp(-5.7*max(d,0.));
     }`);
   };
  }
  return m;
 }
 // Turned timber, bent tubing and rounded counter edges.
 function tube(a,mat,col,path,r,n=12,sides=6){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  a.add(new T.TubeGeometry(curve,n,r,sides,false),mat,col,0,0,0);
 }
 function slab(a,mat,col,x,y,z,w,h,d,r,uv=stone){
  const shape=(i,e)=>{
   const k=Math.floor((i%24)/6),t=k*H+(i%6)*H/5;
   return [Math.sign(Math.cos(k*H+H/2))*(w/2-r)+(r-e)*Math.cos(t),
    Math.sign(Math.sin(k*H+H/2))*(d/2-r)+(r-e)*Math.sin(t)];
  };
  const bevel=Math.min(.006,h*.18),path=[[0,-h/2],[bevel,-h/2],[0,-h/2+bevel],[0,h/2-bevel],[bevel,h/2],[0,h/2]];
  const g=grid(24,5,(u,v,i,j)=>{
   const [e,dh]=path[j],[dx,dz]=shape(i,e);
   return j===0||j===5?[0,dh,0]:[dx,dh,dz];
  });
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)g.attributes.uv.setXY(i,.5+p.getX(i)/w,.5+p.getZ(i)/d);
  a.add(g,mat,col,x,y,z,1,1,1,uv);
 }
 function shade(a,x,y,z,w,d=w){
  a.add(plane,'contact',white,x,y+.0007,z,w,d,1,shadow,[-H,0,0]);
 }
 function foliage(a,x,y,z,h,seed,palm=true){
  const rand=random(seed),r=palm?.236:.184;
  shade(a,x,y,z,r*3.42);
  a.turn('wood',palm?0xb9946d:0xd4bc9a,x,y,z,[[.65*r,0],[.9*r,.1],[r,.332],[r,.38],[.88*r,.396],[.87*r,.361],[0,.36]],14);
  a.turn('wood',0x44311f,x,y+.362,z,[[.87*r,0],[0,0]],14);
  if(!palm){
   for(let i=0;i<13;i++){
    const t=i*2.38,dx=.206*Math.cos(t),dz=.206*Math.sin(t),ht=h*(.48+.46*rand());
    a.line(bronze,[x,y+.35,z],[x+dx,y+.35+ht,z+dz],.006,'leaves');
    for(let j=0;j<11;j++){
     const u=.39+j*.058,s=j%2?1:-1;
     a.add(grid(2,3,(p,q)=>[(p-.5)*Math.sin(q*pi)*.06,.078*q,.112*q]),
      'leaves',[0x66793c,0x7e9252,0x3e5f31][j%3],x+u*dx,y+.35+ht*u,z+u*dz,1,1,1,blank,[0,t+s*1.05,.06]);
    }
   }
   return;
  }
  for(let i=0;i<18;i++){
   const t=i*2.4,c=Math.cos(t),s=Math.sin(t),len=h*(.48+.52*rand()),reach=.48*(.74+.5*rand());
   const root=y+.354,mid=[x+reach*c*.29,root+len*.47,z+reach*s*.29];
   a.line(0x74632f,[x+c*.064,root,z+s*.064],mid,.008,'leaves');
   if(seed%2){
    const stalk=q=>[x+reach*c*(.29+.77*q),root+len*(.47+.55*Math.sin(q*2.17)),z+reach*s*(.29+.77*q)];
    tube(a,'leaves',0x536632,[mid,stalk(.32),stalk(.67),stalk(1)],.004,5,3);
    for(let j=0;j<10;j++)for(const sign of sides){
     const [u,v,w]=stalk(j*.099),d=(1-j*.067)*.155;
     const blade=grid(1,1,(p,q)=>[(p-.5)*.054*(1-q)+.086*q,-q*q*.113,q*d]);
     a.add(blade,'leaves',j%3?0x405d25:0x69863b,u,v,w,1,1,1,blank,[0,sign*H-t+.18,0]);
    }
    continue;
   }
   const leaf=grid(2,6,(u,v)=>{
    const width=(u-.5)*Math.sin(v*pi)**.68*.168,d=(.29+.71*v)*reach;
    return [d*c-width*s,len*(.47+.57*Math.sin(v*1.97))-.31*Math.abs(width),d*s+width*c];
   });
   a.add(leaf,'leaves',[0x465b2c,0x638034,0x2b5327,0x7f8c43][i%4],x,root,z);
  }
 }
 function frontage(a,b,solids,city){
  a.box(teal,0,3.675,-.043,17.34,.85,.436,grain);
  for(const [y,h,d,col] of [[3.264,.064,.45,ink],[3.32,.033,.469,moss],[3.984,.03,.496,moss],[4.064,.075,.557,teal]])
   a.metal(col,0,y,.012,17.4,h,d);
  for(const [x,y,z,col] of [[.02,3.609,.18,0x201816],[0,3.634,.198,white]])
   a.add(plane,'lettering',col,x,y,z,6.66,.633,1,sign);
  if(!city)a.metal(ink,0,2.823,-.035,17.15,.074,.138);
  a.metal(brass,0,.172,-.027,1.34,.006,.214);
  solids.push([-8.67,8.67,-.18,.26,3.25,4.1]);
  const canopy=grid(3,5,(u,v)=>[u,3.17-.49*v-.076*Math.sin(v*pi)-.012*Math.sin(u*pi),.148+1.056*v]);
  const hem=grid(7,2,(u,v)=>[u,2.669-v*(.136+.054*Math.sin(u*pi)),1.203+.015*Math.sin(u*pi)]);
  for(const s of sides){
   const x=s*8.929,mid=s*4.636;
   a.box(0xad9273,x,2.126,-.108,.542,3.944,.56);
   for(let j=0;j<9;j++)a.box([0xe3d4bd,0xd1bfab,0xe6d1b6][j%3],x,.38+.435*j,-.124,.542,.427,.672);
   for(const y of [.294,.543,3.976])a.box(0xcdb399,x,y,-.12,.542,.247,.751);
   a.box(teal,mid,.365,-.028,7.872,.382,.211,grain);
   a.metal(bronze,mid,.583,-.026,7.88,.054,.269);
   solids.push([x-.271,x+.271,-.255,.496,.15,4.1],[mid-3.936,mid+3.936,-.108,.16,F,.61]);
   for(let i=0;i<5;i++){
    const u=s*(.736+i*1.952),w=.072;
    a.metal(ink,u,1.93,-.035,w,2.64,.134);
    b.metal(0x987246,u,1.698,.035,.012,2.175,.007);
    solids.push([u-w/2,u+w/2,-.032,.102,.61,3.25]);
   }
   a.metal(ink,s*.716,1.475,-.035,.05,2.602,.14);
   solids.push([s*.716-.025,s*.716+.025,-.035,.105,F,2.776]);
   const u=s*4.34;
   tube(a,'metal',brass,[[u,4.052,.26],[u,4.21,.432],[u,4.226,.608],[u,4.126,.752],[u,3.987,.752]],.019);
   a.turn('metal',brass,u,3.988,.752,[[.222,-.157],[.21,-.136],[.135,-.062],[.055,-.038],[.045,.051],[0,.051]],16);
   a.turn('bulb',cream,u,3.834,.752,[[.199,0],[0,0]],16);
   a.metal(cream,mid,3.135,.127,7.774,.05,.064);
   a.metal(ink,mid,2.643,1.172,7.774,.041,.037);
   for(const dx of [-3.842,-1.95,0,1.95,3.842]){
    const toe=[mid+dx,2.642,1.173];
    a.line(ink,[mid+dx,2.642,.033],toe,.012);
    a.line(bronze,[mid+dx,2.931,.128],toe,.011);
   }
   for(let j=0;j<24;j++)for(const g of [canopy,hem])
    a.add(g,'fabric',j%4?0xfff1d8:0xf9e7c7,mid-3.888+.324*j,0,0,.324,1,1,linen);
   solids.push([mid-3.888,mid+3.888,-1.22,-.12,2.479,3.17]);
   const dx=s===1?1.264:-3.334;
   foliage(b,dx,.15,.465,.657,18+s,false);
   solids.push([dx-.184,dx+.184,-.649,-.281,.15,.543]);
  }
  if(!city)for(const [x,w,lo,hi] of panes)a.add(plane,'glass',white,x,(lo+hi)/2,-.035,w,hi-lo);
  // Pavement menu, folding rear leg and cleats.
  const x=-2.281;
  for(const s of sides)for(const t of sides)b.box(nut,x+s*.327,.679,.551+t*.125,.046,1.083,.057,grain,[-t*.227,0,0]);
  b.box(bronze,x,.739,.659,.628,.898,.039,grain,[-.227,0,0]);
  b.add(plane,'wood',white,x,.748,.683,.596,.847,1,chalk,[-.227,0,0]);
  solids.push([x-.35,x+.35,-.833,-.274,.15,1.214]);
 }
 function door(a){
  const {w,h}=doors[0],dx=w/2-.064;
  for(const s of sides){
   a.metal(ink,s*(w/2-.061),h/2,0,.122,h,.058);
   a.metal(bronze,s*(w/2-.117),h/2,0,.016,h,.064);
   a.line(brass,[dx,.81,s*.108],[dx,1.462,s*.108],.017);
   for(const y of [.86,1.419]){
    a.line(brass,[dx,y,s*.027],[dx,y,s*.11],.014);
    a.line(brass,[dx,y,s*.027],[dx,y,s*.043],.029);
   }
   a.line(brass,[dx,.712,s*.027],[dx,.712,s*.039],.023);
   a.metal(ink,dx,.712,s*.04,.006,.024,.003);
  }
  a.metal(ink,0,.093,0,w-.244,.186,.058);
  a.metal(ink,0,h-.053,0,w-.244,.106,.058);
  a.metal(brass,0,.067,.031,w-.028,.096,.004);
  a.add(plane,'glass',white,0,(h+.08)/2,0,w-.244,h-.292);
  for(const y of [.260,h/2,h-.19])a.line(brass,[-w/2,y-.061,-.026],[-w/2,y+.061,-.026],.012);
  return a.finish();
 }
 function roomShell(a,b,solids){
  const rand=random(830);
  a.box(0x5a321e,0,.156,-3.23,18.4,.016,6.84);
  for(let j=0;j<34;j++){
   let x=-9.034;
   while(x<9.031){
    const w=Math.min(9.034-x,x===-9.034?.32+rand()*2.1:1.99+rand()*1.53);
    b.add(plane,'wood',[0xba7949,0xcb915f,0xcd8d51,0xb57645,0xbd8054][Math.floor(rand()*5)],
     x+w/2,F,.09-.196*j,w,.196,1,[262,137+rand()*164,490,61],[-H,0,0]);x+=w;
   }
  }
  a.box(0xf8ebd6,0,3.597,-3.24,18.4,.146,6.78);
  for(let j=0;j<11;j++)for(let i=0;i<30;i++)
   b.add(plane,'wood',0xfdebd2,-8.729+.602*i,3.521,-.245-.596*j,.602,.596,1,tin,[H,0,0]);
  a.box(cream,0,1.842,-6.565,18.4,3.36,.17);
  solids.push([-9.2,9.2,6.48,7.65,.15,4.1]);
  for(let i=0;i<15;i++)for(let j=0;j<3;j++)
   a.add(plane,'enamel',white,-8.428+1.204*i,.734+1.12*j,-6.477,1.204,1.12,1,tile);
  for(const s of sides){
   const x=s*9.115;
   a.box(cream,x,1.844,-3.24,.17,3.36,6.48);
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)
    a.add(plane,'enamel',white,s*9.027,.734+1.12*j,-.648-1.296*i,1.296,1.12,1,tile,[0,-s*H,0]);
   solids.push([x-.085,x+.085,0,6.65,.15,3.67]);
  }
  for(const [y,h,d,col] of [[.264,.18,.052,espresso],[3.412,.092,.072,cream],[3.49,.068,.131,0xe1cbad]]){
   a.box(col,0,y,-6.471+d/2,18.06,h,d,grain);
   for(const s of sides)a.box(col,s*(9.025-d/2),y,-3.24,d,h,6.48,grain);
  }
  for(const [x,y,z] of lamps){
   b.line(ink,[x,y,z],[x,3.52,z],.009);
   b.turn('metal',bronze,x,3.52,z,[[.019,-.042],[.081,-.016],[.081,0]],10);
   b.turn('metal',brass,x,y,z,[[.079,.142],[.05,.181],[.029,.191],[.021,.23]],12);
   b.turn('bulb',cream,x,y,z,[[0,-.162],[.079,-.147],[.137,-.095],[.163,0],[.14,.097],[.067,.15],[0,.159]],16);
  }
  for(const [x,art] of [[-7.53,point],[-4.87,coast],[-2.15,boats]]){
   b.box(espresso,x,2.015,-6.435,1.231,.898,.085,grain);
   b.box(cream,x,2.015,-6.389,1.17,.84,.012,blank);
   b.add(plane,'wood',white,x,2.015,-6.38,1.05,.716,1,art);
   b.line(brass,[x,2.807,-6.477],[x,2.807,-6.416],.088);
   tube(b,'metal',brass,[[x,2.807,-6.42],[x,2.856,-6.167],[x,2.802,-6.068],[x,2.733,-6.068]],.014);
   b.turn('bulb',cream,x,2.638,-6.068,[[0,-.11],[.072,-.08],[.101,0],[.072,.08],[0,.107]],12);
  }
  for(const [x,z,h,seed] of [[-8.568,-.674,1.98,31],[-8.545,-5.835,1.843,56],[-.767,-5.934,1.77,59],[8.493,-.729,1.77,82]]){
   foliage(b,x,F,z,h,seed);
   solids.push([x-.236,x+.236,-z-.236,-z+.236,F,F+.39]);
  }
 }
 function sidesOfRoom(b,c,solids){
  const rand=random(6401);
  for(const s of sides){
   const x=8.817*s,z=-3.271,yaw=-s*H,reading=s<0;
   b.box(teal,8.984*s,1.641,z,.09,2.899,4.062,linen);
   b.box(espresso,x,.571,z,.326,.794,3.088,grain);
   b.box(0xca975e,x,.971,z,.384,.053,3.126,grain);
   for(const t of sides){
    b.box(nut,x,1.519,z+t*1.51,.345,2.201,.064,grain);
    b.box(nut,x-.169*s,.59,z+t*.748,.038,.628,1.429,grain);
    b.metal(brass,x-.199*s,.823,z+t*.339,.032,.025,.162);
    b.metal(brass,x,2.105,z+t*1.914,.346,.021,.027);
    b.line(brass,[x-.151*s,2.103,z+t*1.914],[x-.151*s,2.318,z+t*1.914],.013);
    b.turn('bulb',cream,x-.151*s,2.391,z+t*1.914,[[0,-.089],[.092,-.04],[.092,.042],[.046,.088],[0,.088]],12);
   }
   for(let j=0;j<3;j++){
    const y=1.399+j*.395;
    b.box(nut,x,y-.022,z,.364,.044,3.026,grain);
    c.add(cube,'bulb',cream,x-.147*s,y-.048,z,.014,.011,2.903);
    if(reading){
     let u=-1.421;
     while(u<1.38){
      const h=.154+rand()*.162,w=Math.min(1.471-u,.043+rand()*.074);
      const color=[0x794c3c,0xb88b52,0xe4c69b,0x7a8050,0x3e5b5d,0x4c3840][Math.floor(rand()*6)];
      const dx=x-s*rand()*.037;
      c.box(color,dx,y+h/2,z+u+w/2,.231,h,w,linen);
      c.box(cream,dx-s*.116,y+.067,z+u+w/2,.002,.006,w*.827,blank);
      u+=w+.008;
     }
    }else for(let k=-7;k<=7;k++){
     const u=z+k*.19,h=.21+rand()*.065;
     if((j*9+k)%5===0)continue;
     c.box([0x38453e,0xd7b185,0xba6a43][j],x,y+h/2,u,.123,h,.153,linen);
     c.box(bronze,x,y+h+.009,u,.061,.018,.155,grain);
     c.add(plane,'wood',white,x-s*.064,y+h*.54,u,.109,.134,1,label,[0,yaw,0]);
    }
   }
   b.box(nut,x,2.595,z,.392,.081,3.158,grain);
   b.box(teal,x,2.809,z,.339,.349,3.035,grain);
   const place=reading?menu:label;
   b.add(plane,'wood',white,x-s*.206,2.79,z,.335,.349,1,place,[0,yaw,0]);
   b.box(brass,x-s*.19,2.791,z,.026,.401,.39);
   for(const t of sides){
    b.box(0xc8aa7d,x-s*.164,2.853,z+t*.789,.071,.04,.983,grain);
    b.box(0xc8aa7d,x-s*.164,2.754,z+t*.789,.071,.018,.983,grain);
   }
   solids.push([x-.196,x+.196,1.71,4.831,F,2.984]);
  }
 }
 function bench(a,solids){
  const x=-4.81,w=6.96;
  a.box(espresso,x,.357,-6.094,w,.366,.601,grain);
  a.box(0xdcb387,x,.491,-6.102,w+.068,.067,.718,grain);
  a.box(nut,x,.874,-6.361,w+.056,.958,.105,grain);
  // A continuous shaped cover. Each depression is sewn into the roll
  // rather than a row of boxes. The crown turns back toward the wall.
  const path=[[-5.765,.519],[-5.724,.542],[-5.706,.592],[-5.736,.642],[-5.794,.656],[-6.11,.65],
   [-6.082,.708],[-6.075,.77],[-6.166,1.228],[-6.181,1.319],[-6.222,1.366],[-6.294,1.38],[-6.356,1.352],[-6.369,1.302]];
  const cushion=grid(35*5,path.length-1,(u,v,i,j)=>{
   const [z,y]=path[j],puff=.026*Math.abs(Math.sin(35*pi*u))**.68;
   return [w*(u-.5),y+(j>=3&&j<=5||j>=10?puff:0),z+(j<3||j>=6&&j<10?puff:0)];
  });
  a.add(cushion,'fabric',0x426663,x,0,0,1,1,1,linen);
  for(const s of sides){
   const dx=x+s*(w/2+.013);
   a.box(0x916744,dx,.531,-6.079,.026,.267,.756,grain);
   a.box(0x785336,dx,1.013,-6.222,.026,.712,.222,grain,[-.179,0,0]);
   a.metal(brass,dx,.669,-6.04,.037,.017,.679);
  }
  for(let j=0;j<=35;j++){
   const dx=x-w/2+j*w/35;
   a.line(0x6b887e,[dx,.771,-6.075],[dx,1.228,-6.166],.0028,'fabric');
  }
  solids.push([x-w/2-.033,x+w/2+.033,5.678,6.442,F,.685],[x-w/2-.033,x+w/2+.033,6.04,6.442,.685,1.414]);
 }
 function bentwood(a,index){
  const col=[0x9d5b31,0x8e512c,0x734126][index%3];
  for(const s of sides)for(const t of sides){
   const leg=new T.CylinderGeometry(.019,.011,.447,7);
   a.add(leg,'wood',col,.152*s,.22,.147*t,1,1,1,grain,[.181*t,0,.169*s]);
  }
  a.turn('wood',col,0,.442,0,[[0,-.025],[.206,-.025],[.221,-.008],[.214,.017],[0,.017]],18);
  a.turn('wood',col,0,.241,0,[[.19,-.009],[.198,0],[.19,.011],[.179,0],[.19,-.009]],16);
  a.add(new T.CircleGeometry(.194,20),'wood',white,0,.46,0,1,1,1,cane,[-H,0,0]);
  tube(a,'wood',col,[[-.185,.43,-.105],[-.191,.641,-.134],[-.166,.825,-.176],[0,.881,-.231],
   [.166,.825,-.176],[.191,.641,-.134],[.185,.43,-.105]],.018,21,7);
  tube(a,'wood',col,[[-.108,.449,-.172],[-.118,.632,-.182],[-.089,.756,-.213],
   [0,.791,-.231],[.089,.756,-.213],[.118,.632,-.182],[.108,.449,-.172]],.013,16,6);
 }
 function cup(a,x,y,z,full=true,side=1,n=12){
  const lip=[[.049,.071],[.044,.071]];
  a.turn('enamel',cream,x,y,z,[[0,0],[.029,0],[.042,.021],...lip,[.04,.027],[0,.021]],n);
  tube(a,'enamel',cream,[[x+.045*side,y+.059,z],[x+.065*side,y+.058,z],[x+.069*side,y+.04,z],
   [x+.057*side,y+.024,z],[x+.04*side,y+.023,z]],.0055,7,5);
  if(full){
   a.turn('pastry',0xcd8842,x,y+.061,z,[[.043,0],[.038,.001],[0,0]],n);
   a.turn('wood',0x622c0e,x,y+.0625,z,[[.038,0],[0,0]],n);
  }
 }
 // The inner cone shares its radius and slope with extraction(). The foot
 // has a recessed centre and an unglazed bearing ring on the slatted tray.
 function demitasse(a,x,y,z,side,n,band=false){
  const fine=n>=32;
  const lip=fine?[[.049,.0685],[.0487,.0698],[.0476,.0708],[.0465,.071],
   [.0453,.0708],[.0444,.07],[.0438,.0685]]:[[.049,.069],[.0465,.071],[.0438,.069]];
  a.turn('glaze',cream,x,y,z,[[0,.004],[.024,.004],[.025,0],[.029,0],[.029,.005],
   [.035,.009],[.042,.021],...lip,[.04,.027],[.036,.022],[0,.021]],n);
  tube(a,'glaze',cream,[[x+.046*side,y+.057,z],[x+.062*side,y+.059,z],[x+.071*side,y+.051,z],
   [x+.07*side,y+.036,z],[x+.058*side,y+.024,z],[x+.041*side,y+.022,z]],.0055,fine?17:9,fine?9:6);
  if(fine){
   a.turn('glaze',0xc7ad8b,x,y,z,[[.0291,.0001],[.0291,.002]],n);
   if(band)a.turn('glaze',moss,x,y,z,[[.0481,.061],[.0485,.0635]],n);
  }
 }
 function saucer(a,x,y,z,n,ivory=cream){
  shade(a,x,y,z,.245);
  a.turn('glaze',ivory,x,y,z,[[0,.002],[.044,.002],[.045,0],[.05,0],[.054,.005],
   [.09,.014],[.091,.017],[.089,.019],[.052,.009],[0,.009]],n);
  a.turn('glaze',moss,x,y,z,[[.083,.01755],[.081,.01701]],n);
 }
 function spoon(a,x,y,z){
  a.add(new T.SphereGeometry(1,9,5),'metal',nickel,x,y+.004,z-.044,.014,.004,.021);
  a.metal(nickel,x,y+.004,z+.021,.008,.004,.106,[-.045,0,0]);
 }
 function teaspoon(a,x,y,z){
  // Pressed bowl and flared handle touch at the heel and the round end.
  const bowl=grid(16,4,(u,v)=>{
   const t=2*pi*u;
   return [.014*v*Math.sin(t),.006*v*v,.021*v*Math.cos(t)];
  });
  a.add(bowl,'metal',nickel,x,y,z-.043);
  const stem=grid(8,8,(u,v)=>{
   const w=.004+.004*v**3,t=u*2*pi;
   return [w*Math.cos(t),(.0055+.003*Math.sin(pi*v))*(1-v)+.0009*(1+Math.sin(t)),
    .099*v-.023-.005*v**6*Math.cos(t)**2];
  });
  a.add(stem,'metal',nickel,x,y,z);
  shade(a,x,y,z-.043,.041,.068);shade(a,x,y,z+.069,.03,.038);
 }
 function cutGlass(a,x,z,h,fill){
  const glass=h<.15,r=glass?.039:h*.178,lip=glass?.046:r*.747,n=24;
  const shoulder=glass?[]:[[r,h*.49],[r*.59,h*.7],[r*.58,h*.86]];
  const inside=shoulder.slice().reverse().map(([w,t])=>[w-.0024,t]);
  shade(a,x,top,z,r*3.5);
  a.turn('crystal',0xc5dbd5,x,top,z,[[0,.003],[r*.87,0],[r,.005],[r,.012],...shoulder,
   [lip,h-.003],[lip,h-.001],[lip-.001,h],[lip-.0025,h-.001],...inside,[r-.003,.012],[0,.012]],n);
  const w=r-.003+(glass?.007*(fill-.012)/(h-.012):0);
  a.turn('water',0x9bc6c4,x,top,z,[[0,.012],[r-.003,.012],[w,fill+.002],
   [w-.002,fill+.0004],[w-.006,fill],[0,fill]],n);
 }
 function breakfast(c,x,z,i){
  const hero=i===5;
  if(hero||i===0)blooms(c,x-.054,top,z-.252,hero?7:4);
  if(hero||i===2||i===4){
   const u=x+(hero?.106:i===2?.038:-.098),v=z+(hero?.059:-.028),level=hero?.042:.061;
   saucer(c,u,top,v,hero?32:18);
   shade(c,u,top+.009,v,.102);
   demitasse(c,u,top+.009,v,i===4?-1:1,hero?32:16,hero);
   const radius=.04+(level-.027)/11;
   c.turn('pastry',0xb26e30,u,top+.009+level,v,[[radius,.001],[radius-.003,0],[0,0]],24);
   c.turn('wood',0x612f14,u,top+.0094+level,v,[[radius-.004,0],[0,0]],20);
   if(hero)c.turn('glaze',0xc39366,u,top+.009,v,[[.043,.061],[.0432,.063]],32);
   else teaspoon(c,u+.123,top,v);
  }
  if(i===1||hero){
   const u=x-(hero?.157:.055);
   shade(c,u,top,z,.374);shade(c,u,top+.01,z,.224,.152);
   c.turn('glaze',cream,u,top,z,[[0,.002],[.084,0],[.09,.003],[.142,.016],[.144,.021],[.14,.022],[.107,.01],[0,.01]],32);
   butterRoll(c,u,top+.01,z-.013,hero?-1.02:.39,3+i,hero);
  }
  if(hero||i===3){
   cutGlass(c,x+.111,z-.228,.29,.132);
   cutGlass(c,x+.294,z-.063,.112,.074);
  }
  if(hero){
   cutGlass(c,x+.229,z-.171,.213,.083);
   cutGlass(c,x-.29,z-.143,.112,.052);
   for(const y of [.0035,.0105])slab(c,'fabric',cream,x+.154,top+y,z+.231,.147,.007,.159,.011,linen);
   for(const dx of [.108,.118])c.add(cube,'fabric',moss,x+dx,top+.0143,z+.231,.004,.0005,.15);
   teaspoon(c,x+.157,top+.014,z+.223);
   const slip=grid(1,6,(u,v,k,j)=>[(u-.5)*.065,[.003,0,0,.005,.001,0,.002][j],(v-.5)*.127]);
   c.add(slip,'wood',white,x-.217,top,z+.208,1,1,1,[962,844,60,122],[0,.23,0]);
  }
  if(hero||i===3||i===6){
   const u=x-.035,v=z+(hero?.26:.115);
   c.box(cream,u,top+.002,v,.167,.004,.215,blank,[0,-.162,0]);
   c.add(plane,'wood',white,u,top+.0042,v,.167,.215,1,menu,[-H,-.162,0]);
  }
 }
 function carafe(a,x,y,z,h,short=false){
  const r=short?.039:h*.178;
  const profile=short?[[0,0],[r,0],[r*1.18,h],[r*1.1,h]]:[
   [0,0],[r*.89,0],[r,.017],[r,h*.49],[r*.58,h*.704],[r*.58,h*.86],[r*.747,h],[r*.69,h]];
  shade(a,x,y,z,r*3.47);
  a.turn('crystal',0xe1ebdf,x,y,z,profile,18);
  const fill=h*(short?.68:.48),w=r*(short?1.068:.941);
  a.turn('water',0xc6d2ca,x,y,z,[[r*.9,.009],[w,fill],[0,fill]],16);
  for(const [rw,t] of [[r*.947,.005],[profile.at(-2)[0],h],[w,fill]])
   a.turn('crystal',white,x,y+t,z,[[rw,-.002],[rw*.969,.002],[rw*.945,.001]],18);
 }
 function blooms(a,x,y,z,stems=7){
  shade(a,x,y,z,.173);
  a.turn('crystal',white,x,y,z,[[.032,0],[.049,.011],[.048,.091],[.022,.122],[.026,.144],[.021,.144]],14);
  a.turn('water',0xb5b991,x,y,z,[[.036,.006],[.046,.071],[0,.071]],14);
  for(let j=0;j<stems;j++){
   const t=j*2.4,u=x+.09*Math.cos(t),v=z+.09*Math.sin(t),h=y+.24+.047*Math.sin(5*t);
   a.line(0x657630,[x+.022*Math.sin(t),y+.016,z],[x,y+.13,z],.0019,'leaves');
   a.line(0x657630,[x,y+.129,z],[u,h,v],.0016,'leaves');
   for(let k=-1;k<=1;k++){
    const px=u+.024*k,pz=v+.019*Math.sin(t+k),py=h+.033*Math.cos(k+t);
    a.line(0x74843b,[u,h,v],[px,py,pz],.0011,'leaves');
    const flower=grid(10,1,(p,q)=>{
     const angle=2*pi*p,r=q*(.011+.004*Math.cos(angle*5));
     return [r*Math.cos(angle),q*.006,r*Math.sin(angle)];
    });
    a.add(flower,'enamel',k?0xfffbed:0xf5d075,px,py,pz,1,1,1,blank,[t,.4*k,.8]);
   }
  }
 }
 // Vary the browning over each ridge and let the bottom flatten onto
 // the plate. A common curved centre line keeps the laminated crust joined.
 function croissant(a,x,y,z,yaw=0,detail=false){
  const colors=[],seed=13*x+7*z;
  const g=grid(detail?105:24,detail?16:8,(u,v)=>{
   const t=2*u-1,q=v*2*pi,s=Math.sin(q),c=Math.cos(q);
   const phase=2*pi*(4.28*t+.41*t*t)+.48*Math.cos(q*2)+1.15*t*s+.23*Math.sin(t*12+seed);
   const joint=.5+.5*Math.cos(phase);
   const curl=Math.sin(t*1.54),side=1.14*t+.09,turn=1/Math.hypot(1,side);
   const crust=.0465*(1-t*t)**.65*(.83+.17*joint**.42)*(.99+.025*Math.sin(t*21+3*q+seed));
   const lift=Math.max(0,.91*s+.75);
   const tint=Math.min(1.08,.68+.31*joint**.56+.092*Math.sin(phase*2)+.036*Math.sin(99*t+7*c+seed));
   const edge=.68+.32*Math.min(1,lift*1.8);
   colors.push(tint*edge,(.58+.57*tint)*tint*edge,(.52+.55*tint)*tint*edge);
   return [.105*curl-side*turn*crust*c,
    .00035+crust*lift+.0058*t**6,
    .066*t*t+.008*t+.0022*Math.sin(7*t+seed)+turn*crust*c];
  });
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  a.add(g,'pastry',detail?0xf09f40:0xe6a04b,x,y,z,1,1,1,stone,[0,yaw,0]);
  if(detail){
   for(let j=-2;j<=2;j++){
    const t=j*.273,dx=.105*Math.sin(t*1.54),dz=.066*t*t+.008*t;
    shade(a,x+dx*Math.cos(yaw)+dz*Math.sin(yaw),y+.00022,z+dz*Math.cos(yaw)-dx*Math.sin(yaw),.134,.119);
   }
  }
 }
 function dining(root,m,b,c,solids,chairs){
  bench(b,solids);
  tables.forEach(([x,z],i)=>{
   const hero=i===5,r=.426;
   b.turn('metal',0x4d4134,x,F,z,[[.213,0],[.21,.025],[.13,.055],[.087,.059],[.061,.132],[.048,.148],
    [.041,.194],[.041,.61],[.073,.64],[.074,.681],[.162,.706]],16);
   b.turn('metal',brass,x,F,z,[[.048,.145],[.048,.178]],16);
   b.turn('enamel',0xcdb092,x,top,z,[[0,-.054],[r-.008,-.054],[r,-.045],[r,-.009],[r-.006,-.002],[0,-.002]],32);
   b.add(new T.CircleGeometry(r-.006,32),'enamel',0xe0c6ad,x,top,z,1,1,1,stone,[-H,0,0]);
   solids.push([x-.214,x+.214,-z-.214,-z+.214,F,top-.054]);
   solids.push([x-r,x+r,-z-.24,-z+.24,top-.054,top],[x-.24,x+.24,-z-r,-z+r,top-.054,top]);
   const seats=i<4?[[0,.726,pi]]:[[-.731,0,H],[.731,0,-H]];
   for(const [dx,dz,yaw] of seats){
    const a=batch(root,{wood:m.seat},'Bentwood chair '+(chairs.length+1),2);
    bentwood(a,i);
    const seat=a.finish();seat.rotation.y=yaw+.096*Math.cos(i*4+dx*3);
    seat.position.set(x+dx,F,z+dz);chairs.push(seat);
   }
   shade(b,x,F,z,1.278);shade(b,x,F+.0002,z,.629);
   if(m.pour)return breakfast(c,x,z,i);
   if(i%2||i===0)blooms(c,x-.054,top,z-.252);
   if(i!==3){
    shade(c,x+.106,top,z+.059,.248);
    c.turn('enamel',cream,x+.106,top,z+.059,[[.054,0],[.091,.014],[.091,.019],[.052,.009],[0,.009]],24);
    cup(c,x+.106,top+.009,z+.059,true,i%2?1:-1);spoon(c,x+.234,top,z+.073);
   }
   if(i%3!==0){
    shade(c,x-.157,top,z,.385);shade(c,x-.157,top+.01,z,.293,.182);
    c.turn('enamel',0xf8e9d0,x-.157,top,z,[[.086,0],[.144,.016],[.144,.022],[.109,.009],[0,.01]],28);
    croissant(c,x-.157,top+.01,z-.028,hero?-1.02:-.53,hero);
   }
   if(i===0||i===3||hero){
    carafe(c,x+.111,top,z-.228,.29);carafe(c,x+.229,top,z-.171,.213);
    carafe(c,x+.294,top,z-.063,.112,true);carafe(c,x-.29,top,z-.143,.112,true);
   }
   if(hero||i===2||i===3){
    c.box(cream,x-.035,top+.002,z+.256,.167,.004,.215,blank,[0,-.162,0]);
    c.add(plane,'wood',white,x-.035,top+.0042,z+.256,.167,.215,1,menu,[-H,-.162,0]);
    for(const y of [.0035,.0105])slab(c,'fabric',cream,x+.154,top+y,z+.231,.147,.007,.159,.011,linen);
    for(const dx of [.108,.118])c.add(cube,'fabric',moss,x+dx,top+.0143,z+.231,.004,.0005,.15);
    spoon(c,x+.157,top+.0146,z+.223);
    c.add(plane,'wood',cream,x-.205,top+.0006,z+.207,.077,.12,1,coast,[-H,.23,0]);
   }
  });
 }
 function cabinet(a,b,solids){
  const x=4.4,z=-3.84;
  slab(a,'wood',0x472316,x,.255,z,5.26,.162,.9,.215,grain);
  slab(a,'wood',espresso,x,.712,z,5.331,.802,.955,.22,grain);
  slab(a,'enamel',0x5e5148,x,bar-.033,z,5.4,.066,1.016,.248);
  slab(a,'metal',brass,x,bar-.075,z,5.366,.018,.989,.235);
  const rand=random(96);
  for(let j=-41;j<=41;j++)
   b.box(rand()>.6?0x996040:0x824727,x+j*.0593,.704,z+.481,.044,.75,.021,[262+rand()*410,140+rand()*52,59,180]);
  for(const s of sides){
   for(let j=1;j<=6;j++){
    const t=j*H/6;
    b.box(nut,x+s*(2.446+.226*Math.sin(t)),.704,z+.258+.226*Math.cos(t),.044,.75,.023,grain,[0,s*t,0]);
   }
   for(let j=-4;j<=3;j++)b.box(nut,x+s*2.673,.704,z+j*.061,.021,.75,.044,grain);
  }
  for(let j=0;j<7;j++){
   const dx=2.198+j*.734;
   a.box(nut,dx,.711,z-.479,.714,.74,.025,grain);
   b.line(brass,[dx-.106,.956,z-.53],[dx+.106,.956,z-.53],.011);
   for(const s of sides)b.line(brass,[dx+s*.1,.956,z-.53],[dx+s*.1,.956,z-.49],.009);
  }
  solids.push([1.7,7.1,3.332,4.348,F,bar]);
 }
 // A tapered sheet wrapped around the bend. Shift the seam across the
 // crown and flatten the lower arc directly on the paper or the plate.
 function butterRoll(b,x,y,z,yaw,seed,opened=false){
  const colors=[],width=.095+.009*Math.sin(seed),bend=.052+.009*Math.cos(seed);
  const g=grid(opened?63:26,opened?14:8,(u,v,i)=>{
   const t=opened?Math.max(-.51,(i-2)*1.51/61-.51):2*u-1;
   const q=2*pi*v,s=Math.sin(q),c=Math.cos(q);
   const seam=3.48*t+.32*t*t+.17*s+.15*c*t+.07*Math.sin(t*7+seed);
   const fold=(.5+.5*Math.cos(2*pi*seam))**.38;
   const r=(.043+.003*Math.sin(seed+1))*(1-t*t)**.71*(.92+.08*fold+.025*Math.sin(3*q+17*t+seed));
   const a=.78*t+.09*Math.sin(3*t),f=opened&&!i?0:r;
   const toast=.47+.46*fold+.12*Math.sin(t*13+c*5+seed)-.2*Math.max(0,-s);
   if(opened&&i<=1)colors.push(1.12,1.65,2.5);
   else colors.push(toast,toast**1.39,toast**1.72);
   return [width*t-f*c*Math.sin(a),Math.max(0,.72*r+f*s)+.004*t**6,
    bend*t*t+.005*t+f*c*Math.cos(a)];
  });
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(opened){
   for(let j=0;j<=14;j++){
    const t=2*pi*j/14;
    g.attributes.uv.setXY(j*64,(278-303)/458,.5);
    g.attributes.uv.setXY(j*64+1,(278-303+16*Math.cos(t))/458,.5+.48*Math.sin(t));
   }
  }
  b.add(g,'pastry',[0xf9b962,0xef9c4c,0xfac578][seed%3],x,y,z,1,1,1,[303,988,458,33],[0,yaw,0]);
  return g.index.count;
 }
 function pastryTray(b,stock,x,y,z,slot){
  const paper=grid(8,6,(u,v,i,j)=>{
   const corner=Math.abs(2*u-1)*Math.abs(2*v-1);
   return [(u-.5)*.526,corner**7*(.008+.005*Math.cos(i+j+slot)),(v-.5)*.452];
  });
  b.add(paper,'fabric',0xf4e4c8,x,y,z,1,1,1,linen);
  const rolls=slot===1||slot===3;
  for(let k=0;k<6;k++){
   if(slot===3&&k>3||slot===1&&k===4||!rolls&&(slot+k)%4===0)continue;
   const seed=slot*7+k,dx=x+(k%2?1:-1)*.125+.016*Math.sin(seed*2);
   const dz=z+.141*(Math.floor(k/2)-1)+.006*Math.cos(seed*5);
   if(rolls){
    stock.serving=butterRoll(stock,dx,y,dz-.019,.29*Math.sin(seed*1.92),seed);
    continue;
   }
   const r=.063+.005*Math.sin(seed),berry=slot===0||slot===4?0x593636:0xc33a21;
   shade(b,dx,y,dz,.176);
   b.turn('pastry',k%2?0xc28447:0xe7ae62,dx,y,dz,[[r*.78,0],[r,.032],[r*.95,.037],[r*.85,.033]],14);
   b.turn('pastry',slot===4?0x673523:0xffdda0,dx,y,dz,[[r*.91,.032],[r*.77,.043],[0,.046]],12);
   for(let j=0;j<2+(seed%2);j++){
    const a=seed+j*2.36;
    b.turn('pastry',berry,dx+.023*Math.cos(a),y+.042,dz+.023*Math.sin(a),[[.016,0],[.017,.011],[.012,.019],[0,.023]],7);
   }
  }
  if(slot===3){
   // Spring tongs rest on both flattened tips and the bent return.
   for(const s of sides){
    b.metal(nickel,x-.099,y+.001,z+.147+s*.028,.065,.002,.026);
    b.metal(nickel,x+.023,y+.002,z+.147+s*.02,.188,.004,.011,[0,s*.086,0]);
   }
   b.metal(nickel,x+.116,y+.002,z+.147,.012,.004,.031);
  }
 }
 function bakery(a,b,solids,stock){
  const x=2.856,z=-3.84;
  a.metal(ink,x,bar+.025,z,1.823,.05,.765);
  const glass=grid(1,14,(u,v)=>[u-.5,.048+.551*Math.sin(v*H),-.31+.697*Math.cos(v*H)]);
  b.add(glass,'crystal',white,x,bar,z,1.789,1,1);
  const end=grid(1,14,(u,v)=>[0,.048+.551*u*Math.sin(v*H),-.31+.697*u*Math.cos(v*H)]);
  for(const s of sides){
   b.add(end,'crystal',white,x+s*.897,bar,z);
   const path=Array.from({length:7},(_,i)=>[x+s*.903,bar+.048+.551*Math.sin(i*H/6),z-.31+.697*Math.cos(i*H/6)]);
   tube(a,'metal',bronze,path,.018);
   a.metal(bronze,x+s*.903,bar+.32,z-.31,.036,.556,.038);
  }
  a.metal(bronze,x,bar+.598,z-.309,1.826,.041,.124);
  b.add(cube,'bulb',cream,x,bar+.576,z-.267,1.728,.012,.023);
  a.metal(nickel,x,bar+.312,z-.051,1.79,.024,.532);
  b.add(cube,'bulb',cream,x,bar+.298,z+.189,1.73,.011,.016);
  for(let level=0;level<2;level++)for(let j=-1;j<=1;j++){
   const dx=x+j*.576,h=bar+(level?.324:.05),dz=z+(level?-.055:0);
   b.add(cube,'enamel',cream,dx,h+.009,dz,.549,.018,.476);
   if(stock){pastryTray(b,stock,dx,h+.018,dz,j+1+3*level);continue;}
   for(let k=0;k<6;k++){
    const u=dx+.246*((k%2)-.5),v=dz+.138*(Math.floor(k/2)-1.15);
    if(j===(level?-1:0))croissant(b,u,h+.018,v,.24*Math.sin(level+k*3.72));
    else{
     const berry=j===1?0xa43d24:0x703128;
     b.turn('pastry',level?0xda903a:0xc66c2c,u,h+.018,v,[[.064,0],[.069,.032],[.054,.056],[0,.06]],10);
     b.turn('pastry',cream,u,h+.066,v,[[.047,0],[.037,.024],[0,.031]],9);
     b.turn('pastry',berry,u,h+.092,v,[[.023,0],[.018,.014],[0,.018]],8);
    }
   }
  }
  solids.push([x-.922,x+.922,3.45,4.224,bar,bar+.62]);
 }
 function backBar(a,b,solids){
  const rand=random(605);
  a.box(espresso,4.78,.627,-6.143,8.162,.903,.591,grain);
  a.box(0x7d6a59,4.78,1.117,-6.129,8.231,.077,.689,stone);
  solids.push([.663,8.896,5.784,6.472,F,1.156]);
  for(let j=0;j<11;j++){
   const x=1.079+j*.74;
   a.box(rand()>.55?0x9d6139:nut,x,.66,-5.826,.726,.797,.052,[262+rand()*281,140+rand()*54,201,175]);
   b.metal(brass,x,.972,-5.776,.211,.025,.054);
  }
  for(const [dx,w] of [[1.865,2.236],[7.136,3.252]]){
   for(const s of sides)a.metal(ink,dx+s*(w/2-.072),1.928,-6.235,.034,1.537,.034);
   for(let j=0;j<3;j++){
    const y=1.481+j*.44;
    a.box(0x83522e,dx,y-.021,-6.266,w,.042,.365,grain);
    b.add(cube,'bulb',cream,dx,y-.046,-6.129,w-.08,.009,.031);
    for(const s of sides)b.line(ink,[dx+s*(w/2-.072),y-.242,-6.43],[dx+s*(w/2-.072),y-.046,-6.115],.013);
    for(let i=0;i<Math.floor((w-.26)/.152);i++){
     if(rand()<.087)continue;
     const x=dx-w/2+.214+i*.152,z=-6.25+rand()*.055;
     if(j===2||i%5===0){
      const h=.255+rand()*.11;
      b.turn('enamel',[0x46301c,0x405037,0x763c24,0xb67838][i%4],x,y,z,
       [[.054,0],[.054,h*.69],[.021,h*.801],[.019,h]],8);
      b.turn('metal',i%2?brass:ink,x,y+h,z,[[.021,-.019],[.021,.005],[0,.005]],8);
      b.add(plane,'wood',white,x,y+.116,z+.055,.086,.116,1,label);
     }else if(j===1){
      b.box([0xd0a371,teal,0x9e5b3c][i%3],x,y+.103,z,.135,.206,.117,linen);
      b.add(plane,'wood',white,x,y+.09,z+.059,.082,.092,1,label);
      b.box(ink,x,y+.213,z,.134,.014,.081);
     }else{
      for(let k=0;k<2+i%2;k++)
       b.turn('enamel',cream,x,y+k*.071,z,[[.054,0],[.039,.068],[.036,.076],[0,.076]],8);
     }
    }
   }
   solids.push([dx-w/2,dx+w/2,6.08,6.449,1.156,2.744]);
  }
  for(let i=0;i<2;i++){
   const x=3.69+i*1.124;
   a.box(0xad8250,x,2.474,-6.416,1.081,1.427,.077);
   a.add(plane,'wood',white,x,2.474,-6.375,1.02,1.367,1,[262+256*i,647,243,334]);
  }
  // Inset sink and raised draining board.
  a.metal(nickel,4.136,1.16,-6.112,.978,.019,.521);
  a.metal(0x565556,4.136,1.171,-6.097,.912,.006,.449);
  tube(b,'metal',nickel,[[4.14,1.16,-6.389],[4.14,1.432,-6.389],[4.14,1.529,-6.242],
   [4.14,1.454,-6.113],[4.14,1.391,-6.113]],.015);
  for(let i=0;i<9;i++)a.metal(nickel,4.728+i*.061,1.163,-6.119,.021,.018,.47);
  for(const x of [1.416,7.239]){
   b.turn('wood',0xb67e42,x,1.156,-6.058,[[.169,0],[.244,.096],[.22,.096],[.157,.024],[0,.024]]);
   for(let i=0;i<8;i++){
    const y=i<6?1.236:1.31,r=i<6?.137:.063;
    b.add(new T.SphereGeometry(1,8,5),'pastry',i%3?0xf4961b:0xd4bf54,x+r*Math.cos(i*pi/3),y,-6.058+r*Math.sin(i*pi/3),.063,.064,.064,stone);
   }
  }
 }
 function register(b,solids){
  const x=4.128,z=-3.599;
  b.metal(ink,x,bar+.026,z,.344,.052,.216);
  b.metal(nickel,x,bar+.121,z,.061,.172,.061);
  b.metal(ink,x,bar+.243,z,.39,.246,.041,[-.228,0,0]);
  b.add(plane,'display',white,x,bar+.263,z+.02,.329,.055,1,display,[-.228,0,0]);
  b.metal(ink,x,bar+.026,z+.18,.148,.052,.121);
  for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)
   b.metal(i===2&&j===1?0x51a445:nickel,x+j*.038,bar+.057,z+.152+i*.032,.031,.01,.024);
  solids.push([x-.195,x+.195,3.358,3.722,bar,bar+.372]);
 }
 // Review only. Use two reusable indexed surfaces for the two heads.
 // Bounds cover the whole stroke, including the detached final beads.
 const prime=.61,release=2.92,depressurize=.42;
 const pumpPressure=t=>Math.min(1,t/prime,Math.max(0,(release+depressurize-t)/depressurize));
 const pickup={x:4.56,y:bar+.009,z:-3.51};
 function extraction(root,m,x,z,needles,customer){
  function pair(name,finish,columns,rows,lo,hi,r){
   const b=batch(root,m,name,3);
   const lathe=grid(columns,rows,(u,v)=>[r*Math.sin(2*pi*u),lo+(hi-lo)*v,r*Math.cos(2*pi*u)]);
   for(const s of sides)b.add(lathe,finish,white,s*.204,0,0);
   const node=b.finish(),mesh=node.children[0],g=mesh.geometry;
   node.position.set(x,bar+.259,z);
   for(const a of Object.values(g.attributes))a.setUsage(T.DynamicDrawUsage);
   mesh.visible=false;g.computeBoundingBox();
   return node;
  }
  const seam=new T.Vector3(),endNormal=new T.Vector3();
  const flow=pair('Twin pour','pour',12,16,-.086,.002,.006);
  const crema=pair('Crema level','foam',28,12,-.004,.002,.045);
  // The left cup is the paid order. Exchange it and its own meniscus
  // together at the till. Keep both stations in the culling bounds.
  const swap=new T.Vector3(pickup.x-(x-.204),pickup.y-(bar+.151),pickup.z-z);
  const bounds=crema.children[0].geometry;
  bounds.boundingBox.union(bounds.boundingBox.clone().translate(swap));
  bounds.boundingBox.getBoundingSphere(bounds.boundingSphere);
  const cupMesh=customer.children[0];
  customer.userData.travel=swap;
  function surface(node,columns,rows,sample){
   const g=node.children[0].geometry,{position,color}=g.attributes;
   let k=0;
   for(const s of sides)for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    sample(position,color,k++,s,-2*pi*i/columns,j/rows);
   }
   position.needsUpdate=color.needsUpdate=true;
   g.computeVertexNormals();
   const normal=g.attributes.normal;
   for(let i=0;i<normal.count;i+=columns+1){
    seam.fromBufferAttribute(normal,i).add(endNormal.fromBufferAttribute(normal,i+columns)).normalize();
    normal.setXYZ(i,seam.x,seam.y,seam.z);
    normal.setXYZ(i+columns,seam.x,seam.y,seam.z);
   }
  }
  const clamp=v=>T.MathUtils.clamp(v,0,1);
  // Flow begins above half pressure. Integrate the rising and falling
  // ramps, then delay delivery by the approximate free-flight time.
  const start=prime/2,cut=release+depressurize/2;
  const ramp=(a,b,t)=>{const u=clamp((t-a)/(b-a));return .5*u*u*(b-a)+Math.max(0,t-b);};
  const dose=t=>ramp(start,prime,t)-ramp(release,cut,t);
  const travel=t=>t*(.322+4.905*t);
  const total=dose(cut),last=cut+.105,hit=last+Math.sqrt(2*.047/9.81);
  // Lift clear of the lip before moving the paid cup into the guest space.
  const handoff=customer.userData.handoff=new T.Vector3(0,.28,.57);
  bounds.boundingBox.union(bounds.boundingBox.clone().translate(handoff));
  bounds.boundingBox.getBoundingSphere(bounds.boundingSphere);
  const shift=new T.Vector3();
  let lastTime,lastPower,lastReady,lastReset;
  function pour(t,powered,ready,reset=0){
   const carry=reset>.10;
   ready=ready||carry;
   if(t===lastTime&&powered===lastPower&&lastReady===ready&&lastReset===reset)return;
   lastReset=reset;
   lastTime=t;lastPower=powered;lastReady=ready;
   if(ready){
    shift.copy(swap);
    if(carry){
     const age=.9-reset;
     const ease=k=>k*k*(3-2*k);
     shift.y+=handoff.y*ease(clamp(age/.68));
     shift.z+=handoff.z*ease(clamp((age-.13)/.67));
    }
    cupMesh.position.copy(shift);
   }
   else cupMesh.position.set(0,0,0);
   const level=ready?1:clamp(dose(t-.1)/total)*(t<hit?.9995:1);
   // Inner porcelain wall rises from radius .040 to .044 over .044 m.
   // Invert the volume of this truncated cone, with 10 mm headroom.
   const radius=Math.cbrt(.04**3+level*((.04+.034/11)**3-.04**3));
   const rise=11*(radius-.04),gap=.081-rise;
   crema.position.y=bar+.178+rise;
   const wet=crema.children[0].visible=level>0;
   const age=Math.max(0,t-start),tail=Math.max(0,t-cut);
   const bead=t>=cut+.073;
   const strength=powered?clamp((age-.1)*8)*clamp((cut+.074-t)*10):0;
   const splash=powered&&t>=hit?Math.exp(-36*(t-hit)):0;
   const dent=.0023*strength+.0017*splash;
   if(wet)surface(crema,28,12,(p,col,k,s,a,u)=>{
    const r=u*(radius+.00045),swirl=a*3+u*13+s*.8;
    const wave=.00045*(strength+splash)*Math.sin(26*u-32*t+.15*Math.sin(swirl))*Math.sin(pi*u);
    const y=.0011*u**15-dent*Math.exp(-65*u*u)+wave;
    const served=ready&&s<0;
    p.setXYZ(k,.204*s+r*Math.sin(a)+(served?shift.x:0),y+(served?shift.y:0),r*Math.cos(a)+(served?shift.z:0));
    const vein=Math.sin(swirl+Math.sin(a*5+u*24)+3*level)*Math.sin(a*4+u*31);
    const toast=.71+.28*vein*u-.4*u**12-.47*strength*Math.exp(-15*u*u);
    col.setXYZ(k,.78*toast,.34*toast**2,.079*toast**2);
   });
   // During shutoff the trailing end falls free. Surface tension holds
   // the last bead at the outlet before its gravity-only descent.
   const active=powered&&t>start&&t<hit;
   flow.children[0].visible=active;
   if(!active)return;
   const head=Math.min(gap+dent+.0003,travel(age)),end=Math.min(head,travel(tail));
   const drop=bead?.0027*clamp((t-cut-.073)/.027):0;
   surface(flow,12,16,(p,col,k,s,a,u)=>{
    const d=bead?4.905*Math.max(t-last,0)**2+drop*(1-1.33*Math.cos(u*pi)):end+(head-end)*u;
    const flight=(Math.sqrt(.322**2+19.62*Math.max(0,d))-.322)/9.81;
    const source=t-flight,feed=clamp(2*pumpPressure(source)-1);
    const phase=source*34+s;
    const r=bead?drop*Math.sin(u*pi):(.00026+.00245*Math.sqrt(feed))*
     Math.sqrt(.322/(.322+9.81*flight))*(1+.084*Math.sin(phase));
    const sway=Math.max(0,d)*.018;
    p.setXYZ(k,.204*s+r*Math.sin(a)+sway*Math.sin(phase*.59),-d,r*Math.cos(a)+sway*Math.sin(phase*.43));
    const stain=.68+.21*Math.sin(a*3+phase*.32)+.31*level;
    col.setXYZ(k,.31*stain,.071*stain,.018*stain);
   });
  }
  return {needles,flow,crema,pour,customer,elapsed:null,ready:false,reset:0};
 }
 function machine(root,m,b,solids){
  const x=5.343,z=-3.86;
  const customer=m.pour&&batch(root,m,'House coffee · teal band',3);
  const spares=m.takeaway&&batch(root,m,'Clean demitasses',3);
  if(customer)saucer(b,pickup.x,bar,pickup.z,spares?48:28,spares?0xc6bbae:cream);
  for(const s of sides)for(const t of sides)
   b.turn('metal',ink,x+s*.443,bar,z+t*.22,[[.033,0],[.033,.044]],10);
  slab(b,'metal',nickel,x,bar+.089,z,1.044,.094,.596,.049);
  slab(b,'metal',teal,x,bar+.256,z+.173,1.044,.255,.26,.049);
  slab(b,'metal',nickel,x,bar+.437,z,1.044,.136,.596,.049);
  b.metal(ink,x,bar+.14,z-.141,.888,.009,.268);
  for(let j=-18;j<=18;j++)b.metal(nickel,x+j*.024,bar+.147,z-.14,.009,.008,.265);
  for(const s of sides){
   const u=x+s*.204;
   const facets=m.pour?32:16;
   b.turn('metal',brass,u,bar,z-.154,[[.046,.299],[.079,.316],[.078,.349],[.059,.36],[.056,.372]],facets);
   b.turn('metal',nickel,u,bar,z-.154,[[.012,.259],[.017,.28],[.061,.293],[.061,.301],[.049,.312]],facets);
   if(m.pour){
    // Rolled chrome group rim, seal and a recessed outlet. The lower
    // lip stays at the leading edge used by the extraction study.
    b.turn('metal',nickel,u,bar,z-.154,[[.077,.316],[.080,.318],[.080,.322],[.078,.324]],32);
    b.turn('metal',ink,u,bar,z-.154,[[.060,.304],[.061,.307]],32);
    b.turn('metal',nickel,u,bar,z-.154,[[.008,.258],[.012,.259]],24);
    b.turn('metal',ink,u,bar,z-.154,[[0,.260],[.004,.26],[.004,.259],[.008,.258]],24);
   }
   b.line(nickel,[u,bar+.304,z-.15],[u+.014*s,bar+.301,z-.259],.009);
   b.line(ink,[u+.014*s,bar+.301,z-.259],[u+.046*s,bar+.279,z-.382],.016);
   if(customer)demitasse(s<0?customer:b,u,bar+.151,z-.154,s,48,s<0);
   else cup(b,u,bar+.151,z-.154,false,s);
   const steam=x+.424*s;
   if(m.pour){
    b.turn('metal',nickel,steam,bar,z-.154,[[.011,.346],[.019,.351],[.02,.362],[.025,.369]],16);
    const axis=new T.Vector3(-s*.042,.084,.066).normalize();
    const tilt=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
    b.turn('metal',nickel,steam+s*.066,bar+.159,z-.23,[[.003,-.006],[.01,-.005],[.012,.009],[.009,.015]],14,tilt);
   }
   tube(b,'metal',nickel,[[steam,bar+.372,z-.154],[steam,bar+.309,z-.13],
    [steam+s*.024,bar+.243,z-.164],[steam+s*.066,bar+.159,z-.23]],.009);
   b.line(ink,[steam,bar+.439,z-.296],[steam,bar+.439,z-.365],.033);
   b.line(brass,[u,bar+.424,z-.296],[u,bar+.424,z-.318],.039);
   b.add(new T.CircleGeometry(.034,20),'wood',white,u,bar+.424,z-.319,1,1,1,dial,[0,pi,0]);
   b.add(cube,'display',white,x+s*.064,bar+.414,z-.301,.022,.014,.009);
   b.line(brass,[x-.438,bar+.541,z+s*.233],[x+.438,bar+.541,z+s*.233],.008);
   for(const t of sides)b.line(brass,[x+t*.438,bar+.5,z+s*.233],[x+t*.438,bar+.541,z+s*.233],.007);
  }
  for(let j=-2;j<=2;j++){
   if(customer)demitasse(spares||b,x+j*.161,bar+.505,z+.064,1,14);
   else cup(b,x+j*.161,bar+.505,z+.064,false);
  }
  for(let j=0;j<6;j++)b.metal(nickel,x,bar+.182+j*.028,z+.303,.697,.01,.004);
  b.add(plane,'lettering',white,x,bar+.438,z+.301,.566,.086,1,sign);
  // Grinder with a transparent hopper over a visible fill of beans.
  const gx=x+.831;
  b.turn('metal',ink,gx,bar,z,[[.147,0],[.146,.036],[.088,.066],[.089,.292],[.124,.334],[.106,.409],[0,.409]],16);
  b.turn('crystal',white,gx,bar,z,[[.069,.408],[.162,.564],[.161,.702]],16);
  const hopper=new T.LatheGeometry([[.062,.409],[.141,.568],[.141,.621],[0,.594]].map(([r,h])=>new T.Vector2(r,h)),18);
  b.add(hopper,'wood',white,gx,bar,z,1,1,1,beans);
  b.turn('metal',ink,gx,bar,z,[[.169,.7],[.169,.723],[0,.723]],16);
  b.metal(nickel,gx,bar+.288,z-.128,.114,.067,.113);
  b.line(nickel,[gx,bar+.284,z-.154],[gx,bar+.2,z-.167],.029);
  b.turn('metal',nickel,gx,bar,z-.167,[[.054,0],[.045,.139],[.04,.139],[.04,.012],[0,.01]],12);
  solids.push([x-.523,x+.523,3.554,4.26,bar,bar+.581],[gx-.169,gx+.169,3.691,4.09,bar,bar+.723]);
  const needles=sides.map(s=>{
   const n=batch(root,m,'Group pressure '+(s===1?'right':'left'),3);
   n.metal(ink,0,.014,0,.0027,.033,.002);
   const node=n.finish();node.position.set(x+s*.204,bar+.424,z-.321);return node;
  });
  if(customer){
   const order=extraction(root,m,x,z-.154,needles,customer.finish());
   if(spares){order.rack=spares.finish().children[0].geometry;order.foot=m.foot;}
   return order;
  }
  const pump=batch(root,m,'Twin pour',3);
  for(const s of sides)pump.line(0x632c14,[s*.204,0,0],[s*.204,-.064,0],.0045,'enamel');
  const flow=pump.finish();flow.position.set(x,bar+.261,z-.154);
  const fill=batch(root,m,'Crema level',3);
  for(const s of sides)fill.turn('enamel',0xb66b32,s*.204,0,0,[[.04,0],[0,0]],12);
  const crema=fill.finish();crema.position.set(x,bar+.18,z-.154);
  return {needles,flow,crema,elapsed:null,ready:false};
 }
 function counter(root,m,b,c,solids){
  const stock=m.pour&&batch(root,m,'Butter croissants',3);
  cabinet(b,c,solids);bakery(b,c,solids,stock);backBar(b,c,solids);register(c,solids);
  if(stock){
   const mesh=stock.finish().children[0],g=mesh.geometry;
   const serving=stock.serving,capacity=g.index.count/serving;
   root.userData.tray={mesh,capacity,count:capacity,day:null,set(count){
    this.count=count;g.setDrawRange(0,serving*count);mesh.visible=count>0;
   }};
  }
  return machine(root,m,c,solids);
 }
 function streetContext(a){
  const rand=random(60);
  // Only the isolated Workshop needs street context in the reverse view.
  a.box(0xad937a,0,6.02,-.194,22,3.84,.38);
  for(let j=0;j<38;j++)for(let i=-32;i<=32;i++)
   a.add(plane,'wood',[0x944431,0xa65139,0xb5634e,0x804134][Math.floor(rand()*4)],(i+.5*(j%2))*.336,
    4.15+j*.101,.001,.327,.092,1,stone);
  for(let i=-3;i<=3;i++){
   const x=i*2.782;
   a.box(ink,x,6.413,.024,1.447,1.95,.05);
   for(const s of sides)for(const t of sides)a.metal(0x52615e,x+s*.337,6.413+t*.46,.063,.63,.875,.027);
   a.box(0xd6c4ae,x,5.363,.082,1.639,.144,.229);
  }
  for(let i=-10;i<=10;i++)for(let j=0;j<4;j++)
   a.box(rand()>.5?0xb6aa9f:0xb8afa6,i*1.199,.075,(j+.5)*1.199,1.193,.15,1.193);
  a.box(0x7a7775,0,-.008,14,50,.12,18.43);
  a.box(0xb9a38a,0,.075,21.82,50,.15,4.16);
  for(let i=-3;i<=3;i++){
   const x=i*7;
   a.box(i%2?0xaf654a:0xcea17f,x,6,24,7,12,1);
   a.box(0x314b45,x,3,23.26,6.88,.72,.55);
   a.box(0x404443,x,1.476,23.356,6.46,2.207,.321);
   for(let j=0;j<3;j++)for(const s of sides)
    a.box(0x45504f,x+s*1.582,5+j*2.984,23.437,1.536,1.855,.24);
  }
  a.finish();
 }
 function setDoor(root,value){
  const angle=T.MathUtils.clamp(value,0,1)*pi*.54,node=root.userData.leaves[0],{v,w,base}=doors[0];
  node.rotation.y=angle;node.position.set((Math.cos(angle)-1)*w/2,base,-v-Math.sin(angle)*w/2);
 }
 // A paid drink stays with the machine through an outage or a trip out
 // of range. Only the guest who paid can collect it in this local game.
 let active=null;
 function pumpState(d){
  const {needles,flow,crema,elapsed}=d.pump,t=elapsed??0;
  const pressure=d.powered?pumpPressure(t):0;
  for(const node of needles)node.rotation.z=d.powered?-.86+pressure*2.12:-2.16;
  if(d.pump.pour){
   d.pump.customer.children[0].visible=!d.pump.order&&!d.pump.empty&&(!d.pump.reset||d.pump.reset>.10);
   return d.pump.pour(t,d.powered,d.pump.ready,d.pump.reset);
  }
  const level=d.pump.ready?1:T.MathUtils.clamp((t-.481)/2.45,0,1);
  crema.children[0].visible=level>0;crema.position.y=bar+.18+.031*level;
  flow.children[0].visible=pressure>.733&&level<1;
  flow.scale.y=1.27-.469*level;
 }
 function update(dt){
  if(!Number.isFinite(dt))return;
  globalThis.CoffeePickup?.update(dt);
  if(!active)return;
  const pump=active.pump;
  // Collection and setting a clean cup on the rack need no power.
  if(pump.reset){
   pump.reset=Math.max(0,pump.reset-Math.max(0,dt));
   pumpState(active);if(!pump.reset)active=null;
   return;
  }
  if(!active.powered)return;
  pump.elapsed+=Math.max(0,dt);
  if(pump.elapsed>=3.46){pump.elapsed=null;pump.ready=true;}
  pumpState(active);
  if(pump.elapsed==null){
   pump.service?.serve();
   active=null;
  }
 }
 function setPower(root,powered,dusk=0){
  const d=root.userData;
  if(d.tray&&d.tray.day!==null&&d.tray.day!==weather.day&&powered){
   d.tray.set(d.tray.capacity);d.tray.day=weather.day;
  }
  d.powered=!!powered;d.current.value=Number(d.powered);
  d.display.emissiveIntensity=powered?1.37:0;
  d.bulb.emissiveIntensity=powered?1.83:0;
  d.lettering.emissiveIntensity=powered?.124+.69*T.MathUtils.clamp(dusk,0,1):0;
  if(!powered&&d!==active)d.pump.elapsed=null;
  pumpState(d);
  for(const node of d.chairs){
   const box=node.userData.screenBounds;
   if(box){box.min.copy(node.position).addScalar(-1);box.max.copy(node.position).addScalar(1);}
  }
 }
 function build(room=null){
  const root=new T.Group(),solids=[],chairs=[],m=finishes(room);
  const a=batch(root,m,'Shopfront, canopy and shell',1);
  const b=batch(root,m,'Banquette, service bar and dining room',2);
  const c=batch(root,m,'Pastries, service and instruments',3);
  frontage(a,c,solids,!!room);roomShell(a,b,solids);sidesOfRoom(b,c,solids);dining(root,m,b,c,solids,chairs);
  const pump=counter(root,m,b,c,solids);
  const leaves=[door(batch(root,m,doors[0].name,1))];
  for(const phase of [a,b,c])phase.finish();
  if(!room)streetContext(batch(root,m,'Workshop context',1));
  root.name=title;
  Object.assign(root.userData,{chairs,solids,pump,leaves,display:m.display,current:m.current,bulb:m.bulb,lettering:m.lettering});
  setPower(root,true);setDoor(root,0);return root;
 }
 function windows(block,M,center){
  const glass=Glazing.surface(shopGlazing(false,null,true));
  glass.customProgramCacheKey=()=>'mare-fixed-glass';
  const holder={...lrect(M,center-8.575,center+8.575,-.034,.104),y0:.61,h:3.25,
   block,glazing:true,parts:[],modified:new Map(),sashes:[]};
  block.bld.push(holder);(block.lightsGlazing||=[]).push(holder);
  for(const [x,w,lo,hi] of panes){
   const u=center+x;
   const part=partBox(lrect(M,u-w/2,u+w/2,.029,.041),lo,hi,'glass',glass);
   part.paneKey='mare-'+holder.parts.length;part.side='W';holder.parts.push(part);
   const g=new T.PlaneGeometry(w,hi-lo).translate(u,(lo+hi)/2,-.035).applyMatrix4(M);
   if(!holder.glassProxy)g.aperture=holder.glassProxy={};
   collectBuildingProxy(block,architecturalGlass(true),g);
  }
  // The rail belongs to the same proxy stream as its 17 fixed lights.
  holder.parts.push(partBox(lrect(M,center-8.575,center+8.575,-.034,.104),2.786,2.86,'frame',MAT.darkMetal));
  const rail=new T.BoxGeometry(17.15,.074,.138).translate(center,2.823,-.035).applyMatrix4(M);
  rail.aperture=holder.frameProxy={};
  collectBuildingProxy(block,MAT.darkMetal,rail);
 }
 function place(block,M,u0,u1,depth){
  const center=(u0+u1)/2,yaw=Math.atan2(M.elements[8],M.elements[10]);
  const room=shopLightingRoom(M,u0,u1,depth);
  weatherCeilings.push({...lrect(M,u0,u1,-.08,depth),h:3.67});
  (block.shopFloors||=[]).push({...lrect(M,u0,u1,-.19,depth),y:F,y0:.148,h:F});
  const root=room.mare=build(room),d=root.userData;
  root.position.copy(lpt(M,center,0));root.rotation.y=yaw;
  scene.add(root);root.updateMatrixWorld(true);
  if(d.pump.rack){
   d.pump.service=CoffeePickup.install(root,pickup,()=>pumpState(d));
  }
  windows(block,M,center);
  for(const [x0,x1,v0,v1,lo,hi] of d.solids)addRoomCollider(block,M,center+x0,center+x1,v0,v1,hi,lo);
  for(const [x,y,z] of lamps){
   const p=lpt(M,center+x,-z);
   INTERIORS.emitters.push({x:p.x,y,z:p.z,colour:0xffdfb5,intensity:1.12,reach:5.5});
  }
  const bakery=lpt(M,center+2.856,3.789);
  INTERIORS.emitters.push({x:bakery.x,y:1.748,z:bakery.z,colour:0xffd18d,intensity:.55,reach:1.91,display:true});
  const {v,base,w,h,kind}=doors[0],entry=registerDoor(M,center,v,base,w,h,kind);
  entry.model=d.leaves[0];scene.add(entry.model);syncDoorMesh(entry);
  globalThis.CityView?.screen(entry.model,new T.Box3().setFromObject(entry.model).expandByScalar(w),1);
  for(const node of d.chairs){
   const heading=yaw+node.rotation.y;
   scene.attach(node);
   const {x,y,z}=node.position;
   registerLooseFixture(node,'seat',x,y,z,heading,[.456,.9,.504],6);
   node.userData.screenBounds=new T.Box3().setFromObject(node);
   globalThis.CityView?.screen(node,node.userData.screenBounds,2);
  }
  const coffee=lpt(M,center+4.128,2.94),pastry=lpt(M,center+2.115,2.94);
  if(globalThis.Retail)Retail.row(M,u0,u1,depth,F,[4.128,2.94],[[2.115,2.94,{name:'Croissant',price:3}],[5.44,2.94,{name:'House coffee',price:4}]]);
  const status=()=>d.pump.service?.status()||(d.pump.ready?'COLLECT COFFEE':d.pump.reset?'CHANGING CUP':d.pump.elapsed===null?'BUY COFFEE · $4':
   !d.powered?'AWAITING POWER':'POURING COFFEE');
  worksPanel(coffee.x,F,coffee.z,status,()=>{
   if(d.pump.reset||d.pump.service?.blocked(player))return;
   if(d.pump.ready){
    d.pump.ready=false;
    if(d.pump.customer){d.pump.reset=.9;active=d;}
    player.hp=Math.min(100,player.hp+5);
    pumpState(d);toast('House coffee',1400);return;
   }
   if(d.pump.elapsed!==null){toast(d.powered?'Still pouring':'Waiting for power',1100);return;}
   if(!payAtCounter(coffee.x,coffee.z,'COFFEE','House coffee',4,0))return;
   d.pump.elapsed=0;active=d;pumpState(d);
  },1.43);
  if(d.tray){
   const tray=d.tray;tray.day=weather.day;
   worksPanel(pastry.x,F,pastry.z,()=>tray.count?'BUY CROISSANT · $3':'SOLD OUT',()=>{
    if(!tray.count)return toast('Fresh batch tomorrow',1300);
    if(payAtCounter(pastry.x,pastry.z,'CROISSANT','Croissant',3,4))tray.set(tray.count-1);
   },1.43);
  }else cornerCounterSale(pastry.x,F,pastry.z,'CROISSANT','Croissant',3,4);
  for(const node of root.children){
   const box=new T.Box3().setFromObject(node);
   if(node.userData.travel){
    const offset=node.userData.travel.clone().applyQuaternion(root.quaternion);
    const resting=box.clone().translate(offset);
    box.union(resting);
    if(node.userData.handoff)box.union(resting.translate(node.userData.handoff.clone().applyQuaternion(root.quaternion)));
   }
   globalThis.CityView?.screen(node,box,node.userData.range);
  }
  return root;
 }
 const layout={
  title,size:[18.4,4.1,6.65],span:12,build:()=>build(),lamps,
  views:[
   ['Street',[0,1.725,15.2],[0,2.338,-.11],43],
   ['Entrance',[-6.356,1.682,-2.217],[.06,1.462,-4.277],58],
   ['Reverse',[5.811,1.865,-5.646],[1.886,1.374,-.812],64],
   ['Table',[-3.989,1.413,-.748],[-3.023,1.036,-1.324],39],
   ['Banquette',[-.465,1.593,-3.945],[-5.737,1.28,-5.31],55],
   ['Patisserie',[1.796,1.721,-2.192],[2.92,1.485,-3.819],40],
   ['Espresso',[4.86,1.748,-5.119],[5.463,1.508,-3.916],39],
   ['Bar',[-1.032,1.625,-1.041],[4.32,1.61,-4.135],51],
   ['Sign',[.035,2.514,6.019],[.023,2.867,.032],48],
   ['Doorway',[.43,1.691,-.595],[.55,1.431,-5.3],67],
   ['Extraction',[5.212,1.618,-4.343],[5.139,1.411,-4.014],24],
   ['Collection',[4.426,1.481,-3.163],[pickup.x,1.249,pickup.z],27],
   ['Pastry shelf',[2.177,1.742,-3.126],[2.356,1.554,-3.81],34]
  ],proof:[0,1,2,3],
  // Workshop demonstrates a cycle without dispatching a transaction.
  advance(root,dt,index){
   const d=root.userData,old=d.pump.elapsed,served=d.pump.ready;
   d.pump.ready=index===11;
   // Let the finished cup rest until the inspector leaves the station.
   if((index===6||index===10)&&d.powered)d.pump.elapsed=Math.min(3.46,(old??0)+dt);
   else d.pump.elapsed=null;
   if(old===d.pump.elapsed&&served===d.pump.ready)return false;
   pumpState(d);return true;
  },
  beginProof(root){
   const d=root.userData,old=d.pump.elapsed,served=d.pump.ready;
   function show(t,ready){d.pump.elapsed=t;d.pump.ready=ready;pumpState(d);}
   return {show:i=>show((i===6||i===10)&&d.powered?1.5:null,i===11),restore:()=>show(old,served)};
  }
 };
 return {layout,doors,place,setDoor,setPower,update};
})();
