/* Old Town public reception. The headquarters still owns the stone
 * counter, its public action, the clerks, access and the lobby walls.
 * Origin is the middle of its oak counter. +Z points toward the street. */
if(globalThis.CompactCity)globalThis.PublicReception=(()=>{
 const T=THREE,pi=Math.PI,blank=[985,978,12,12],grain=[359,793,453,213];
 const {batch,grid,plane,random,cube}=ShopGeometry.create({blank,stone:blank});
 const black=0x233337,teal=0x1e5156,cream=0xf7efda,gold=0xc09a5b,steel=0xb2b9b9;
 const paper=[0xfaf7eb,0xe0eae5,0xead9ba,0xcbdcdd],ink='#163b45',amber='#e4b461';
 const page=i=>[i*252+2,2,246,319];
 let site=null;
 function artwork(){
  const [c,g]=cvs(1024,1024),rng=random(418);
  const rect=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  function text(value,x,y,size,w,col=ink,align='left',weight=600){
   g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';
   g.font=weight+' '+size+'px Arial, sans-serif';g.fillText(value,x,y,w);
  }
  rect('#ffffff',0,0,1024,1024);
  // Single print sheet for the desk files, visitor book and pin board.
  for(const [i,[title,sub,lines]] of [
   ['Visitor guide','OLD TOWN',['Public records','Counter 01','Waiting area','Left of reception','Lift','Right of reception']],
   ['Town directory','NEARBY',['St. Mary Hospital','North-east of here','Verve Street','South-east of here','Harbor Loop','Middle dock']],
   ['Coastal walks','ON FOOT',['Pier Beach','Public boardwalk','Lighthouse Cove','Keeper path','South Shore','Promenade']]
  ].entries()){
   const x=252*i,col=['#164752','#9e5837','#2c685e'][i];
   rect('#fbf5e7',x,0,250,324);rect(col,x+5,5,240,74);
   text(sub,x+20,24,13,210,'#f8dda2');text(title,x+19,53,26,218,'#fffaf0');
   for(let j=0;j<6;j++){
    const top=104+Math.floor(j/2)*63;
    if(!(j%2)){rect(col,x+21,top-8,9,9);rect('#b6b3a7',x+20,top+37,207,1);}
    text(lines[j],x+42,top+j%2*21,j%2?15:18,183,j%2?'#495854':ink,'left',j%2?400:700);
   }
   text('COMMONSTREET',x+20,303,12,141,col);text('0'+(i+1),x+227,303,14,35,col,'right');
  }
  g.save();g.translate(890,132);
  for(let i=0;i<60;i++){
   rect(ink,i%5?-1:-2,-118,i%5?2:4,i%5?6:12);g.rotate(pi/30);
  }
  for(let i=1;i<=12;i++)text(String(i),86*Math.sin(i*pi/6),-86*Math.cos(i*pi/6),23,35,ink,'center');
  text('OLD TOWN',0,-42,10,100,ink,'center');g.restore();
  rect(ink,0,334,505,128);rect(amber,9,343,103,110);
  text('01',61,402,66,96,ink,'center',700);
  text('PUBLIC RECORDS',134,386,37,341,'#fff5dc');
  text('Visitor services',136,427,25,335,'#eee2c6','left',400);
  rect('#174449',513,334,511,128);
  text('←   Waiting area',765,397,50,436,'#eee4ce','center');
  rect('#ecf0ee',0,476,506,280);rect(ink,0,476,506,54);
  text('Public services',20,503,25,286,'#f4f0df');
  text('COUNTER   01',483,503,17,185,amber,'right');
  for(let i=0;i<4;i++){
   const y=558+54*i;
   rect('#d5e0df',12,y-17,480,36);rect(ink,18,y-9,17,17);
   text(['Desk directory','Visitor services','Building guide','City map'][i],48,y,19,300);
   rect('#94a59d',345,y-5,119-i*12,10);
  }
  // A screen-printed view of the nearby headland on the community board.
  rect('#edc38a',516,476,506,285);rect('#659996',516,624,506,137);
  g.fillStyle='#f6e0aa';g.beginPath();g.arc(876,556,43,0,2*pi);g.fill();
  for(let i=0;i<77;i++)rect('#e5dab1',518+rng()*447,629+rng()*73,7+rng()*46,1+rng()*3);
  g.fillStyle='#214751';g.beginPath();g.moveTo(516,594);g.lineTo(655,576);g.lineTo(727,605);
  g.lineTo(783,650);g.lineTo(845,681);g.lineTo(516,681);g.fill();
  rect('#fff4cf',633,512,32,71);rect(ink,624,511,50,6);rect(ink,630,493,38,19);
  rect(amber,636,497,26,12);rect('#bc5e42',632,541,34,15);
  rect(ink,516,682,506,79);text('Lighthouse Cove',544,723,42,460,'#fff1cc');
  rect('#21292c',0,780,340,235);
  for(let i=0;i<6;i++)for(let j=0;j<18;j++)rect('#727f82',5+18*j,790+35*i,15,28);
  rect('#b8966c',350,778,475,243);
  for(let i=0;i<660;i++){
   const x=355+453*rng(),y=790+rng()*205;
   rect(i%2?'#83542925':'#ffe6b722',x,y,1+rng(),rng()*(1010-y));
  }
  rect('#f6edd6',839,792,168,98);
  text('OLD TOWN',924,822,19,147,ink,'center');text('GUIDES',924,858,26,148,ink,'center');
  return ctex(c);
 }
 function materials(){
  const map=artwork();
  const finish=(name,roughness,metalness=0,options={})=>new T.MeshStandardMaterial({
   name,roughness,metalness,vertexColors:true,...options
  });
  return {
   wood:finish('Oak and printed stock',.68,0,{map}),
   metal:finish('Brushed fittings',.39,.55),
   leaves:finish('Variegated leaves',.61,0,{side:T.DoubleSide}),
   glass:finish('Safety glazing',.14,.07,{transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}),
   monitor:new T.MeshBasicMaterial({name:'Staff terminal',map,vertexColors:true})
  };
 }
 function print(b,x,y,z,w,h,uv,r=null,mat='wood'){
  b.add(plane,mat,0xffffff,x,y,z,w,h,1,uv,r);
 }
 function backWall(b,f,d){
  const Z=-2.465;
  // Cork, folded print stock, pins and a brass lip occupy the right bay.
  const cx=3.296,y=.822;
  b.box(0x332e22,cx,y,Z-.042,1.747,1.38,.064);
  b.box(0xbb9569,cx,y,Z,1.69,1.32,.031);
  for(const sign of [-1,1]){
   b.metal(gold,cx+.851*sign,y,Z+.012,.029,1.368,.036);
   b.metal(gold,cx,y+.675*sign,Z+.012,1.73,.024,.036);
  }
  const pictures=[[-.298,.248,.915,.523,[518,478,502,281],.021],
   [.469,.167,.387,.53,page(2),-.044],[-.504,-.284,.336,.433,page(1),-.064],
   [-.091,-.286,.314,.418,page(0),.036],[.474,-.362,.452,.23,[842,797,162,89],-.03]];
  for(const [i,[x,h,w,a,uv,roll]] of pictures.entries()){
   b.box(cream,cx+x,y+h,Z+.019,w+.031,a+.031,.007,blank,[0,0,roll]);
   print(b,cx+x,y+h,Z+.024,w,a,uv,[0,0,roll]);
   const py=y+h+a*.478;
   f.line(i%2?0xc07b49:teal,[cx+x,py,Z+.024],[cx+x,py,Z+.046],.014);
  }
  // Wall clock and sign use the same backboard as the existing town seal.
  const u=-3.285,v=1.06;
  b.turn('metal',0x534936,u,v,Z-.063,[[0,0],[.408,0],[.423,.019],[.423,.104],[.414,.123],
    [.39,.123],[.385,.101],[0,.101]],48,[pi/2,0,0]);
  b.add(new T.CircleGeometry(.386,48),'wood',cream,u,v,Z+.04,1,1,1,[766,8,248,248]);
  for(const [i,key] of ['hour','minute'].entries()){
   const g=new T.BoxGeometry(i?.014:.027,i?.36:.272,.008);
   g.translate(0,i?.136:.092,0);
   const hand=new T.Mesh(g,new T.MeshStandardMaterial({color:lin(i?0x844623:black)}));
   hand.name='Lobby '+key+' hand';hand.position.set(u,v,Z+.047+.012*i);
   d.root.add(hand);d[key]=hand;
  }
  b.line(gold,[u,v,Z+.04],[u,v,Z+.087],.030);
  b.box(black,u,.267,Z-.017,1.52,.392,.074);
  print(b,u,.267,Z+.021,1.477,.356,[518,339,501,118]);
 }
 function trays(b,f,x,z){
  const w=.321,h=.221;
  for(const side of [-1,1])for(const end of [-1,1]){
   const u=x+side*.146,v=z+end*.083;
   b.line(steel,[u,0,v],[u,.156,v],.004);
   b.line(black,[u,0,v],[u,.006,v],.011);
  }
  for(let k=0;k<2;k++){
   const y=.009+k*.094;
   b.metal(black,x,y,z,w,.009,h);
   for(const side of [-1,1]){
    b.metal(black,x+side*(w/2-.004),y+.022,z,.008,.05,h);
   }
   b.metal(black,x,y+.017,z-.109,w,.04,.007);
   b.box(paper[k+1],x,y+.017,z,.273,.027,.189);
   for(let j=0;j<4;j++){
    const top=y+.032+j*.003;
    f.box(paper[j],x+j*.002,top,z,.272,.003,.186,blank,[0,.037*j,0]);
    f.box(j%2?0xb8653a:0xc7a14d,x-.097+j*.055,top,z+.105,.053,.002,.025);
   }
  }
 }
 function pens(b,f,x,z){
  b.turn('metal',teal,x,0,z,[[0,0],[.045,0],[.047,.005],[.047,.106],[.042,.107],[.041,.009],[0,.009]],16);
  b.turn('metal',gold,x,0,z,[[.047,.092],[.048,.092],[.048,.098],[.047,.098]],18);
  for(let i=0;i<7;i++){
   const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),h=.197-i*.006;
   const end=[x+.047*dx,h,z+.047*dz];
   f.line([black,0x21557e,0xc68637][i%3],[x+.016*dx,.009,z+.016*dz],end,.004,'wood');
   f.line(i%2?gold:steel,end,[x+.048*dx,h+.011,z+.048*dz],.003);
  }
 }
 function deskFinish(b,f){
  // Retain the original front plaque and accessible side desk. Add the
  // reveal at each end in the same two tones as the headquarters joinery.
  for(const sign of [-1,1]){
   for(let i=0;i<24;i++){
    const u=sign*(1.216+.073*i);
    b.box(0xd0b697,u,-.468,.47,.054,.78,.022,grain);
   }
   b.metal(gold,sign*2.05,-.086,.484,1.69,.015,.018);
   b.box(black,sign*2.05,-.927,.464,1.72,.135,.014);
   // A clear central opening for conversations. Each panel sits in two
   // brass channel shoes on the oak top, with eased green arrises.
   const x=sign*2.012,z=-.221;
   b.add(cube,'glass',0xa4dddf,x,.421,z,1.705,.602,.012);
   for(const edge of [-1,1]){
    const u=x+.787*edge;
    b.metal(black,u,.012,z,.102,.024,.10);
    for(const face of [-1,1])b.metal(gold,u,.113,z+.016*face,.061,.18,.02);
    f.line(steel,[u,.149,z-.028],[u,.149,z+.029],.009);
    f.box(0x7fada6,x+.852*edge,.421,z,.002,.603,.012);
    f.box(0x7fada6,x,.421+.301*edge,z,1.702,.002,.012);
   }
   for(let j=0;j<9;j++)f.box(0xc9dcd8,x+(j-4)*.143,.604,z+.0065,.067,.011,.001);
  }
  // Narrow writing pad and a tethered ballpoint on the clear counter.
  b.box(0x30504c,.107,.003,.236,.827,.006,.409);
  f.box(0xfaf5de,.145,.008,.238,.212,.004,.312);
  print(f,.145,.0105,.238,.205,.298,page(0),[-pi/2,0,0]);
  b.turn('metal',0x232829,.444,.006,.119,[[0,0],[.038,0],[.03,.017],[.012,.022],[0,.022]],16);
  let last=[.444,.025,.119];
  for(let j=1;j<=20;j++){
   const t=j/20,a=[.444+.031*Math.sin(t*pi)-.09*t,.009+.016*(1-t),.119+.037*t+.17*Math.sin(t*pi)];
   f.line(black,last,a,.0016,'wood');last=a;
  }
  f.line(0x253840,last,[.318,.011,.303],.0057);
  f.line(gold,[.318,.011,.303],[.314,.008,.317],.0034);
  // Printed aluminum counter number, held by a folded foot.
  const x=-.739;
  b.metal(gold,x,.01,.326,.586,.02,.115);
  b.metal(0x23404a,x,.092,.313,.57,.16,.024);
  print(b,x,.092,.326,.554,.14,[3,337,500,122]);
  trays(b,f,-2.682,.16);pens(b,f,-1.667,.25);
  trays(b,f,1.233,.233);pens(b,f,.853,.183);
 }
 function workstation(b,f,d){
  const x=-.74,z=-.325;
  // The clerk faces the visitor. Monitor and keys face the clerk.
  b.metal(black,x,.012,z+.149,.276,.024,.16);
  b.metal(steel,x,.18,z+.149,.044,.337,.036);
  b.box(0x222e32,x,.344,z+.06,.592,.351,.042);
  b.box(0x344046,x,.344,z+.092,.183,.173,.025);
  b.metal(steel,x,.335,z+.123,.05,.077,.064);
  for(let j=0;j<18;j++)f.box(0x0b1517,x-.234+.027*j,.462,z+.083,.016,.022,.004);
  const display=batch(d.root,d.m,'Records terminal',3);
  print(display,x,.345,z+.037,.55,.311,[3,478,500,275],[0,pi,0],'monitor');
  d.terminal=display.finish();
  b.box(black,x,.012,-.429,.416,.024,.132);
  print(f,x,.0246,-.429,.41,.123,[3,783,333,230],[-pi/2,pi,0]);
  b.add(new T.SphereGeometry(1,12,6),'wood',0x384446,x-.26,.012,-.42,.036,.026,.054);
  f.line(black,[x+.128,.173,z+.082],[x+.126,.08,z+.075],.004);
  f.line(black,[x+.126,.08,z+.075],[x+.08,.022,z+.125],.004);
 }
 function pot(b,f){
  const x=2.696,z=.134,rng=random(191);
  b.turn('wood',0xc89664,x,0,z,[[0,0],[.103,0],[.108,.016],[.101,.025],[.136,.194],
   [.145,.196],[.145,.224],[.127,.224],[.127,.182],[0,.182]],24);
  b.turn('wood',0x3f3127,x,0,z,[[.13,.196],[0,.201]],24);
  const tones=[0x48744e,0x658951,0x3b6845,0x85a05d,0x345f43];
  for(let i=0;i<23;i++){
   const a=i*2.399,bearing=Math.cos(a),side=Math.sin(a),rise=.275+.175*rng();
   const spread=.117+rng()*.108,tip=i<11?.06:.19;
   const sample=(u,v)=>{
    const r=.048+spread*v*v,w=.048*(2*u-1)*Math.sin(pi*v)**.7;
    return [x+.82*(bearing*r-side*w),.19+rise*v-tip*v**3+.341*Math.abs(w),z+side*r+bearing*w];
   };
   b.add(grid(2,7,sample),'leaves',tones[i%5],0,0,0);
   for(let j=0;j<4;j++)f.line(0x8ba162,sample(.5,j/5),sample(.5,(j+1)/5),.0013,'leaves');
  }
 }
 function binder(b,f,d){
  const x=-2.145,z=.263,cover=0x744731;
  b.box(cover,x,.007,z,.458,.014,.329);
  for(const sign of [-1,1]){
   b.box(cream,x+.113*sign,.024,z,.194,.02,.296);
   for(let j=0;j<3;j++)f.box(0xd8d0b9,x+.113*sign,.018+.004*j,z,.195,.001,.298);
  }
  for(const s of [-.115,-.045,.045,.115])
   f.add(new T.TorusGeometry(.024,.002,5,16),'metal',steel,x,.029,z+s);
  for(const side of [-1,1]){
   const mesh=new T.Mesh(new T.PlaneGeometry(.191,.288),d.m.wood);
   const g=mesh.geometry;
   g.setAttribute('color',new T.Float32BufferAttribute([1,1,1,1,1,1,1,1,1,1,1,1],3));
   mesh.name=side<0?'Previous sheet':'Next sheet';
   mesh.rotation.x=-pi/2;mesh.position.set(x+side*.113,.0347,z);d.root.add(mesh);
   if(side<0)d.left=mesh;else d.right=mesh;
  }
  d.leaf=new T.Group();d.leaf.position.set(x,.035,z);d.leaf.name='Visitor directory · page hinge';
  d.root.add(d.leaf);
  const leaf=new T.Mesh(new T.PlaneGeometry(.191,.288,8,1),d.m.wood);
  const p=leaf.geometry.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
   const u=(p.getX(i)+.0955)/.191;
   p.setZ(i,.001+.006*Math.sin(pi*u));colors.push(1,1,1);
  }
  leaf.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));leaf.geometry.computeVertexNormals();
  leaf.position.x=.113;leaf.rotation.x=-pi/2;leaf.name='Turning page';
  d.leaf.add(leaf);d.sheet=leaf;
  const back=leaf.clone();back.material=new T.MeshStandardMaterial({side:T.BackSide,color:lin(cream)});
  back.name='Reverse of turning page';d.leaf.add(back);
  showPage(d.left,2);showPage(d.right,0);d.leaf.visible=false;d.page=0;
  worksPanel(170.75,.15,162.10,()=>d.turn?'TURNING PAGE':'TURN PAGE',()=>{
   if(d.turn)return;
   d.turn=.001;d.leaf.visible=true;showPage(d.sheet,d.page);
   d.page=(d.page+1)%3;showPage(d.right,d.page);
   const title=['Visitor guide','Town directory','Coastal walks'][d.page];
   toast(title+' · '+(d.page+1)+' of 3',1420);
   globalThis.commonstreetAgentEvent?.('reception',{action:'page',title});
  },.77);
 }
 function showPage(mesh,i){
  const [x,y,w,h]=page(i),uv=mesh.geometry.attributes.uv;
  const p=mesh.geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   const u=p.getX(j)/.191+.5,v=p.getY(j)/.288+.5;
   uv.setXY(j,(x+w*u)/1024,1-(y+h*(1-v))/1024);
  }
  uv.needsUpdate=true;
 }
 function directory(b,f,d){
  // A separate small canvas changes only on the minute or an actual
  // change of page, staffing or power. The public desk keeps its own UI.
  const x=2.08,z=.174;
  b.metal(black,x,.018,z,.431,.036,.247);
  b.metal(steel,x,.13,z,.053,.207,.045);
  b.box(0x1c2829,x,.32,z,.736,.4,.058);
  b.metal(gold,x,.139,z+.032,.61,.007,.006);
  const [canvas,g]=cvs(512,256),map=ctex(canvas);
  const display=new T.Mesh(new T.PlaneGeometry(.691,.346),new T.MeshBasicMaterial({map}));
  display.position.set(x,.326,z+.031);display.name='Visitor information · live';
  d.root.add(display);d.display=display;d.g=g;
  for(let i=0;i<3;i++){
   const u=x-.09+i*.09;
   b.metal(0x647379,u,.039,z+.087,.076,.009,.041);
   f.metal(gold,u,.045,z+.087,.018,.003,.006);
  }
  d.guide=0;d.timer=0;
  worksPanel(170.75,.15,157.92,()=>cityPowerAt(169.54,157.92)?'VISITOR GUIDE':'NO POWER',()=>{
   if(!cityPowerAt(169.54,157.92)){toast('Use the printed guide at the other end',1900);return;}
   d.guide=(d.guide+1)%3;d.timer=13;
   updateDisplay(d);
   const directions=['Public records at the center counter','Waiting area to the left','Lift on the right'];
   toast(directions[d.guide],1700);
   globalThis.commonstreetAgentEvent?.('reception',{action:'guide',page:d.guide});
  },.77);
 }
 function updateDisplay(d){
  const clock=weather.clockText,enabled=cityPowerAt(169.54,157.92);
  const staffed=!!d.post?.actor,code=[clock,d.guide,enabled,staffed].join('/');
  if(code===d.code)return;
  d.code=code;d.display.visible=d.terminal.visible=enabled;
  if(!enabled)return;
  const g=d.g;
  const draw=(s,x,y,size,color,w,align='left')=>{
   g.textBaseline='middle';g.textAlign=align;g.font='600 '+size+'px Arial, sans-serif';
   g.fillStyle=color;g.fillText(s,x,y,w);
  };
  g.fillStyle='#102f39';g.fillRect(0,0,512,256);g.fillStyle='#1f4c53';g.fillRect(0,0,512,61);
  draw('OLD TOWN',22,31,26,'#f2ebd4',265);
  draw(clock,486,31,37,'#fbe0a3',155,'right');
  const routes=[
   ['←','Public records',staffed?'01   ·   Staff at counter':'01   ·   Records desk'],
   ['←','Waiting area','Beyond the side desk'],
   ['→','Lift','To the upper floors']
  ];
  const [arrow,title,sub]=routes[d.guide];
  draw(arrow,68,129,78,amber,88,'center');
  draw(title,128,113,45,'#fff8e9',358);
  draw(sub,130,167,26,'#b4d6cb',348);
  g.fillStyle='#48656b';g.fillRect(24,209,464,2);
  for(let i=0;i<3;i++){
   g.fillStyle=i===d.guide?amber:'#4b6b70';g.fillRect(24+36*i,229,29,6);
  }
  draw('Visitor guide',483,231,21,'#c9d7cf',244,'right');
  d.display.material.map.needsUpdate=true;
 }
 function build(){
  if(site)return site.root;
  const office=places.find(p=>p.office?.name==='Old Town headquarters')?.office;
  if(!office)return;
  const root=new T.Group();root.name='Old Town · public reception';
  root.position.set(169.54,1.15,160);root.rotation.y=pi/2;
  const d={root,m:materials(),post:office.posts.find(p=>p.room==='Public records'),turn:0};
  const b=batch(root,d.m,'Reception and noticeboard',2);
  const f=batch(root,d.m,'Stationery and fittings',3);
  backWall(b,f,d);deskFinish(b,f);workstation(b,f,d);pot(b,f);
  binder(b,f,d);directory(b,f,d);
  b.finish();d.fine=f.finish();root.updateMatrixWorld(true);
  // Register anchored parts above the original counter. Collision stays
  // even when the room streams out. Coordinates are in the desk frame.
  const fixed=(u,v,y,w,depth,height)=>STATIC.push({
   x0:169.54+v-depth/2,x1:169.54+v+depth/2,z0:160-u-w/2,z1:160-u+w/2,
   y0:1.15+y,h:1.15+y+height
  });
  for(const side of [-1,1])fixed(side*2.012,-.221,.12,1.705,.012,.602);
  fixed(-.74,-.265,.168,.592,.042,.351);
  fixed(2.08,.174,.12,.736,.058,.4);
  fixed(2.696,.134,0,.265,.266,.224);
  fixed(-.739,.313,0,.57,.02,.172);
  for(const x of [-2.682,1.233])fixed(x,x<0?.16:.233,0,.321,.221,.156);
  root.visible=false;scene.add(root);site=d;
  return root;
 }
 function tick(dt,p){
  if(!site)return;
  const d=site;
  if(d.turn){
   d.turn=Math.min(1,d.turn+dt/.68);
   d.leaf.rotation.z=pi*d.turn*d.turn*(3-2*d.turn);
   if(d.turn>=1){
    d.turn=0;d.leaf.visible=false;d.leaf.rotation.z=0;
    showPage(d.left,(d.page+2)%3);
   }
  }
  if(d.timer>0&&(d.timer-=dt)<=0)d.guide=0;
  // A map jump updates the player before the follow camera on that tick.
  const eye=typeof camera!=='undefined'?camera.position:p.pos;
  const distance=Math.min(eye.distanceToSquared(d.root.position),p.pos.distanceToSquared(d.root.position));
  d.root.visible=distance<38*38&&Math.min(Math.abs(eye.y-1.15),Math.abs(p.pos.y-1.15))<5;
  if(!d.root.visible)return;
  d.fine.visible=distance<12*12;
  d.hour.rotation.z=-pi*weather.hour/6;
  d.minute.rotation.z=-2*pi*(weather.hour%1);
  updateDisplay(d);
 }
 return {build,tick};
})();
