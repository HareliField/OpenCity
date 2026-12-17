/* Quay Market. East gable on Ocean Drive, loading door on Port Avenue.
 * Dimensions in metres. Public cross aisle under five clear-span frames.
 * The cooperative sells self-service portions, charged on the same ledger
 * as the corner shops. A tray's draw range is its remaining stock. */
globalThis.QuayMarket=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,pi=Math.PI,E=pi/2,F=.15;
 const dark=0x263b3a,iron=0x345c55,brass=0xbd9051,ivory=0xf1dfba,slate=0x547a73,
  brick=0xc98361,wood=0xbf8753,oak=0xe2b481,steel=0xb7c1ba,blue=0x265367;
 const stalls=[
  {id:'fish',item:'Smoked mackerel',price:6,hp:8,x:421,z:412.9,yaw:0},
  {id:'produce',item:'Fresh fruit',price:3,hp:5,x:421,z:419.1,yaw:pi},
  {id:'roll',item:'Shrimp roll',price:8,hp:12,x:429.2,z:408,yaw:E}
 ];
 function places(){
  return stalls.map(({id,item,x,z,yaw})=>({id:'town-quay-'+id,kind:'site',name:'Quay Market · '+item,
   x:x+Math.sin(yaw)*1.25,z:z+Math.cos(yaw)*1.25,yaw:yaw===0?pi:yaw-pi}));
 }
 const blank=[966,36,16,16],grain=[6,6,496,116],wall=[6,136,496,112],zinc=[520,8,406,240],
  title=[8,264,1008,124],small=[8,398,536,74],receiving=[554,398,460,74],
  price=i=>[8+i*336,484,326,124],clock=[8,620,288,288],dial=[310,620,178,178],
  shade=[505,627,246,246],stripe=[770,620,236,210],pay=[770,855,240,111];
 const {batch,grid,plane,cube,rod,random,up}=ShopGeometry.create({blank,stone:grain});
 function finishes(){
  const paper=document.createElement('canvas');paper.width=paper.height=1024;
  const c=paper.getContext('2d'),rand=random(491);
  function fill(t,x,y,w,h){c.fillStyle=t;c.fillRect(x,y,w,h);}
  fill('#fff',0,0,1024,1024);
  fill('#e1c6af',0,130,512,124);
  for(let j=0;j<11;j++)for(let i=-1;i<17;i++){
   const a=220+30*rand();fill('rgb('+a+','+(a-6)+','+(a-9)+')',i*32+(j%2)*16,130+j*12,30.8,11);
  }
  // Grain, rubbed edges and narrow down-slope streaks between zinc seams.
  for(let i=0;i<4000;i++)fill('rgba(58,31,13,.095)',rand()*490,rand()*128,rand()*67,.24+rand());
  for(let i=0;i<2700;i++)fill('rgba(34,46,37,.065)',516+rand()*415,rand()*221,.9,rand()*64);
  function label(area,bg,fg,words,font){
   const [x,y,w,h]=area;
   fill(bg,x-2,y-2,w+4,h+4);c.font=font;c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
   c.fillText(words,x+w/2,y+h*.55,w*.93);
  }
  label(title,'#193f3e','#ffe7ae','Q U A Y    M A R K E T','bold 92px Georgia, serif');
  label(small,'#8c3829','#fff1d4','QUAY   •   PUBLIC MARKET','bold 38px Georgia, serif');
  label(receiving,'#273d37','#fff0cf','RECEIVING    /    01','bold 39px sans-serif');
  label(pay,'#102623','#b4ebbf','TAP  HERE','bold 35px sans-serif');
  for(const [i,s] of stalls.entries()){
   const [x,y,w,h]=price(i);
   label([x,y,w,h*.55],'#ffeaca','#342517',s.item.toUpperCase(),'bold 32px Georgia, serif');
   label([x,y+h*.55,w,h*.45],'#ffeaca','#753126','$'+s.price+'   /   EACH','bold 39px Georgia, serif');
  }
  for(const [x,y,w] of [clock,dial]){
   const big=w>200;
   c.save();c.translate(x+w/2,y+w/2);fill('#fbefd4',-w/2,-w/2,w,w);
   for(let i=0;i<60;i++){
    fill('#29332e',-w*(i%5?.002:.008),-w*.486,w*(i%5?.004:.016),w*(i%5?.027:.078));
    if(i%5===0){
     c.save();c.translate(0,-w*.343);c.rotate(-i*pi/30);
     c.font='bold '+w*.091+'px Georgia,serif';c.fillText(String(big?i/5||12:i/5),0,0);c.restore();
    }
    c.rotate(pi/30);
   }
   c.font='bold '+w*.072+'px Georgia,serif';c.fillText(big?'QUAY':'kg',0,w*.156);
   if(!big)fill('#9b3527',-2,-w*.39,4,w*.48);
   c.restore();
  }
  for(let i=0;i<10;i++)fill(i%2?'#f3dfb9':'#aa4435',770+23.6*i,614,23.7,222);
  c.clearRect(498,620,260,260);
  const gradient=c.createRadialGradient(628,750,0,628,750,123);
  gradient.addColorStop(0,'rgba(31,21,12,.76)');gradient.addColorStop(.57,'rgba(31,21,12,.58)');
  gradient.addColorStop(1,'rgba(31,21,12,0)');fill(gradient,505,627,246,246);
  // A speckled fruit cuticle. Use a free patch beneath the scales.
  for(let k=0;k<925;k++){
   const x=314+rand()*176,y=807+rand()*177;
   fill(k%7?'rgba(85,33,12,.19)':'rgba(87,24,8,.46)',x,y,.54+rand()*1.33,.86+rand());
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(paper)??paper);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const make=(name,roughness,metalness=0,extra={})=>{
   const m=new T.MeshStandardMaterial({map,vertexColors:true,roughness,metalness,...extra});m.name=name;return m;
  };
  const shadow=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,vertexColors:true});
  shadow.name='Contact falloff';
  return {fabric:textiles(),smoke:smokedSkin(),
   ice:new T.MeshStandardMaterial({name:'Broken ice',vertexColors:true,side:T.DoubleSide,roughness:.145,
    metalness:.09,transparent:true,opacity:.64,depthWrite:false,flatShading:true}),
   wood:make('Timber, masonry and paint',.77),metal:make('Oxidised copper and fittings',.41,.54),
   glass:make('Wired glass',.23,.16,{transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false}),
   food:make('Counter stock',.39,.07,{side:T.DoubleSide}),
   glow:make('Opal lamps and readers',.38,0,{emissive:new T.Color(1,.79,.45),emissiveIntensity:.67}),shadow};
 }
 function face(a,uv,x,y,z,w,h,yaw=0){
  a.add(plane,'wood',0xffffff,x,y,z,w,h,1,uv,[0,yaw,0]);
 }
 function contact(a,x,y,z,w,d){
  a.add(plane,'shadow',0xffffff,x,y,z,w, d,1,shade,[-E,0,0]);
 }
 function beam(a,c,start,end,w,d=w){
  const v=new T.Vector3(...end).sub(new T.Vector3(...start)),len=v.length();
  a.add(cube,'metal',c,...start.map((n,i)=>(n+end[i])/2),w,len,d,blank,
   new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function solid(B,x,z,w,d,h,y0=F,extra={}){
  B.bld.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,h,...extra});
 }
 // Hermetic join at each ridge and ventilated returns at the eaves.
 function roof(B,a,b){
  for(const s of [-1,1]){
   for(const [start,end,top,eave] of [[0,6.57,9.25,6.79],[5.94,12.84,5.28,3.76]]){
    const run=end-start,rise=top-eave,z=416+s*(start+end)/2,y=(top+eave)/2;
    const r=s*Math.atan2(rise,run),d=Math.hypot(run,rise),w=28.55;
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),r);
    const normal=up.clone().applyQuaternion(q),p=new T.Vector3(414,y,z);
    a.add(cube,'metal',start?0x567d76:slate,414,y,z,w,.16,d,zinc,q);
    solid(B,414,z,w,run+.06,top+.08,eave-.08,{normal,walkIgnore:true,obb:{p,q,w,d,h:.16}});
    for(let j=-22;j<=22;j++)b.metal(0x45645e,414+j*.643,y+.092,z,.025,.056,d,[r,0,0]);
    for(const endX of [399.76,428.24])a.metal(ivory,endX,y-.114,z,.14,.31,d+.06,[r,0,0]);
    a.metal(dark,414,eave-.08,416+s*end,w,.21,.17);
   }
   // High north and south windows. Continuous sill and head bear on the piers.
   const z=416+6*s;
   for(const y of [5.31,6.83])a.metal(iron,414,y,z,26.25,.21,.21);
   a.add(plane,'glass',0x91bdbb,414,6.07,z,26,1.41,1);
   for(let k=1;k<24;k++)if(k%6)b.metal(iron,401+26*k/24,6.07,z,.076,1.42,.12);
   for(const x of [401.42,426.58]){
    const drain=416+s*12.24;
    b.line(0x655443,[x,F,drain],[x,3.52,drain],.07);
    b.line(0x655443,[x,3.52,drain],[x,3.65,416+s*12.84],.064);
    b.metal(iron,x,.17,drain,.29,.04,.29);
   }
  }
  a.metal(iron,414,9.31,416,28.8,.148,.36);
 }
 function structure(B,a,b,ao){
  for(let j=0;j<=4;j++){
   const x=401+6.5*j;
   for(const side of [-1,1]){
    for(const inner of [true,false]){
     const z=416+side*(inner?6:12),h=inner?6.91:3.94;
     a.box(brick,x,.80,z,.61,1.30,.61,wall);
     a.box(0x847864,x,.28,z,.72,.26,.72);
     a.box(ivory,x,1.46,z,.69,.14,.69);
     a.metal(iron,x,(h+1.52)/2,z,.285,h-1.52,.285);
     for(const t of [-1,1])b.metal(0x577b69,x+t*.146,(h+1.52)/2,z,.041,h-1.52,.37);
     a.metal(iron,x,h-.14,z,.49,.24,.46);
     solid(B,x,z,.62,.62,1.52);solid(B,x,z,.34,.36,h,1.52);
     contact(ao,x,F+.013,z,1.98,1.98);
    }
    const z=416+6*side;
    beam(a,iron,[x,6.79,z],[x,9.10,416],.19,.25);
    beam(a,iron,[x,5.08,z],[x,3.84,z+6*side],.16,.20);
    beam(a,iron,[x,2.71,z+6*side],[x,4.14,z+4.32*side],.11);
    beam(a,iron,[x,3.93,z],[x,4.8,z+1.49*side],.11);
    if(j>0&&j<4){
     beam(a,iron,[x,4.75,z],[x,6.22,z-side*1.48],.139);
     for(let k=0;k<3;k++){
      const t=416+2*side*k;
      beam(a,iron,[x,6.2,t],[x,9.05-.752*(k+1),t+side*2],.095);
      b.metal(iron,x,7.62-.376*k,t,.091,2.85-.752*k,.091);
     }
    }
   }
   if(j>0&&j<4)a.metal(iron,x,6.20,416,.192,.191,12);
  }
  // Along the street, the short wall stops one whole bay either side of
  // the crossing. Skip the middle mullion at walking height between piers.
  for(const s of [-1,1]){
   const z=416+12*s;
   a.metal(iron,414,3.75,z,26.3,.30,.31);
   for(const x of [404.25,423.75]){
    a.box(brick,x,.665,z,6.03,1.03,.32,wall);
    a.box(ivory,x,1.20,z,6.02,.12,.4);
    solid(B,x,z,6.03,.32,1.26);
    a.add(plane,'glass',0xa0bdb7,x,2.43,z,6.03,2.34,1);
    solid(B,x,z,6.03,.09,3.6,1.26,{glass:true});
    for(let k=-2;k<=2;k++)a.metal(iron,x+k*.975,2.43,z,.074,2.34,.13);
    a.metal(iron,x,2.94,z,6.05,.072,.13);
   }
   for(const x of [410.75,417.25]){
    a.box(0x853225,x,3.42,z,5.93,.64,.155,blank);
    face(a,small,x,3.42,z+.083*s,5.84,.597,s>0?0:pi);
    solid(B,x,z,6,.17,3.75,3.1);
   }
  }
 }
 function circle(a,uv,x,y,z,r,yaw){
  a.add(new T.CircleGeometry(1,40),'wood',0xffffff,x,y,z,r,r,1,uv,[0,yaw,0]);
 }
 function gables(B,a,b,site){
  // Three-bay elevations. Open east portal, framed glazing in the
  // outer leaves, a 4.70 m goods shutter on the opposite elevation.
  for(const s of [-1,1]){
   const x=414+s*13;
   for(const t of [-1,1]){
    const z=416+t*9;
    a.box(brick,x,.712,z,.34,1.124,5.56,wall);
    a.box(ivory,x,1.286,z,.43,.118,5.60);
    solid(B,x,z,.34,5.56,1.345);
    a.add(plane,'glass',0xa9cbc9,x,2.487,z,5.74,2.285,1,blank,[0,E,0]);
    solid(B,x,z,.09,5.74,3.63,1.345,{glass:true});
    a.metal(iron,x,3.73,z,.29,.26,6);
    a.metal(iron,x,3.03,z,.138,.088,6);
    for(let k=-2;k<=2;k++)a.metal(iron,x,2.49,z+k*.934,.125,2.29,.077);
    beam(a,ivory,[x,5.068,z-3*t],[x,3.84,z+3*t],.20,.22);
    for(let k=-3;k<=3;k++){
     const h=.58-.146*k;
     b.metal(slate,x,3.8+h/2,z+k*.73*t,.114,h,.11);
    }
   }
   const glazing=grid(2,1,(u,v)=>[x,4.93+v*(4.17-4.61*Math.abs(u-.5)),410+12*u]);
   a.add(glazing,'glass',0x89adae,0,0,0);
   a.metal(iron,x,6.67,416,.191,.157,12);
   for(const t of [-1,1]){
    beam(a,ivory,[x+.106*s,6.785,416+t*6.05],[x+.106*s,9.117,416],.15,.206);
    for(let i=0;i<=4;i++){
     const z=t*(i+1),h=4.165-Math.abs(z)*.385;
     b.metal(iron,x,4.93+h/2,416+z,.114,h,.094);
    }
   }
  }
  for(const t of [-1,1]){
   const z=416+4.175*t;
   a.box(brick,401,2.53,z,.38,4.76,3.575,wall);
   solid(B,401,z,.38,3.575,4.91);
   a.metal(dark,401,3.34,416+2.393*t,.244,6.4,.126);
   beam(a,iron,[427,2.64,416+t*6],[427,4.04,416+t*4.55],.197);
  }
  const M=new T.Matrix4().makeRotationY(-E);M.setPosition(401,0,416);
  registerDoor(M,0,0,F,4.70,3.14,'shutter');
  // Pocket entirely outside the path of the open shutter leaf.
  a.box(iron,400.797,4.128,416,.215,1.65,4.75,blank);
  a.box(iron,401.19,4.128,416,.14,1.65,4.75,blank);
  face(a,receiving,400.68,4.102,416,4.51,.782,-E);
  solid(B,400.797,416,.215,4.75,4.953,3.303);
  a.metal(iron,401,4.91,416,.198,.16,12);
  a.metal(dark,427,4.46,416,.426,1.24,12.37);
  solid(B,427,416,.426,12.37,5.08,3.84);
  for(const y of [3.86,5.09]){
   a.metal(ivory,427,y,416,.602,.115,12.62);
   b.metal(brass,427.276,y+.102,416,.08,.047,12.54);
  }
  for(const t of [-1,1])face(a,title,427+t*.219,4.47,416,10.75,1.091,t*E);
  // Cast iron fanlight, tied into the face of the truss. Both ends
  // of each radial bar terminate on the clock rim and fascia extrusion.
  const arc=u=>[427.172,5.122+3.026*Math.sin(u),416+5.63*Math.cos(u)];
  for(let i=0;i<22;i++)beam(a,ivory,arc(i*pi/22),arc((i+1)*pi/22),.123,.164);
  for(let i=1;i<11;i++)beam(a,ivory,[427.166,6.55,416],arc(i*pi/11),.066,.071);
  for(const [x,r,h,c] of [[427.21,1.091,.197,iron],[427.319,1.003,.079,brass],[427.38,.924,.072,dark]])
   a.add(new T.CylinderGeometry(r,r,h,44),'metal',c,x,6.55,416,1,1,1,blank,[0,0,E]);
  circle(a,clock,427.423,6.55,416,.89,E);
  site.hands=[.468,.704].map((length,i)=>{
   const g=new T.BoxGeometry(.017,i?.049:.073,length+.146).translate(0,0,-length/2+.073);
   const hand=new T.Mesh(g,new T.MeshStandardMaterial({color:0x172528}));
   hand.position.set(427.453+i*.027,6.55,416);hand.name=i?'Minute hand':'Hour hand';
   site.details.add(hand);return hand;
  });
  b.line(brass,[427.419,6.55,416],[427.52,6.55,416],.076);
 }
 function canopy(B,a,b){
  // Striped canvas pulled between an eave rail and two pavement standards.
  const cloth=grid(40,7,(u,v)=>[430.61-3.48*v,2.91+.625*v-.122*Math.sin(v*pi),410.02-4.04*u]);
  a.add(cloth,'wood',0xffffff,0,0,0,1,1,1,stripe);
  const hem=grid(80,1,(u,v)=>[430.61,2.91-(1-v)*(.151+.092*Math.abs(Math.sin(10*u*pi))),410.02-4.04*u]);
  a.add(hem,'wood',0xffffff,0,0,0,1,1,1,stripe);
  weatherCeilings.push({x0:427.13,x1:430.61,z0:405.98,z1:410.02,h:2.89});
  for(const s of [-1,1]){
   const z=408+s*1.914;
   a.metal(iron,430.54,1.52,z,.101,2.74,.101);
   a.metal(dark,430.54,.261,z,.214,.222,.214);
   beam(a,iron,[427.07,3.49,z],[430.54,2.84,z],.081);
   beam(b,iron,[430.54,2.23,z],[429.78,2.964,z],.055);
   solid(B,430.54,z,.123,.123,2.89);
  }
  a.metal(iron,430.54,2.84,408,.094,.115,4.027);
  a.metal(iron,427.11,3.52,408,.101,.103,4.05);
  solid(B,428.87,408,3.48,4.04,3.53,2.845,{walkIgnore:true});
 }
 function bench(B,a,b,ao,x,z,dir=1){
  // Broad bent iron straps supporting profiled seat and back boards.
  for(const t of [-1,1]){
   const end=z+t*1.053;
   for(const side of [-1,1]){
    a.metal(dark,x+side*.204,.347,end,.082,.394,.094);
    b.metal(iron,x+side*.204,.174,end,.139,.048,.17);
   }
   a.metal(iron,x,.543,end,.594,.071,.117);
   beam(a,iron,[x-.206*dir,.34,end],[x-.379*dir,1.06,end],.072,.093);
   b.metal(iron,x,.763,end,.618,.054,.072);
   b.metal(iron,x+.222,.644,end,.048,.205,.061);
   contact(ao,x,F+.013,end,1,.51);
  }
  for(let j=-2;j<=2;j++)a.box(j%2?wood:oak,x+j*.104,.607,z,.096,.056,2.56,grain);
  for(let j=0;j<3;j++)a.box(wood,x-dir*(.242+.027*j),.757+.118*j,z,.059,.106,2.56,grain,[0,0,.222*dir]);
  solid(B,x,z,.574,2.56,.637);solid(B,x-.308*dir,z,.12,2.56,1.067,.633);
  contact(ao,x,F+.009,z,1.62,3.65);
 }
 function courtyard(B,a,b,ao){
  for(const z of [403.65,424.3])bench(B,a,b,ao,434.48,z);
  for(const x of [422.72,424.85])bench(B,a,b,ao,x,425.1,x<424?1:-1);
  a.box(wood,423.78,.922,425.1,.867,.075,2.675,grain);
  for(const z of [424.19,426.01]){
   a.metal(iron,423.78,.518,z,.123,.736,.186);
   a.metal(dark,423.78,.191,z,.712,.082,.344);
  }
  solid(B,423.78,425.1,.867,2.675,.96);
  contact(ao,423.78,F+.009,425.1,1.73,3.71);
  // The covered floor uses the city's wet stone. Brass strips follow the
  // thresholds and a double drain separates the ice counter from the aisle.
  topQuad(MAT.plaza,396,436,.156,396,436,3,null,false);
  topQuad(MAT.stone,401,427,.159,404,428,1.37,null,false);
  for(const z of [410,422])a.metal(brass,414,.161,z,26,.004,.054);
  for(const z of [413.63,418.37]){
   a.metal(dark,421,.162,z,3.59,.005,.114);
   for(let k=-25;k<=25;k++)b.metal(steel,421+k*.069,.166,z,.035,.004,.111);
  }
 }
 // All counters use local +Z towards a customer. Transform their fittings
 // before batching so three separate sites share the same material draws.
 function local(a,{x:X,z:Z,yaw}){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(x,y,z)=>[X+x*c+z*s,y,Z+z*c-x*s];
  const r=([x=0,y=0,z=0]=[])=>[x,y+yaw,z];
  return {
   add:(g,m,t,x,y,z,w,h,d,uv,rot)=>a.add(g,m,t,...p(x,y,z),w,h,d,uv,r(rot)),
   box:(t,x,y,z,w,h,d,uv,rot)=>a.box(t,...p(x,y,z),w,h,d,uv,r(rot)),
   metal:(t,x,y,z,w,h,d,rot)=>a.metal(t,...p(x,y,z),w,h,d,r(rot)),
   line:(t,u,v,k,m)=>a.line(t,p(...u),p(...v),k,m),
   turn:(m,t,x,y,z,profile,n,rot)=>a.turn(m,t,...p(x,y,z),profile,n,r(rot))
  };
 }
 function scale(a,x){
  const y=1.064;
  a.metal(dark,x,y+.017,0,.341,.034,.289);
  a.box(ivory,x,y+.131,-.015,.259,.214,.214,blank);
  a.add(rod,'metal',brass,x,y+.146,.114,.139,.054,.139,blank,[E,0,0]);
  circle(a,dial,x,y+.146,.142,.124,0);
  a.metal(dark,x,y+.261,0,.08,.046,.068);
  a.turn('metal',steel,x,y+.284,0,[[0,0],[.073,0],[.16,.04],[.19,.086],[.19,.092],[.18,.09],[.153,.048],[.07,.008],[0,.008]],18);
 }
 function basket(a,x,y,z){
  a.turn('wood',0xad773d,x,y,z,[[.136,0],[.171,.171],[.164,.175],[.123,.019],[0,.019]],12);
  for(let i=0;i<3;i++){
   const r=.144+i*.014;
   a.turn('wood',oak,x,y+.027+i*.067,z,[[r,0],[r+.005,.012],[r,.016]],12);
  }
 }
 function fitting(B,mass,fine,shadow,i){
  const s=stalls[i],{x,z}=s,roll=i===2;
  const a=local(mass,s),b=local(fine,s),ao=local(shadow,s);
  const body=[blue,iron,0x953f2c][i],finish=i?wood:steel;
  const hit=(u,v,w,d,h,y0=F)=>solid(B,x+(roll?v:i?-u:u),z+(roll?-u:i?-v:v),roll?d:w,roll?w:d,h,y0);
  hit(0,0,3.18,1.016,1.064);
  contact(ao,0,F+.016,0,4.81,1.96);
  for(const t of [-1,1]){
   for(const j of [-1,1])a.box(body,t*1.49,.572,j*.434,.113,.844,.111);
   a.box(body,t*1.49,.615,0,.094,.728,.816);
   a.box(body,0,.907,t*.435,2.94,.172,.094);
   b.metal(brass,0,1.031,t*.51,3.18,.033,.008);
  }
  a.box(body,0,.572,-.41,2.968,.757,.05);
  a.box(body,0,.406,0,2.986,.059,.868);
  a.box(body,0,.36,.439,3.047,.117,.072);
  a.box(finish,0,1.029,0,3.18,.07,1.016);
  for(const u of [-.84,.84]){
   a.box(body,u,.656,0,.073,.658,.845);
   for(const y of [.344,.901])b.metal(brass,u,y,.484,.016,.016,.008);
  }
  // Wicker return baskets and a stack of folded bags below the counter.
  for(const u of [-1.144,1.144])basket(b,u,.436,.181);
  for(let k=0;k<7;k++)b.box(k%2?0xcb9b64:oak,-.3,.45+k*.028,.183,.435,.028,.366,grain,[0,.019*Math.sin(k),0]);
  b.box(0x91623d,.43,.552,.144,.524,.232,.452);
  b.box(oak,.43,.553,.144,.063,.234,.456,blank);
  // Rolled metal tray lips on ice, beech on produce and a narrow serving board outside.
  a.box(finish,0,i===1?1.078:1.08,0,1.98,i===1?.028:.032,.77);
  for(const t of [-1,1]){
   b.box(finish,.98*t,1.118,0,.024,.076,.77);
   b.box(finish,0,1.118,.375*t,1.974,.076,.022);
  }
  hit(0,0,1.98,.77,1.15,1.064);
  if(!roll){scale(b,-1.267);hit(-1.267,0,.326,.292,1.44,1.064);}
  else for(let k=0;k<6;k++)b.box(ivory,-1.263,1.07+.012*k,0,.294,.012,.428,blank,[0,.044*Math.sin(k),0]);
  // Card reader and a clipped price ticket on a weighted foot.
  b.metal(dark,1.281,1.078,.166,.224,.028,.186);
  b.metal(iron,1.281,1.153,.145,.054,.136,.068);
  b.metal(dark,1.281,1.223,.158,.251,.175,.051,[-.57,0,0]);
  b.add(plane,'glow',0xe5ffea,1.281,1.239,.182,.221,.123,1,pay,[-.57,0,0]);
  hit(1.281,.152,.25,.198,1.312,1.064);
  b.metal(dark,.558,1.074,.429,.113,.020,.056);
  b.metal(brass,.558,1.168,.429,.013,.205,.015);
  b.box(ivory,.558,1.281,.433,.398,.162,.006,blank);
  face(b,price(i),.558,1.281,.437,.392,.156);
  b.metal(steel,.558,1.205,.437,.047,.031,.016);
  // The supports are tied into the counter frame. The takeaway light
  // instead hangs from the front purlin of the canvas roof.
  if(!roll){
   for(const t of [-1,1]){
    a.metal(iron,t*1.483,1.973,-.448,.059,1.835,.053);
    hit(t*1.483,-.448,.059,.053,2.89,1.064);
   }
   a.metal(iron,0,2.863,-.448,3.07,.069,.084);
   a.metal(iron,0,2.86,-.17,.06,.059,.603);
  }else a.metal(iron,0,2.849,.676,.063,.062,1.328);
  b.metal(dark,0,2.713,.03,.024,.279,.024);
  b.turn('metal',body,0,2.418,.03,[[.247,0],[.245,.024],[.124,.092],[.075,.143],[.047,.15],[.046,.20],[0,.20]],14);
  b.add(rod,'glow',0xffeaca,0,2.412,.03,.212,.016,.212);
  INTERIORS.emitters.push({x,y:2.34,z,floorY:F,reach:5.68,intensity:1.29,colour:0xffe8bf});
 }
 // The back bands follow the whole curved body, including its underside.
 // Paint a small original repeat in body coordinates: U around the fish,
 // V from jaw to tail. Smoke darkens the dorsal skin; leave the belly
 // pearl and the operculum pale. No decals above the flank.
 const full=[0,0,1024,1024],rind=[314,807,176,177];
 function smokedSkin(){
  const {sin,cos,abs,min,max}=Math;
  const w=128,h=512,pixels=new Uint8Array(w*h*4),rand=random(637);
  const sat=t=>max(0,min(1,t));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=(i+.5)/w,v=(j+.5)/h,az=u*pi*2,side=cos(az);
   const vein=v+.009*sin(az*3+v*21)+.017*sin(az*7-v*14)+.008*sin(v*38);
   const bar=sin(vein*143+side*1.8);
   const stripe=sat((bar-.25)*3.8)*sat((side+.19+.11*cos(vein*68))*6)*
    sat((v-.235)*32)*sat((.918-v)*17);
   const salt=(rand()-.5)*.17,glint=.078*cos(v*290+cos(az*61+v*5)*2);
   const golden=sat(1.36-abs(side-.09)*2.5);
   const band=1-.72*stripe;
   const value=(.84+salt+glint+.09*sin(vein*61))*(1-.24*sat((v-.84)*6));
   const back=sat((side+.28)*.79);
   const off=4*(j*w+i);
   pixels[off]=min(255,value*band*(232-148*back+82*golden));
   pixels[off+1]=min(255,value*band*(187-111*back+19*golden));
   pixels[off+2]=min(255,value*band*(139-84*back-42*golden));
   pixels[off+3]=255;
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat);
  map.encoding=T.sRGBEncoding;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return new T.MeshStandardMaterial({name:'Kiln-bronzed skin',map,vertexColors:true,
   metalness:.21,roughness:.245,envMapIntensity:.83,side:T.DoubleSide});
 }
 // Fraction from nose to caudal peduncle, half depth on the flank
 // and half thickness above the ice (metres). Shoulders swell behind the gill cover.
 const body=[
  [0,.003,.002],[.028,.009,.007],[.077,.021,.016],[.125,.032,.023],
  [.183,.042,.031],[.223,.048,.036],[.26,.053,.038],[.33,.058,.041],
  [.425,.06,.043],[.54,.057,.041],[.64,.049,.037],[.745,.037,.03],
  [.84,.022,.019],[.91,.012,.011],[.965,.008,.007],[1,.009,.006]
 ];
 let pearl;
 function fish(a,x,k,detail){
  const rand=random(8219+k*521),size=.88+.158*rand(),bend=.025*(rand()-.46);
  const slope=[-.13,-.05,.088,.146,.031,-.097,-.167,.026][k],z=.071*(rand()-.5),y=1.124;
  function section(t,angle,lift=0){
   let n=1;
   while(n<body.length-1&&t>body[n][0])n++;
   const [s0,r0,h0]=body[n-1],[s1,r1,h1]=body[n],f=(t-s0)/(s1-s0);
   const width=r0+f*(r1-r0),height=h0+f*(h1-h0);
   const dx=bend*Math.sin(pi*t*1.56)+slope*(t-.5)*.44;
   return [dx-(width+lift)*Math.cos(angle),height*.88+.004+(height+lift)*Math.sin(angle),.265-.447*t];
  }
  const add=(g,color,m='food',uv=blank)=>a.add(g,m,color,x,y,z,size,size,size,uv);
  const skin=grid(detail?20:9,body.length-1,(u,v,i,j)=>section(body[j][0],2*pi*u));
  for(let i=0;i<skin.attributes.uv.count;i++){
   const j=Math.round(skin.attributes.uv.getY(i)*(body.length-1));
   skin.attributes.uv.setY(i,body[j][0]);
  }
  add(skin,[0xfff6de,0xece6d3,0xffe6bb,0xf8dec9][k%4],'smoke',full);
  const [cx,cy,cz]=section(1,pi/2);
  const tail=grid(detail?12:6,3,(u,v)=>{
   const fork=2*u-1;
   return [cx+fork*(.009+v*.052)-v*slope*.2,
    cy+.003*Math.sin(u*19)*v+.007*v*v,cz+.012-v*(.037+.051*Math.abs(fork))];
  });
  add(tail,0x80522c);
  if(!detail)return;
  const fin=(t,len,reach,angle)=>{
   const g=grid(7,2,(u,v)=>{
    const q=section(t+u*len,angle,.001);
    q[0]-=v*reach*Math.sin(pi*u)**.55;
    q[1]+=.003*v*Math.sin(u*29);q[2]-=v*.024;
    return q;
   });
   add(g,0x855428);
  };
  fin(.306,.182,.03,.24);fin(.663,.113,.02,.19);
  for(let j=0;j<4;j++)fin(.792+j*.034,.023,.008-j*.001,.3);
  // Sculpt a line on the surface instead of cutting a straight groove
  // through the head. The folded pectoral fin partly covers its root.
  for(const [start,width,color] of [[.194,.008,0xa9743e],[.202,.009,0x4b3220],[.211,.003,0xd19c5b]]){
   add(grid(13,1,(u,v)=>section(start+.037*Math.sin(u*pi)+v*width,.38+u*2.46,.0012)),color);
  }
  add(grid(8,1,(u,v)=>section(.005+.119*u,1.91+.46*Math.sin(u*2.1)+v*.098,.0008)),0x502916);
  const petal=grid(10,4,(u,v)=>section(.244+.199*u,1.89-.39*u+
   (v-.5)*.51*Math.sin(pi*u)**.58,.001+.005*Math.sin(pi*u)));
  add(petal,0x966334);
  for(let j=1;j<4;j++)add(grid(8,1,(u,v)=>section(.251+.173*u,1.89-.39*u+
   (j/4-.5)*.51*Math.sin(pi*u)**.58+v*.019,.002+.005*Math.sin(pi*u))),0x664124);
  // Nested lenses against the curved cheek, never upright buttons.
  const [ex,ey,ez]=section(.115,1.29);
  for(const [h,r,c] of [[-.001,.0124,0x432a1b],[.0008,.0104,0xdca44e],[.0032,.0061,0x292727]]){
   a.add(pearl,'food',c,x+(ex-.27*h)*size,y+(ey+h)*size,z+(ez+.37*h)*size,r*size,r*.43*size,r*size,blank,[.36,0,.24]);
  }
  a.add(pearl,'food',0xeacb8b,x+(ex-.003)*size,y+(ey+.0058)*size,z+(ez+.0011)*size,.00165,.0011,.0015);
  // Contact shadow leaves with the serving.
  add(grid(3,9,(u,v)=>{
   const p=section(v,pi*u);
   return [p[0]*1.09,.005+.001*Math.sin(v*6),p[2]];
  }),0x687d7c);
 }
 function ice(b,crumbs){
  const rand=random(256);
  const g=grid(51,21,(u,v)=>[(u-.5)*1.924,.022+.014*rand(),(.5-v)*.724]);
  const colors=[];
  for(let i=0;i<g.attributes.position.count;i++){
   const k=.51+rand()*.43;colors.push(.83*k,.94*k,k);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  b.add(g,'food',0xdce8eb,0,1.096,0);
  // A shallow field of broken facets. Each chunk enters the solid bed.
  // Keep the brightest translucent tips low around the taper of the tail.
  for(let i=0;i<580;i++){
   const x=rand()*1.84-.92,z=rand()*.648-.324;
   const r=.014+.032*rand(),height=.018+.014*rand();
   const chip=grid(4,2,(u,v,j,k)=>{
    const angle=u*pi*2,rad=[.83,1,0][k]*(1+.19*Math.sin(i+j%4));
    return [Math.cos(angle)*rad+v*.26,v*1.23-.42+.16*Math.sin(angle-i),Math.sin(angle)*rad];
   });
   crumbs.add(chip,'ice',[0xb7cdd4,0xd6e2e6,0xd2dde1,0xeaf6fa][i%4],
    x,1.119,z,r,height,r*(.49+.38*rand()),blank,[.18*rand(),pi*rand(),.31*rand()]);
  }
 }
 function fruit(a,k,row,detail){
  const rand=random(337+1037*k+row*4507),species=k<4?0:k<7?1:2;
  const r=.058+.011*rand(),h=species===1?r*1.37:r*(.89+.12*rand());
  const lean=(rand()-.5)*.032,turn=2*pi*rand(),lobe=species===0?.046:.02;
  const x=(k-4.5)*.184+.015*Math.sin(k*.91+row*.6),z=(row-1.5)*.169+.021*(rand()-.5);
  // Slightly sunken crowns, streaks on the sunward cheek and a darker
  // crease where the fruit rests on the boards. All forty sit on the tray.
  const colors=[],variety=[[0xad3021,0xfcb035],[0xacac34,0xeec448],[0xe6690c,0xffb12c]][species];
  const red=new T.Color(variety[0]).convertSRGBToLinear(),gold=new T.Color(variety[1]).convertSRGBToLinear();
  const g=grid(detail?14:7,detail?11:5,(u,v)=>{
   const theta=u*2*pi,streak=Math.sin(5*theta+turn);
   const l=Math.sin(v*pi),top=-Math.cos(v*pi);
   const d=r*l*(1+lobe*streak)*(species===1?1.34-.88*v:1);
   const indent=(species===0?.19:.093)*Math.pow(Math.abs(top),11);
   const y=h*top*(1-indent)+lobe*streak*h*l*.7;
   const mix=.42+.25*Math.cos(theta+turn)+.17*top+.05*streak;
   const c=red.clone().lerp(gold,species?mix:mix*mix);
   colors.push(...c.multiplyScalar((.84+.26*rand())*(1+.21*top-1.55*indent)).toArray());
   return [d*Math.cos(theta)+lean*v,y,-d*Math.sin(theta)];
  });
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();
  const y=1.096-g.boundingBox.min.y;
  a.add(g,'food',0xffffff,x,y,z,1,1,1,rind);
  contact(a,x,1.097,z,r*3,r*2.85);
  if(!detail)return;
  const stem=h*(species===0?.81:.907),length=.017+(species===2?.002:.009+.016*rand());
  a.add(rod,'food',0x432d17,x+lean-.003,y+stem+length*.31,z,.0033,length,.003,blank,[0,0,.27]);
  const leaf=grid(9,2,(u,v,i)=>{
   const bitten=i===5&&v===1?.61:1;
   return [.07*u,.013*Math.sin(pi*u)-.008*Math.abs(.5-v)-.016*u*u,
    (.5-v)*.036*Math.sin(pi*u)**.64*bitten];
  });
  const size=(k+row)%3?.41:1.13;
  a.add(leaf,'food',row%2?0x3e662a:0x687422,x+lean-.005,y+stem+length*.59,z,size,size,size,blank,[.21,turn,.17]);
 }
 function roll(a,x,z,detail){
  a.add(cube,'food',0xf7edd9,x,1.1,z,.38,.008,.272);
  const bun=grid(detail?8:6,detail?6:4,(u,v)=>[.157*Math.cos(v*pi),.041*Math.sin(2*u*pi)*Math.sin(v*pi),.036*Math.cos(2*u*pi)*Math.sin(v*pi)]);
  for(const t of [-1,1]){
   a.add(bun,'food',0xc57429,x,1.145,z+t*.037);
   if(detail)a.add(bun,'food',0xffd690,x,1.159,z+t*.029,.944,.79,.82);
  }
  for(let k=-2;k<=2;k++){
   const dz=.011*Math.sin(k*4),dx=k*.047;
   const shrimp=grid(detail?7:4,detail?4:3,(u,v)=>{
    const angle=pi*(u-.5)*1.27,r=.013*Math.sin(pi*u)**.41;
    return [r*Math.cos(v*2*pi),(.024+r*Math.sin(v*2*pi))*Math.cos(angle),(.024+r*Math.sin(v*2*pi))*Math.sin(angle)];
   });
   a.add(shrimp,'food',k%2?0xff974f:0xf7b083,x+dx,1.175,z+dz,1,1,1,blank,[.35*k,.38,.1]);
   a.add(cube,'food',0x427538,x+dx,1.207,z+dz,.005,.006,.019,blank,[0,k,.2]);
  }
 }
 // Both levels share one live quantity. The far tray keeps real silhouettes.
 // Up close the bands, fins, stems and ice resolve on the same pieces.
 function display(site,i){
  const s=stalls[i],count=[8,10,8][i],bins=[];
  const tray=(detail)=>{
   const a=batch(site.details,site.m,s.item+(detail?' | close':' | aisle'),3);
   a.node.position.set(s.x,0,s.z);a.node.rotation.y=s.yaw;
   for(let k=0;k<count;k++){
    if(i===0)fish(a,(k-3.5)*.234,k,detail);
    if(i===1)for(let j=0;j<4;j++)fruit(a,k,j,detail);
    if(i===2)roll(a,(k%4-1.5)*.452,k<4?-.176:.176,detail);
   }
   const node=a.finish();
   for(const mesh of node.children){
    const g=mesh.geometry;
    bins.push({g,slice:g.index.count/count});
   }
   return node;
  };
  const aisle=tray(false),close=tray(true);
  close.visible=false;
  site.views.push({s,aisle,close});
  return n=>{for(const {g,slice} of bins)g.setDrawRange(0,n*slice);};
 }
 // The first two bays face the visitor from Ocean Drive. The other
 // pair are the cooperative's packing tables, not extra tills.
 const bays=[
  {x:421,z:412.9,yaw:0,name:'SMOKED FISH',paint:0x27595c,cloth:'#23615d'},
  {x:421,z:419.1,yaw:pi,name:'FRESH FRUIT',paint:0x9a4a27,cloth:'#b54c25'},
  {x:414.52,z:412.82,yaw:0,name:'PRESERVES',paint:0x975931,cloth:'#9b5222'},
  {x:414.52,z:419.18,yaw:pi,name:'CITRUS',paint:0x45613d,cloth:'#3e6547'}
 ];
 const panel=i=>[8,8+i*256,564,234],awning=i=>[588,10+i*256,428,232];
 function textiles(){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
  const g=sheet.getContext('2d'),rand=random(2812);
  for(const [i,bay] of bays.entries()){
   const y=i*128;
   // Printed enamel, pinstripes and a light duck cloth with slub yarn.
   g.fillStyle=bay.cloth;g.fillRect(0,y,1024,128);
   g.fillStyle='#daae60';g.fillRect(13,y+7,554,110);
   g.fillStyle=['#173932','#813b1d','#713e24','#314829'][i];g.fillRect(17,y+11,546,102);
   g.fillStyle='#fff1cb';g.font='bold 69px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
   g.fillText(bay.name,290,y+66,509);
   for(let j=0;j<7;j++){
    const x=588+j*61;
    g.fillStyle='#edddbb';g.fillRect(x+38,y+1,21,126);g.fillRect(x+33,y+1,2,126);
   }
   for(let j=0;j<2300;j++){
    g.fillStyle=j%3?'rgba(5,18,23,.088)':'rgba(255,247,215,.15)';
    g.fillRect(586+433*rand(),y+127*rand(),1+rand()*21,.8);
   }
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(sheet)??sheet);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'Awnings and enamel boards',map,vertexColors:true,side:T.DoubleSide,roughness:.82});
 }
 function canvasBay(B,batch,i){
  const s=bays[i],b=local(batch,s);
  const width=i<2?3.48:4.29,half=width*.5,z0=-.48,front=.91;
  // Ridge rail on the posts, two sloping outriggers and a rolled eave.
  // Keep it above the lamp stem, which passes through the centre brace.
  for(const t of [-1,1]){
   const x=t*(i<2?1.483:1.92);
   b.line(iron,[x,2.89,z0],[x,2.57,front],.026);
   b.line(iron,[x,2.16,z0],[x,2.64,.59],.022);
   b.line(brass,[x,2.83,z0],[x,2.61,-1.03],.021);
  }
  b.metal(iron,0,2.56,front,width,.05,.052);
  b.metal(iron,0,2.61,-1.035,width,.04,.041);
  // The upper cloth and both valances are one draw across all four bays.
  for(const f of [true,false]){
   const edge=f?front:-1.04,low=f?2.59:2.63;
   const top=grid(28,5,(u,v)=>[(u-.5)*width,
    low+(2.93-low)*v-(.058+.017*Math.sin(u*14*pi))*Math.sin(pi*v),edge+(z0-edge)*v]);
   b.add(top,'fabric',0xffffff,0,0,0,1,1,1,awning(i));
   const valance=grid(70,2,(u,v)=>[(u-.5)*width,
    low-(1-v)*(.139+.081*Math.abs(Math.sin(14*pi*u))),edge+.026*(f?1:-1)+.009*Math.sin(28*pi*u)]);
   b.add(valance,'fabric',0xffffff,0,0,0,1,1,1,awning(i));
  }
  // Hang the readable face on the short end. The board is tied at both
  // ends to the same transverse rail as the canvas, above standing reach.
  const end=half*(s.yaw?-1:1);
  b.metal(iron,end,2.78,-.01,.042,.047,1.92);
  b.metal(iron,end-Math.sign(end)*.13,2.78,-.45,.339,.047,.047);
  for(const dz of [-.665,.665])b.line(brass,[end,2.78,dz],[end,2.52,dz],.011);
  b.box(s.paint,end,2.379,0,.063,.367,1.66,blank);
  for(const sign of [-1,1]){
   b.add(plane,'fabric',0xffffff,end+sign*.034,2.379,0,1.63,.341,1,panel(i),[0,sign*E,0]);
   b.metal(brass,end,2.379+sign*.186,0,.074,.018,1.69);
  }
  solid(B,s.x,s.z,width,2,2.94,2.18);
 }
 // A slatted box on a packing table or a stepped shelf. Rows alternate
 // offsets like real trays. The upper row rests in the lower hollows.
 let bulk;
 function crate(b,x,y,z,kind,seed){
  const rand=random(seed);
  const fruitColours=[[0xd66a15,0xec8720,0xd55516,0xfba736],[0x8baf32,0xaabc34,0xd0c234,0x8d9c45],
   [0xc53923,0xac261f,0xe16935,0xb83f24],[0xf1cb48,0xeacd3c,0xd4ae37,0xf9c92d]];
  const tone=kind%2?0xa76a39:0xc18a4d;
  b.box(tone,x,y+.024,z,.836,.048,.602);
  for(const s of [-1,1]){
   b.box(tone,x+s*.405,y+.117,z,.036,.234,.602);
   for(let j=0;j<2;j++)b.box(j?oak:tone,x,y+.079+j*.099,z+s*.289,.81,.078,.028);
  }
  for(let row=0;row<4;row++)for(let n=0;n<5;n++){
   const u=x+(n-2)*.149+(rand()-.5)*.009,v=z+(row-1.5)*.137;
   const r=.063+rand()*.006,tint=fruitColours[kind][Math.floor(rand()*4)];
   b.add(bulk,'food',tint,u,y+.048+.95*r,v,r,r,r);
   if(row<3&&n<4){
    const light=fruitColours[kind][Math.floor(rand()*4)];
    b.add(bulk,'food',light,u+.074,y+.195,v+.068,r,r*1.03,r,blank,[.14,n,.11]);
   }
  }
 }
 function jars(b,x,y,z,rows,count,tint){
  for(let k=0;k<count;k++)for(let j=0;j<rows;j++){
   const u=x+(k-(count-1)*.5)*.163,v=z+.154*j;
   b.turn('food',tint,u,y,v,[[.055,0],[.068,.021],[.068,.127],[.052,.151],[.05,.166]],8);
   b.turn('food',0xf4e7b9,u,y+.039,v,[[.069,0],[.069,.059]],8);
   b.add(rod,'metal',brass,u,y+.172,v,.057,.025,.057);
   b.add(plane,'food',0x933f23,u,y+.069,v+.069,.049,.019,1);
  }
 }
 function counterTools(fine,i){
  const b=local(fine,stalls[i]);
  // Small gummed ticket roll and its torn end, on the fixed paper spindle.
  b.metal(iron,1.305,1.072,-.205,.275,.016,.203);
  for(const s of [-1,1]){
   b.metal(iron,1.305+s*.089,1.126,-.205,.011,.109,.039);
   b.add(rod,'metal',brass,1.305+s*.093,1.165,-.205,.014,.029,.014,blank,[0,0,E]);
  }
  b.add(rod,'wood',ivory,1.305,1.165,-.205,.078,.157,.078,blank,[0,0,E]);
  b.add(grid(3,6,(u,v)=>[1.305+(u-.5)*.145,1.242-.075*v*v,-.207+.153*v]),
   'food',0xffedbd,0,0,0);
  for(let k=0;k<7;k++)b.box(0x584434,1.245+k*.017,1.195,-.081,.009,.002,.002,blank);
  if(i===1)for(let k=0;k<5;k++){
   const z=(k-2)*.145;
   b.box(0x936039,0,1.094,z,1.921,.004,.139,grain);
  }
 }
 function packingBench(B,batch,ao,i){
  const s=bays[i],b=local(batch,s);
  const paint=s.paint;
  b.box(wood,0,.965,0,4.09,.096,1.08);
  b.box(paint,0,.658,-.44,4,.643,.14);
  b.box(paint,0,.325,0,4,.083,.986);
  for(const u of [-1.92,0,1.92]){
   for(const v of [-.45,.45])b.box(paint,u,.546,v,.122,.774,.114);
   if(u!==0)b.metal(iron,u,1.895,-.45,.075,2.021,.079);
  }
  b.metal(iron,0,2.863,-.448,4.03,.069,.084);
  b.metal(iron,0,2.86,-.17,.06,.059,.603);
  b.metal(dark,0,2.682,.03,.027,.36,.024);
  b.turn('metal',paint,0,2.31,.03,[[.214,0],[.189,.062],[.067,.127],[.051,.21],[0,.21]],12);
  b.add(rod,'glow',0xffe8b8,0,2.30,.03,.174,.02,.174);
  INTERIORS.emitters.push({x:s.x,y:2.23,z:s.z,floorY:F,reach:5.2,intensity:1.43,colour:0xffdfab});
  for(let k=0;k<4;k++){
   const x=(k-1.5)*.964;
   b.box(k%2?0xb18a58:0x825632,x,.585,.036,.836,.437,.687);
   b.box(0xe5bd7d,x,.585,.036,.099,.44,.691,blank);
   if(i===3||k===0)crate(b,x,1.013,.031,(k+i)%4,k+510);
   else{
    b.box(wood,x,1.052,-.146,.88,.078,.541);
    jars(b,x,1.091,-.267,2,5,[0,0x772f22,0xa85312,0x71602e][k]);
   }
  }
  contact(ao,s.x,.166,s.z,5.65,2.12);
  solid(B,s.x,s.z,4.09,1.08,1.29);
  for(const t of [-1,1])solid(B,s.x+1.92*t,s.z+(s.yaw?.45:-.45),.083,.091,2.89,1.29);
 }
 function wallStand(B,batch,ao,x,z,flip,id){
  const s={x,z,yaw:flip?pi:0},b=local(batch,s);
  const paint=id===0?0x1e4a43:0x85402d;
  b.box(paint,0,1.28,-.448,4.52,2.24,.093);
  for(const t of [-1,1]){
   b.box(wood,2.22*t,1.28,0,.118,2.24,.98);
   b.metal(brass,2.22*t,1.78,.49,.049,1.08,.022);
  }
  for(const height of [.274,.92,1.391,1.853,2.38]){
   b.box(height>1?wood:paint,0,height,0,4.48,.064,.931,grain);
   b.metal(brass,0,height,.467,4.46,.018,.012);
  }
  for(let j=0;j<5;j++){
   const u=(j-2)*.834;
   b.box(j%2?0x865930:oak,u,.586,.047,.739,.56,.741);
   b.box(0x704126,u,.608,.418,.185,.061,.007,blank);
   for(let k=0;k<3;k++){
    const h=[.952,1.423,1.885][k];
    if(k===0&&id===0||k===1&&id===1&&j%2)crate(b,u,h,.042,(j+id+k)%4,750+j*3+k);
    else for(let n=0;n<4;n++){
     const colour=[0x913a27,0x445d36,0xc69747,0x784e2b,0x244749][(k+j+id)%5];
     const l=u+(n-1.5)*.185;
     b.box(colour,l,h+.142,.22,.168,.284,.233,blank,[0,.028*Math.sin(n+id),0]);
     b.box(ivory,l,h+.174,.339,.136,.106,.009,blank);
     b.box(0x483421,l,h+.162,.345,.076,.012,.004,blank);
    }
   }
  }
  contact(ao,x,.165,z,5.34,2.13);
  solid(B,x,z,4.56,.989,2.418);
 }
 function hangingGarden(fine,i){
  const bay=bays[i],a=local(fine,bay),rnd=random(156+i*333);
  const x=i<2?-1.483:1.92;
  // Three cords meet on the cross rail; vines trail outside the basket.
  const y=2.036,z=-.034;
  const leaf=grid(3,2,(u,v)=>[u,.16*Math.sin(u*pi)-.14*Math.abs(v-.5),(v-.5)*Math.sin(u*pi)**.68]);
  a.line(iron,[x,2.83,-.45],[x,2.83,z],.016);
  for(let k=0;k<3;k++){
   const t=k*2*pi/3;
   a.line(dark,[x,2.83,z],[x+Math.cos(t)*.158,y+.167,z+Math.sin(t)*.158],.006);
  }
  a.turn('wood',0x9a572d,x,y,z,[[0,0],[.104,.015],[.162,.163],[.174,.164],[.17,.19],[0,.186]],12);
  a.add(rod,'food',0x443121,x,y+.19,z,.147,.008,.147);
  for(let j=0;j<9;j++){
   const az=j*2.4,length=.258+rnd()*.246;
   const dir=Math.cos(az),v=Math.sin(az),rise=.084+rnd()*.159;
   const at=t=>[x+dir*length*t,y+.195+rise*Math.sin(t*pi)-Math.pow(t,4)*(.074+.13*(j%3)),z+v*length*t];
   const stem=grid(6,1,(u,w)=>{
    const p=at(u);p[0]+=(w-.5)*.009*v;p[2]-=(w-.5)*.009*dir;return p;
   });
   a.add(stem,'food',0x4b6128,0,0,0);
   for(let n=0;n<5;n++){
    const u=(n+1)/5;
    a.add(leaf,'food',[0x537735,0x355828,0x779143,0x42612d][(n+j)%4],...at(u),
     .082+rnd()*.079,.084,.056+rnd()*.034,blank,[rnd()*.62,-az+(n%2?.64:-.59),.44-u*1.44]);
   }
  }
 }
 // Face the two ends of the packing line toward the quay. These boxes
 // stay behind the counter line, leaving the full public route through.
 function endDisplays(B,b,ao){
  for(const s of [-1,1]){
   const x=424.95,z=416+s*3.28;
   const a=local(b,{x,z,yaw:E}),tone=s>0?0x37584b:0x395568;
   a.box(tone,0,.493,0,2.104,.675,.987);
   a.box(oak,0,.845,0,2.133,.067,1.038);
   for(let j=0;j<14;j++)a.box(j%3?tone:iron,(j-6.5)*.148,.482,.501,.141,.584,.028,blank);
   for(const side of [-1,1]){
    a.metal(brass,side*.993,.47,.521,.046,.56,.018);
    a.box(wood,0,.49+side*.266,.522,2.11,.084,.026);
    const u=side*.489;
    if(s>0)crate(a,u,.879,.09,side>0?1:0,side+98);
    else{
     // Stacked lidded fish boxes, reinforced corners and brass catches.
     for(let i=0;i<(side>0?2:3);i++){
      const y=.88+i*.182;
      a.box(i%2?0x415d65:0x557c7c,u,y+.082,.079,.89,.164,.721,blank);
      a.box(0xabc3ba,u,y+.168,.079,.91,.027,.738,blank);
      a.metal(dark,u,y+.105,.443,.21,.045,.01);
      for(const t of [-1,1])a.metal(brass,u+t*.339,y+.135,.449,.064,.08,.017);
     }
    }
   }
   contact(ao,x,.168,z,1.75,3.17);
   solid(B,x,z,1.061,2.13,s>0?1.16:1.43);
  }
 }
 // A copper weathervane fish hung from the centre truss. Shaped metal
 // and soldered ribs, with a clear 2.6 m minimum under the tail.
 function crest(b){
  const x=420.5,y=3.11,z=416;
  const shell=grid(12,16,(u,v)=>{
   const w=.316*Math.sin(v*pi)**.69*(1.23-.73*v);
   return [w*.48*Math.sin(2*pi*u),w*Math.cos(2*pi*u),.91-v*1.83];
  });
  b.add(shell,'food',0xc2944c,x,y,z);
  const fin=grid(10,2,(u,v)=>[0,(u-.5)*(.054+.644*v),-.864-v*(.271+.162*Math.abs(u*2-1))]);
  b.add(fin,'food',0xb16d34,x,y,z);
  const upper=grid(8,1,(u,v)=>[0,.213+Math.sin(u*pi)*v*.226,.494-u*.646-v*.174]);
  b.add(upper,'food',0xe0aa54,x,y,z);
  for(const dz of [.41,-.53])b.line(iron,[x,6.19,z+dz],[x,y,z+dz],.016);
  for(const sign of [-1,1]){
   b.add(bulk,'metal',dark,x+.116*sign,y+.077,z+.536,.041,.056,.056);
   for(let n=0;n<6;n++){
    const t=.345+n*.079;
    b.add(grid(8,1,(u,v)=>{
     const a=(u-.5)*pi*.843;
     const w=.316*Math.sin(t*pi)**.69*(1.23-.73*t);
     return [sign*(w*.48+.008)*Math.cos(a),w*Math.sin(a),.91-t*1.83+.063*Math.sin(a)+.021*v];
    }),'food',0x7e4f30,x,y,z);
   }
  }
 }
 function fittings(B,b,ao){
  endDisplays(B,b,ao);crest(b);
  for(let i=0;i<bays.length;i++){
   if(i>=2)packingBench(B,b,ao,i);
   canvasBay(B,b,i);
   hangingGarden(b,i);
  }
  wallStand(B,b,ao,423.72,404.79,false,0);
  wallStand(B,b,ao,404.26,427.21,true,1);
  wallStand(B,b,ao,404.26,404.79,false,2);
  // Two festoons under the high central truss. The bulbs use the
  // market supply; the five shaded work lights use the city light pool.
  for(const s of [-1,1]){
   const z=416+s*2.12;
   for(let j=0;j<4;j++){
    const x=401+j*6.5;
    const at=u=>[x+6.5*u,3.985-.484*Math.sin(u*pi),z];
    if(j)beam(b,iron,[x,6.18,z],at(0),.022);
    for(let k=0;k<8;k++){
     const p=at(k/8);
     beam(b,dark,p,at((k+1)/8),.015);
     if(k%2){
      b.metal(dark,p[0],p[1]-.049,z,.063,.105,.066);
      b.add(bulk,'glow',0xffdba0,p[0],p[1]-.145,z,.07,.095,.07);
     }
    }
   }
  }
 }
 function receivingBay(B,a,b,ao){
  // Clear the centreline from the loading door to the east aisle.
  for(const s of [-1,1]){
   const z=416+s*4.06;
   for(const x of [402.49,406.39]){
    for(const t of [-1,1])a.metal(iron,x,.985,z+t*.428,.092,1.67,.083);
   }
   for(const y of [.342,1.038,1.77]){
    a.box(wood,404.44,y,z,3.93,.093,.907);
    b.metal(iron,404.44,y,z-.458*s,3.992,.108,.022);
   }
   solid(B,404.44,z,4,.946,1.82);
   contact(ao,404.44,.165,z,5.3,1.92);
   for(let n=0;n<9;n++){
    const x=402.965+(n%5)*.724,y=.389+Math.floor(n/5)*.696;
    a.box(n%3?0xbf915c:0x8e693d,x,y+.194,z,.689,.388,.633);
    b.box(0xe0b877,x,y+.195,z,.079,.392,.638,blank);
    b.box(ivory,x-.164,y+.209,z-.321*s,.159,.117,.014,blank);
    b.box(dark,x,y+.332,z-.317*s,.111,.035,.011,blank);
   }
   const u=404.32,v=416+8.06*s;
   for(const t of [-1,0,1])a.box(wood,u+t*.552,.209,v,.151,.118,.963);
   for(let k=0;k<6;k++)a.box(oak,u,.285,v+.164*(k-2.5),1.294,.034,.135);
   for(let k=0;k<3;k++){
    const y=.302+.319*k;
    a.box(k%2?blue:iron,u,y+.155,v,1.183,.31,.88);
    for(const t of [-1,1]){
     b.box(dark,u,y+(t>0?.276:.026),v,1.217,.052,.902);
     for(let j=0;j<3;j++)b.box(0x202f2c,u+.594*t,y+.116+j*.052,v,.017,.022,.684);
    }
   }
   solid(B,u,v,1.294,.963,1.259);
   contact(ao,u,.166,v,2.33,1.77);
  }
 }
 function service(site,i){
  const s=stalls[i],p=places()[i],capacity=[8,10,8][i],put=display(site,i);
  let remaining=capacity,day=null;
  put(remaining);
  const online=()=>cityPowerAt(s.x,s.z);
  // Match the other shop counters' in-session receipts and daily stock.
  function replenish(){
   const arrival=weather.day-(weather.hour<5?1:0);
   if(day===null)day=arrival;
   if(day<arrival&&online()){day=arrival;put(remaining=capacity);}
  }
  function label(){
   replenish();
   if(!online())return 'REGISTER OFFLINE';
   if(!remaining)return 'SOLD OUT · NEXT DELIVERY 05:00';
   return 'BUY '+s.item.toUpperCase()+' · $'+s.price+' · '+remaining+' LEFT';
  }
  worksPanel(p.x,F,p.z,label,()=>{
   replenish();
   if(!remaining)return toast(label(),1500);
   if(payAtCounter(s.x,s.z,'QUAY '+s.id.toUpperCase(),s.item,s.price,s.hp))put(--remaining);
  },1.13);
  site.refresh.push(replenish);
 }
 let market;
 function build(B){
  if(B.i!==6||B.j!==6)return false;
  if(market)return true;
  pearl=new T.SphereGeometry(1,10,5);bulk=new T.SphereGeometry(1,7,3);
  const root=new T.Group(),details=new T.Group(),m=finishes();
  root.name='Quay Market';details.name='Stall fittings';root.add(details);
  const site={root,details,m,refresh:[],views:[]};
  const a=batch(root,m,'Iron and glass hall',0),b=batch(details,m,'Trims and lamps',3),
   ao=batch(details,m,'Floor contact',3);
  courtyard(B,a,b,ao);roof(B,a,b);structure(B,a,b,ao);gables(B,a,b,site);canopy(B,a,b);
  receivingBay(B,a,b,ao);fittings(B,b,ao);
  const crumbs=batch(details,m,'Ice chips',3);
  for(let i=0;i<stalls.length;i++){
   fitting(B,a,b,ao,i);
   counterTools(b,i);
   if(i===0)ice(local(b,stalls[i]),local(crumbs,stalls[i]));
   service(site,i);
  }
  a.finish();b.finish();ao.finish();site.chips=crumbs.finish();site.chips.visible=false;
  scene.add(root);root.updateMatrixWorld(true);
  for(const mesh of a.node.children)globalThis.CityView?.screen(mesh,new T.Box3().setFromObject(mesh),0);
  market=site;details.visible=false;return true;
 }
 function tick(dt,p){
  if(!market||!p?.pos)return;
  const {x,z}=p.pos;
  const d=Math.max(Math.abs(x-414)-16,Math.abs(z-416)-13);
  const {hands,refresh,details,m}=market;
  details.visible=d<([26,37,50][QUALITY.level]+(details.visible?3:0));
  if(!details.visible)return;
  for(const {s,aisle,close} of market.views){
   const near=Math.hypot(x-s.x,z-s.z)<(close.visible?4.1:3.5);
   close.visible=near;aisle.visible=!near;
   if(s===stalls[0])market.chips.visible=near;
  }
  hands[0].rotation.x=E-pi*weather.hour/6;
  hands[1].rotation.x=E-pi*weather.hour*2;
  m.glow.emissiveIntensity=cityPowerAt(421,416)?.72:0;
  for(const update of refresh)update();
 }
 return {build,places,tick};
})();
