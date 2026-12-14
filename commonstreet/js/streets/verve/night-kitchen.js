/* Night Shift, service wall. Room-local metres, +Z towards the street.
 * Positions are fitted to the room target, appliance ratings are estimates.
 * Fixed equipment and secured stock are batched by finish. The mixer has a
 * fixed bowl, orbital carrier and counter-rotating paddle. */
globalThis.NightKitchen=(()=>{
 const T=THREE,pi=Math.PI,tau=2*pi,H=pi/2,floor=.174,white=0xffffff;
 const {batch,grid,random,cube,plane}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
 const steel=0xc8c4bf,bright=0xf6f1e7,dull=0x8e8982,dark=0x433d39,black=0x221e1c;
 const brass=0xc59755,china=0xffefcf,nut=0x835338;
 // Fine horizontal draw lines on rolled sheet. Vary reflectance and
 // microsurface together, so the grain remains visible in a moving highlight.
 function grain(wood){
  const rng=random(wood?140:105),w=256,h=128,data=new Uint8Array(4*w*h);
  for(let j=0,k=0;j<h;j++){
   const line=rng();
   for(let i=0;i<w;i++){
    const u=tau*i/w,v=tau*j/h;
    const wave=Math.sin(22*v+1.1*Math.sin(u+.9*Math.sin(v))+.5*Math.sin(3*u+v));
    const l=wood?199+24*wave+16*line+15*rng():220+15*line+13*rng()+5*Math.sin(u*3+v);
    data[k++]=l;data[k++]=l;data[k++]=l;data[k++]=255;
   }
  }
  const map=new T.DataTexture(data,w,h);
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
 }
 function finishes(room){
  const sheet=grain(false);
  function make(name,roughness,metalness,opts={}){
   const m=new T.MeshStandardMaterial({vertexColors:true,name,roughness,metalness,...opts});
   return room?roomLightMaterial(m,room):m;
  }
  return {
   metal:make('Satin stainless sheet',.415,.58,{map:sheet,roughnessMap:sheet}),
   chrome:make('Polished rim and hardware',.19,.77,{envMapIntensity:1.22}),
   wood:make('Waxed walnut',.52,.02,{map:grain(true)}),
   enamel:make('Creamware and cast enamel',.26,.12),
   stock:make('Flour, bread and paper',.87,0),
   glass:make('Heat glass and jars',.125,.26,{transparent:true,opacity:.24,depthWrite:false}),
   deck:make('Refractory and work lamp',.46,.35,{emissive:0xff721e}),
   pilot:make('Mixer run light',.21,.14,{emissive:0x57ff99})
  };
 }
 function box(a,mat,c,...args){a.add(cube,mat,c,...args);}
 function wheel(a,b,x,z,r){
  const y=floor+r;
  a.turn('metal',black,x,y,z,[[0,-.022],[r,-.022],[r,.022],[0,.022]],12,[H,0,0]);
  for(const side of [-1,1]){
   b.metal(dull,x,y+r*.48,z+side*.026,.039,r*1.35,.008);
   b.line(brass,[x,y,z+side*.03],[x,y,z+side*.035],r*.33);
  }
  a.metal(dull,x,y+r+.01,z,.079,.02,.075);
 }
 function oven(a,b){
  const cx=1.19;
  for(const x of [.38,2])for(const z of [-6.26,-5.57])wheel(a,b,x,z,.06);
  a.metal(dull,cx,.575,-5.965,1.94,.522,.95);
  a.metal(steel,cx,.583,-5.476,1.927,.493,.028);
  a.metal(dark,cx,1.571,-6.261,1.94,1.47,.358);
  for(const x of [.32,2.06])a.metal(steel,x,1.571,-5.769,.2,1.47,.628);
  a.metal(steel,cx,2.248,-5.765,1.54,.116,.634);
  const mid=1.19;
  for(const y of [1.175,1.852]){
   // Recessed baking stone behind the light seal. Leave a clear ray
   // through the pane to the two runners and rear liner on each deck.
   box(a,'deck',0x4c3125,mid,y,-6.075,1.54,.47,.014);
   for(const dy of [-.19,.19]){
    box(a,'deck',0x876749,mid,y+dy,-5.82,1.51,.024,.51);
    a.metal(steel,mid,y+Math.sign(dy)*.272,-5.77,1.54,.132,.625);
    a.metal(black,mid,y+dy,-5.462,1.54,.059,.043);
   }
   for(const x of [.495,1.885]){
    a.metal(steel,x,y,-5.768,.15,.416,.62);
    a.metal(black,x+(x<1?.041:-.041),y,-5.451,.082,.352,.027);
   }
   a.add(plane,'glass',0x73482c,mid,y,-5.456,1.30,.333);
   for(const dy of [-.107,.033]){
    b.metal(0x986d45,mid,y+dy,-5.838,1.15,.018,.42);
    b.metal(0xb49979,mid,y+dy+.014,-5.633,1.15,.014,.01);
    for(const x of [.599,1.781])b.metal(dull,x,y+dy-.011,-5.82,.065,.021,.47);
    for(let i=0;i<6;i++)b.turn('deck',0xce8238,.734+i*.182,y+dy+.009,-5.75,[[.018,0],[.071,0],[.074,.031],[.055,.045],[.018,.04]],8);
   }
   for(let i=0;i<4;i++)b.metal(dark,mid,y-.139+i*.086,-6.061,1.25,.013,.013);
   for(const x of [.504,1.876]){
    b.line(dull,[x,y+.211,-5.464],[x,y+.211,-5.356],.019);
    b.line(bright,[x-.063,y-.256,-5.45],[x+.063,y-.256,-5.45],.016);
   }
   a.line(bright,[.475,y+.211,-5.356],[1.905,y+.211,-5.356],.019,'chrome');
   // Machined escutcheons, ceramic controls and printed scale ticks.
   for(let n=0;n<3;n++){
    const k=y+.136-n*.149;
    a.line(dull,[2.06,k,-5.456],[2.06,k,-5.444],.048);
    a.line(black,[2.06,k,-5.444],[2.06,k,-5.394],.036);
    b.metal(china,2.06,k+.018,-5.393,.005,.021,.003);
    for(let i=-3;i<=3;i++){
     const t=i*.54;
     b.metal(black,2.06+.061*Math.sin(t),k+.061*Math.cos(t),-5.454,.003,.011,.003,[0,0,-t]);
    }
   }
   b.line(brass,[2.033,y+.253,-5.455],[2.087,y+.253,-5.455],.008);
  }
  for(const x of [.237,2.143])for(const y of [.37,.797,.865,2.27])b.line(dull,[x,y,-5.465],[x,y,-5.45],.007);
 }
 function extraction(root,m,a,b){
  // Plenum narrows towards the ceiling. Washable baffles under the
  // rolled lip screen a beltless vertical extractor.
  const cx=1.19,z=-5.889;
  a.metal(steel,cx,2.794,z,2.3,.282,1.118);
  a.metal(bright,cx,2.658,-5.328,2.298,.018,.014);
  const plenum=cube.clone(),p=plenum.attributes.position;
  for(let i=0;i<p.count;i++){
   const v=p.getY(i)+.5;
   p.setXYZ(i,p.getX(i)*(2.296-.128*v),.585*v,p.getZ(i)*(1.114-.24*v));
  }
  plenum.computeVertexNormals();
  a.add(plenum,'metal',steel,cx,2.935,z);
  a.metal(dark,cx,2.641,z,2.264,.024,1.09);
  for(const x of [.084,2.296])a.metal(dull,x,2.558,z,.084,.19,1.118);
  for(let i=0;i<39;i++)b.metal(0x776d63,.159+i*.0542,2.489,z,.022,.068,1.077,[0,0,-.39]);
  for(const back of [-6.424,-5.355])a.metal(dull,cx,2.497,back,2.158,.092,.042);
  const fan=batch(root,m,'Hood impeller',12);
  fan.node.position.set(cx,2.571,z);
  fan.line(dark,[0,-.043,0],[0,.058,0],.084);
  for(let i=0;i<6;i++){
   const t=i*pi/3;
   fan.metal(steel,.183*Math.cos(t),0,-.183*Math.sin(t),.277,.009,.094,[.41,t,0]);
  }
  return fan.finish();
 }
 function racks(a,b){
  const ring=new T.TorusGeometry(.045,.023,5,8);
  for(const [x,count] of [[-3.951,6],[-3.135,14]]){
   for(const dx of [-.341,.341])for(const z of [-6.277,-5.433]){
    wheel(a,b,x+dx,z,.055);
    a.metal(steel,x+dx,1.302,z,.032,1.996,.042);
   }
   for(const y of [.344,2.281]){
    for(const z of [-6.277,-5.433])a.metal(bright,x,y,z,.65,.038,.032);
    for(const dx of [-.341,.341])a.metal(steel,x+dx,y,-5.855,.032,.036,.8);
   }
   for(let i=0;i<14;i++){
    const y=.426+i*.132;
    for(const dx of [-.304,.304])b.metal(dull,x+dx,y,-5.855,.045,.014,.873);
    if(i>=count)continue;
    const z=-5.883+.035*Math.sin(17*i);
    a.metal(0x908579,x,y+.014,z,.636,.014,.79);
    for(const side of [-1,1]){
     a.metal(steel,x,y+.032,z+side*.39,.638,.022,.01);
     b.metal(dull,x+side*.314,y+.032,z,.009,.022,.77);
    }
    if(i===3||i>10||count===6)continue;
    for(let j=0;j<4;j++)b.add(ring,'stock',i%4===2?0xe4a75b:0xbe793b,x-.228+j*.152,y+.044,z+.285,1,1,1,undefined,[H,0,0]);
   }
  }
 }
 function bench(a,b,left,right,wood){
  const x=(left+right)*.5,w=right-left;
  for(const end of [left+.063,right-.063])for(const z of [-6.355,-5.435]){
   a.metal(dull,end,.611,z,.056,.814,.056);
   b.line(black,[end,floor,z],[end,.204,z],.034);
  }
  a.metal(dull,x,.356,-5.895,w-.19,.031,.866);
  a.metal(dark,x,.97,-5.895,w-.072,.096,1.004);
  const c=wood?0xaf7548:steel;
  box(a,wood?'wood':'metal',c,x,1.054,-5.895,w,.072,1.1);
  box(a,wood?'wood':'chrome',wood?0xbe8657:bright,x,1.083,-5.344,w-.003,.009,.003);
  // Legs support the lower shelf through its carrier rails.
  for(const z of [-6.31,-5.48])b.metal(steel,x,.324,z,w-.09,.035,.059);
  for(const dx of [-1,1]){
   const end=x+dx*w*.226;
   a.metal(dull,end,.83,-5.886,w*.436,.16,.95);
   b.metal(steel,end,.832,-5.402,w*.433,.156,.019);
   b.line(bright,[end-.097,.859,-5.361],[end+.097,.859,-5.361],.009,'chrome');
   for(const d of [-1,1])b.line(dull,[end+d*.083,.859,-5.393],[end+d*.083,.859,-5.361],.007);
  }
 }
 function shelf(a,b,x,top,w,base=1.09){
  a.box(nut,x,top-.025,-6.289,w,.05,.34);
  b.box(0x663e29,x,top-.046,-6.114,w,.013,.014);
  for(const end of [x-w/2+.065,x+w/2-.065]){
   // Bolted standards bear on the bench or shelf below, leaving a
   // service gap behind the stock for the bench wiring.
   a.metal(dark,end,(base+top-.05)/2,-6.434,.024,top-base-.05,.03);
   a.metal(dull,end,base+.005,-6.426,.056,.01,.038);
   a.metal(dark,end,top-.063,-6.285,.028,.026,.283);
   b.line(brass,[end,top-.351,-6.423],[end,top-.074,-6.163],.009);
   for(const h of [.151,.396])b.line(brass,[end,top-h,-6.422],[end,top-h,-6.415],.009);
  }
 }
 function jar(a,b,x,y,r,h,c){
  const z=-6.272;
  b.turn('glass',0xd2e4e0,x,y,z,[[r*.89,0],[r,.013],[r,h-.043],[r*.77,h-.018],[r*.77,h]],12);
  a.turn('stock',c,x,y,z,[[0,.002],[r-.004,.002],[r-.004,h*.69],[0,h*.702]],10);
  // The rolled lip remains attached in both tiers. Two thickness
  // highlights on the shoulders connect the screw band to the fill.
  a.line(bright,[x,y+h-.027,z],[x,y+h+.01,z],r*.853,'chrome');
  b.turn('metal',0x83918c,x,y,z,[[r*.85,h-.032],[r*.89,h-.026]],10);
  for(const s of [-1,1]){
   const u=.706*s;
   const neck=grid(1,2,(i,j,k,l)=>{
    const dx=(k-.5)*.055+u,q=[1,.99,.778][l],v=[h*.656,h-.043,h-.019][l];
    return [r*q*dx,v,r*q*Math.sqrt(1-dx*dx)];
   });
   b.add(neck,'chrome',s>0?bright:dull,x,y,z);
  }
  b.line(dull,[x,y+h+.01,z],[x,y+h+.013,z],r*.731);
  b.line(bright,[x,y+h+.013,z],[x,y+h+.027,z],.016,'chrome');
 }
 function plates(b,x,y,z,n){
  // Keep the exposed underside, individual rims and top well.
  const profile=[[0,0],[.074,0]];
  for(let j=1;j<=n;j++)profile.push([.118,j*.019],[.118,j*.019+.004],[.092,j*.019+.002]);
  profile.push([.072,n*.019-.007],[0,n*.019-.007]);
  b.turn('enamel',china,x,y,z,profile,10);
 }
 function stores(a,b){
  shelf(a,b,-1.365,2.192,2.57,1.67);
  shelf(a,b,-1.365,1.67,2.57);
  shelf(a,b,2.99,2.178,1.26);
  const fill=[0xe9dec5,0x684434,0x382621,0xf3ead3,0xc79358,0x6f4a2e,0xf7f3ee,0xd0ae79,0xd09a54,0x6b3923];
  for(let i=0;i<10;i++)jar(a,b,-2.488+i*.249,2.192,.106-.014*(i%2),.322+(i%3)*.033,fill[i]);
  for(let i=0;i<3;i++){
   jar(a,b,2.842+i*.205,2.178,.09,.271+.041*(i%2),fill[i+3]);
   jar(a,b,-2.477+i*.214,1.67,.092,.23+.034*i,fill[i+4]);
  }
  for(let i=0;i<5;i++){
   const x=2.431+i*.06,h=[.334,.3,.312,.262,.284][i];
   box(a,'stock',0xe3cfa8,x,2.178+h/2,-6.312,.043,h-.006,.165);
   const color=[0x612321,0x997957,0x233736,0xbb9761,0xe2ceae][i];
   box(a,'stock',color,x,2.178+h/2,-6.224,.049,h,.014);
   for(const d of [-1,1])box(b,'stock',color,x+d*.024,2.178+h/2,-6.312,.004,h,.17);
   for(const y of [2.212,2.178+h-.034,2.178+h-.05])b.metal(brass,x,y,-6.216,.047,.005,.002);
  }
  for(const x of [-1.595,-1.273,-.911,-.57,-.272])plates(b,x,1.67,-6.285,7+Math.round(4*Math.abs(x)));
  plates(b,3.004,1.09,-6.116,10);
  for(const x of [3.485,-2.488])a.turn('metal',steel,x,x>0?2.178:2.192,-6.293,
   [[0,0],[.113,0],[.113,.456],[.12,.462],[.12,.475],[0,.475]],14);
  // Salt crock and beech spoons splayed to leave the adjacent stack clear.
  b.turn('enamel',china,2.601,1.09,-6.053,[[0,0],[.094,0],[.103,.021],[.092,.202],[.103,.22],[.083,.22],[.083,.023],[0,.023]],18);
  for(let i=-2;i<=2;i++){
   const x=2.601+.065*i,y=1.518-.019*Math.abs(i),z=-6.053+i*.034;
   b.line(0xb27c43,[2.601,1.12,-6.053],[x,y,z],.009,'wood');
   if(i===-2){
    for(let j=-1;j<=1;j++){
     const u=x+.029*j;
     b.line(bright,[x,y,z],[u,y+.096,z-.021],.002);
     b.line(bright,[u,y+.096,z-.021],[x,y+.134,z],.002);
    }
   }else b.turn('wood',i===1?0x704329:0xb97d45,x,y,z,[[.008,0],[.03,.05],[.027,.088],[0,.098]],8,[0,0,-.17*i]);
  }
 }
 function prep(a,b){
  bench(a,b,-2.65,-.08,true);
  bench(a,b,2.36,4.33,false);
  const rng=random(574);
  // Scattered, irregular flour smears leave the high spots of the wood
  // exposed. A shallow tray holds the next batch alongside the pin.
  const dust=grid(6,1,(u,v,i)=>{
   const r=v*(.77+.23*Math.sin(8*(i%6)));
   return [Math.cos(u*tau)*r,0,Math.sin(u*tau)*r];
  });
  for(let i=0;i<94;i++){
   const r=.003+.048*rng()**3;
   b.add(dust,'stock',i%3?0xeadbc6:0xfff8e2,-1.71+rng()*.778,1.091+i*.000004,-5.45-.574*rng(),r,1,r*.41);
  }
  b.line(0xc0834a,[-1.74,1.135,-5.62],[-1.126,1.135,-5.834],.015,'wood');
  b.line(0xd9a768,[-1.627,1.135,-5.659],[-1.239,1.135,-5.795],.045,'wood');
  a.metal(steel,-.57,1.096,-5.74,.74,.012,.545);
  for(const d of [-1,1]){
   b.metal(steel,-.57,1.116,-5.74+.267*d,.74,.028,.011);
   b.metal(steel,-.57+.365*d,1.116,-5.74,.01,.028,.524);
  }
  const dough=new T.TorusGeometry(.044,.026,6,9);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)if(i+j!==0)b.add(dough,'stock',0xf6dfb6,-.819+.166*i,1.128,-5.575-.162*j,1,1,1,undefined,[H,0,0]);
  for(const x of [-2.315,-1.941]){
   const y=1.09,z=x<-2?-5.723:-6.106;
   b.turn('chrome',steel,x,y,z,[[0,0],[.081,0],[.159,.072],[.187,.209],[.193,.216],[.18,.218],[.15,.078],[.078,.008],[0,.008]],18);
   b.turn('stock',china,x,y,z,[[.166,.154],[0,.177]],14);
   b.line(nut,[x,y+.146,z],[x+.162,y+.416,z],.014,'wood');
  }
 }
 function mixer(root,m,a,b){
  const x=3.54,z=-5.817;
  // Cast foot, upright, drive housing with overhanging gearbox nose.
  for(const u of [3.44,4.055])for(const v of [-5.932,-5.702])b.line(black,[u,1.09,v],[u,1.105,v],.028);
  a.metal(steel,3.765,1.136,z,.755,.062,.363);
  a.metal(bright,3.765,1.157,z+.182,.751,.009,.004);
  a.metal(dull,4.028,1.455,z,.2,.576,.276);
  a.metal(steel,3.994,1.451,z,.23,.567,.254);
  const head=new T.LatheGeometry([[0,0],[.94,0],[1,.018],[1,.119],[.98,.159],[.934,.191],[.84,.221],[.69,.235],[0,.236]].map(p=>new T.Vector2(...p)),28);
  a.add(head,'enamel',0xe0dad1,3.752,1.704,z,.456,1,.202);
  a.add(head,'metal',steel,3.752,1.701,z,.457,.21,.203);
  b.line(dull,[x,1.791,-5.651],[x,1.791,-5.622],.036);
  b.line(black,[x,1.791,-5.622],[x,1.791,-5.614],.026);
  b.line(0x407459,[x,1.791,-5.614],[x,1.791,-5.608],.018,'pilot');
  for(let i=0;i<6;i++)b.metal(dark,4.03+i*.011,1.314,-5.678,.005,.072,.004);
  b.line(dull,[4.017,1.58,-5.682],[4.017,1.58,-5.615],.018);
  b.line(bright,[4.017,1.58,-5.615],[4.101,1.499,-5.615],.009,'chrome');
  b.line(black,[4.101,1.499,-5.615],[4.136,1.467,-5.615],.016);
  // Fixed yoke clamps at both bowl handles. The food-contact surface
  // doubles back inside the rolled lip, leaving clearance for the paddle.
  a.line(dark,[x,1.167,z],[x,1.184,z],.113);
  a.turn('chrome',bright,x,1.184,z,[[0,0],[.088,0],[.134,.017],[.168,.049],[.19,.1],[.199,.164],[.2,.303],[.209,.308],
   [.209,.316],[.194,.316],[.194,.161],[.184,.102],[.16,.052],[.128,.024],[.086,.008],[0,.008]],24);
  for(const d of [-1,1]){
   const v=z+d*.208;
   b.line(dull,[4.024,1.419,z],[3.866,1.419,v],.018);
   b.line(dull,[3.866,1.419,v],[x,1.419,v],.018);
   b.line(bright,[x,1.419,v],[x,1.419,z+d*.195],.024,'chrome');
  }
  a.line(bright,[x,1.655,z],[x,1.708,z],.135,'chrome');
  const carrier=batch(root,m,'Planet carrier',12);
  carrier.node.position.set(x,1.654,z);
  carrier.line(dull,[0,-.024,0],[0,0,0],.115);
  carrier.line(bright,[.051,-.056,0],[.051,-.024,0],.027);
  const paddle=batch(carrier.node,m,'Removable flat beater',12);
  paddle.node.position.set(.051,-.056,0);
  paddle.line(bright,[0,0,0],[0,-.333,0],.011,'chrome');
  for(const d of [-1,1]){
   const p=[d*.071,-.225,0],q=[d*.052,-.324,0];
   paddle.line(bright,[0,-.167,0],p,.007,'chrome');
   paddle.line(bright,p,q,.007,'chrome');
   paddle.line(bright,q,[0,-.333,0],.007,'chrome');
   paddle.line(bright,[0,-.252,0],[d*.061,-.28,0],.005,'chrome');
  }
  return {carrier:carrier.finish(),paddle:paddle.finish()};
 }
 function build(room){
  const root=new T.Group(),m=finishes(room),a=batch(root,m,'Night Shift service wall',Infinity),b=batch(root,m,'Pans, controls and stores',12);
  root.name='Night Shift bakehouse';
  oven(a,b);racks(a,b);prep(a,b);stores(a,b);
  const fan=extraction(root,m,a,b),drive=mixer(root,m,a,b);
  a.finish();b.finish();
  // Room collision convention uses positive distance inward. An individual
  // envelope per bay leaves the staff passage free even at the oven pulls.
  root.userData={
   ...drive,fan,fine:b.node,deck:m.deck,pilot:m.pilot,
   state:{power:true,running:true,rpm:0,fanRpm:0,ovenC:181,watts:0},
   solids:[
    [-4.347,-3.555,5.398,6.312,floor,2.3],[-3.531,-2.739,5.398,6.312,floor,2.3],
    [-2.65,-.08,5.341,6.445,floor,1.09],[-2.65,-.08,6.107,6.459,1.09,2.667],
    [.22,2.16,5.337,6.44,floor,2.306],[.04,2.34,5.321,6.448,2.45,3.52],
    [2.36,4.33,5.341,6.445,floor,1.09],[2.36,3.62,6.107,6.459,1.09,2.653],
    [3.296,4.21,5.605,6.045,1.09,1.94]
   ]
  };
  step(root,0);
  return root;
 }
 function detail(root,near){
  const d=root.userData;
  d.fine.visible=d.carrier.visible=d.fan.visible=near;
 }
 function toggle(root){
  const s=root.userData.state;
  s.running=s.power&&!s.running;
  step(root,0);
  return s.running;
 }
 // Lumped stone and liner (J/K). Heat lost to air is proportional to
 // temperature difference. Solve through the transition from full power
 // to a modulating thermostat exactly, including a stalled frame.
 const capacity=89000,loss=18,limit=10000,gain=650,setpoint=196;
 function heat(s,t,air){
  let y=s.ovenC;
  const advance=(eq,k,seconds)=>eq+(y-eq)*Math.exp(-k*seconds/capacity);
  if(!s.power)return advance(air,loss,t);
  const full=air+limit/loss,boundary=setpoint-limit/gain;
  if(y<boundary){
   const until=capacity/loss*Math.log((full-y)/(full-boundary));
   if(t<=until)return advance(full,loss,t);
   y=boundary;t-=until;
  }
  return advance((air*loss+setpoint*gain)/(gain+loss),loss+gain,t);
 }
 // First-order loaded drive. Integrate revolutions as well as final
 // speed so the carrier and beater keep their phase at every frame rate.
 function turn(node,rpm,target,t,lag){
  const amount=-Math.expm1(-t/lag);
  const rev=(target*t+(rpm-target)*lag*amount)/60;
  node.rotation.y=(node.rotation.y+rev*tau)%tau;
  return rpm+(target-rpm)*amount;
 }
 function step(root,dt,feed={}){
  const d=root.userData,s=d.state;
  const t=Number.isFinite(dt)?Math.min(86400,Math.max(0,dt)):0;
  const air=Number.isFinite(feed.temperature)?T.MathUtils.clamp(feed.temperature,-35,55):22;
  // Dry appliances. Mains water is not required for a loaded mixing cycle.
  if(feed.power!=null)s.power=!!feed.power;
  if(!s.power)s.running=false;
  s.ovenC=heat(s,t,air);
  s.rpm=turn(d.carrier,s.rpm,s.running?62:0,t,s.running?.43:.29);
  d.paddle.rotation.y=-4*d.carrier.rotation.y;
  s.fanRpm=turn(d.fan,s.fanRpm,s.power?740:0,t,s.power?.8:1.45);
  s.watts=s.power?Math.min(limit,Math.max(0,gain*(setpoint-s.ovenC)))+240+(s.running?460:0):0;
  d.deck.emissiveIntensity=s.power?.285:0;
  d.pilot.emissiveIntensity=s.running?1.6:0;
  return s;
 }
 return {build,detail,toggle,step};
})();
