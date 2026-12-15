/* Three working edges of the peninsula. Manually surveyed on the 64 m
 * plan, with separate approach space for vehicles and people. Use the
 * existing gate and berth. Nothing builds another road or parcel. */
globalThis.UrbanWorks=(()=>{
 if(!globalThis.CompactCity)return null;
 const F=CompactFronts,T=THREE,pi=Math.PI,H=pi/2;
 const {rod,grid,random}=ShopGeometry.create({width:1,height:1,blank:[0,0,1,1],stone:[0,0,1,1]});
 const paint=0x315956,steel=0x637076,rust=0x874a30,coal=0x252928,iron=0x353c3d,
    red=0xa43729,straw=0xe9ae37,wood=0x9d744d,white=0xebe1c6,blue=0x2f4c5d,silver=0xbabeb6;
 const navy=[blue,white,steel],yellow=[straw,coal,white],green=[paint,white,0xb09562];
 const live=[],visits=[];
 const place=(name,id,x,z,yaw)=>visits.push({id:'town-'+id,name,x,z,yaw,kind:'site'});
 function hardware(ctx,M){
  const d=F.frame(ctx.fine,M),a=F.frame(ctx.mass,M);
  const solid=(u,z,w,t,h,g=.15)=>F.margin(ctx.B,M,u,z,w,t,h,g);
  function plaque(name,sub,u,y,z,w,h,pal=green){
   const p=F.sign(name,sub,pal);
   a.box(pal[0],u,y,z,w+.08,h+.09,.078,'metal');
   a.signboard(p,u,y,z+.047,w,h)
  }
  function cap(x,z,base,y,w,run){
   const h=.105;
   a.box(0x8b999c,x,y,z,w,h,run,'metal');
   a.box(paint,x,y-.084,z+run/2,w+.09,.245,.082,'metal');
   for(const edge of [-1,1]){
    const u=x+edge*(w/2-.152);
    for(const sign of [-1,1]){
     const v=z+sign*(run/2-.18);
     a.box(iron,u,(y+base)/2,v,.104,y-base,.095,'metal');
     a.box(steel,u,base+.126,v,.248,.252,.235,'metal');
     d.bar(iron,[u,y-.83,v],[u-.78*edge,y-.096,v],.043);
     d.bar(iron,[u,y-.697,v],[u,y-.096,v-.628*sign],.038);
     solid(u,v,.19,.184,y,base);
    }
    a.box(iron,u,y-.103,z,.136,.146,run,'metal');
   }
   const n=Math.ceil(w/.173);
   for(let k=1;k<n;k++)d.box(silver,x+w*(k/n-.5),y+.068,z,.028,.036,run,'metal');
   for(let k=-1;k<=1;k++)d.box(white,x+k*w*.324,y-.076,z,.899,.058,.096,'opal');
   solid(x,z,w,run,y+.083,y-.14);
   weatherCeilings.push({...lrect(M,x-w/2,x+w/2,-z-run*.5,-z+run*.5),h:y+.087})
  }
  return {a,d,solid,plaque,cap}
 }
 const tyre=new T.TorusGeometry(.289,.079,8,24),ridge=new T.TorusGeometry(.294,.011,4,24);
 function tires(a,d,x,y,z,n){
  for(let i=0;i<n;i++){
   const dx=x+.021*Math.sin(i*49+x),v=y+.083+.163*i;
   a.add(tyre,'ceramic',i%2?0x282a29:0x343432,dx,v,z,1.025,1.025,1,undefined,[H,0,0]);
   if(i===n-1)for(const scale of [.837,1.093])d.add(ridge,'ceramic',0x464641,dx,v+.065,z,scale,scale,1,undefined,[H,0,0]);
   if(i===0||i===n-1)for(let t=0;t<36;t++){
    const q=pi*t/18;
    d.box(0x222426,dx+Math.sin(q)*.377,v,z+Math.cos(q)*.377,.027,.081,.008,'ceramic',[0,q,.232])
   }
  }
 }
 function tin(d,x,y,z,color){
  d.add(rod,'metal',color,x,y+.114,z,.097,.223,.097);
  d.add(rod,'ceramic',white,x,y+.106,z,.099,.107,.099);
  d.add(rod,'metal',silver,x,y+.231,z,.102,.018,.102);
  d.add(rod,'metal',color,x,y+.244,z,.089,.009,.089);
  d.bar(iron,[x+.098,y+.181,z],[x,y+.302,z],.005);
  d.bar(iron,[x-.098,y+.181,z],[x,y+.302,z],.005)
 }
 function repaint(B){
  const ctx=F.layer(B),M=sideFrame(B,'E'),{a,d,solid,plaque}=hardware(ctx,M);
  const finishes=[0x223747,0x32695e,0x88a3aa,0xd4d0b9,0xf4bd52,0x9d5637,0xa63730,0x533142];
  // A documented choice at the counter changes a physical curved
  // sample under the inspection light. The existing respray still
  // owns its car operation and costs.
  const x=-6.112,h=2.776;
  a.box(blue,0,3.963,.281,21.94,.319,.643,'metal');
  for(const dir of [-1,1]){
   a.box(iron,dir*2.539,1.931,.113,.276,3.586,.268,'metal');
   a.box(straw,dir*2.537,1.163,.252,.237,1.952,.031);
   for(let k=0;k<6;k++)d.box(black,dir*2.537,.497+k*.276,.276,.231,.107,.016,'metal',[0,0,dir*.327]);
   d.box(silver,dir*2.536,2.996,.28,.147,.296,.071,'metal');
   d.add(rod,'opal',0xf7e3b5,dir*2.536,2.996,.339,.058,.052,.059,undefined,[H,0,0]);
   d.bar(iron,[dir*9.98,.21,.099],[dir*9.98,7.846,.099],.059)
  }
  for(let n=0;n<8;n++){
   const u=-9.54+n*.906;
   a.box(finishes[n],u,3.44,.074,.867,.621,.105);
   d.box(silver,u,3.112,.138,.84,.028,.036,'metal')
  }
  a.box(blue,x,1.535,.193,5.491,2.585,.308,'metal');
  a.box(steel,x,1.663,.364,5.184,1.772,.064,'metal');
  for(let k=0;k<3;k++){
   const y=1.098+k*.47;
   a.box(iron,x+1.442,y,.526,1.955,.059,.433,'metal');
   for(let j=0;j<6;j++)tin(d,x+.706+.286*j,y+.029,.519,finishes[(j+k)%8])
  }
  const board=x-.943;
  plaque('Finish library','PRESS C    /    NEXT SHADE',board,2.316,.468,2.739,.438,navy);
  const panel=grid(32,11,(u,v)=>[2.292*(u-.5),.886*(v-.5),.124*Math.sin(u*pi)+.106*Math.cos((v-.5)*pi)]);
  const sample=new T.Mesh(panel,new T.MeshStandardMaterial({color:lin(finishes[0]),roughness:.225,metalness:.36}));
  sample.name='Enamel sample · Fresh Coat';sample.applyMatrix4(new T.Matrix4().makeTranslation(board,1.527,.424).premultiply(M));scene.add(sample);
  const pick=lpt(M,board,-1.591),names=['Atlantic','Laurel','Pewter','Pearl','Saffron','Copper','Poppy','Plum'];
  let index=0;
  worksPanel(pick.x,.15,pick.z,()=>cityPowerAt(pick.x,pick.z)?'COMPARE PAINT':'DISPLAY OFFLINE',()=>{
   if(!cityPowerAt(pick.x,pick.z))return toast('Display offline',1100);
   index=(index+1)%finishes.length;sample.material.color.copy(lin(finishes[index]));toast(names[index],1250)
  },.91);
  place('Fresh Coat · Paint samples','paint',pick.x,pick.z,-H);
  solid(x,.389,5.561,.769,2.84);
  const u=6.844;
  plaque('Collection','FINISHED WORK   /   BAY 02',u,2.884,.155,4.373,.651,navy);
  for(const e of [-1,1]){
   a.box(iron,u+e*2.141,1.471,.284,.123,2.559,.126,'metal');
   for(let k=0;k<5;k++)d.box(0x828581,u+e*1.851,.844+.292*k,.338,.296,.111,.014,'metal')
  }
  a.box(0x50636b,u,1.326,.158,4.188,2.198,.226,'metal');
  for(let j=-2;j<=2;j++){
   const v=u+j*.806;
   a.box(0x8f9d98,v,1.38,.3,.743,1.941,.072,'metal');
   d.box(black,v-.215,1.419,.361,.111,.252,.062,'metal');
   d.box(straw,v-.215,1.491,.397,.043,.026,.009,'opal');
   for(let n=0;n<5;n++)d.box(coal,v,2.067+n*.034,.346,.394,.017,.016)
  }
  solid(u,.216,4.392,.445,2.54);
  for(let sign of [-1,1]){
   for(let j=0;j<2;j++)tires(a,d,sign*(9.215+j*.805),.15,.541,2+(j+1)%2);
   solid(sign*9.617,.541,1.545,.765,.651);
   d.shade(sign*9.617,.171,.541,2.213,1.139)
  }
  // Inside the level service gate the car still has a 5.9 m apron.
  for(const e of [-1,1])for(let j=0;j<5;j++){
   const z=-3.3-j*2.655;
   a.box(steel,7.98*e,1.15,z,.926,2,2.018,'metal');
   d.box(blue,7.476*e,1.17,z,.121,1.887,1.937,'metal');
   for(let k=0;k<6;k++)d.box(silver,7.395*e,.481+k*.285,z,.067,.038,.72,'metal');
   solid(7.984*e,z,1.155,2.036,2.151);
   a.box(white,e*3.306,3.516,z,.186,.049,1.748,'opal');
   d.box(0xc3ac62,e*2.916,.17,z,.083,.011,2.65,'ceramic')
  }
  ctx.finish()
 }
 const black=0x1c2020;
 function service(B){
  const ctx=F.layer(B),M=new T.Matrix4(),{a,d,solid,plaque,cap}=hardware(ctx,M);
  const front=new T.Matrix4().makeRotationY(pi).setPosition(349,0,399);
  const e=hardware(ctx,front);
  e.plaque('Wharf Service','BAY 02   /   WORKSHOP',-6.57,2.17,.123,3.866,.691,green);
  for(const dir of [-1,1]){
   const u=dir*3.813;
   e.a.box(iron,u,2.031,.137,.156,3.781,.195,'metal');
   e.a.box(straw,u,1.211,.248,.164,.189,.061);
   e.d.bar(steel,[u,3.788,.139],[u,3.947,1.586],.064);
   e.d.bar(iron,[u,4.591,.136],[u,4.178,1.563],.028);
   e.d.box(0xffdd9d,u,3.89,1.444,.388,.073,.214,'opal');
  }
  e.a.box(paint,0,4.069,.873,8.438,.114,1.715,'metal',[.056,0,0]);
  e.a.box(silver,0,4.031,1.731,8.471,.143,.064,'metal');
  e.solid(0,.88,8.48,1.72,4.18,3.869);
  for(let j=0;j<3;j++)tires(e.a,e.d,-5.288-j*.811,.15,.629,2+j%2);
  e.solid(-6.099,.629,2.426,.778,.65);
  // A reclaimed freight canopy faces Bay Ave. The open centre reaches
  // the fleet gate and gives the yard its actual turning space.
  cap(343.693,419.4,.15,3.71,10.636,5.66);
  plaque('Bay Wheel Works','TYRES    /    FITTING    /    AIR',343.71,3.277,422.255,6.306,.837,green);
  for(let k=0;k<3;k++){
   const x=340.071+3.251*k;
   for(let dir of [-1,1]){
    a.box(0x374749,x+dir*1.446,1.612,417.489,.127,2.943,.779,'metal');
    solid(x+dir*1.446,417.489,.144,.811,3.08)
   }
   for(let j=0;j<3;j++){
    const y=.32+j*.883;
    a.box(0x9f5f3a,x,y,417.489,2.926,.087,.93,'metal');
    for(let n=-1;n<=1;n++){
     const u=x+n*.817,z=417.436;
     a.add(tyre,'ceramic',0x292a28,u,y+.452,z,1.06,1.06,1.067);
     d.add(rod,'metal',k===1?coal:silver,u,y+.452,z,.226,.084,.226,undefined,[H,0,0]);
     d.add(rod,'metal',k===1?0x55534c:iron,u,y+.452,z+.047,.179,.023,.179,undefined,[H,0,0]);
     for(let t=0;t<6;t++){
      const q=t*pi/3;
      d.box(k===1?steel:silver,u+.078*Math.cos(q),y+.452+.078*Math.sin(q),z+.069,.182,.033,.027,'metal',[0,0,q])
     }
     d.add(rod,'metal',silver,u,y+.452,z+.074,.061,.061,.061,undefined,[H,0,0])
    }
   }
   solid(x,417.49,2.891,.952,2.958)
  }
  for(let i=0;i<2;i++){
   const x=341.1+i*5.143;
   a.box(i?red:paint,x,.744,420.265,2.041,1.13,.867,'metal');
   a.box(iron,x,1.348,420.265,2.141,.094,.966,'metal');
   for(let j=0;j<5;j++){
    d.box(i?0x953326:0x294c4a,x,.421+j*.19,420.713,1.884,.148,.037,'metal');
    d.box(chrome,x,.455+j*.19,420.749,.715,.037,.062,'metal')
   }
   solid(x,420.265,2.144,.966,1.396);
   for(let j=-2;j<=2;j++)tin(d,x+j*.292,1.395,420.23,j===1?red:paint)
  }
  // Compressor with two cylinder ends, dial, coiled hose and meter.
  const pump=351.347;
  a.add(rod,'metal',red,pump,.691,421.105,.381,1.51,.381,undefined,[0,0,H]);
  for(let s of [-1,1]){
   a.box(iron,pump+s*.558,.327,421.105,.153,.334,.744,'metal');
   d.add(rod,'metal',silver,pump+s*.748,.691,421.105,.325,.034,.325,undefined,[0,0,H]);
  }
  a.box(iron,pump,1.16,421.105,.826,.224,.391,'metal');
  d.bar(silver,[pump,1.16,421.105],[pump,1.65,421.105],.04);
  d.add(rod,'metal',iron,pump,1.677,421.105,.221,.204,.221,undefined,[H,0,0]);
  d.add(rod,'ceramic',white,pump,1.677,421.211,.199,.02,.199,undefined,[H,0,0]);
  for(let n=0;n<17;n++){
   const v=-1.183+n*.16;
   d.box(black,pump+Math.sin(v)*.154,1.677+Math.cos(v)*.154,421.228,.009,n%4?.023:.041,.006,'metal',[0,0,-v])
  }
  const pointer=new T.Group();pointer.position.set(pump,1.677,421.236);
  const needle=new T.Mesh(new T.BoxGeometry(.012,.161,.006),new T.MeshStandardMaterial({color:lin(red)}));needle.position.y=.061;pointer.add(needle);scene.add(pointer);
  for(let t=0;t<5;t++)d.add(hose,'ceramic',coal,pump+.518,.997,421.305+.041*t,.71,.71,.773);
  let motor=false,pressure=0;
  const online=()=>cityPowerAt(pump,421);
  worksPanel(pump,.15,422.315,()=>!online()?'COMPRESSOR OFFLINE':motor?'VENT AIR':'FILL AIR TANK',()=>{
   motor=!motor&&online();toast(motor?'Compressor running':'Venting',1250)
  },1.179);
  place('Bay Wheel Works · Compressor','air',pump,422.315,pi);
  live.push((dt,p)=>{
   if(!online())motor=false;
   pressure=Math.max(0,Math.min(1,pressure+dt*(motor?.293:-.434)));
   pointer.rotation.z=1.21-2.49*pressure;
   pointer.visible=Math.hypot(p.pos.x-pump,p.pos.z-421)<42
  });
  solid(pump,421.15,1.675,1.12,1.909);
  // Kerbs, drained service bays, stained concrete and the separating fence.
  for(let j=0;j<4;j++){
   const u=337.6+3.218*j;
   d.box(0xcebc85,u,.16,430.08,.093,.013,5.923,'ceramic');
   if(j<3){
    a.box(0x958c72,u+1.62,.258,427.541,1.915,.197,.308,'ceramic');
    solid(u+1.62,427.541,1.921,.308,.353)
   }
   d.shade(u+1.21,.171,429.262,1.514,3.75)
  }
  for(let j=0;j<=8;j++){
   const x=357.304+1.674*j;
   a.box(steel,x,.945,418.352,.097,1.58,.084,'metal');
   if(j<8)for(let k=0;k<8;k++){
    const u=x+.12+k*.205;
    d.bar(iron,[u,.311,418.352],[u+.812,1.65,418.352],.009);
    d.bar(iron,[u,1.65,418.352],[u+.812,.311,418.352],.009);
   }
  }
  for(let y of [.281,1.633])a.box(steel,364.345,y,418.352,14.243,.073,.079,'metal');
  solid(364.345,418.352,14.238,.085,1.734);
  for(let i=0;i<3;i++){
   const x=359.368+i*4.236;
   const h=1.125,z=421.623;
   a.box(i===1?0x40584e:0x496679,x,h*.5+.245,z,2.71,h,1.511,'metal');
   a.box(iron,x,1.457,z,2.786,.18,1.632,'metal');
   for(let j=0;j<5;j++)d.box(steel,x+(j-2)*.483,.872,z+.765,.04,.963,.035,'metal');
   for(let s of [-1,1])for(let z1 of [-.561,.561])d.add(rod,'ceramic',coal,x+s*1.111,.27,z+z1,.126,.097,.126,undefined,[0,0,H]);
   d.box(white,x,1.107,z+.789,.729,.22,.022,'metal');
   solid(x,z,2.794,1.643,1.551);
   d.shade(x,.179,z,4.927,2.33)
  }
  for(const [x,z]of [[334,421],[355.6,431.81],[369.3,431.72]]){
   a.box(0x928672,x,.531,z,2.742,.76,1.32,'ceramic');
   for(let j=-2;j<=2;j++)F.plant(d,x+j*.483,.909,z,j+37,j%2===0);
   solid(x,z,2.753,1.32,1.196)
  }
  ctx.finish()
 }
 const chrome=0xbcbbb4,bronze=0xb2955d,hose=new T.TorusGeometry(.316,.03,6,24);

 function quay(B){
  // Clear route in the centre. End rows have 1.7 m of platform behind
  // their outer columns, shorter benches flanking the ticket indicator.
  const ctx=F.layer(B),M=new T.Matrix4().makeRotationY(-H).setPosition(480,0,395);
  const {a,d,solid,plaque,cap}=hardware(ctx,M);
  const base=.25;
  // Service information changes with the actual gate. Printed destinations
  // and the painted berth numbers remain useful during a power cut.
  cap(0,0,base,3.96,9.554,4.725);
  const peak=grid(24,1,(u,v)=>[(2*u-1)*4.904,3.95+Math.sin(u*pi)*.915,(v-.5)*5.07]);
  a.add(peak,'ceramic',paint,0,0,0);
  for(let edge of [-1,1]){
   const q=edge*2.515;
   for(let i=0;i<18;i++){
    const v=i/18,w=(i+1)/18;
    d.bar(bronze,[(v-.5)*9.8,3.981+.91*Math.sin(v*pi),q],
     [(w-.5)*9.8,3.981+.91*Math.sin(w*pi),q],.041)
   }
   a.box(paint,0,4.01,q,9.883,.196,.112,'metal');
   for(let n=-5;n<=5;n++)d.box(steel,n*.811,4.02+.446*Math.sin(pi*(n+6)/12),q,.038,
    .887*Math.sin(pi*(n+6)/12),.026,'metal')
  }
  for(const dir of [-1,1]){
   const u=dir*3.895;
   for(let j=-1;j<=1;j++)a.box(iron,u,.458,j*1.43,.639,.408,.081,'metal');
   for(let j=0;j<6;j++)a.box(wood,u+(j-2.5)*.095,.679,0,.084,.058,3.47);
   for(let j=0;j<3;j++)a.box(wood,u+.261*dir,.85+j*.144,0,.079,.104,3.47);
   for(let j=-1;j<=1;j++){
    d.bar(iron,[u+.261*dir,.504,1.43*j],[u+.261*dir,1.211,1.43*j],.035);
    d.bar(steel,[u-.263*dir,.682,1.43*j],[u-.263*dir,.906,1.43*j],.022);
    d.bar(steel,[u-.263*dir,.907,1.43*j],[u+.245*dir,.907,1.43*j],.022)
   }
   solid(u,0,.674,3.492,1.204,base);
   d.shade(u,.277,0,1.52,5.185);
   const mat=new T.Matrix4().makeRotationY(dir>0?pi:0).setPosition(480,0,395+dir*4.475);
   for(let i=-1;i<=1;i++)Portico.art(F.frame(ctx.fine,mat),mat,i*.832,2.323,.091,.68,.923,(i+(dir>0?4:1)));
   a.box(paint,dir*4.506,2.194,0,.143,1.591,3.184,'metal');
   d.box(bronze,dir*4.505,2.998,0,.176,.096,4.29,'metal');
   for(let j=-1;j<2;j++)d.add(rod,'opal',white,dir*2.115,3.849,j*1.52,.188,.081,.188)
  }
  plaque('South Shore','01   •   HARBOR LOOP  02   •   03',0,3.376,2.567,5.135,.751,green);
  for(const j of [-1,1]){
   d.bar(steel,[1.653*j,3.985,2.537],[1.653*j,3.55,2.537],.023);
   // Cast promenade standards with an angled polished bell and globe.
   for(const v of [10.653,-8.952,-17.12]){
    const u=4.913*j;
    a.add(rod,'metal',paint,u,1.886,v,.078,3.28,.078);
    a.add(rod,'metal',steel,u,.548,v,.169,.61,.169);
    a.add(rod,'metal',bronze,u,3.526,v,.216,.079,.216);
    a.add(globe,'opal',white,u,3.774,v,.259,.316,.259);
    d.add(rod,'metal',paint,u,4.051,v,.189,.053,.189);
    d.add(rod,'metal',bronze,u,4.174,v,.052,.226,.052);
    solid(u,v,.349,.349,4.28,base)
   }
   for(const v of [-14.25,6.45]){
    const u=4.911*j;
    a.box(wood,u,.583,v,1.004,.665,3.059);
    d.box(iron,u,.946,v,1.05,.118,3.132,'metal');
    for(let n=-2;n<=2;n++)F.plant(d,u,.996,v+n*.512,231+n+j,true);
    solid(u,v,1.058,3.137,1.435,base)
   }
  }
  const [cv,g]=cvs(640,280),tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
  const screen=new T.Mesh(new T.PlaneGeometry(1.745,.758),new T.MeshBasicMaterial({map:tex}));
  screen.name='Launch service clock';
  screen.applyMatrix4(new T.Matrix4().makeTranslation(3.061,1.691,3.194).premultiply(M));scene.add(screen);
  a.box(paint,3.061,1.691,3.057,1.955,.962,.236,'metal');
  a.box(iron,3.061,.958,3.061,.189,1.409,.204,'metal');
  d.box(steel,3.061,.297,3.061,.685,.098,.632,'metal');
  solid(3.061,3.06,1.963,.489,2.121,base);
  const stop=lpt(M,3.061,-4.352);
  let prev='';
  const status=()=>!cityPowerAt(stop.x,stop.z)?'OFFLINE':globalThis.CoastTransit?.active?'UNDER WAY':'MIDDLE DOCK';
  place('South Shore · Waiting room','launch-board',stop.x,stop.z,H);
  worksPanel(stop.x,base,stop.z,()=>'CHECK LAUNCH',()=>toast(status()==='OFFLINE'?'Display offline':'Berth 02 · '+status(),1800),1.07);
  live.push((dt,p)=>{
   screen.visible=Math.hypot(p.pos.x-480,p.pos.z-395)<70;if(!screen.visible)return;
   const info=status(),s=weather.clockText+info;
   if(prev===s)return;prev=s;
   g.fillStyle='#132321';g.fillRect(0,0,cv.width,cv.height);
   if(info!=='OFFLINE'){
    g.fillStyle='#f2b657';g.font='600 56px monospace';g.textAlign='left';g.fillText('HARBOR LOOP',32,72);
    g.textAlign='right';g.fillStyle='#f6eee0';g.fillText(weather.clockText,608,72);
    g.fillStyle='#46736a';g.fillRect(32,94,576,3);g.fillStyle='#f2b657';
    g.textAlign='left';g.font='bold 84px monospace';g.fillText('02',32,194);
    g.font='bold 53px monospace';g.fillStyle='#f6eee0';g.fillText(info,184,181,402);
    g.font='30px monospace';g.fillStyle='#a8c8c1';g.fillText('FOLLOW THE CENTRAL WALK',35,246)
   }
   tex.needsUpdate=true
  });
  ctx.finish()
 }
 const globe=new T.SphereGeometry(1,12,8);
 function build(){
  const block=(i,j)=>blocks[i*N+j];
  repaint(block(2,6));service(block(5,6));quay(block(6,6));
 }
 function tick(dt,p){for(const update of live)update(dt,p)}
 return {build,tick,places:()=>visits}
})();
