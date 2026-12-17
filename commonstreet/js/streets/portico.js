/* Urban passages and ground floor fittings for the small city. Use original
 * names and in-game streets for both sides of every sign. The wall hosts
 * services, art or an interior counter even on its non-retail elevation. */
globalThis.Portico=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,P=Math.PI,H=P/2;
 const brass=0xb38b56,black=0x292b2a,ivory=0xeae2cf,shade=0x635746,clay=0xa65e44,
  steel=0x535b59,stone=0xcfc1af,wood=0x8a654d;
 const {random,plane,grid,rod}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1]});
 const ink=[0x1a3943,0x423339,0x3a564d,0x743128];
 const sheets=[
  ['The Bay','FROM THE SOUTH SHORE','#1a3c48','#e9a45e','#a0bcae'],
  ['PIER BEACH','THE PUBLIC PIER   /   OCEAN DR','#23596b','#bc5130','#b4cabc'],
  ['VERVE','BOOKS   •   MUSIC   •   COFFEE','#853c31','#eda85f','#dbb795'],
  ['After Rain','A STORY IN TEN PRINTS','#1a2432','#d1ae62','#7298a1'],
  ['Fresh / Daily','QUAY MARKET   /   OCEAN DR','#294f43','#d85634','#b3bf8a'],
  ['STUDIO','CALDER PRESS   /   OLD TOWN','#573945','#e47b42','#9d8294'],
  ['Listening','COASTAL VINYL','#193544','#b64e3e','#b0b5a9'],
  ['COVE','ON FOOT FROM THE PIER','#204456','#a8502e','#8dafa4']
 ];
 let paper;
 function prepare(){
  if(paper)return;
  const [im,c]=cvs(1536,1152),r=random(77136);
  const box=(fill,x,y,w,h)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
  const disc=(fill,x,y,w,h=w)=>{
   c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,P*2);c.fill()
  };
  const line=(color,w,p)=>{
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(const [x,y] of p)c.lineTo(x,y);c.stroke()
  };
  const poly=(color,p)=>{c.beginPath();for(const [x,y]of p)c.lineTo(x,y);c.closePath();c.fillStyle=color;c.fill()};
  for(let i=0;i<sheets.length;i++){
   const [name,tag,bg,red,blue]=sheets[i],cream='#f6e4bb';
   c.save();c.translate(i%4*384,Math.floor(i/4)*576);
   c.beginPath();c.rect(0,0,384,576);c.clip();
   box(cream,0,0,384,576);box(bg,9,9,366,558);
   box(blue,24,24,336,374);disc(red,153+i*5,163,92);
   if([0,1,7,3].includes(i)){
    poly(cream,[[24,288],[65,231],[123,253],[201,231],[270,167],[335,203],[360,194],[360,334],[24,338]]);
    poly(bg,[[24,253],[89,278],[160,273],[252,210],[310,236],[360,211],[360,394],[24,394]]);
    for(let j=0;j<64;j++)box(j%4?blue:cream,27+r()*273,299+r()*85,r()*58+3,1+r()*2.5);
    if(i===7||!i){
     poly(cream,[[224,299],[241,139],[260,139],[273,299]]);
     box(red,232,136,39,17);box(bg,236,108,33,27);box(cream,241,111,21,17);
     poly(bg,[[228,108],[251,88],[275,108]]);
     for(let j=0;j<3;j++)box(bg,246,168+j*39,7,13);
    }else{
     for(let j=0;j<4;j++){
      const x=68+j*68,y=278+j*13;
      poly(cream,[[x+31,y-84],[x+31,y-11],[x-11,y-11]]);poly(j%2?red:blue,[[x+36,y-69],[x+36,y-11],[x+59,y-11]]);
      poly(cream,[[x-14,y-5],[x+61,y-6],[x+43,y+6],[x,y+6]])
     }
    }
   }else if(i===4){
    for(const [x,y]of [[95,315],[207,329],[290,272],[220,209],[130,222],[75,160]]){
     disc(red,x,y,53,58);disc('#e38b35',x-8,y-15,32,33);
     line(bg,9,[[x,y-44],[x+24,y-79]]);disc(bg,x-22,y-69,37,14)
    }
   }else if(i===6){
    disc(bg,192,214,147);for(let k=1;k<=8;k++){
     c.beginPath();c.arc(192,214,k*10+57,0,5.3);c.lineWidth=2;c.strokeStyle=blue;c.stroke()
    }
    disc(red,192,214,59);disc(cream,192,214,6);
    line(cream,13,[[337,84],[307,235],[246,312]]);
   }else{
    for(let q=0;q<8;q++){
     const x=42+q*38,y=85+r()*145;
     box(q%3===0?red:q%2?cream:bg,x,y,33,369-y);
     box(blue,x+5,y+12,23,7);box(blue,x+8,329,16,29);
    }
   }
   c.fillStyle=cream;c.textAlign='center';c.textBaseline='middle';
   c.font=i%3?'bold 66px Georgia,serif':'italic 67px Georgia,serif';c.fillText(name,192,460,320);
   c.font='bold 16px Helvetica,Arial';c.fillText(tag,192,523,329);
   // Layered dried ink and old paper fibre in the design, never screen noise.
   for(let q=0;q<4300;q++)box(q%2?'rgba(248,234,198,.116)':'rgba(29,22,19,.09)',r()*384,r()*576,r()*3+.25,r()*2+.3);
   c.restore()
  }
  const map=new T.CanvasTexture(im);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  paper=new T.MeshStandardMaterial({map,roughness:.86,name:'Local prints'});
 }
 function print(M,u,y,z,w,h,i,angle=0){
  prepare();
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let k=0;k<4;k++){
   uv.setXY(k,((i%4)*384+3+378*uv.getX(k))/1536,
     1-((i>>2)*576+4+568*(1-uv.getY(k)))/1152)
  }
  if(angle)g.rotateY(angle);
  g.translate(u,y,z);g.applyMatrix4(M);addGeo(paper,g,false)
 }
 function art(d,M,x,y,z,w,h,i,angle=0){
  d.box(i%3?walnut:brass,x,y,z,w+.08,h+.089,.061,'wood',[0,angle,0]);
  const dx=Math.sin(angle),dz=Math.cos(angle);
  d.box(ivory,x+.035*dx,y,z+.035*dz,w+.028,h+.034,.012,'ceramic',[0,angle,0]);
  print(M,x+.043*dx,y,z+.043*dz,w,h,i%8,angle)
 }
 const walnut=0x74543c;
 const frond=grid(2,4,(u,v)=>[(u-.5)*.118*Math.sin(v*P)**.63,.216*v-.139*v*v+.018*Math.sin(u*P),.156*v]);
 function vines(d,x,y,z,r,length,wide=.6){
  for(let stem=0;stem<5;stem++){
   const lead=x+(stem-2)*wide/5,n=3+Math.floor(r()*5);
   let last=[lead,y,z];
   for(let j=1;j<=n;j++){
    const u=lead+.122*Math.sin(j*.873+stem),b=y-length*j*.12-.09*r(),out=z+.065*Math.sin(r()*P);
    d.bar(0x44552e,last,[u,b,out],.007,'leaves');last=[u,b,out];
    for(let h=0;h<2;h++){
     const s=.49+.564*r();
     d.add(frond,'leaves',[0x243e26,0x496a36,0x87984c,0x5c7d34][(stem+j+h)%4],u,b,out,s,s*1.56,s*1.41,undefined,[.91+r()*.832,h?1:-1,(r()-.5)*.82])
    }
   }
  }
 }
 // Frame a public print, shallow architectural arch or trellis in each blank
 // return. Leave a smooth metre on each end and keep meters out of door arcs.
 function side(ctx,l,face){
  const {matrix:M,width}=lotFace(l.rect,face),F=CompactFronts;
  const a=F.frame(ctx.mass,M),d=F.frame(ctx.fine,M),r=random(l.seed+face.charCodeAt(0)),s=width/2;
  const [base,trim]=l.swatch,modern=l.type==='office';
  const dir=face==='S'||face==='E'?1:-1;
  const h=modern?3.92:3.58;
  a.box(0x9e907c,0,.425,.059,width,.51,.131,'ceramic');
  a.box(stone,0,.683,.083,width,.088,.229,'ceramic');
  a.box(base,0,4.207,.088,width,.185,.248);
  const n=Math.max(3,Math.floor(width/4.19)),pitch=(width-.48)/n;
  for(let j=0;j<n;j++){
   const at=-s+.24+(j+.5)*pitch,x=at-pitch*.5;
   a.box(stone,x,2.442,.103,.239,3.422,.266,'ceramic');
   a.box(0xbbad9c,x,3.91,.17,.339,.306,.322,'ceramic');
   const comp=(l.seed+j*3+face.charCodeAt(0))%5;
   if(!modern&&j%3===1){
    const rim=pitch*.403;
    for(let k=0;k<12;k++){
     const t=(k+.5)*P/12;
     d.box(k%3?stone:0xbdaa8c,at+Math.cos(t)*rim,2.888+Math.sin(t)*.892,.085,
      Math.hypot(rim*Math.sin(t),.892*Math.cos(t))*.273,.146,.213,'ceramic',
      [0,0,Math.atan2(.892*Math.cos(t),-rim*Math.sin(t))])
    }
    for(const e of [-1,1])d.box(stone,at+rim*e,1.757,.104,.143,2.156,.169,'ceramic')
   }
   if(comp===2||comp===4){
    const w=Math.min(2.85,pitch-.717);
    for(let k=0;k<=6;k++)d.box(walnut,at+(k/6-.5)*w,1.918,.149,.036,2.341,.045);
    for(let k=0;k<=8;k++)d.box(walnut,at,k*.272+.931,.185,w,.032,.027);
    a.box(0x90654c,at,3.224,.227,w+.03,.309,.391);
    d.box(0xba8e66,at,3.372,.227,w+.114,.068,.445);
    vines(d,at,3.454,.423,r,1.612,w*.857);
    for(let k=0;k<5;k++)d.box(0x446337,at+(.451*k-.9),3.444,.242,.37,.114,.289,'leaves');
   }else if(comp===0&&!modern){
    // Roller grille in an inset service bay.
    const w=Math.min(2.72,pitch-.488);
    a.box(0x64645c,at,1.535,.121,w,2.759,.093,'metal');
    for(let k=0;k<22;k++)d.box(0x83867a,at,.28+k*.117,.189,w-.074,.036,.057,'metal');
    for(const edge of [-1,1])d.box(black,at+w*.5*edge,1.522,.161,.103,2.83,.24,'metal');
    d.box(0x364345,at,2.97,.169,w+.157,.281,.454,'metal');
    d.box(black,at,1.202,.229,.218,.061,.085,'metal')
   }else{
    const total=comp===1?3:2;
    const colorLetter=l.colors%2?black:base;
    for(let m=0;m<total;m++){
     const u=at+(m-(total-1)/2)*.865;
     art(d,M,u,1.894,.083,.735,1.122,(l.seed+3*j+m+face.charCodeAt(0))%8);
     // Paired prints hung indoors face people returning from the stair.
     if(j%2===1)art(d,M,u,2.468,-.223,.613,.92,(l.seed+7*j+m)%8,P)
    }
    if(modern||comp===1){
     a.box(colorLetter,at,2.895,.278,2.669,.108,.591);
     d.box(0xffe4b2,at,2.832,.415,2.307,.032,.077,'opal')
    }
   }
  }
  // Electrical conduit with capped risers and bolted switch box.
  const t=dir*(s-.486);
  for(const q of [-1,1])d.bar(steel,[t+q*.057,.192,.217],[t+q*.057,4.098,.217],.028);
  d.box(steel,t,1.53,.273,.382,.514,.216,'metal');
  d.box(0x778280,t,1.53,.381,.329,.453,.043,'metal');
  d.box(black,t,1.603,.407,.148,.119,.016);
  d.box(0xccbb87,t,1.609,.421,.117,.071,.011,'opal');
  // Interior chair rail, high shelves, period advertisements and service
  // notices make the return legible through the shop windows as well.
  const count=Math.min(6,Math.floor(width/2.17));
  a.box(walnut,0,.608,-.222,width-.48,.894,.055);
  a.box(sandTone,0,1.098,-.244,width-.48,.096,.088);
  for(let k=0;k<count;k++){
   const x=(k+.5-count*.5)*2.09;
   if(k%2===0)art(d,M,x,2.603,-.248,.788,1.193,(l.seed+k+3)%8,P);
   else{
    for(let m=0;m<3;m++){
     const y=1.845+m*.479;
     d.box(walnut,x,y,-.299,1.728,.046,.24);
     for(let n=0;n<9;n++){
      const h=.201+r()*.146;
      d.box([clay,stone,0x365960,0x5a473b,0xc7a56d][Math.floor(r()*5)],x-.69+.17*n,y+.024+h/2,-.297,.142,h,.181)
     }
    }
   }
  }
 }
 const sandTone=0xc8b597;
 function street(ctx,l,face){
  const {matrix:M,width}=lotFace(l.rect,face),F=CompactFronts;
  const a=F.frame(ctx.mass,M),d=F.frame(ctx.fine,M),r=random(l.seed+5529);
  const [base,trim]=l.swatch,s=width/2,first=face===l.front;
  // Mark window bays with different uses. The sill and mullions are real,
  // leaving clear views into the upper part of each occupied space.
  if(!first&&l.type!=='home'){
   for(const e of [-1,1]){
    const u=(1.176+s)*.5*e,w=Math.min(3.68,(s-1.36)*.71);
    if(l.type==='office'||l.type==='home'||l.type==='lodge'){
     for(let k=-1;k<=1;k++){
      const x=u+w*.31*k;
      d.box(0xc4b595,x,3.49,-.203,w*.288,.547-.117*k,.06,'fabric');
      for(let j=0;j<9;j++)d.box(0x7f6b57,x,3.302+j*.053-.059*k,-.161,w*.29,.012,.04,'wood',[-.16,0,0])
     }
    }else{
     const edge=1.941+r()*.337;
     for(const q of [-1,1])d.bar(black,[u+q*.36,4.31,-.216],[u+q*.36,edge+.488,-.216],.008);
     // Choose shop prints independently of the promenade campaign.
     const i=l.type==='lighting'?(e<0?4:6):l.type==='camera'?(e<0?7:0):
      l.type==='radio'?6:(l.seed+face.charCodeAt(0)+e+1)%8;
     art(d,M,u,edge,-.22,.752,1.018,i)
    }
   }
  }
  if(!first||l.type==='office')return;
  // Wire rails below third-floor sills. Cut sheets of greenery hang from
  // real planters, with two separate fixing clips.
  for(const e of [-1,1]){
   const x=(s-1.406)*e;
   if((l.seed+e)%3===0)continue;
   const y=4.701;
   a.box(0x4a5652,x,y,.324,1.871,.352,.488,'metal');
   d.box(0xc37e54,x,y+.186,.339,1.781,.083,.455,'ceramic');
   d.box(0x36472d,x,y+.237,.361,1.67,.092,.321,'leaves');
   for(let i=-1;i<=1;i++)d.box(black,x+.797*i,y-.159,.254,.06,.096,.882,'metal');
   vines(d,x,y+.286,.582,r,.723,1.81)
  }
 }
 function dress(ctx,l){
  for(const face of ['N','W','S','E']){
   if(l.addresses.includes(face))street(ctx,l,face);else side(ctx,l,face)
  }
 }
 return {dress,art,print,vines};
})();
