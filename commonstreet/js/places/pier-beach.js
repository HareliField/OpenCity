/* Compact Pier Beach, entirely landward of the moving swash. Existing
 * deck, sand heights, wet surface and the public pier own their contacts.
 * Background for colour, beach huts and raised lookout construction:
 * https://www.miamiandbeaches.com/things-to-do/art-and-culture/william-lanes-iconic-lifeguard-towers
 * https://www.admagazine.com/interiorismo/la-guigueta-bar-restaurante-en-barcelona-20140729-303-articulos
 * Original geometry and hand-drawn signs. No imported imagery. */
if(globalThis.CompactCity)globalThis.PierBeach=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,E=pi/2;
 const teal=0x20838a,lagoon=0x4eb5b5,navy=0x214552,foam=0xffefcf,
  coral=0xd8634d,yellow=0xf0b750,wood=0xb9855c,dark=0x664a37,metal=0x879598;
 const blank=[1002,991,8,8],timber=[6,5,496,138],stripe=[516,4,500,138],
  number=[4,156,336,330],station=[353,158,661,140],club=[352,314,664,166],
  linen=[6,502,496,284],ribbon=[520,504,489,282],tag=[8,807,475,129],
  tap=[506,809,499,119],rail=[10,951,968,63];
 const {batch,grid,plane,cube,rod,random,up}=ShopGeometry.create({blank,stone:timber});
 const ground=(x,z)=>coastalSandHeight(x,z);
 const lookout={x:487.56,z:166.1,y:2.284,foot:480.16},pathY=.278;
 const places=()=>[
  ['surf','Pier Beach · Surf hut',467.95,163.1,E],
  ['rinse','Pier Beach · Foot rinse',471.78,157.79,0],
  ['lookout','Pier Beach · Tower steps',479.36,lookout.z,E]
 ].map(([id,name,x,z,yaw])=>({id:'town-'+id,name,kind:'site',x,z,yaw}));
 let site;
 function materials(){
  const [c,g]=cvs(1024,1024),rand=random(509);
  const fill=(color,...a)=>{g.fillStyle=color;g.fillRect(...a);};
  function label(rect,bg,fg,text,font){
   const [x,y,w,h]=rect;
   fill(bg,x-2,y-2,w+4,h+4);
   g.textBaseline='middle';g.textAlign='center';g.font=font;g.fillStyle=fg;g.fillText(text,x+w/2,y+.525*h,w*.94);
  }
  fill('#fff',0,0,1024,1024);
  for(let i=0;i<1650;i++)fill(i%2?'#572a1533':'#79503428',452*rand(),139*rand(),57*rand(),.32+rand());
  for(let i=0;i<16;i++)fill(i%2?'#f8eabe':'#bd5f41',514+31.6*i,2,32,143);
  label(number,'#ffedc7','#134c57','03','bold 271px Arial');
  label(station,'#175861','#ffe8bf','PIER BEACH','bold 93px Arial');
  label(club,'#19434d','#fff0d2','SURF CLUB','bold 108px Georgia');
  label(tag,'#ffebce','#164358','BOARDS','bold 77px Arial');
  label(tap,'#20525b','#ffefda','FOOT RINSE','bold 57px Arial');
  label(rail,'#ebbe62','#18363d','P I E R    B E A C H      /      0 3','bold 37px Arial');
  fill('#f2ead6',2,499,506,294);
  for(let j=0;j<11;j++)fill('#30738a',1,505+26*j,503,10);
  fill('#fff5de',511,496,506,301);
  for(let k=0;k<3;k++)for(const t of [-1,1])fill('#bf604d',515,642+t*(89+9*k),505,4);
  for(let k=0;k<4200;k++)fill(k%2?'#18080016':'#ffffff24',1000*rand(),502+rand()*279,rand()*14,.7);
  const map=ctex(c);
  const mat=(name,roughness,metalness,extra={})=>new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true,...extra});
  return {wood:mat('Timber, sign enamel and painted lap boards',.712,.021,{map}),
   metal:mat('Stainless rails',.33,.58),fabric:mat('Salt-washed cloth',.887,.01,{map,side:T.DoubleSide}),
   glass:mat('Sea glass',.127,.18,{transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide}),
   glow:mat('Pier porch lighting',.44,0,{emissive:lin(0xffda83),emissiveIntensity:.07})};
 }
 function box(a,c,x,y,z,w,h,l,uv=blank,r=null){a.box(c,x,y,z,w,h,l,uv,r);}
 function placard(a,uv,x,y,z,w,h,ry=0){a.add(plane,'wood',0xffffff,x,y,z,w,h,1,uv,[0,ry,0]);}
 function rodBetween(a,col,start,end,r,mat='metal'){
  a.line(col,start,end,r,mat);
 }
 function brace(a,col,start,end,w,h=w){
  const p=new V(...start),v=new V(...end).sub(p),length=v.length();p.addScaledVector(v,.5);
  a.add(cube,'wood',col,p.x,p.y,p.z,w,length,h,timber,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function solid(x,z,w,l,low,high,extra={}){
  const r={x0:x-w/2,x1:x+w/2,z0:z-l/2,z1:z+l/2,y0:low,h:high,...extra};
  STATIC.push(r);return r;
 }
 function deck(x0,x1,z0,z1,y,soffit){
  STREET.steps.push({x0,x1,z0,z1,y,soffit});
  STATIC.push({x0,x1,z0,z1,y0:soffit,h:y,walkIgnore:true});
 }
 function support(a,c,x,z,w,top){
  const y=ground(x,z)-.157;
  box(a,c,x,(top+y)/2,z,w,top-y,w,timber);
  solid(x,z,w,w,y,top);
 }
 function timberPath(d,x0,x1,z0,z1,across){
  const {a,b}=d;
  const start=across?x0:z0,end=across?x1:z1,count=Math.ceil((end-start)/.193);
  const pitch=(end-start)/count,width=across?z1-z0:x1-x0;
  const midX=(x1+x0)/2,midZ=(z1+z0)/2;
  for(const side of [-1,1]){
   const u=across?midX:midX+.5*(width-.176)*side,v=across?midZ+.5*(width-.176)*side:midZ;
   // Continuous sleepers extend into the sand even at the lowest trough.
   box(a,dark,u,.116,v,across?x1-x0:.121,.236,across?.119:z1-z0,timber);
  }
  for(let i=0;i<count;i++){
   const at=start+(i+.5)*pitch,x=across?at:midX,z=across?midZ:at;
   box(a,i%4?0xd6b48a:0xc8a683,x,pathY-.024,z,width,.048,pitch-.005,timber,[0,across?E:0,0]);
   for(const s of [-1,1])b.add(rod,'metal',metal,across?x:x+s*(width/2-.083),pathY,z+(across?s*(width/2-.083):0),.009,.004,.009);
  }
  deck(x0,x1,z0,z1,pathY,-.01);
 }
 function steps(d){
  const {a,b}=d,{foot,z,y}=lookout,n=12,run=4.4/n;
  // Above-grade planks and solid stringers share exact tread boundaries.
  for(let i=0;i<n;i++){
   const x=foot+(i+.5)*run,h=pathY+(i+1)*(y-pathY)/n;
   box(a,wood,x,h-.041,z,run-.003,.082,1.936,timber,[0,E,0]);
   box(b,foam,x-run*.5+.018,h-.011,z,.036,.023,1.931);
   deck(x-run*.5,x+run*.5+.0001,z-.968,z+.968,h,h-.081);
   for(const sign of [-1,1]){
    const v=z+sign*.911;
    solid(x,v,run,.093,h-.169,h+.962);
    if(i%3===0||i===11)box(a,foam,x,h+.399,v,.072,1.184,.076,timber);
   }
  }
  for(const sign of [-1,1]){
   const v=z+sign*.911;
   brace(a,dark,[foot,pathY-.171,v],[484.56,y-.171,v],.155,.205);
   for(const h of [.567,1.034])brace(a,h<1?foam:coral,[foot,pathY+h,v],[484.56,y+h,v],.081,.081);
   for(const i of [1,6,10]){
    const x=foot+(i+.5)*run;support(a,wood,x,v,.127,pathY+(i+.5)*(y-pathY)/n-.143);
   }
  }
 }
 function balustrade(a,b,x0,z0,x1,z1,y){
  const span=Math.hypot(x1-x0,z1-z0),count=Math.ceil(span/1.048);
  const at=t=>[x0+(x1-x0)*t,z0+(z1-z0)*t];
  for(const h of [.104,.527,1.035]){
   const width=h===.527?.055:.102;
   brace(a,h===1.035?coral:foam,[x0,y+h,z0],[x1,y+h,z1],width);
  }
  for(let i=0;i<=count;i++){
   const [x,z]=at(i/count);box(a,foam,x,y+.503,z,.074,1.033,.077);
   b.add(rod,'metal',metal,x,y+1.086,z,.013,.006,.013);
  }
  solid((x0+x1)/2,(z0+z1)/2,Math.abs(x0-x1)+.089,Math.abs(z0-z1)+.089,y,y+1.082);
 }
 function tower(d){
  const {a,b}=d,{x,z,y}=lookout;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const u=x+sx*2.427,v=z+sz*2.574;
   support(a,wood,u,v,.288,y-.104);
   box(b,navy,u,.614,v,.301,.221,.301);
   for(const level of [.542,.686])box(b,foam,u,level,v,.303,.033,.303);
  }
  for(const side of [-1,1]){
   for(const end of [-1,1]){
    const u=x+side*2.427,v=z+side*2.574;
    brace(a,dark,[u,.36,z+end*2.56],[u,1.907,z-end*2.56],.141,.122);
    brace(a,wood,[x+end*2.42,.34,v],[x-end*2.42,1.922,v],.149,.123);
   }
   box(a,navy,x,y-.217,z+side*2.58,5.926,.256,.218,timber);
  }
  // Prevent entry through the braces. The open strip behind the cabin
  // and the seaward overlook share a single walk surface.
  solid(x,z,5.011,5.289,-.12,y-.201);
  for(let k=0;k<8;k++)box(a,wood,x+(k-3.5)*.796,y-.118,z,.152,.19,6.295,timber);
  for(let k=0;k<32;k++)box(a,k%4?0xe8c6a1:0xd8ba95,x,y-.033,z+(k-15.5)*.2,6,.066,.196,timber);
  deck(x-3,x+3,z-3.2,z+3.2,y,y-.226);
  for(const s of [-1,1]){
   box(a,teal,x,y-.142,z+s*3.171,6,.281,.094,timber);
   box(a,teal,x+s*2.966,y-.142,z,.094,.281,6.298,timber);
   balustrade(a,b,x-2.94,z+s*3.147,x+2.946,z+s*3.147,y);
   balustrade(a,b,x-2.94,z+s*.914,x-2.94,z+s*3.147,y);
  }
  balustrade(a,b,x+2.946,z-3.147,x+2.946,z+3.147,y);
  // Salvaged timber siding, deep sill returns and a low-slung shade roof.
  for(let j=0;j<11;j++){
   const y0=y+.051+j*.107;
   box(a,j===2?yellow:j===3?foam:j<2?navy:teal,x,y0,z,2.847,.109,3.318,timber);
  }
  solid(x,z,2.884,3.372,y,y+2.793);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const u=x+sx*1.36,v=z+sz*1.584;
   box(a,foam,u,y+1.811,v,.177,1.588,.178);
   brace(a,foam,[u,y+2.061,v],[u+sx*.446,y+2.535,v],.08);
  }
  for(const side of [-1,1]){
   const u=x+side*1.418,v=z+side*1.649;
   // Blue glazing with pale mullions, visible maps and open timber blinds.
   a.add(plane,'glass',0x609497,u,y+1.851,z,3.13,1.292,1,blank,[0,E,0]);
   a.add(plane,'glass',0x609497,x,y+1.851,v,2.689,1.292,1);
   for(const h of [1.216,2.454]){
    box(a,foam,u,y+h,z,.136,.087,3.324);
    box(a,foam,x,y+h,v,2.926,.087,.133);
   }
   for(const s of [-1,1]){
    box(a,navy,u,y+1.84,z+s*.561,.071,1.246,.05);
    box(a,navy,x+s*.457,y+1.84,v,.074,1.246,.055);
   }
   box(a,navy,x,y+.69,v+side*.037,2.127,.491,.063);
   placard(a,station,x,y+.69,v+side*.071,2.081,.447,side>0?0:pi);
   for(const h of [2.252,2.358])box(b,wood,x,y+h,v+side*.089,2.686,.047,.149,timber,[.18*side,0,0]);
  }
  box(a,foam,x-.688,y+1.096,z,1.044,.124,2.281,timber);
  box(b,navy,x-.735,y+1.328,z-.474,.326,.361,.381);
  for(let i=0;i<6;i++)box(b,foam,x-.921,y+1.281+.024*i,z-.474,.064,.012,.236);
  box(a,teal,x+.241,y+.13,z+.458,.681,.26,.546,timber);
  for(let k=0;k<4;k++)box(b,foam,x+.241,y+.325+.138*k,z+.458,.592,.129,.478,ribbon);
  box(a,navy,x-1.467,y+1.04,z,.141,2.023,1.119,timber);
  for(const s of [-1,1])box(b,foam,x-1.552,y+1.012,z+.502*s,.046,2.026,.064);
  placard(b,number,x-1.542,y+1.368,z,.788,.766,-E);
  a.line(metal,[x-1.571,y+.865,z+.323],[x-1.571,y+1.047,z+.323],.025);
  for(const side of [-1,1]){
   const u=x+side*2.999;
   placard(a,number,u,y+.587,z+(side<0?1.898:0),.771,.751,side*E);
   box(a,foam,u-side*.029,y+.587,z+(side<0?1.898:0),.045,.795,.795);
  }
  box(a,coral,x,y+2.617,z,3.977,.221,4.402,timber);
  box(a,foam,x,y+2.762,z,4.112,.101,4.543);
  box(a,yellow,x,y+2.856,z,3.987,.092,4.396);
  for(let j=-9;j<=9;j++)box(b,coral,x+j*.211,y+2.916,z,.061,.041,4.418);
  solid(x,z,4.114,4.541,y+2.948,y+2.501);
  // A windsock streams along the existing weather vector.
  const px=x+.991,pz=z-.86;
  a.line(metal,[px,y+2.893,pz],[px,y+5.151,pz],.034);
  const cone=new T.Group();cone.name='Pier Beach · striped windsock';
  cone.position.set(px,y+4.969,pz);d.root.add(cone);d.sock=cone;
  const ring=batch(cone,d.m,'Wind cone',1);
  for(const s of [-1,1])ring.line(metal,[0,0,0],[.394,.222*s,0],.008);
  ring.add(new T.TorusGeometry(.228,.011,5,22),'metal',metal,.394,0,0,1,1,1,blank,[0,E,0]);
  for(let i=0;i<6;i++)ring.add(new T.CylinderGeometry(.225-i*.022,.204-i*.022,.203,16,1,true),
   'fabric',i%2?foam:coral,.495+.201*i,0,0,1,1,1,blank,[0,0,E]);
  ring.finish();
 }
 function board(d,x,y,z,i){
  const a=d.a,b=d.b,h=[2.227,2.411,2.136,2.297,2.19][i];
  const mat=[coral,yellow,lagoon,foam,0xd89087][i];
  // Tapered rails, a rolled nose with rocker, inset wood stringer and fin.
  function station(u,v,side){
   const w=.303*(.067+.933*Math.sin(pi*(.055+.945*v))**.57),t=u*2-1;
   return [x+v*.337-.173*v**7+side*.039*Math.sqrt(Math.max(0,1-t*t)),y+.013+h*v,z+w*t];
  }
  for(const side of [-1,1])a.add(grid(6,22,(u,v)=>station(u,v,side)),'fabric',mat,0,0,0);
  for(let k=0;k<15;k++)for(const s of [0,.5,1])
   rodBetween(b,s===.5?dark:foam,station(s,k/15,-1),station(s,(k+1)/15,-1),.007,'wood');
  if(i%2===1){
   const stripe=grid(2,9,(u,v)=>{const p=station(.294+.111*u,.22+.48*v,-1);p[0]-=.003;return p;});
   b.add(stripe,'fabric',navy,0,0,0);
  }
  box(b,navy,x+.151,y+.269,z,.159,.208,.018);
 }
 function clubHouse(d){
  const {a,b}=d,x=471.65,z=164.351,base=.394;
  // Adjustable feet are buried beneath the graded high sand, with
  // sleepers carrying the serving platform above the shifting surface.
  for(const s of [-1,1])for(const v of [-1,1]){
   const u=x+s*1.724,l=z+v*2.753;
   support(a,dark,u,l,.214,base+.073);
   box(a,navy,u,1.856,l,.148,2.946,.158,timber);
  }
  box(a,dark,x,.291,z,3.91,.211,5.98,timber);
  box(a,teal,x+1.849,1.64,z,.161,2.588,5.916,timber);
  for(const sign of [-1,1]){
   const v=z+sign*2.873;
   box(a,teal,x,1.598,v,3.948,2.427,.151,timber);
   for(let j=0;j<21;j++){
    const u=x+(j-10)*.181;
    box(b,j%2?lagoon:teal,u,1.627,v+sign*.089,.165,2.419,.041,timber);
   }
   box(a,foam,x,2.255,v+sign*.13,2.613,.539,.042);
   placard(a,station,x,2.255,v+sign*.156,2.593,.526,sign>0?0:pi);
   box(a,foam,x,1.069,v+sign*.116,3.984,.134,.122);
   box(a,coral,x,.781,v+sign*.116,3.984,.216,.126);
  }
  for(let j=0;j<30;j++)box(a,j%3?teal:lagoon,x-1.897,.741,z+(j-14.5)*.189,.146,.831,.184,timber);
  box(a,foam,x-1.906,1.174,z,.882,.103,5.882,timber);
  for(const v of [z-2.8,z-.136,z+2.803])box(a,foam,x-1.9,2.121,v,.139,1.829,.161);
  // Timber shelf wall. Stack rolled striped canvas against the outer
  // brackets on each course; a folded order waits on the public ledge.
  for(let j=0;j<4;j++){
   const h=1.151+j*.369;
   box(a,wood,x+1.416,h,z,.669,.057,5.397,timber);
   for(let k=0;k<10;k++){
    const v=z+(k-4.5)*.482;
    b.add(rod,'fabric',k%2?foam:0xd4ebef,x+1.342,h+.162,v,.132,.524,.132,(k+j)%2?ribbon:linen,[0,0,E]);
    b.add(rod,'wood',k%3?coral:teal,x+1.078,h+.162,v,.117,.008,.117,blank,[0,0,E]);
    b.add(new T.TorusGeometry(.077,.009,5,12),'wood',foam,x+1.072,h+.162,v,1,1,1,blank,[0,E,0]);
   }
  }
  for(const v of [-2.64,-1.441,0,1.441,2.64])box(a,dark,x+1.718,1.525,z+v,.116,2.216,.134,timber);
  for(let j=0;j<4;j++)
   box(b,j%2?0xe6fbff:foam,x-1.891,1.266+j*.081,z-.94,.529,.081,.889,j%2?linen:ribbon,[0,.021*j,0]);
  box(a,navy,x-1.948,2.844,z,.206,.775,5.964);
  placard(a,club,x-2.055,2.85,z,3.434,.691,-E);
  box(a,foam,x-.231,3.254,z,4.687,.184,6.131,timber);
  for(let j=-15;j<=15;j++)box(b,navy,x-.231,3.351,z+j*.192,4.671,.035,.03);
  solid(x,z,3.946,6.017,0,3.351);
  solid(x-2.12,z,.447,5.845,1.115,1.228);
  solid(x-.231,z,4.697,6.152,3.369,3.151);
  const cloth=grid(60,6,(u,v)=>[469.623-v*1.717,2.531-v*.363-.03*Math.sin(u*16*pi)**2,z+5.792*(u-.5)]);
  a.add(cloth,'fabric',0xffffff,0,0,0,1,1,1,stripe);
  box(a,coral,467.91,2.113,z,.056,.12,5.805);
  for(const side of [-1,1]){
   const v=z+side*2.837;
   brace(a,foam,[469.676,2.584,v],[467.87,2.158,v],.069);
   brace(b,navy,[469.71,1.651,v],[468.203,2.224,v],.047);
   b.add(rod,'glow',foam,469.327,2.435,v-side*.841,.112,.045,.112);
  }
  const angle=Math.atan2(.363,1.717),q=new T.Quaternion().setFromAxisAngle(new V(0,0,1),angle);
  solid(468.766,z,1.731,5.792,2.579,2.115,{walkIgnore:true,normal:up.clone().applyQuaternion(q),
   obb:{p:new V(468.766,2.339,z),w:1.769,d:5.788,h:.069,q}});
  const rack=170.346,stand=469.766;
  for(const side of [-1,1]){
   support(a,wood,stand+.433,rack+1.734*side,.141,1.677);
   support(a,wood,stand-.083,rack+1.734*side,.131,.399);
   box(a,wood,stand+.175,.356,rack+1.734*side,.762,.122,.189,timber);
  }
  box(a,wood,stand+.426,1.387,rack,.165,.177,3.686,timber);
  box(a,navy,stand,.438,rack,.562,.122,3.667,timber);
  for(let j=0;j<5;j++)board(d,stand,.488,rack+(j-2)*.666,j);
  for(const sign of [-1,1])box(b,foam,stand-.204,.812,rack+sign*1.532,.078,.92,.091);
  box(a,wood,stand-.226,1.016,rack,.071,.189,3.223,timber);
  placard(b,tag,stand-.266,1.016,rack,.639,.182,-E);
  solid(stand+.162,rack,.891,3.667,0,2.901);
 }
 function rinse(d){
  const {a,b}=d,x=471.78,z=158.531,y=pathY;
  // Plank grate to catch the spray and conduct it into the wash drain.
  timberPath(d,x-1.16,x+1.16,z-1.787,z+.567,false);
  for(let j=0;j<9;j++)box(b,navy,x,y+.003,z-.47+j*.068,.597,.007,.018);
  box(a,teal,x,y+.923,z,.18,1.846,.188,timber);
  box(a,foam,x,y+1.638,z-.089,.872,.272,.091);
  placard(a,tap,x,y+1.638,z-.137,.839,.226,pi);
  a.line(metal,[x,y,z-.134],[x,y+.684,z-.134],.036);
  a.line(metal,[x,y+.677,z-.134],[x,y+.677,z-.309],.038);
  b.add(rod,'metal',navy,x,y+.644,z-.309,.063,.066,.063);
  b.add(rod,'metal',yellow,x,y+.739,z-.16,.067,.074,.067);
  solid(x,z-.037,.275,.273,y,2.128);
  solid(x,z-.099,.88,.12,y+1.499,y+1.778);
  const stream=new T.Group();
  stream.name='Pier Beach · foot shower';
  stream.visible=false;scene.add(stream);
  const water=new T.MeshStandardMaterial({color:lin(0x93d5df),transparent:true,opacity:.65,roughness:.16});
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),water,48);
  drops.frustumCulled=false;drops.instanceMatrix.setUsage(T.DynamicDrawUsage);stream.add(drops);
  const fixture={x,y,z,time:0,flow:.131,stream};CITY_WORKS.fixtures.push(fixture);
  worksPanel(x,y,z-.744,()=>fixture.time?'CLOSE RINSE':'RINSE FEET',()=>{
   if(!fixture.time&&pressureAtFixture(fixture)<.12)return toast('No water pressure',1200);
   fixture.time=fixture.time?0:5;
   globalThis.commonstreetAgentEvent?.('beach',{action:fixture.time?'rinse':'close'});
  },.881);
  let age=0;const mat=new T.Matrix4();
  d.spray=dt=>{
   if(!stream.visible)return;
   const pressure=pressureAtFixture(fixture);age+=dt;
   let i=0;
   for(let j=0;j<6;j++)for(let k=0;k<8;k++){
    const t=(age*2.85+k*.125+j*.196)%1,r=.013+.104*pressure*t;
    mat.makeScale(.0037,.012+t*.019,.0037);
    mat.setPosition(x+r*Math.cos(j*pi/3),y+.603-t*t*.583,z-.31+r*Math.sin(j*pi/3));
    drops.setMatrixAt(i++,mat);
   }
   drops.instanceMatrix.needsUpdate=true;
  };
 }
 // Fit the remaining sand around the original parasols and loose
 // towels. Keep all three gate corridors and the original pier landing.
 function free(x,z,w,l){
  const x0=x-w/2,x1=x+w/2,z0=z-l/2,z1=z+l/2;
  if(x0<465.6||x1>498.48||z0<65.2||z1>213.8)return false;
  if([[79.21,91.82],[145.17,158.16],[175.04,193.56]].some(([a,b])=>z0<b&&z1>a))return false;
  if(STATIC.some(a=>a.x0<x1+.31&&a.x1>x0-.31&&a.z0<z1+.31&&a.z1>z0-.31))return false;
  return !weatherCeilings.some(a=>a.x0<x1+.57&&a.x1>x0-1.03&&a.z0<z1+.66&&a.z1>z0-.66);
 }
 function chair(d,x,z,col){
  const {a,b}=d;
  // Independently seat the four timber feet, leaving the woven bed
  // horizontal at the level of the highest corner.
  let y=0;
  for(const sx of [-1,1])for(const sz of [-1,1])y=Math.max(y,ground(x+.819*sx,z+.349*sz));
  y+=.288;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const u=x+.819*sx,v=z+.349*sz;
   const bottom=ground(u,v)-.041;
   box(a,wood,u,(bottom+y)/2,v,.069,y-bottom,.059,timber);
  }
  for(const s of [-1,1]){
   const v=z+.362*s;
   box(a,wood,x,y,v,1.976,.068,.061,timber);
   brace(a,wood,[x-.267,y+.042,v],[x-.897,y+.677,v],.052);
   brace(b,dark,[x-.965,y+.018,v],[x-.76,y+.558,v],.031);
   b.line(metal,[x-.253,y,v-.059],[x-.253,y,v+.059],.025);
  }
  for(let j=0;j<9;j++)box(b,wood,x-.224+.141*j,y,z,.11,.043,.692,timber);
  box(a,col,x+.362,y+.079,z,1.26,.084,.682,ribbon);
  box(a,col,x-.578,y+.377,z,.892,.087,.681,linen,[0,0,-.788]);
  solid(x+.364,z,1.295,.764,y-.133,y+.121);
  for(let i=0;i<5;i++)solid(x-.334-.141*i,z,.145,.775,y-.087,y+.224+.129*i);
  b.add(rod,'fabric',foam,x-.728,y+.651,z,.091,.621,.091,blank,[E,0,0]);
 }
 function sunShade(d,x,z,paint){
  const {a,b}=d,y=ground(x,z),h=y+2.718;
  a.line(wood,[x,y-.108,z],[x,h+.074,z],.033,'wood');
  solid(x,z,.067,.067,y-.05,h+.069,{radius:.034});
  for(let k=0;k<8;k++){
   const point=(u,v)=>{
    const angle=(k+u)*pi/4,r=v*1.697;
    return [x+r*Math.cos(angle),h-.49*v**1.37-.045*v*Math.sin(pi*u),z+r*Math.sin(angle)];
   };
   a.add(grid(4,3,point),'fabric',k%2?paint:foam,0,0,0,1,1,1,ribbon);
   b.add(grid(8,1,(u,v)=>{
    const p=point(u,1);p[1]-=v*(.101+.029*Math.sin(pi*u));return p;
   }),'fabric',k%2?paint:foam,0,0,0);
   rodBetween(b,metal,[x,h-.071,z],point(0,1),.011);
   rodBetween(b,metal,[x,h-.763,z],point(0,.52),.009);
  }
  a.add(rod,'metal',metal,x,h+.032,z,.054,.083,.054);
  weatherCeilings.push({x0:x-1.692,x1:x+1.692,z0:z-1.692,z1:z+1.692,h,radius:1.692});
  solid(x,z,3.314,3.314,h-.503,h-.18,{radius:1.66,walkIgnore:true});
 }
 function pitch(d,x,z,tint){
  if(!free(x,z,4.31,4.32))return;
  sunShade(d,x,z,tint);
  for(const s of [-1,1])chair(d,x+.339*s,z+.914*s,tint);
  const g=grid(16,5,(u,v)=>{
   const px=x+.243+(u-.5)*1.627,pz=z+1.824+(v-.5)*.607+.104*(u-.5);
   return [px,ground(px,pz)+.003+.008*Math.sin(16*u+4*v)**4,pz];
  });
  d.b.add(g,'fabric',foam,0,0,0,1,1,1,linen);
 }
 function windbreak(d,x,z,c){
  if(!free(x,z,2.734,4.751))return;
  const {a,b}=d;
  const poles=[[x+.871,z-2.047],[x-.818,z-1.178],[x-.81,z+1.173],[x+.871,z+2.053]];
  for(const [u,v] of poles){
   support(a,wood,u,v,.069,1.367);b.add(rod,'metal',metal,u,1.38,v,.043,.045,.043);
  }
  for(let i=1;i<4;i++){
   const [u,v]=poles[i-1],[px,pz]=poles[i];
   const cloth=grid(12,3,(s,t)=>{
    const a=lerp(u,px,s),b=lerp(v,pz,s),bend=.076*Math.sin(pi*s)*Math.sin(pi*t);
    return [a+bend,lerp(ground(a,b)+.027,1.29-.047*Math.sin(s*pi),t),b];
   });
   a.add(cloth,'fabric',c,0,0,0,1,1,1,ribbon);
   const n=i===2?1:4;
   for(let k=0;k<n;k++)solid(lerp(u,px,(k+.5)/n),lerp(v,pz,(k+.5)/n),
    Math.abs(px-u)/n+.07,Math.abs(v-pz)/n+.07,.02,1.29);
  }
  chair(d,x+.267,z,c);
 }
 function build(){
  if(site)return site.root;if(W!==448)return;
  const root=new T.Group(),details=new T.Group(),m=materials();
  root.name='Pier Beach · Tower 03';details.name='Shells, fasteners and linen';root.add(details);
  const d={root,details,m,a:batch(root,m,'Pier Beach structures',1),b:batch(details,m,'Timber fittings',3)};
  timberPath(d,465.68,477.01,150.646,152.414,true);
  timberPath(d,475.167,477.01,152.414,167.018,false);
  timberPath(d,477.01,480.16,165.182,167.018,true);
  steps(d);tower(d);clubHouse(d);rinse(d);
  const colors=[teal,coral,0x6a8da1,yellow,0xb9856c];
  for(const [i,z] of [70.5,75.79,96.78,102.56,109.19,121.22,127.427,133.711,141.539,173.018,199.721,206.972,211.197].entries()){
   const x=489.16+2.704*Math.sin(i*1.267);
   pitch(d,x,z,colors[i%5]);
   if(i%3===0)pitch(d,x-7.721,z+.509,colors[(i+2)%5]);
   if(i%2===0)windbreak(d,472.633+.982*Math.sin(i),z-.672,colors[(i+3)%5]);
  }
  d.a.finish();d.b.finish();
  for(const m of d.b.node.children)m.castShadow=false;
  scene.add(root);root.updateMatrixWorld(true);root.visible=false;site=d;return root;
 }
 function tick(dt,p){
  if(!site||!p?.pos)return;
  const d=site,at=typeof camera!=='undefined'?camera.position:p.pos;
  const distance=v=>Math.hypot(v.x-482,Math.max(0,Math.abs(v.z-140)-67));
  const dist=Math.min(distance(at),distance(p.pos));
  d.root.visible=dist<157;
  if(!d.root.visible)return;
  d.details.visible=dist<(QUALITY.level===2?53:34);
  const wind=weather.gust;
  const turn=Math.atan2(-weather.windZ,weather.windX)-d.sock.rotation.y;
  d.sock.rotation.order='YXZ';
  if(wind>.21)d.sock.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*3.21));
  d.sock.rotation.z=-1.205/(1+.51*wind)+.046*Math.sin(6.36*WATERT.value);
  d.m.glow.emissiveIntensity=cityPowerAt(471.65,164.35)?.054+1.366*(1-weather.daylight):0;
  d.spray(dt);
 }
 return {build,places,tick};
})();
