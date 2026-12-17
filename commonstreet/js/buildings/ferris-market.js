/* Ferris Market · Verve west-facing row (4,5). +Z is the street, world
 * heights in metres, x=0 at the original door. The photos disagree about
 * the window return. Keep one glazed wall and a clear right-hand delivery
 * route to the existing stock door. MarketStock owns the local review only.
 */
globalThis.FerrisMarket=(()=>{
 const study=globalThis.MarketStock;
 const T=THREE,pi=Math.PI,H=pi/2,F=.174,sides=[-1,1],title='Ferris Market';
 const green=0x294738,lightGreen=0x446049,cream=0xffecd1,ink=0x242522,steel=0x9e9e93,
  brass=0xd2a15e,dark=0x503423,oak=0xb47841,white=0xffffff;
 const blank=[971,972,22,22],stone=[520,136,240,236],grain=[5,136,499,235],sign=[5,4,1014,111],
  cloth=[772,134,246,242],tin=[3,387,250,250],brick=[259,387,250,250],
  dial=[515,387,250,250],chalk=[772,388,248,358],seal=[773,765,246,143];
 const {batch,grid,random,cube,plane}=ShopGeometry.create({blank,stone});
 const doors=[{x:0,v:.027,base:.175,w:1.289,h:2.60,kind:'glass',name:'Street door'},
  {x:5.89,v:6.57,base:.175,w:1.10,h:2.19,kind:'wood',name:'Delivery door'}];
 const coolers=[-5.87,-4.09],till=[4.05,-3.85];
 const lamps=[[-3.73,2.63,-1.52],[3.73,2.63,-1.52],[-3.72,2.63,-4.46],[3.72,2.63,-4.46],
  [-3.20,3.08,-7.54],[3.20,3.08,-7.54]];
 const panes=[[0,1.376,2.86,3.25]];
 for(const s of sides)for(let i=0;i<3;i++){
  const x=s*(1.646+i*1.89);
  panes.push([x,1.82,.56,2.786],[x,1.82,2.86,3.25]);
 }
 const goods=['Cocoa','Sea Salt','Oats','Tomato','Olive Oil','Milk','Juice','Yogurt','Cream'];
 const prices=[['Oranges','$1.29 lb'],['Pears','$1.49 lb'],['Cabbage','$0.89 lb'],['Fruit bag','$3.00']];
 // One sRGB atlas. Grain, stamped tin, labels, tile, sailcloth and
 // packaging all come from the same deterministic workshop drawing.
 function atlas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext?.('2d');if(!g)return null;
  const rand=random(2357);
  function rect(color,...a){g.fillStyle=color;g.fillRect(...a);}
  function text(color,str,x,y,font,w){
   g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,w);
  }
  function line(color,w,...points){
   g.beginPath();g.strokeStyle=color;g.lineWidth=w;
   for(const p of points)g.lineTo(...p);
   g.stroke();
  }
  rect('#fff',0,0,1024,1024);g.clearRect(0,0,1024,122);
  text('#ffb358','Ferris',275,64,'112px Georgia, serif',417);
  text('#fff4da','Market',683,64,'112px Georgia, serif',496);
  for(let i=0;i<1000;i++){
   const y=132+rand()*237;
   line(i%4?'#67442c11':'#32160415',.18+rand()*1.6,...Array.from({length:25},(_,j)=>
    [1+j*21,y+4*Math.sin(y*.08+j*.48)+rand()*1.5]));
  }
  for(let i=0;i<13000;i++){
   rect(i%3?'#553e2118':'#70421d29',514+rand()*247,130+rand()*247,1+rand()**4*4,.7+rand()*2);
   if(i<4100)rect('#49231524',rand()*489,129+rand()*245,rand()**4*23+1,rand()*2);
  }
  rect('#254340',768,128,256,256);
  for(const x of [784,803])rect('#f4dbbb',x,128,x===784?13:5,256);
  for(let i=0;i<256;i++){
   rect(i%3?'#161e171a':'#ffeacf16',768+i,128,1,256);
   rect('#16222128',768,128+i,256,1);
  }
  for(let i=0;i<4;i++){
   const d=[0,9,17,25][i];rect(['#a19885','#f1eee4','#d6cfc2','#fcf9f0'][i],d,384+d,256-2*d,256-2*d);
  }
  for(let i=0;i<12;i++){
   const a=pi*i/6;
   const petal=(r,t)=>[128+r*Math.cos(a+t),512+r*Math.sin(a+t)];
   for(const [w,c] of [[10,'#c6bfae'],[5,'#faf4e8']])
    line(c,w,petal(15,0),petal(65,-.17),petal(92,0),petal(65,.17),petal(15,0));
  }
  rect('#b39980',256,384,256,256);
  for(let i=0;i<6;i++)for(let j=-1;j<3;j++){
   const x=260+j*83+(i%2)*41.5,y=388+i*41.5;
   const l=Math.max(x,256),r=Math.min(x+81,512);
   if(r>l){rect('#ede7da',l,y,r-l,40);rect(i%2?'#fffaf1':'#fdfdf6',l,y,r-l,38);}
  }
  rect('#f6e9cf',512,384,256,256);
  for(let i=0;i<60;i++){
   const t=i*pi/30;
   const p=r=>[640+r*Math.sin(t),512-r*Math.cos(t)];
   line('#44382a',i%5?1:3,p(i%5?97:89),p(106));
   if(i%5===0)text('#342822',String(i/5),...p(74),'bold 19px Georgia',31);
  }
  text('#6a4a34','FERRIS',640,477,'bold 14px Georgia',64);
  text('#4b3f30','lb',640,553,'italic 18px Georgia',41);
  rect('#28312f',768,384,256,368);
  for(let i=0;i<760;i++)rect('#faf8df0a',772+rand()*211,392+rand()*346,rand()*34,1);
  for(const [i,t] of ['Citrus','$1.29 lb','Cabbage','$0.89 lb'].entries())
   text(i%2?'#ffdf9e':'#fff5e2',t,896,440+i*84,'italic 49px Georgia, serif',221);
  goods.forEach((name,i)=>{
   const x=i*85;
   const color=['#923e29','#41868b','#cf882e','#ce442b','#638044','#3c6895','#e38922','#9d6779','#519984'][i];
   const sheet=i>4?'#fcf8ea':'#f7dfab';
   rect(color,x,640,85,170);rect(sheet,x,665+i%3*9,85,104);
   rect(sheet,x,649,85,4);rect(sheet,x,795,85,3);
   text(color,'FERRIS',x+42,696,'bold 13px Arial',55);
   text('#3e2920',name,x+42,725,i%2?'italic 23px Georgia':'bold 21px Georgia',76);
   text(color,i>4?'FRESH':'FERRIS',x+42,757,'12px Arial',55);
  });
  prices.forEach(([name,cost],i)=>{
   const x=i*191;
   rect('#fff0d5',x,813,191,127);
   text('#48331f',name,x+95,853,'italic 40px Georgia',169);
   text('#7a3528',cost,x+95,904,'bold 35px Georgia',154);
  });
  rect('#efddb3',769,761,255,151);
  text('#3f473c','FERRIS',896,797,'bold 40px Georgia',219);
  text('#655235','FRESH PRODUCE',896,840,'bold 18px Arial',207);
  for(let x=811;x<977;x+=4)rect('#2f2f29',x,860,1+rand()*2.3,30);
  // Currency display and the type on individual physical keys.
  rect('#203c34',0,945,254,78);text('#cce8ac','$ 3.00',126,986,'bold 64px Courier',220);
  const keys=['0','00','.','1','2','3','4','5','6','7','8','9','C','×','+','−','%','=','TAX','SUB',
   'CASH','CARD','VOID','PLU','PL','QTY','↑','↓','A','B','D','E','F','G','H','J','K','L','M','N'];
  keys.forEach((k,i)=>text('#252124',k,272+30*(i%20),965+35*Math.floor(i/20),'bold 21px Arial',24));
  rect('#2f3e30',874,946,76,76);text('#ecdca2','FM',912,985,'bold 29px Georgia',64);
  study?.finish(g);
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=8;return map;
 }
 function finishes(room){
  const map=atlas(),skin=study?.skin()||map;
  function surface(name,roughness,metalness=0,options={},shade=true){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...options});m.name=name;
   return room&&shade?roomLightMaterial(m,room):m;
  }
  const two={side:T.DoubleSide};
  const m={
   wood:surface('Washed oak, plaster and kraft paper',.66,0,{map,bumpMap:map,bumpScale:.0007}),
   enamel:surface('Glazed tile, pressed tin and lacquer',.44,.09,{map,bumpMap:map,bumpScale:.00085,...two}),
   parquet:surface('Waxed parquet floor',.37,.01,{map,bumpMap:map,bumpScale:.00043}),
   fabric:surface('Striped sailcloth',.93,0,{map,...two}),
   metal:surface('Aged brass, nickel and blackened steel',.33,.64,two),
   lettering:surface('Gold leaf and ivory',.30,.26,{map,alphaTest:.35,emissive:0xffd49a,emissiveMap:map},false),
   bulb:surface('Warm lamps',.34,0,{emissive:0xffc485,...two},false),
   cold:surface('Refrigerator lights',.32,0,{emissive:0xe0f5ff,map,emissiveMap:map,...two},false),
   display:surface('Register display',.25,.12,{color:0x050505,emissive:0xc5ffa1,emissiveMap:map},false),
   glass:room?shopGlazing(false,null,true):surface('Clear float glass',.096,.38,{transparent:true,opacity:.16,depthWrite:false,...two}),
   fruit:surface('Fresh produce',.49,0,{map:skin,bumpMap:skin,bumpScale:.00042,...two})
  };
  // Shelf lights are closer than the city's irradiance samples. Add their
  // short falloff to the same wood, glaze and food in both inspection modes.
  m.feed={value:1};
  for(const mat of [m.wood,m.enamel,m.fruit,m.parquet]){
   const base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   mat.customProgramCacheKey=()=>key+'-ferris-cases';
   mat.onBeforeCompile=(sh,renderer)=>{
    base.call(mat,sh,renderer);sh.uniforms.caseFeed=m.feed;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 marketPoint;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nmarketPoint=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
     '#include <common>\nvarying vec3 marketPoint;uniform float caseFeed;')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 pMarket=marketPoint;
      vec3 spill=vec3(0.);
      if(pMarket.x< -3.25 && pMarket.z< -5.63 && pMarket.z> -6.4 && pMarket.y>.49 && pMarket.y<2.36){
       float gap=mod(2.265-pMarket.y,.348);
       spill=vec3(.67,.78,.82)*exp(-3.8*gap-2.7*abs(pMarket.z+5.83));
      }
      if(pMarket.x>.82 && pMarket.x<3.49 && abs(pMarket.z+3.85)<.34 && pMarket.y>1.11 && pMarket.y<1.642){
       float dy=pMarket.y>1.36?1.635-pMarket.y:1.36-pMarket.y;
       spill=vec3(.97,.68,.36)*exp(-2.4*dy-1.8*abs(pMarket.z+3.82));
      }
      if(pMarket.y<.18 && pMarket.z<0.){
       vec2 edge=abs(pMarket.xz-vec2(2.864,-3.85))-vec2(2.08,.433);
       float dist=length(max(edge,vec2(0.)));
       float caster=length(abs(pMarket.xz-vec2(-2.52,-3.387))-vec2(1.136,.425));
       diffuseColor.rgb*=1.-.61*exp(-8.*min(dist,caster));
      }
      totalEmissiveRadiance+=diffuseColor.rgb*caseFeed*spill;`);
   };
  }
  return m;
 }

 function frontage(a,b,solids,city){
  const {box,metal,add}=a;
  box(green,0,3.675,-.055,12.88,.85,.464,grain);
  for(const [y,h,d,col] of [[3.25,.078,.428,ink],[3.32,.036,.504,lightGreen],
    [4,.044,.473,lightGreen],[4.069,.081,.589,green]])
   metal(col,0,y,.008,12.94,h,d);
  add(plane,'lettering',0x28190f,.025,3.615,.181,7.14,.68,1,sign);
  add(plane,'lettering',white,0,3.638,.211,7.14,.68,1,sign);
  metal(ink,0,2.823,-.035,12.76,.074,.17);
  metal(brass,0,.172,-.027,1.33,.006,.214);
  solids.push([-6.37,6.37,-.05,.12,2.786,2.86],[-6.44,6.44,-.18,.29,3.25,4.1]);
  for(const s of sides){
   const x=6.71*s,mid=3.595*s;
   metal(brass,s*4.76,3.64,.188,2.56,.014,.012);
   box(0xab9278,x,2.119,-.14,.58,3.94,.64);
   for(let j=0;j<9;j++)box([0xd5bca1,0xecdbbd,0xd3b798][j%3],x,.38+j*.434,-.137,.58,.423,.74);
   for(const [y,h,w] of [[.39,.48,.59],[.65,.052,.6],[3.89,.1,.6],[4.058,.17,.6]])
    box(0xccb59c,x,y,-.117,w,h,.827);
   box(0x383934,mid,.35,-.031,5.75,.352,.204);
   metal(ink,mid,.535,-.029,5.74,.05,.257);
   solids.push([x-.29,x+.29,-.29,.53,.15,4.1],[mid-2.875,mid+2.875,-.099,.159,F,.56]);
   for(const [u,w] of [[.712,.048],[2.591,.07],[4.481,.07],[6.38,.088]]){
    metal(ink,u*s,1.9,-.035,w,2.69,.134);
    b.metal(0x866843,u*s,1.68,.033,.009,2.21,.003);
    solids.push([u*s-w/2,u*s+w/2,-.032,.102,.56,3.25]);
   }
   metal(ink,s*.712,.367,-.035,.048,.386,.134);
   solids.push([s*.712-.024,s*.712+.024,-.032,.102,F,.56]);
   const u=s*3.88;
   const arm=[[u,4.064,.267],[u,4.27,.416],[u,4.294,.641],[u,4.181,.799],[u,4.079,.799]];
   for(let j=1;j<arm.length;j++)b.line(brass,arm[j-1],arm[j],.019);
   b.turn('metal',brass,u,4.075,.799,[[.209,-.117],[.201,-.095],[.069,-.042],[.048,.027],[0,.027]],16);
   b.turn('bulb',cream,u,3.966,.799,[[.18,0],[0,0]],14);
  }
  if(!city)for(const [x,w,lo,hi] of panes){
   add(plane,'glass',white,x,(lo+hi)/2,-.035,w,hi-lo);
   if(x&&lo>2)metal(ink,x,3.055,-.035,.04,.39,.108);
  }
  // Steel mounting tube, end braces and a sewn, scalloped valance.
  a.line(ink,[-6.46,3.176,.139],[-.75,3.176,.139],.035);
  for(const x of [-6.41,-3.618,-.806]){
   const toe=[x,2.629,1.228];
   a.line(ink,[x,2.634,.036],toe,.015);
   a.line(ink,[x,3.158,.116],toe,.014);
   b.metal(brass,x,2.634,.044,.075,.125,.025);
  }
  const canopy=grid(3,4,(u,v)=>[u,2.652+.536*v-.029*Math.sin(v*pi),1.256-1.125*v]);
  const hem=grid(7,2,(u,v)=>[u,2.65-(1-v)*(.157+.05*Math.sin(pi*u)),1.254+.018*Math.sin(pi*u)]);
  for(let j=0;j<19;j++)for(const g of [canopy,hem])a.add(g,'fabric',white,-6.46+.301*j,0,0,.301,1,1,cloth);
 }
 function door(a,spec){
  const {w,h}=spec,front=spec.kind==='glass',{metal,line,box,add}=a;
  for(const s of sides){
   if(front){
    metal(ink,s*(w/2-.05),h/2,0,.10,h,.058);
    const x=w/2-.054;
    line(brass,[x,.827,s*.104],[x,1.442,s*.104],.015);
    for(const y of [.869,1.406])line(brass,[x,y,s*.027],[x,y,s*.105],.013);
    line(brass,[x,.735,s*.027],[x,.735,s*.037],.022);
    metal(ink,x,.735,s*.038,.005,.019,.003);
   }else{
    box(cream,s*.3825,1.475,0,.335,.43,.058);
    metal(steel,s*.201,1.475,0,.028,.43,.072);
    metal(steel,0,1.475+s*.201,0,.401,.028,.072);
    metal(steel,0,.114,s*.03,w-.048,.201,.004);
    line(steel,[.46,.974,s*.027],[.46,.974,s*.081],.02);
    line(steel,[.46,.974,s*.081],[.315,.974,s*.081],.014);
   }
  }
  if(front){
   metal(ink,0,.093,0,w-.20,.186,.058);
   metal(ink,0,h-.053,0,w-.20,.106,.058);
   metal(brass,0,.06,.031,w-.029,.087,.004);
   add(plane,'glass',white,0,(h+.08)/2,0,w-.2,h-.292);
  }else{
   box(cream,0,.63,0,w,1.26,.058);box(cream,0,1.94,0,w,.5,.058);
   add(plane,'glass',white,0,1.475,0,.374,.374);
   metal(steel,.337,2.091,.056,.271,.081,.056);
  }
  for(const y of [.206,h/2,h-.184])line(brass,[-w/2,y-.062,-.029],[-w/2,y+.062,-.029],.012);
  return a.finish();
 }
 function shell(a,b,solids){
  const {box}=a,dx=doors[1].x;
  box(0x62412b,0,.16,-4.35,14,.026,9.08);
  box(0xf7e7cd,0,3.594,-4.40,14,.148,8.97,blank);
  for(const s of sides){
   box(0xe4ccb0,s*6.915,1.835,-4.43,.17,3.37,8.92,blank);
   box(green,s*6.808,.672,-3.29,.044,.997,6.36,grain);
   for(const [w,h,y] of [[.085,.052,1.179],[.117,.156,.252],[.19,.153,3.444],[.095,.054,3.341]])
    box(y>2?cream:green,s*(6.83-w/2),y,-3.29,w,h,6.36,grain);
   for(let i=0;i<6;i++)for(let j=0;j<2;j++)
    b.add(plane,'enamel',0xf4e7d4,s*6.827,1.743+j*1.077,-.655-i*1.054,1.054,1.077,1,brick,[0,-s*H,0]);
   solids.push([s*6.915-.085,s*6.915+.085,0,8.89,.15,3.52]);
   const x=dx+s*.604;
   a.metal(steel,x,1.835,-6.565,.020,3.37,.192);
   solids.push([x-.010,x+.010,6.469,6.661,.15,3.52]);
  }
  for(const [l,r] of [[-6.83,dx-.614],[dx+.614,6.83]]){
   box(0xead8c1,(l+r)/2,1.835,-6.565,r-l,3.37,.17,blank);
   solids.push([l,r,6.48,6.65,.15,3.52]);
  }
  for(let i=0;i<12;i++)for(let j=0;j<3;j++)
   b.add(plane,'enamel',0xf0dfcc,-6.30+i*1.006,.743+j*1.102,-6.478,1.006,1.102,1,brick);
  box(0xe3cfb0,dx,2.944,-6.565,1.188,1.152,.17);
  a.metal(steel,dx,2.401,-6.565,1.188,.058,.19);
  solids.push([dx-.594,dx+.594,6.47,6.66,2.372,3.52]);
  box(0xdacdb8,0,1.835,-8.805,13.66,3.37,.17,blank);
  solids.push([-6.83,6.83,8.72,8.89,.15,3.52]);
  // Parquet block grain turns by a quarter revolution on each course.
  const rand=random(6559),w=13.66/28,d=6.48/13;
  for(let i=0;i<28;i++)for(let j=0;j<13;j++){
   const x=-6.83+w*(i+.5),z=-d*(j+.5),r=(i+j)%2;
   b.add(plane,'enamel',0xf5e4cb,x,3.515,z,w,d,1,tin,[H,0,0]);
   for(let k=0;k<4;k++){
    const c=[0xc58a57,0x986338,0xb87846,0xab6d40,0xbb875d][Math.floor(rand()*5)];
    const off=(k-1.5)/4;
    b.add(plane,'parquet',c,x+(r?off*w:0),F,z+(r?0:off*d),r?d-.002:w-.002,(r?w:d)/4-.0017,1,
     [7,137+rand()*111,490,99],[-H,r*H,0]);
   }
  }
  for(let j=0;j<6;j++)for(let i=0;i<35;i++){
   const c=[0xa7a899,0xb8b7a8,0xb7b3a3][Math.floor(rand()*3)];
   b.add(plane,'wood',c,-6.63+.39*i,F,-6.68-j*.37,.387,.367,1,stone,[-H,0,0]);
  }
  // Washable stockroom dado, conduit, outlets, shelf end manifest.
  b.box(0x8a9280,-.773,.728,-6.666,12.09,1.108,.028,blank);
  b.metal(steel,-.773,1.29,-6.688,12.09,.031,.037);
  b.metal(steel,-.773,2.95,-6.686,12.09,.022,.022);
  for(const x of [-4.51,.318,3.953]){
   b.metal(steel,x,2.237,-6.686,.018,1.436,.018);
   b.box(cream,x,1.534,-6.71,.116,.158,.054,blank);
   for(const y of [1.497,1.564])b.metal(ink,x,y,-6.738,.035,.035,.004);
  }
  b.box(0x7b5435,3.934,1.618,-8.40,.021,.422,.323,grain);
  b.add(plane,'wood',white,3.947,1.672,-8.40,.31,.181,1,seal,[0,H,0]);
  for(let i=0;i<7;i++)b.box(cream,3.947,1.566-.018*i,-8.40,.004,.009,.245,blank);
 }

 function pendant(a){
  for(const [x,y,z] of lamps){
   if(z< -6){
    a.metal(steel,x,3.488,z,1.18,.05,.17);
    a.add(cube,'bulb',cream,x,3.442,z,1.13,.043,.134);
    continue;
   }
   a.line(ink,[x,y+.34,z],[x,3.52,z],.009);
   a.line(green,[x,3.474,z],[x,3.52,z],.076);
   a.turn('enamel',green,x,y,z,[[.303,.039],[.31,.049],[.295,.09],[.242,.157],[.182,.198],
    [.089,.214],[.054,.246],[.047,.327],[.021,.34],[0,.344]],22);
   a.turn('bulb',cream,x,y,z,[[.298,.041],[.084,.074],[.067,.023],[0,.002]],20);
  }
 }
 // Fruit bodies are sampled around a lobed meridian. Pears taper to
 // individual stems. Folded ruffled leaves wrap around a pale heart.
 const fruitBodies=[0,1,2].map(kind=>grid(7,5,(u,v)=>{
  const t=2*pi*u,r=Math.sin(pi*v)**.73*(1+.055*Math.sin(5*t+.43));
  const taper=kind===1?1.21-.61*v+.135*Math.sin(2*pi*v):1;
  return [Math.sin(t)*r*taper+(kind===1?.146*v*v:0),
   -Math.cos(pi*v)*(1-.078*Math.cos(t*3)*r),Math.cos(t)*r*taper];
 }));
 const apples=new T.SphereGeometry(1,7,4);
 const leaf=grid(7,4,(u,v)=>{
  const a=(u-.5)*1.85,w=.53+.46*Math.sin(v*pi*.85)+.088*Math.sin(17*u+3*v)+.053*Math.cos(21*v);
  return [w*Math.sin(a),-.96+v*(1.98+.19*Math.cos(6*u)+.09*Math.sin(19*u)),w*Math.cos(a)];
 });
 const fruitTones=[
  [0xff9d19,0xee810a,0xffb923,0xffaf21],
  [0xe7cd43,0xd7b938,0xecc755,0xd4be57],
  [0xb7cb72,0x95b555,0x98ad52,0x85b251],
  [0xae3525,0xc94122,0xbd211b,0xce521e]
 ];
 function produce(a,rand,kind,x,base,z,r){
  const c=fruitTones[kind][Math.floor(rand()*4)],t=rand()*2*pi;
  const h=r*[.976,1.39,.942,.91][kind],y=base+h,tilt=kind===1?(rand()-.5)*.67:0;
  a.add(kind===3?apples:fruitBodies[kind],'fruit',c,x,y,z,r,h,r,stone,[tilt,t,0]);
  if(kind===2){
   for(let j=0;j<5;j++)
    a.add(leaf,'fruit',[0x4c692e,0x63813b,0x36562d,0x729241,0x658638][j],x,y,z,r*1.17,h*1.21,r*1.17,stone,[-.31+.47*rand(),t+j*1.257,.16*Math.cos(t*j)]);
  }else if(kind===1||kind===3){
   const dx=kind===1?.14*r:0,stemHeight=h*(kind===1?1.121:1.013);
   a.box(dark,x+dx*Math.cos(t)+stemHeight*Math.sin(tilt)*Math.sin(t),y+stemHeight*Math.cos(tilt),
    z-dx*Math.sin(t)+stemHeight*Math.sin(tilt)*Math.cos(t),.006,.32*r,.006,blank,[tilt,t,.18]);
  }
 }
 function crate(a,b,rand,x,z,y,w,d,kind,nx,nz,slope=0){
  const rows=Math.round((y-.21)/.139),step=(y-.21)/rows;
  const ground=z>0?.15:F;
  a.box(0x5b3822,x,(y+ground)/2,z,w-.071,y-ground,d-.065,grain);
  for(const s of sides)for(const t of sides)
   b.box(dark,x+s*(w-.168)/2,(ground+.22)/2,z+t*(d-.162)/2,.116,.22-ground,.116,grain);
  for(const s of sides){
   for(let j=0;j<rows;j++){
    const col=[0xb47b49,0xc98c55,0xb37442,0xc2874f][Math.floor(rand()*4)];
    b.box(col,x,.21+(j+.5)*step,z+s*(d-.026)/2,w,step-.009,.026,grain);
    b.box(col,x+s*(w-.026)/2,.21+(j+.5)*step,z,.026,step-.009,d-.052,grain);
   }
   for(const t of sides)a.box(oak,x+s*(w-.099)/2,(y+ground)/2,z+t*(d-.112)/2,.043,y-ground,.045,grain);
   a.box(oak,x+s*(w-.025)/2,y+.044+slope*.45,z,.025,.136+slope*.69,d,grain);
   a.box(oak,x,y+(z>0?.003:.032)+(s<0?slope:0),z+s*(d-.026)/2,w,.133,.026,grain);
  }
  if(study)return study.bin(a,b,x,y,z,w,d,kind,nx,nz,slope);
  const r=Math.min((w-.094)/nx,(d-.085)/nz)*.48/(kind===2?1.22:1);
  a.box(0x754326,x,y+slope*.5-.019,z,w-.05,.038,d-.052,grain,[Math.atan2(slope,d-.052),0,0]);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const u=(i+.5)/nx-.5,v=(j+.5)/nz-.5;
   produce(b,rand,kind,x+u*(w-.094),y+slope*(.5-v),z+v*(d-.085),r*(.91+.09*rand()));
   if(j>0&&i>0&&kind!==2&&rand()<(z>0?.86:.38))produce(b,rand,kind,x+(u-.5/nx)*(w-.094),y+slope*(.5-v+.5/nz)+1.375*r,z+(v-.5/nz)*(d-.085),r*.93);
  }
 }
 function ticket(b,k,x,y,z){
  b.box(cream,x,y,z,.206,.138,.005);
  b.add(plane,'wood',white,x,y,z+.003,.202,.134,1,[k*191+4,817,182,118]);
  b.metal(steel,x,y-.07,z+.002,.042,.024,.009);
  b.metal(steel,x,y-.158,z,.008,.181,.008);
 }
 function scale(a,x,y,z,hanging){
  if(hanging){
   a.line(ink,[x,y+.158,z],[x,3.513,z],.009);
   a.line(ink,[x,3.472,z],[x,3.514,z],.053);
   a.line(brass,[x,y-.19,z],[x,y-.294,z],.015);
   for(let i=0;i<3;i++){
    const angle=i*2*pi/3;
    a.line(brass,[x,y-.271,z],[x+.214*Math.cos(angle),y-.604,z+.214*Math.sin(angle)],.005);
   }
  }else{
   a.box(0x667961,x,y-.235,z,.415,.049,.35,grain);
   a.add(cube,'enamel',lightGreen,x,y-.111,z,.345,.212,.233,stone);
   a.line(steel,[x,y+.131,z],[x,y+.243,z],.039);
  }
  const sz=hanging?1:.855;
  const bowl=hanging?y-.691:y+.234;
  a.turn('metal',steel,x,bowl,z,[[0,0],[.112,.003],[.161,.023],[.225,.097],[.227,.108],[.212,.108],[.152,.034],[0,.013]],20);
  a.turn('metal',hanging?ink:brass,x,y,z,[[0,-.097],[.191,-.097],[.202,-.068],[.202,.103],[.192,.129],[.171,.132],[.17,.116]],22,[H,0,0]);
  a.add(new T.CircleGeometry(.171,26),'enamel',white,x,y,z+.119,1,1,1,dial);
  const angle=study&&!hanging?0:.14;
  a.metal(ink,x-(angle?.009*sz:0),y+.061,z+.122,.008,.164,.003,[0,0,angle]);
  a.line(brass,[x,y,z+.12],[x,y,z+.136],.016);
 }
 function island(a,b,solids,root,m){
  const rand=random(689),x=-2.52,z=-3.387;
  for(const s of sides)for(const t of sides){
   const u=x+s*1.136,v=z+t*.425;
   a.line(ink,[u-.032,F+.079,v],[u+.032,F+.079,v],.079);
   for(const dir of sides){
    b.metal(steel,u+dir*.037,F+.111,v,.009,.103,.038);
    b.line(brass,[u+dir*.03,F+.079,v],[u+dir*.052,F+.079,v],.021);
   }
   a.metal(steel,u,F+.169,v,.103,.019,.103);
  }
  const base=F+.178,deck=1.025,w=2.624,d=1.11;
  a.box(dark,x,(base+deck)/2,z,w-.033,deck-base,d-.048,grain);
  for(const s of sides){
   for(let j=0;j<5;j++){
    const col=[0xb77947,0xad6e41,0xc58250,0xb77946,0xc08752][j];
    a.box(col,x,base+.067+.132*j,z+s*.546,w,.126,.022,study?.board(j)||grain);
    a.box(col,x+s*1.307,base+.067+.132*j,z,.026,.126,1.063,study?.board(j+7)||grain);
   }
   for(const u of [-1.239,-.42,.42,1.239]){
    b.box(0xa96e42,x+u,.69,z+s*.573,.094,.667,.03,grain);
    for(const y of [.414,.566,.823,.955])
     b.metal(steel,x+u,y,z+s*.591,.014,.014,.006);
   }
  }
  a.box(0x77502e,x,1.008,z,2.656,.034,1.19,grain);
  if(study)study.island(a,b,solids,root,m,x,z,deck,ticket,scale);
  else display(a,b,solids,x,z,deck,rand);
  // Exterior citrus and greens. The two cherrywood window bins face in.
  for(const [cx,top,kind,nx,nz] of [[-5.62,.91,0,7,5],[-4.531,.692,2,4,3]]){
   crate(a,b,rand,cx,.566,top,1.012,.753,kind,nx,nz);
   solids.push([cx-.506,cx+.506,-.943,-.189,.15,top+.204]);
  }
  for(const [cx,kind] of [[-4.93,3],[-3.442,1]]){
   crate(a,b,rand,cx,-.719,.995,1.424,.817,kind,10,5,.115);
   solids.push([cx-.712,cx+.712,.31,1.128,F,1.284]);
  }
 }
 function display(a,b,solids,x,z,deck,rand){
  // The stepped slats physically support each row.
  for(let i=0;i<3;i++){
   const cx=x+(i-1)*.862,n=i===2?3:7,m=i===2?3:6;
   for(let j=0;j<m;j++){
    const dz=z+.532-(j+.5)*1.048/m,rise=(j+.5)*.284/m;
    a.box(oak,cx,deck+rise*.5,dz,.835,rise,1.048/m,grain);
    for(let k=0;k<n;k++){
     const r=i===2?.106:.055;
     const u=cx+((k+.5)/n-.5)*.828+(rand()-.5)*.012;
     produce(b,rand,i,u,deck+rise,dz+(rand()-.5)*.017,r*(.90+.11*rand()));
     if(i<2&&k>0&&j>0&&j<5&&rand()<(i?.57:.87))
      produce(b,rand,i,u-.061,deck+rise+(i?.115:.062),dz+.079,r*.95);
    }
   }
   ticket(b,i,cx+(i===0?.29:0),1.552,z-.532);
  }
  for(let i=0;i<4;i++){
   const u=x-1.293+.862*i;
   b.box(0xc78b52,u,1.228,z,.026,.244,1.155,grain,[.25,0,0]);
  }
  a.box(oak,x,1.088,z+.553,2.645,.136,.033,grain);
  a.box(oak,x,1.225,z-.542,2.645,.4,.033,grain);
  b.box(0x825535,x-1.022,1.469,z-.578,.487,.088,.41,grain);
  scale(b,x-1.022,1.7725,z-.61,false);
  solids.push([x-1.33,x+1.33,-z-.6,-z+.6,F,1.442],[x-1.285,x-.762,-z+.381,-z+.849,1.419,2.118]);
 }


 // Cylinder labels wrap only the barrel. Caps, necks and shoulders
 // retain the glass colour. Cartons get a printed front and folded top.
 const barrel=new T.CylinderGeometry(1,1,1,8,1,true);
 const wrap=new T.CylinderGeometry(1.029,1.029,1,6,1,true,-1.24,2.48);
 const neck=new T.LatheGeometry([[1,0],[.40,.23],[.39,.43],[0,.43]].map(p=>new T.Vector2(...p)),7);
 const lid=new T.CylinderGeometry(1,1,1,7);
 function products(b,rand,x,y,z,w,n,kind,counts,chilled=false){
  if(study)return study.products(b,rand,x,y,z,w,n,kind,counts,chilled);
  const pitch=w/n;
  for(let i=0;i<n;i++){
   if(i===n-2&&rand()<.32)continue;
   const pick=kind+Math.floor(i/5),j=chilled?5+pick%4:pick%5;
   const u=x+(i+.5-n/2)*pitch+(rand()-.5)*.01,v=z+rand()*.061;
   const uv=[j*85+3,643,79,164],h=[.168,.129,.25,.171,.197,.231,.192,.109,.189][j]+.019*rand();
   if(j===0||j===2||j===5||j===8){
    const width=.852*pitch;
    b.box(j>=5?0xe8e8d7:j===2?0xc28541:0x89371e,u,y+h/2,v,width,h,.113,blank);
    b.add(plane,'wood',white,u,y+h/2,v+.057,width,h,1,uv);
   }else{
    const r=.414*pitch;
    b.add(barrel,'enamel',j===4?0x495127:cream,u,y+h/2,v,r,h,r);
    b.add(wrap,'enamel',white,u,y+h/2,v,r,h*.984,r,uv,[0,(rand()-.5)*.58,0]);
    if(j===4)b.add(neck,'enamel',0x495127,u,y+h,v,r,h,r);
    b.add(lid,'metal',j===4?brass:steel,u,y+h+(j===4?.43*h+.013:.005),v,j===4?r*.45:r,j===4?.03:.012,j===4?r*.45:r);
   }
   counts.products++;
  }
 }
 function racks(a,b,solids,counts){
  const rand=random(677);
  for(let k=0;k<4;k++){
   const x=-2.171+2.076*k;
   a.box(dark,x,1.496,-6.424,2.07,2.642,.052,grain);
   a.box(green,x,.548,-6.218,2.051,.748,.451,grain);
   for(const s of sides){
    a.box(0x72502f,x+s*1.006,1.47,-6.2,.047,2.586,.454,grain);
    a.box(lightGreen,x+s*.49,.566,-5.984,.963,.696,.034,grain);
    b.line(brass,[x+s*.063,.81,-5.97],[x+s*.063,.81,-5.935],.019);
   }
   for(let j=0;j<5;j++){
    const y=.941+j*.381;
    a.box(0x895433,x,y,-6.15,2.035,.04,.492,grain);
    b.metal(brass,x,y+.002,-5.902,2.027,.012,.007);
    products(b,rand,x,y+.02,-6.038,1.90,14,j+k,counts);
   }
   solids.push([x-1.03,x+1.03,5.899,6.45,F,2.817]);
  }
 }
 // A printed local fruit label in a framed mural, opposite the window
 // cabinet. Both ends of the room are visible from the register.
 function sideDisplays(root,m,solids,counts){
  const rand=random(3722),a=batch(root,m,'Pantry return and orchard panel',2);
  a.node.rotation.y=-H;a.node.position.set(6.738,0,-2.411);
  a.box(dark,0,1.49,.022,3.63,2.63,.044,grain);
  for(let i=0;i<3;i++){
   const x=(i-1)*1.16;
   a.box(green,x,.607,.218,1.142,.866,.391,grain);
   for(const s of sides){
    a.box(lightGreen,x+s*.281,.638,.415,.542,.749,.02,grain);
    a.metal(brass,x+s*.055,.917,.441,.028,.028,.035);
   }
   for(let j=0;j<4;j++){
    const y=1.062+.414*j;
    a.box(0x85502a,x,y,.237,1.167,.047,.389,grain);
    products(a,rand,x,y+.0235,.281,1.076,7,i+j,counts);
   }
  }
  for(let j=0;j<4;j++)a.box(0x784e30,(j-1.5)*1.16,1.904,.24,.044,1.779,.418,grain);
  a.box(0x795132,0,2.791,.237,3.652,.071,.469,grain);
  a.finish();
  solids.push([6.264,6.778,.581,4.241,F,2.829]);
  const b=batch(root,m,'Ferris orange grove print',2);
  b.node.position.set(-6.805,2.223,-3.31);b.node.rotation.y=H;
  b.box(dark,0,0,.025,2.812,1.625,.05,grain);
  b.box(0xdaa667,0,0,.054,2.75,1.568,.014,grain);
  b.box(0x324f45,0,0,.069,2.713,1.521,.023,stone);
  const disc=new T.CircleGeometry(1,24);
  b.add(disc,'wood',0xf7c354,-.607,.147,.083,.513,.513,1,stone);
  for(const [i,c] of [0x96a788,0x577866,0x204c48].entries()){
   const coast=grid(29,1,(u,v)=>[(u-.5)*2.697,v*(.377-.093*i+.139*Math.sin(u*5+i*1.3)+.091*rand()),0]);
   b.add(coast,'wood',c,0,-.748,.085+.002*i,1,1,1,stone);
  }
  b.add(plane,'lettering',white,.55,.236,.092,1.691,.25,1,sign);
  for(let j=0;j<10;j++){
   const x=-1.16+rand()*2.31,y=-.549+rand()*.145;
   b.add(disc,'wood',j%2?0xbc601b:0xfb9c30,x,y,.093+.002*j,.126,.126,1,stone);
   b.add(disc,'wood',0x7d983e,x+.07,y+.115,.094+.002*j,.086,.033,1,stone,[0,0,.45]);
  }
  b.finish();
 }
 function cooler(root,m,a,b,solids,x,counts){
  const rand=random(x< -5?513:437),z=-6.041;
  a.metal(ink,x,.344,z,1.74,.34,.807);
  a.metal(steel,x,2.438,z,1.74,.178,.807);
  a.metal(ink,x,1.43,z-.37,1.74,1.86,.063);
  for(const s of sides){
   a.metal(steel,x+s*.839,1.428,z,.058,1.853,.807);
   b.add(cube,'cold',white,x+s*.804,1.408,z+.209,.012,1.768,.011);
  }
  for(let j=0;j<6;j++)b.metal(steel,x,.208+.049*j,z+.416,1.63,.016,.025);
  for(let j=0;j<5;j++){
   const y=.542+.348*j;
   a.metal(steel,x,y,z-.031,1.622,.026,.567);
   products(b,rand,x,y+.013,z+.11,1.56,12,j,counts,true);
   b.add(cube,'cold',white,x,y-.016,z+.237,1.584,.009,.018);
  }
  const unit=new T.Group();root.add(unit);unit.name='Refrigerator '+(x< -5?1:2);
  unit.position.set(x,0,z);unit.userData.range=2;
  // Two offset tracks share the city's 743 mm travel. The inner leaf
  // has a recessed finger grip to keep the outer panel clear.
  for(const s of sides){
   const t=batch(unit,m,s<0?'LeftDoor':'RightDoor',2);
   const w=.81,h=1.828;
   for(const dir of sides){
    t.metal(ink,dir*.386,0,0,.038,h,.038);
    t.metal(ink,0,dir*.891,0,.737,.046,.038);
   }
   t.metal(steel,s*.385,.015,.022,.024,.59,.005);
   t.metal(ink,s*.385,.015,.025,.013,.555,.003);
   t.add(plane,'glass',white,0,0,0,w-.076,h-.092);
   t.finish().position.set(s*.405,1.431,.332+s*.034);
  }
  solids.push([x-.87,x+.87,-z-.431,-z+.404,F,2.527]);
  return unit;
 }
 function deli(a,b,solids){
  const z=till[1],x=2.864,w=4.198;
  a.box(0x302c26,x,.258,z,w-.097,.168,.794,grain);
  a.box(green,x,.693,z,w,.738,.883,grain);
  for(const y of [.342,.994])a.metal(brass,x,y,z+.46,w,.018,.031);
  for(let i=0;i<52;i++){
   const u=x+w*((i+.5)/52-.5);
   b.box([0x405d43,0x425e45,0x375742][i%3],u,.669,z+.453,.077,.627,.022,grain);
  }
  a.metal(0x6d6554,x,1.075,z,w+.056,.062,.945);
  a.metal(brass,x,1.093,z+.475,w+.056,.016,.01);
  solids.push([x-2.128,x+2.128,-z-.482,-z+.474,F,1.106]);
  // Quarter-round bent glazing with two solid end lights, seam bands,
  // an internal shelf and underside lamps, open on the service side.
  const curve=(v,rad)=>[.119+Math.sin(v*H)*rad,.011+Math.cos(v*H)*rad];
  const glass=grid(1,14,(u,v)=>[u-.5,...curve(v,.42)]);
  const rim=grid(1,14,(u,v)=>[u-.5,...curve(v,.435)]);
  const light=grid(1,14,(u,v)=>[0,.119+u*.42*Math.sin(v*H),.011+u*.42*Math.cos(v*H)]);
  for(const cx of [1.483,2.819]){
   const y=1.106;
   a.add(glass,'glass',white,cx,y,z,1.336,1,1);
   a.add(cube,'glass',white,cx,y+.539,z-.184,1.336,.008,.392);
   a.metal(brass,cx,y+.537,z-.38,1.336,.028,.03);
   a.metal(brass,cx,y+.067,z+.43,1.336,.133,.024);
   a.add(cube,'bulb',cream,cx,y+.521,z-.126,1.305,.014,.022);
   a.add(cube,'bulb',cream,cx,y+.249,z+.231,1.305,.009,.014);
   a.add(cube,'glass',white,cx,y+.256,z-.027,1.305,.013,.58);
   for(const s of sides){
    const u=cx+s*.659;
    a.add(rim,'metal',brass,u,y,z,.032,1,1);
    a.metal(brass,u,y+.061,z+.437,.032,.122,.021);
    a.metal(brass,u,y+.548,z-.18,.032,.018,.402);
    a.metal(brass,u,y+.271,z-.379,.032,.542,.024);
    a.add(light,'glass',white,u,y,z);
    a.add(cube,'glass',white,u,y+.268,z-.184,.008,.536,.390);
    a.add(cube,'glass',white,u,y+.059,z+.222,.008,.118,.42);
    b.metal(steel,u,y+.244,z-.039,.013,.011,.569);
   }
   for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const px=cx+.251*(i-2),py=y+(j?.2625:0);
    b.add(cube,'enamel',cream,px,py+.008,z,.243,.016,.454,stone);
    for(const s of sides){
     const pz=z+.106*s;
     const col=[0xf0c16e,0xf8e1ad,0xc56d45,0x9a4737,0xffcf78][(i+j+(s>0?2:0))%5];
     const choice=(i+j+(cx<2?0:2)+(s>0?1:0))%4;
     if(choice===0){
      b.box(0xf4d58e,px,py+.062,pz,.178,.092,.133,stone,[0,.178,0]);
      b.box(0xab702e,px,py+.110,pz,.178,.006,.133,stone,[0,.178,0]);
     }else if(choice===1){
      b.turn('wood',0xa24634,px,py+.074,pz,[[0,-.104],[.045,-.097],[.058,-.068],[.058,.068],[.05,.091],[0,.103]],10,[0,0,H]);
      b.add(barrel,'enamel',cream,px,py+.074,pz,.063,.059,.063,blank,[0,0,H]);
     }else{
      b.turn('wood',col,px,py+.016,pz,[[.086,0],[.091,.004],[.091,.094],[.085,.102],[0,.102]],12);
      b.add(new T.CircleGeometry(.047,10),'wood',white,px,py+.120,pz,1,1,1,[876,948,72,72],[-H,.38*i,0]);
     }
    }
   }
  }
  solids.push([.805,3.503,-z-.453,-z+.404,1.106,1.664]);
  // A customer-facing price card and a keyed cash drawer facing the clerk.
  const tx=till[0];
  a.metal(ink,tx,1.19,z,.453,.168,.41);
  b.metal(steel,tx,1.188,z-.215,.424,.103,.025);
  b.metal(ink,tx,1.21,z-.244,.195,.019,.038);
  a.box(0x575149,tx,1.367,z+.115,.437,.186,.176,blank);
  b.metal(0xb7905f,tx,1.459,z+.108,.452,.011,.19);
  b.metal(ink,tx,1.416,z+.024,.364,.071,.018);
  b.add(plane,'display',white,tx,1.416,z+.013,.269,.053,1,[3,948,248,72],[0,pi,0]);
  for(const s of sides){
   b.metal(brass,tx+.21*s,1.348,z-.091,.012,.088,.222,[-.19,0,0]);
   b.line(brass,[tx+s*.184,1.188,z-.228],[tx+s*.184,1.188,z-.233],.015);
   b.metal(ink,tx+s*.184,1.188,z-.234,.003,.015,.002);
  }
  b.metal(ink,tx-.112,1.468,z+.116,.158,.008,.023);
  b.add(plane,'wood',white,tx-.112,1.508,z+.094,.113,.091,1,seal,[-.48,pi,0]);
  b.turn('metal',steel,tx-.316,1.106,z-.035,[[.036,0],[.045,.114],[.041,.114],[.031,.017]],16);
  for(let j=0;j<5;j++){
   const angle=2*pi*j/5;
   const p=[tx-.316+.047*Math.sin(angle),1.335+(j%3)*.014,z-.035+.055*Math.cos(angle)];
   b.line(j%2?0xd99735:ink,[tx-.316,1.121,z-.035],p,.005,'wood');
   b.line(brass,p,[p[0],p[1]+.012,p[2]],.005);
  }
  b.metal(ink,tx,1.371,z+.205,.354,.104,.012);
  b.add(plane,'wood',white,tx,1.372,z+.212,.165,.092,1,[577,817,182,118]);

  // The grocery drawer has its own fifty-key mechanism. Close the
  // underside on the drawer and align cap centres with its inclined face.
  const pitch=.205,C=Math.cos(pitch),S=Math.sin(pitch),base=1.274;
  const lid=1.319+.0355/C;
  if(study){
   const wedge=cube.clone(),pos=wedge.attributes.position;
   for(let i=0;i<pos.count;i++){
    const v=pos.getZ(i)*.204;
    pos.setXYZ(i,pos.getX(i)*.417,pos.getY(i)<0?0:lid-base+v*S/C,v);
   }
   wedge.computeVertexNormals();
   b.add(wedge,'metal',0x826a46,tx,base,z-.096,1,1,1,blank);
  }else b.metal(0x826a46,tx,1.319,z-.096,.417,.071,.204,[-.205,0,0]);
  const keys=[[20,21,17,2,1,0,37,36,35,34],[19,18,14,5,4,3,33,32,31,30],
   [23,25,15,8,7,6,29,28,39,38],[22,16,13,11,10,9,37,36,35,34],[26,27,12,25,24,23,33,32,31,30]];
  for(let j=0;j<5;j++)for(let i=0;i<10;i++){
   const px=tx+(i-4.5)*.039,pz=z-.096+(j-2)*.036,key=keys[j][i];
   const py=study?lid+((j-2)*.036*S+.009)/C:1.366+(j-2)*.0075;
   b.box(i<3?0xad8858:i>=6?0xc2b595:cream,px,py,pz,.034,.018,.030,blank,[-.205,0,0]);
   b.add(plane,'wood',white,px,py+.0094,pz-.002,.029,.026,1,[259+30*(key%20),951+35*Math.floor(key/20),26,27],[-H+.205,pi,0]);
  }
  ticket(b,3,tx+.428,1.353,z+.29);
  b.box(0xc59b68,tx+.599,1.128,z-.041,.292,.044,.374,grain);
  solids.push([tx-.23,tx+.24,-z-.218,-z+.269,1.106,1.549]);
  scale(b,1.59,2.636,z-.08,true);
 }

 function carton(a,x,y,z,c){
  a.box(c,x,y+.156,z,.465,.312,.336,stone);
  a.box(0xc7a675,x,y+.313,z,.464,.002,.048,blank);
  a.box(0x8a6237,x,y+.3145,z,.46,.001,.003,blank);
  a.add(plane,'wood',white,x,y+.161,z+.169,.184,.103,1,seal);
 }
 function stock(a,b,solids){
  for(const x of [-5.64,-3.51,-1.38,.75,2.88]){
   if(study&&x===2.88){
    study.receiving(a,b,solids,x,carton);
    continue;
   }
   for(const s of sides)a.metal(0x667976,x+s*1.022,1.29,-8.409,.042,2.232,.559);
   for(let j=0;j<5;j++){
    const y=.323+j*.503;
    a.metal(0x84938e,x,y,-8.409,2.03,.036,.551);
    b.metal(brass,x,y,-8.131,2.033,.014,.004);
    if(j===4)continue;
    for(let k=0;k<4;k++){
     if(j===2&&k===1&&x>0||k===3&&j===0)continue;
     carton(b,x+.487*(k-1.5),y+.018,-8.354,(j+k)%3===0?0xc99862:0xe0ba87);
    }
   }
   solids.push([x-1.044,x+1.044,8.126,8.689,F,2.408]);
  }
 }
 function looseItems(root,m){
  const list=[];
  const board=batch(root,m,'Pavement specials',2);
  for(const s of sides){
   const r=[-s*.193,0,0];
   for(const t of sides)board.box(oak,t*.345,.561,s*.115,.049,1.134,.043,grain,r);
   for(const y of [.118,1.08])board.box(oak,0,y,s*(.225-.196*y),.657,.045,.044,grain,r);
   board.box(ink,0,.601,s*.106,.647,.925,.019,blank,r);
   board.add(plane,'wood',white,0,.601,s*.118,.637,.917,1,chalk,[-.193,s<0?pi:0,0]);
  }
  board.box(dark,0,1.123,0,.742,.026,.077,grain);
  board.finish().position.set(-3.31,.15,.633);
  board.node.rotation.y=.105;
  list.push({node:board.node,id:'menu',dims:[.742,1.136,.491],mass:7.4});
  for(const [i,x] of [2.731,3.267].entries()){
   const a=batch(root,m,'Fresh delivery '+(i+1),2);
   carton(a,0,0,0,0xc58f53);study?.parcel(a,i);
   a.finish().position.set(x,F,-6.97);
   list.push({node:a.node,id:'receiving-carton',dims:[.466,.315,.338],mass:4+i});
  }
  return list;
 }
 function streetContext(a){
  // Only the isolated exhibit needs a pavement and the next storey.
  const rand=random(130);
  a.box(0xc1ab92,0,5.75,-.206,18,3.3,.39);
  for(let j=0;j<32;j++)for(let i=0;i<54;i++){
   const c=[0x8e4634,0x9f4f39,0x914c3d,0xaf6050][Math.floor(rand()*4)];
   a.add(plane,'wood',c,(i+.5*(j%2)-27)*.326,4.156+j*.102,0,.316,.094,1,stone);
  }
  for(const x of [-5.39,-2.65,0,2.65,5.39]){
   a.box(ink,x,6.255,.015,1.337,1.978,.05);
   a.box(0xcdb293,x,5.228,.076,1.504,.125,.176);
   for(const s of sides)for(const t of sides)a.metal(0x4e5557,x+s*.311,6.255+t*.47,.045,.574,.878,.029);
  }
  for(let j=0;j<11;j++)for(let i=-9;i<=9;i++)
   a.box([0xa39d95,0xb6a99c,0xb7afa5][Math.floor(rand()*3)],i*1.19,.075,.595+1.19*j,1.184,.15,1.184);
  a.finish();
 }
 function setPower(root,powered,dusk=0){
  const d=root.userData;
  d.powered=!!powered;d.feed.value=Number(d.powered);
  d.display.emissiveIntensity=powered?1.3:0;
  d.bulb.emissiveIntensity=powered?1.69:0;
  d.cold.emissiveIntensity=powered?1.24:0;
  d.lettering.emissiveIntensity=powered?.082+.68*T.MathUtils.clamp(dusk,0,1):0;
  for(const {node} of d.loose){
   const bounds=node.userData.screenBounds;
   if(bounds){bounds.min.copy(node.position).addScalar(-1.4);bounds.max.copy(node.position).addScalar(1.4);}
  }
 }
 function setDoor(root,value){
  const phase=T.MathUtils.clamp(value,0,1),angle=phase*pi*.54;
  root.userData.leaves.forEach((node,i)=>{
   const {x,v,w,base}=doors[i];
   node.rotation.y=angle;
   node.position.set(x+(Math.cos(angle)-1)*w/2,base,-v-Math.sin(angle)*w/2);
  });
  // Workshop shows each rail at the same time. City machines have their
  // own independent left/right targets and maximum travel speed.
  root.userData.units.forEach((node,i)=>{
   const s=i?-1:1;
   node.getObjectByName(i?'LeftDoor':'RightDoor').position.x=s*(.405-phase*.743);
  });
 }
 function build(room=null){
  const root=new T.Group(),solids=[],m=finishes(room),counts={products:0};
  const a=batch(root,m,'Evergreen frontage, awning and building',1);
  const b=batch(root,m,'Fixtures, parquet and fittings',2);
  const c=batch(root,m,'Produce, packaging and instruments',3);
  frontage(a,c,solids,!!room);shell(a,b,solids);pendant(b);
  racks(b,c,solids,counts);island(b,c,solids,root,m);deli(b,c,solids);stock(b,c,solids);
  sideDisplays(root,m,solids,counts);
  const units=coolers.map(x=>cooler(root,m,b,c,solids,x,counts));
  const leaves=doors.map(spec=>door(batch(root,m,spec.name,1),spec));
  const loose=looseItems(root,m);
  for(const o of [a,b,c])o.finish();
  if(!room)streetContext(batch(root,m,'Workshop context',1));
  root.name=title;
  Object.assign(root.userData,{solids,counts,units,leaves,loose,display:m.display,feed:m.feed,bulb:m.bulb,cold:m.cold,lettering:m.lettering});
  setPower(root,true);setDoor(root,0);return root;
 }
 function windows(block,M,center){
  const glass=Glazing.surface(shopGlazing(false,null,true));
  glass.customProgramCacheKey=()=>'ferris-fixed-glass';
  const holder={...lrect(M,center-6.34,center+6.34,-.02,.092),y0:.56,h:3.25,
   block,glazing:true,parts:[],modified:new Map(),sashes:[]};
  block.bld.push(holder);(block.lightsGlazing||=[]).push(holder);
  for(const [x,w,lo,hi] of panes){
   const u=center+x;
   const part=partBox(lrect(M,u-w/2,u+w/2,.029,.041),lo,hi,'glass',glass);
   part.paneKey='ferris-'+holder.parts.length;part.side='W';holder.parts.push(part);
   const g=new T.PlaneGeometry(w,hi-lo).translate(u,(lo+hi)/2,-.035).applyMatrix4(M);
   if(!holder.glassProxy)g.aperture=holder.glassProxy={};
   collectBuildingProxy(block,architecturalGlass(true),g);
  }
  for(const [x,,lo] of panes)if(x&&lo>2){
   const u=center+x;
   holder.parts.push(partBox(lrect(M,u-.02,u+.02,-.019,.089),2.86,3.25,'frame',MAT.darkMetal));
   const g=new T.BoxGeometry(.04,.39,.108).translate(u,3.055,-.035).applyMatrix4(M);
   if(!holder.frameProxy)g.aperture=holder.frameProxy={};
   collectBuildingProxy(block,MAT.darkMetal,g);
  }
 }
 function place(block,M,u0,u1,depth){
  const center=(u0+u1)/2,yaw=Math.atan2(M.elements[8],M.elements[10]);
  const room=shopLightingRoom(M,u0,u1,depth+2.24);
  weatherCeilings.push({...lrect(M,u0,u1,-.08,depth+2.24),h:3.67});
  (block.shopFloors||=[]).push({...lrect(M,u0,u1,-.19,depth+2.24),y:F,y0:.148,h:F});
  const root=room.ferris=build(room),d=root.userData;
  root.position.copy(lpt(M,center,0));root.rotation.y=yaw;
  scene.add(root);root.updateMatrixWorld(true);
  windows(block,M,center);
  for(const [x0,x1,v0,v1,lo,hi] of d.solids)addRoomCollider(block,M,center+x0,center+x1,v0,v1,hi,lo);
  for(const [x,y,z] of lamps){
   const p=lpt(M,center+x,-z);
   INTERIORS.emitters.push({x:p.x,y,z:p.z,colour:0xffdfb2,intensity:1.27,reach:6.4});
  }
  for(const [i,{x,v,base,w,h,kind}] of doors.entries()){
   const door=registerDoor(M,center+x,v,base,w,h,kind);
   door.model=d.leaves[i];scene.add(door.model);syncDoorMesh(door);
   globalThis.CityView?.screen(door.model,new T.Box3().setFromObject(door.model).expandByScalar(w),1);
  }
  for(const [i,node] of d.units.entries()){
   const p=lpt(M,center+coolers[i],6.041);
   bindCityMachine(placeCityMachine('grocery-cooler',p.x,F,p.z,yaw,[1.74,2.353,.807]),node);
   const face=lpt(M,center+coolers[i],5.533);
   INTERIORS.emitters.push({x:face.x,y:2.249,z:face.z,colour:0xe7f0ff,intensity:.52,reach:2.25,display:true});
  }
  for(const dx of [1.483,2.819]){
   const p=lpt(M,center+dx,-till[1]);
   INTERIORS.emitters.push({x:p.x,y:1.609,z:p.z,colour:0xffe4ad,intensity:.47,reach:1.65,display:true});
  }
  const pay=lpt(M,center+till[0],-till[1]-.924);
  if(globalThis.Retail)Retail.row(M,u0,u1,depth,F,[4.05,2.93],[[-3.34,2.73,{name:'Oranges',price:3}],[-1,5.67,{name:'Pantry box',price:8}],[-4.09,5.34,{name:'Juice',price:4}]]);
  else cornerCounterSale(pay.x,F,pay.z,'FRUIT','Fresh fruit',3,5);
  for(const {node,id,dims,mass} of d.loose){
   const heading=yaw+node.rotation.y;
   scene.attach(node);
   const {x,y,z}=node.position;
   registerLooseFixture(node,id,x,y,z,heading,dims,mass);
   node.userData.screenBounds=new T.Box3().setFromObject(node);
   globalThis.CityView?.screen(node,node.userData.screenBounds,2);
  }
  study?.place(root);
  for(const node of root.children)globalThis.CityView?.screen(node,new T.Box3().setFromObject(node),node.userData.range);
  return root;
 }
 const layout={
  title,size:[14,4.10,8.89],span:10.5,build:()=>build(),lamps,
  views:[
   ['Street',[0,1.71,12.64],[0,2.38,-.1],43],
   ['Aisle',[5.84,1.714,-1.772],[-2.05,1.55,-3.69],55],
   ['Reverse',[4.117,1.692,-4.998],[-.766,1.374,-.153],59],
   ['Produce',[-.704,1.599,-1.138],[-2.62,1.113,-3.423],47],
   ['Entrance',[0,1.699,-.186],[-.174,1.405,-4.246],72],
   ['Deli',[.983,1.737,-2.49],[2.221,1.426,-3.743],52],
   ['Coolers',[-3.846,1.624,-4.205],[-4.896,1.31,-6.07],61],
   ['Register',[3.515,1.59,-4.863],[4.056,1.303,-3.812],38],
   ['Stock',[6.209,1.627,-7.153],[1.74,1.287,-8.132],61],
   ['Hardware',[-.407,1.511,1.011],[.518,1.318,-.009],42],
   ...(study?.views||[])
  ],proof:[0,1,2,3]
 };
 return {layout,doors,place,setDoor,setPower};
})();
