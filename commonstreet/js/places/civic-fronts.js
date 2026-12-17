/* The coastal review's public facades. sideFrame puts its origin four
 * metres in from the curb. +Z faces the street; the setback is negative.
 * The original special() call builds every wall, opening and service.
 * Reference cues: DeKalb's fluted library piers (roadarch.com/deco/il4.html)
 * and the shaded seats of Sunshine Coast University Private Hospital
 * (pscdesign.com.au/portfolio-item/sunshine-coast-university-private-hospital/).
 * One original print sheet serves all four parcels. */
globalThis.CivicFronts=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,pi=Math.PI,E=pi/2,tau=2*pi;
 const white=0xffffff,stone=0xe7d7bb,pale=0xfff4d9,ash=0xb4a795,dark=0x27373c,slate=0x234754,
  teal=0x22615f,brass=0xca9b56,bronze=0x875b33,black=0x172323,oak=0x97502d,water=0x357077;
 const blank=[980,978,20,20],cut=[4,4,494,244],grain=[514,6,500,107],tile=[518,126,493,122],
  record=[6,264,508,142],foyer=[6,418,508,142],hall=[6,574,508,142],timepiece=[546,267,449,449],
  north=[8,735,312,271],south=[330,735,311,271],chalk=[661,749,266,237];
 const {batch,random,cube,plane,grid,rod}=ShopGeometry.create({blank,stone:cut});
 const sites=new Map();
 const parcels={'2,2':'police','4,2':'jewelry','4,3':'bank','5,1':'hospital'};
 let atlas,common,ball,gem,leaf;
 function paper(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d'),r=random(45013);
  const fill=(ink,x,y,w,h)=>{g.fillStyle=ink;g.fillRect(x,y,w,h)};
  function line(ink,w,x,y,X,Y){
   g.strokeStyle=ink;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  function text(ink,size,x,y,w,title,face='Georgia, serif'){
   g.font='bold '+size+'px '+face;g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
   g.fillText(title,x,y,w);
  }
  fill('#fff',0,0,1024,1024);
  fill('#f6f4eb',0,0,503,254);
  for(let i=0;i<8300;i++){
   const x=r()*492,y=r()*247;
   fill(i%2?'#75614213':'#53442b14',x,y,.7+r()*9,r()*.55+.38);
  }
  for(let k=0;k<16;k++){
   let y=175+74*Math.sin(k*.91),x=r()*280;
   for(let i=0;i<30;i++){
    const Y=y+r()*4-3;
    line('#b69f871a',.73,x,y,x+5,Y);x+=5;y=Y;
   }
  }
  for(let i=0;i<2400;i++)fill(i%2?'#692d151f':'#8c5d3320',511+r()*447,6+r()*108,4+r()*61,.74);
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
   const x=519+i*61.4,y=127+j*60;
   fill(i%3?'#176368':'#22535a',x,y,60,59);
   for(let k=-3;k<=3;k++){
    const h=25-6*Math.abs(k);
    fill(k%2?'#e7c483':'#b27f4d',x+29+k*6,y+30-h,3,h*2);
   }
  }
  for(const [uv,top,bottom,bg,fg] of [
   [record,'PUBLIC RECORDS','OLD TOWN    •    VISITOR DESK','#173541','#eacb91'],
   [foyer,'MAIN ENTRANCE','ST. MARY HOSPITAL','#154b4c','#f4f6eb'],
   [hall,'BANKING HALL','BANK OF THE COAST','#1e3034','#e3b46b']
  ]){
   const [x,y,w,h]=uv,mid=x+w/2;
   fill(bg,x-2,y-2,w+4,h+4);
   for(let i of [0,1])fill(fg,x+11,y+8+i*(h-18),w-22,2);
   text(fg,58,mid,y+54,w-38,top);text(fg,24,mid,y+105,w-44,bottom,'Helvetica, sans-serif');
  }
  for(const [i,uv] of [north,south].entries()){
   const [x,y,w,h]=uv;
   fill('#e6e8de',x-2,y-2,w+4,h+4);fill('#17545c',x,y,w,74);
   text('#fff8df',44,x+w/2,y+38,268,'St. Mary','Helvetica, sans-serif');
   for(let j=0;j<3;j++){
    const py=y+108+j*62,d=i?-1:1,u=x+44;
    const tint=j===0?'#245562':'#20554d';
    line(tint,5,u-21,py,u+21,py);line(tint,5,u+20*d,py,u+3*d,py-16);
    line(tint,5,u+20*d,py,u+3*d,py+16);
    text(tint,27,x+184,py,192,['Reception','Check in','Visitor services'][j],'Helvetica, sans-serif');
    if(j<2)fill('#a3b8b4',x+14,py+32,w-28,1.5);
   }
  }
  fill('#154356',654,742,280,250);
  text('#fff4db',40,793,788,228,'OLD TOWN');
  text('#d8b574',19,793,834,230,'PUBLIC DIRECTORY');
  for(const [j,t] of ['Public records','Visitor desk','Lift   •   Stairs'].entries()){
   text('#f5f0d9',21,794,875+j*41,217,t,'Helvetica, sans-serif');
  }
  fill('#f2e3c1',540,259,466,463);g.save();g.translate(770.5,491.5);
  for(let i=0;i<60;i++){
   fill('#243533',i%5?-1:-4,-214,i%5?2:8,i%5?13:25);
   g.rotate(tau/60);
  }
  g.restore();
  for(let i=1;i<=12;i++)text('#253434',41,770.5+161*Math.sin(i*pi/6),
   491.5-161*Math.cos(i*pi/6),56,String(i));
  text('#896847',17,770.5,554,170,'COAST TIME');
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=4;return map;
 }
 function init(){
  atlas=paper();
  const mat=(name,roughness,metalness,more)=>new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true,...more});
  common={wood:mat('Dressed limestone and joinery',.79,.017,{map:atlas,side:T.DoubleSide}),
   metal:mat('Brass, cast bronze and steel',.31,.64,{side:T.DoubleSide}),
   glass:mat('Polished shop case',.115,.25,{transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false}),
   leaves:mat('Courtyard planting',.73,0,{side:T.DoubleSide})};
  ball=new T.SphereGeometry(1,10,6);
  gem=new T.LatheGeometry([[0,-.67],[.78,-.03],[.78,.07],[.448,.337],[0,.337]].map(q=>new T.Vector2(...q)),8);
  gem=gem.toNonIndexed();gem.computeVertexNormals();
  gem.setIndex(Array.from({length:gem.attributes.position.count},(_,i)=>i));
  leaf=grid(4,2,(u,v)=>[u,.393*Math.sin(u*pi)-.26*Math.abs(v-.5),(.5-v)*Math.sin(u*pi)**.56]);
 }
 // Place a small number of batches in the existing lot's coordinate frame.
 // Every fixed footprint goes back through that same frame into world space.
 function create(B,sp){
  const M=sideFrame(B,sp.side),root=new T.Group();
  root.name='Civic frontage · '+sp.kind;root.position.setFromMatrixPosition(M);
  root.rotation.y=SIDEANG[sp.side];scene.add(root);
  const lights=new T.MeshStandardMaterial({name:'Opal glass',vertexColors:true,emissive:0xffd6a2,
   roughness:.34,emissiveIntensity:.036});
  const m={...common,light:lights},a=batch(root,m,'Street profile',1),b=batch(root,m,'Hand scale',3);
  function solid(x,y,z,w,h,d){
   const r=lrect(M,x-w/2,x+w/2,-z-d/2,-z+d/2);
   B.bld.push({...r,y0:y,h:y+h});
  }
  function face(u=0,z=0,angle=0){
   const sn=Math.sin(angle),cs=Math.cos(angle);
   function pt(x,y,v){return [u+cs*x+sn*v,y,z-sn*x+cs*v];}
   function side(sheet){
    const add=(g,mat,col,x,y,v,w=1,h=1,d=1,uv=blank,tilt=[0,0,0])=>
     sheet.add(g,mat,col,...pt(x,y,v),w,h,d,uv,[tilt[0],angle+tilt[1],tilt[2]]);
    return {
     add,stone:(c,x,y,v,w,h,d,r)=>add(cube,'wood',c,x,y,v,w,h,d,cut,r),
     wood:(c,x,y,v,w,h,d,uv=grain,r)=>add(cube,'wood',c,x,y,v,w,h,d,uv,r),
     metal:(c,x,y,v,w,h,d,r)=>add(cube,'metal',c,x,y,v,w,h,d,blank,r),
     bar:(c,from,to,r)=>sheet.line(c,pt(...from),pt(...to),r),
     sign:(uv,x,y,v,w,h)=>add(plane,'wood',0xffffff,x,y,v,w,h,1,uv),
     turn:(c,x,y,v,profile,n=12)=>sheet.turn('metal',c,...pt(x,y,v),profile,n)
    };
   }
   // All the public faces are cardinal. Rotate the contact too.
   const fixed=(x,y,v,w,h,d)=>{
    const [X,,Z]=pt(x,y,v),turned=Math.abs(sn)>.5;
    solid(X,y,Z,turned?d:w,h,turned?w:d);
   };
   return {a:side(a),b:side(b),fixed};
  }
  const entry={root,face,lights,motion:null};
  entry.finish=()=>{
   a.finish();entry.detail=b.finish();
   root.updateMatrixWorld(true);
   entry.bounds=new T.Box3().setFromObject(root);
   entry.detail.visible=false;
   sites.set(B,entry);
  };
  return entry;
 }
 // A low stone trough keeps its foliage well inside the coping.
 function planter(f,x,y,z,w,seed){
  const {a,b,fixed}=f,d=.837;
  a.stone(ash,x,y+.068,z,w,.136,d);
  a.stone(stone,x,y+.324,z,w-.122,.417,d-.073);
  a.stone(pale,x,y+.552,z,w,.098,d);
  b.wood(0x4a372a,x,y+.603,z,w-.129,.018,d-.135,blank);
  b.sign(tile,x,y+.331,z+.385,w-.251,.245);
  fixed(x,y,z,w,.956,d);
  const rnd=random(seed);
  for(let i=0;i<Math.floor(w*8);i++){
   const u=x+(rnd()-.5)*(w-.6),v=z+(rnd()-.5)*.277;
   for(let k=0;k<5;k++){
    b.add(leaf,'leaves',[0x405c31,0x70874f,0x2e5138][(i+k)%3],u,y+.618,v,.234+rnd()*.202,.182,.126,
     blank,[0,k*2.4+i,.13+.209*k]);
   }
   if(i%3===0){
    const h=.9+rnd()*.212;
    b.metal(0x485237,u,y+.6+(h-.6)*.5,v,.011,h-.6,.011);
    b.add(ball,'leaves',i%2?0xd47636:0xeda354,u,y+h,v,.046,.065,.05);
   }
  }
 }
 function seat(f,x,z){
  const {a,b,fixed}=f;
  for(const t of [-1,1]){
   a.stone(ash,x+.965*t,.357,z,.24,.414,.53);
   a.stone(stone,x+.965*t,.542,z,.277,.071,.555);
   const u=x+.965*t;
   b.bar(dark,[u,.481,z-.171],[u,1.027,z-.32],.024);
   b.bar(bronze,[u,.596,z+.174],[u,.806,z+.174],.023);
   b.bar(bronze,[u,.806,z+.174],[u,.806,z-.247],.023);
  }
  for(let k=-2;k<=2;k++)a.wood(oak,x,.604,z+k*.106,2.495,.055,.098);
  for(let j=0;j<3;j++){
   a.wood(j%2?0x9b5f3a:oak,x,.778+j*.107,z-.217-j*.023,2.484,.092,.045,grain,[-.231,0,0]);
   for(const t of [-1,1])b.metal(brass,x+t*.96,.778+j*.107,z-.189-j*.023,.021,.019,.016);
  }
  fixed(x,.15,z,2.495,.49,.55);fixed(x,.64,z-.247,2.484,.4,.158);
 }
 function lantern(f,x,y,z,h,paint){
  const {a,b,fixed}=f;
  a.turn(paint,x,y,z,[[.271,0],[.276,.101],[.22,.16],[.194,.55],[.134,.692],[.072,.787],
   [.064,h-.43],[.115,h-.38],[.19,h-.236],[.21,h-.201]],12);
  for(const k of [.186,.556,h-.41,h-.178]){
   const r=k<.4?.224:k<.8?.202:k<h-.23?.116:.207;
   b.turn(brass,x,y+k,z,[[r,-.033],[r+.018,-.013],[r+.018,.016],[r,.035]],12);
  }
  a.add(ball,'light',0xfde8bc,x,y+h+.026,z,.273,.331,.273);
  b.turn(paint,x,y+h+.289,z,[[.186,0],[.179,.023],[.051,.083],[.022,.169],[0,.177]],10);
  fixed(x,y,z,.546,.696,.546);fixed(x,y+.696,z,.181,h-.29,.181);
 }
 function sconce(f,x,y,z){
  const {b}=f;
  b.metal(dark,x,y,z+.066,.261,.845,.119);
  b.add(rod,'light',0xffe1b0,x,y,z+.183,.127,.676,.127);
  for(const t of [-1,1]){
   b.metal(brass,x,y+.34*t,z+.164,.273,.055,.313);
   b.metal(bronze,x+t*.095,y,z+.292,.017,.677,.021);
  }
 }
 // Stone relief built from tapered fins, sun discs and overlapping wave
 // courses. A shallow panel sits against an unglazed span, never a sash.
 function relief(f,x,y,z,scale,coastal){
  const {b}=f,s=scale;
  const ray=(c,u,v,d,w,h,l,r=0)=>b.metal(c,x+u*s,y+v*s,z+d*s,w*s,h*s,l*s,[0,0,r]);
  for(let j=-6;j<=6;j++){
   const t=j*.216,len=.683-.019*Math.abs(j);
   ray(j%2?bronze:brass,Math.sin(t)*len,Math.cos(t)*len,.056,.067,len*.764,.068,-t);
  }
  b.add(rod,'metal',coastal?0xdba451:brass,x,y,z+.111*s,.436*s,.128*s,.436*s,blank,[E,0,0]);
  for(let i=0;i<3;i++){
   const wave=grid(28,2,(u,v)=>[(u-.5)*2.68,.076*Math.sin(u*4*pi+i)+.157*v-.207*i-.075,.027*Math.sin(pi*v)]);
   b.add(wave,'wood',[water,teal,slate][i],x,y,z+(.194+.014*i)*s,s,s,s);
  }
 }
 function coursing(f,len,high,pitch,tint){
  const {a,b,fixed}=f,half=len*.5,count=Math.round(len/pitch),span=len/count;
  // Public side walls are continuous below the first ceiling. Split the
  // plinth into returns and raised panels rather than painting false doors.
  a.stone(ash,0,.391,0,len,.478,.206);
  a.stone(pale,0,.643,.067,len+.038,.099,.173);
  a.stone(stone,0,high-.145,.047,len,.262,.25);
  b.metal(bronze,0,high-.312,.133,len,.049,.038);
  for(let i=0;i<=count;i++){
   const x=-half+i*span;
   a.stone(stone,x,high*.5+.057,.089,.387,high-.119,.228);
   b.wood(tint,x,high-.558,.211,.232,.432,.017,blank);
   for(let k=-1;k<=1;k++)b.metal(brass,x+.058*k,high-.56,.235,.017,.216+(k?0:.142),.014);
   if(i===count)continue;
   const u=x+span/2,width=span-.478;
   a.stone(tint,u,1.234,.063,width,1.04,.106);
   b.wood(stone,u,1.234,.123,width-.147,.905,.029,cut);
   b.wood(pale,u,1.234,.147,width-.217,.812,.025,cut);
   for(let k=0;k<3;k++)b.stone(ash,u,2.089+.381*k,.034,width,.019,.021);
   if(i%2===0&&high>3.15)sconce(f,u,high-.933,.025);
   else b.sign(tile,u,1.236,.167,width*.82,.315);
  }
  fixed(0,.15,.092,len+.337,high-.15,.244);
 }
 function directory(f,x,z,print){
  const {a,b,fixed}=f;
  a.stone(ash,x,.257,z,1.394,.209,.537);
  a.metal(slate,x,1.171,z,1.221,1.711,.201);
  for(const t of [-1,1])b.metal(brass,x+.572*t,1.185,z+.121,.027,1.588,.046);
  a.metal(dark,x,2.057,z,1.347,.093,.336);
  b.sign(print,x,1.392,z+.108,1.097,.948);
  b.metal(black,x,.799,z+.137,1.088,.122,.113,[-.19,0,0]);
  for(let j=0;j<4;j++)b.metal(brass,x-.357+j*.238,.8,z+.197,.143,.013,.017);
  fixed(x,.15,z,1.396,.251,.539);fixed(x,.401,z+.039,1.265,1.716,.319);
 }
 function archive(site){
  const front=site.face(),{a,b,fixed}=front;
  // Respect the 13.2 m public canopy, two planted columns, the shield at
  // 7.42 m, and the flag near u=14. Flag and crest stay fully readable.
  for(const s of [-1,1]){
   const x=s*6.2;
   a.stone(ash,x,.407,-1.06,.562,.514,.567);
   a.stone(pale,x,.682,-1.06,.596,.074,.589);
   fixed(x,.15,-1.06,.592,.568,.596);
   b.metal(bronze,x,1.934,-.853,.283,2.315,.054);
   for(let k=-1;k<=1;k++)b.metal(brass,x+.069*k,1.903,-.816,.018,2.035,.019);
   sconce(front,x,2.502,-.801);
   // Outdoor reading area off the approach, below a narrow rain hood.
   const u=s*11.1;
   seat(front,u,-2.664);planter(front,s*15.93,.15,-2.835,3.256,s+32);
   lantern(front,s*17.96,.15,-1.026,2.99,slate);
   a.metal(slate,u,3.108,-2.754,5.97,.152,2.52);
   a.stone(pale,u,3.01,-1.5,6.098,.092,.148);
   fixed(u,2.955,-2.754,6.104,.231,2.534);
   for(const k of [-1,1]){
    const at=u+k*2.46;
    a.metal(dark,at,1.614,-3.643,.102,2.928,.124);
    b.bar(brass,[at,2.221,-3.641],[at,3.057,-1.839],.036);
    fixed(at,.15,-3.643,.132,2.961,.145);
   }
   // Solid flank, 4.0 to 32.0 metres back, before the occupied rear lot.
   const face=site.face(s*19,-18,s*E);
   coursing(face,27.02,3.51,4.5,slate);
   const p=face.a,d=face.b;
   for(const k of [-1,1]){
    p.stone(stone,0,9.36+k*4.79,.093,27.41,.328,.372);
    for(const n of [0,1,2]){
     const v=(5.95+3.62*n)*k;
     p.stone(stone,v,9.476,.112,.62,9.988,.315);
     p.stone(pale,v,14.004,.225,.83,.445,.287);
     for(let h=-1;h<=1;h++)d.stone(ash,v+h*.146,9.31,.271,.077,8.481,.078);
     for(let h=0;h<4;h++){
      p.metal(slate,v,5.514+h*2.39,.332,.394,.397,.044,[0,0,pi/4]);
      d.metal(brass,v,5.514+h*2.39,.358,.239,.241,.022,[0,0,pi/4]);
     }
    }
    for(const r of [7.73,11.42]){
     p.stone(ash,r*k,9.217,.069,2.69,7.351,.147);
     p.stone(stone,r*k,9.217,.139,2.317,6.913,.081);
     for(let j=0;j<8;j++)d.stone(ash,r*k,6.11+.9*j,.184,2.33,.042,.031);
    }
   }
   // The seaward face is an original civic sunrise, cast in relief.
   p.stone(ash,0,9.251,.107,10.759,7.518,.265);
   p.stone(slate,0,9.251,.246,10.412,7.091,.062);
   relief(face,0,8.51,.29,3.52,true);
   d.sign(record,0,13.284,.284,5.51,1.113);
  }
  directory(front,-4.887,-2.605,chalk);
  a.metal(brass,0,3.421,-.49,13.332,.089,.126);
  for(let i=-14;i<=14;i++)b.metal(bronze,i*.434,3.264,-.882,.048,.171,.574);
  // All decoration above the opening remains outside the door head.
  b.metal(slate,0,2.883,-3.911,2.509,.809,.156);
  b.sign(record,0,2.88,-3.826,2.372,.69);
  for(const s of [-1,1]){
   const u=s*9.16;
   for(let j=-1;j<=1;j++)b.stone(ash,u+.087*j,9.513,-3.875,.048,9.82,.108);
   for(let i=0;i<4;i++)a.metal(brass,u,5.361+2.685*i,-3.773,.37,.37,.027,[0,0,pi/4]);
   a.stone(pale,s*18.72,9.369,-3.871,.471,10.231,.312);
  }
  a.stone(ash,0,14.691,-3.916,38.23,.231,.412);
  a.stone(pale,0,15.004,-3.882,38.45,.18,.579);
 }
 // Fit the hospital finials to the actual slab elevations. The ward tower
 // has a smaller footprint and its own glazed frame, so stop at its base.
 function wards(site,B){
  const ward=B.structures?.find(r=>Math.abs(r.x1-r.x0-35)<.01&&Math.abs(r.z1-r.z0-42)<.01);
  if(!ward)return;
  const a=site.face().a,side=[site.face(-21,-22.5,-E).a,site.face(21,-22.5,E).a];
  for(const floor of ward.levels){
   if(floor.ground||floor.rect!==ward.levels[0].rect)continue;
   // The landmark's existing 18 m nameboard spans y=7.4..9.6.
   // Return the course on each side, clear of its painted face.
   for(const z of [-4.912,-40.094]){
    const spans=z>-5&&floor.h>7.29&&floor.h<9.79?
     [[-15.747,12.844],[15.747,12.844]]:[[0,42.349]];
    for(const [u,width] of spans){
     a.stone(pale,u,floor.h-.021,z,width,.206,.342);
     a.metal(teal,u,floor.h-.148,z,width,.071,.352);
    }
   }
   for(const f of side){
    f.stone(pale,0,floor.h-.021,.068,35.147,.206,.33);
    f.metal(teal,0,floor.h-.139,.078,35.064,.064,.345);
   }
  }
  for(const t of [-1,1]){
   // Twin painted enamel H signs on stand-off brackets at each corner.
   const x=t*20.63;
   for(const y of [5.677,9.235])a.metal(dark,x,y,-4.481,.146,.129,1.088);
   a.metal(slate,x,7.456,-4.181,.585,4.111,1.43);
   for(const s of [-1,1]){
    a.metal(teal,x+s*.302,7.462,-4.181,.062,3.91,1.321);
    for(const k of [-1,1])a.wood(pale,x+s*.341,7.492,-4.181+k*.312,.041,1.597,.127,blank);
    a.wood(pale,x+s*.345,7.492,-4.181,.036,.157,.637,blank);
   }
   for(let j=0;j<3;j++)a.metal(brass,x,6.407+j*.878,-3.451,.363,.046,.026);
  }
 }
 function hospital(site,B){
  wards(site,B);
  const front=site.face(),{a,b,fixed}=front;
  // Existing emergency canopy spans -8..8; the original approach and
  // glass entry keep the full central route. Both pavilions stand behind
  // the curbside walk and align with the visitor spaces in the lobby.
  for(const s of [-1,1]){
   const u=s*14.55;
   seat(front,u-1.57,-3.142);seat(front,u+1.57,-3.142);
   planter(front,18.99*s,.15,-2.799,2.394,18+s);
   planter(front,10.555*s,.15,-3.49,1.591,28+s);
   directory(front,9.724*s,-1.301,s>0?south:north);
   // Sun screen of narrow cedar blades on powder-coated steel frames.
   for(const j of [-1,1]){
    const p=u+3.242*j;
    for(const v of [-4.365,-1.311]){
     a.metal(slate,p,1.64,v,.128,2.983,.136);
     a.stone(ash,p,.337,v,.25,.374,.283);
     fixed(p,.15,v,.259,2.974,.294);
    }
    a.metal(teal,p,3.138,-2.841,.19,.21,3.648);
    b.bar(brass,[p,2.407,-1.314],[p,3.031,-1.989],.03);
   }
   for(const v of [-4.446,-1.16])a.metal(slate,u,3.227,v,7.116,.168,.167);
   for(let j=0;j<24;j++){
    a.wood(j%3?0xa3653a:0xcb9261,u-3.406+j*.296,3.418,-2.822,.125,.286,3.785,grain,[0,0,.22]);
   }
   for(const j of [-1,1])b.add(cube,'light',0xfff1d9,u+1.559*j,3.13,-1.146,1.463,.049,.079);
   fixed(u,3.035,-2.815,7.113,.538,3.805);
   // Corner wraps are shallow around the admitting lobby. Leave the
   // sliding window bays free, with their original sills and contacts.
   a.stone(stone,20.657*s,2.011,-4.93,.574,3.742,.267);
   b.metal(teal,20.653*s,2.034,-4.785,.244,3.531,.053);
   a.metal(teal,16.331*s,4.095,-4.889,9.224,.473,.449);
   a.metal(0xf1ece3,16.331*s,4.358,-4.829,9.344,.128,.53);
   const face=site.face(21*s,-22.5,s*E);
   coursing(face,34.13,3.986,4.845,teal);
   // Both signs point to the existing entrance on the west side.
   const p=face.b;
   p.metal(slate,0,2.183,.168,2.984,1.531,.179);
   p.sign(foyer,0,2.517,.263,2.803,.726);
   const dir=-s;
   p.metal(pale,0,1.832,.274,1.825,.084,.06);
   for(const k of [-1,1])p.metal(pale,.708*dir,1.832+k*.149,.274,.521,.084,.06,[0,0,-dir*k*.665]);
  }
  // Recessed soffit fittings and front edge on the original canopy.
  for(let j=-8;j<=8;j++)b.metal(0x8c9b9c,j*.913,3.953,-2.197,.059,.117,5.297);
  for(const u of [-6.15,-2.72,2.72,6.15]){
   b.metal(dark,u,3.933,-2.145,.293,.108,1.608);
   b.add(cube,'light',0xfff6dc,u,3.867,-2.145,.231,.038,1.494);
  }
  a.metal(teal,0,4.03,.526,16.003,.134,.137);
  a.metal(dark,0,3.032,-4.863,3.287,.967,.193);
  b.sign(foyer,0,3.032,-4.751,3.151,.883);
  for(const k of [-1,1]){
   // Two parallel rows of flush brass studs lead through the portal.
   for(let j=0;j<20;j++)b.add(rod,'metal',brass,.667*k,.154,-.311-j*.215,.033,.008,.033);
  }
  coursing(site.face(0,-40,pi),41.11,3.98,5.21,teal);
 }
 function bank(site){
  const front=site.face(),{a,b,fixed}=front;
  // The existing seven steps finish at 1.795 m. Keep the centre stair
  // and the gaps between the columns clear for people approaching.
  for(let k=0;k<6;k++){
   const u=-13.5+k*5.4;
   a.turn(bronze,u,2.082,-4,[[1.019,-.041],[1.034,-.017],[1.029,.022],[1.017,.05]],24);
   for(const h of [2.524,12.692,12.89]){
    const r=h<3?.847:.794;
    b.turn(brass,u,h,-4,[[r,-.044],[r+.018,-.023],[r+.018,.033],[r,.046]],24);
   }
   const flutes=grid(96,2,(t,v)=>{
    const r=.847-v*.068+.024*Math.cos(tau*t*16);
    return [r*Math.sin(t*tau),2.574+10.056*v,r*Math.cos(t*tau)];
   });
   b.add(flutes,'wood',pale,u,0,-4,1,1,1,cut);
   a.stone(stone,u,13.084,-4,1.892,.235,1.9);
   b.sign(tile,u,13.361,-2.951,1.968,.401);
  }
  // New cornice follows both existing pitches. Keep the original fascia
  // below the relief and the Bank Hall doors completely unobstructed.
  for(const t of [-1,1]){
   a.stone(pale,t*9.275,17.423,-1.564,19.152,.19,.428,[0,0,-t*Math.atan2(4,18.5)]);
   a.metal(bronze,t*9.275,17.295,-1.392,19.132,.073,.07,[0,0,-t*Math.atan2(4,18.5)]);
   b.stone(ash,t*9.275,17.135,-1.526,18.703,.136,.279,[0,0,-t*Math.atan2(4,18.5)]);
   for(let k=0;k<14;k++)b.stone(stone,t*(4.09+k*.743),16.217,-1.535,.331,1.17-.082*k,.185);
   for(let k=0;k<10;k++)b.metal(brass,t*(4.14+k*.766),16.133,-1.424,.091,.908-.087*k,.072);
   for(let j=0;j<7;j++){
    const v=1.25-j*.56,h=.15+(j+1)*.235;
    for(const u of [4.93,16.98])b.metal(bronze,t*u,h+.005,v-.217,.027,.008,.425);
   }
   lantern(front,t*17.314,1.798,-3.146,2.739,dark);
   planter(front,t*16.399,1.798,-5.991,2.789,84+t);
   const side=site.face(t*19,-20.5,t*E);
   side.a.stone(stone,0,.997,.021,26.793,1.695,.041);
   coursing(side,26.398,4.98,4.347,slate);
   for(let k=-2;k<=2;k++){
    side.a.stone(stone,k*4.394,3.042,.053,3.533,1.648,.135);
    side.b.sign(tile,k*4.394,3.127,.141,3.275,.677);
   }
  }
  relief(front,0,16.83,-1.575,2.05,true);
  a.stone(pale,0,15.68,-1.553,36.398,.148,.4);
  a.metal(bronze,0,13.294,-1.544,37.119,.148,.158);
  for(let k=-19;k<=19;k++)b.stone(ash,k*.934,13.323,-1.83,.438,.259,.384);
  a.metal(dark,0,4.572,-6.913,2.508,.726,.199);
  b.sign(hall,0,4.571,-6.809,2.415,.68);
  for(const s of [-1,1]){
   const u=18.62*s;
   a.stone(stone,u,7.623,-6.857,.568,11.582,.251);
   for(let k=-1;k<=1;k++)b.metal(brass,u+k*.108,7.658,-6.711,.043,10.784,.063);
   sconce(front,u,3.414,-6.618);
  }
  // The tower's street entrance faces north, opposite the jewellery shop.
  const back=site.face(0,-40,pi);
  back.a.stone(ash,0,3.269,.537,6.763,.332,1.368);
  back.b.metal(brass,0,3.184,1.247,6.81,.093,.097);
  back.a.metal(slate,0,2.752,.105,2.361,.613,.172);
  back.b.sign(hall,0,2.752,.198,2.103,.578);
  back.fixed(0,3.074,.561,6.82,.446,1.376);
  for(const t of [-1,1]){
   back.b.bar(bronze,[2.936*t,3.674,.035],[2.936*t,3.349,1.028],.032);
   back.b.add(cube,'light',pale,t*1.655,3.089,.677,.987,.026,.244);
  }
 }
 function diamondClock(site,front){
  const {a,b}=front;
  for(let i=-3;i<=3;i++){
   const h=2.595-.57*Math.abs(i);
   a.metal(dark,.566*i,5.597+h*.5,-.344,.579,h,.732);
   a.metal(brass,.566*i,5.597+h,.02,.615,.051,.192);
  }
  for(const [r,z,c] of [[1.034,.094,black],[.984,.197,brass],[.925,.288,dark]])
   a.add(rod,'metal',c,0,6.849,z,r,.149,r,blank,[E,0,0]);
  a.add(new T.CircleGeometry(.857,40),'wood',white,0,6.849,.367,1,1,1,timepiece);
  for(let k=0;k<12;k++){
   const theta=k*pi/6;
   b.metal(brass,.89*Math.sin(theta),6.849+.89*Math.cos(theta),.368,.044,.061,.031,[0,0,-theta]);
  }
  const m=new T.MeshStandardMaterial({color:dark,roughness:.55});
  const hands=[.43,.635].map((h,i)=>{
   const g=new T.BoxGeometry(i?.036:.067,h+.101,.018).translate(0,h*.5-.05,0);
   const mesh=new T.Mesh(g,m);mesh.position.set(0,6.849,.389+i*.024);
   mesh.name=i?'Coast minute hand':'Coast hour hand';site.root.add(mesh);
   return mesh;
  });
  b.add(ball,'metal',brass,0,6.849,.438,.064,.064,.042);
  site.motion=hour=>{
   hands[0].rotation.z=-hour*pi/6;
   hands[1].rotation.z=-hour*tau;
  };
 }
 function jewelry(site){
  const face=site.face(),{a,b,fixed}=face;
  // The public display stands forward of the glazing. Its deepest point
  // leaves 3.53 m of pavement. There are other shops behind both returns.
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const x=s*(8.769-.247*j),h=6.331-.284*j;
    a.stone(j===1?slate:black,x,h*.5+.087,.072,.239,h-.129,.331);
    a.metal(brass,x,h+.029,.081,.256,.074,.373);
    b.metal(brass,x,2.249,.255,.033,3.899,.021);
   }
   fixed(s*8.516,.15,.099,.756,6.28,.353);
   a.stone(dark,s*4.981,.347,.11,6.411,.409,.326);
   a.metal(brass,s*4.981,.56,.223,6.468,.043,.236);
   a.metal(dark,s*1.078,2.164,.107,.597,4.024,.289);
   for(let j=-1;j<=1;j++)b.metal(brass,s*1.078+j*.115,1.697,.27,.044,2.941,.046);
   sconce(face,s*1.078,2.342,.288);
   fixed(s*1.078,.15,.14,.608,3.94,.324);
   const x=s*4.907;
   a.stone(black,x,.487,.216,4.912,.659,.451);
   b.wood(0x263f41,x,.875,.224,4.883,.126,.432,blank);
   b.add(cube,'glass',0xacf8fb,x,1.299,.423,4.853,.739,.013);
   for(const t of [-1,1]){
    a.metal(brass,x+2.428*t,1.215,.43,.029,.928,.029);
    b.add(cube,'glass',0xccdedb,x+t*2.421,1.305,.21,.012,.73,.424);
   }
   a.metal(bronze,x,1.709,.195,4.915,.067,.485);
   b.add(cube,'light',pale,x,1.667,.286,4.782,.024,.125);
   fixed(x,.15,.212,4.927,1.61,.47);
   // Velvet busts on shallow display risers with graduated stones.
   for(let k=-2;k<=2;k++){
    const u=x+k*.903,h=.951+(2-Math.abs(k))*.052;
    b.wood(bronze,u,(h+.937)/2,.211,.724,h-.937,.327,blank);
    const width=t=>.213-.118*t+.053*Math.sin(1.83*pi*t);
    const bust=grid(20,11,(l,v,i,j)=>{
     const t=Math.min(1,j/10),radius=j===11?0:width(t);
     return [radius*Math.cos(l*tau),t*.496,-radius*.52*Math.sin(l*tau)];
    });
    b.add(bust,'wood',(k+s)%2?0x2a3137:stone,u,h,.227);
    const drop=.372+.045*k;
    const chain=grid(27,1,(u,v)=>{
     const t=.78-drop*Math.sin(pi*u)+.024*v,theta=pi*(u-.5);
     return [Math.sin(theta)*(width(t)+.004),.496*t,Math.cos(theta)*(.52*width(t)+.005)];
    });
    b.add(chain,'metal',brass,u,h,.227);
    const at=.78-drop,z=.227+.52*width(at);
    b.add(gem,'metal',[0x5ebab3,brass,0xa74c42,0x6793bc,0xe2ac55][k+2],
     u,h+at*.496-.009,z+.023,.051,.071,.046);
   }
   for(let j=0;j<9;j++){
    const u=s*(1.662+j*.781);
    a.metal(dark,u,3.896,.117,.773,.487,.192);
    b.metal(brass,u,3.901,.217,.24,.24,.041,[0,0,pi/4]);
    b.metal(black,u,3.901,.244,.142,.142,.021,[0,0,pi/4]);
   }
  }
  // Keep the original 14 by 1.4 sign visible below the clock.
  a.stone(dark,0,4.122,.101,16.109,.14,.371);
  a.metal(brass,0,5.666,.072,16.295,.101,.352);
  a.stone(black,0,5.51,-.122,16.16,.259,.281);
  for(const s of [-1,1])a.stone(black,7.565*s,4.908,.008,1.018,1.477,.119);
  a.metal(black,0,3.237,.685,4.233,.242,1.588);
  a.metal(brass,0,3.191,1.475,4.253,.084,.096);
  fixed(0,3.067,.727,4.263,.314,1.661);
  for(let i=-7;i<=7;i++)b.add(rod,'light',pale,i*.262,3.1,1.232,.047,.043,.047);
  for(const t of [-1,1])b.bar(brass,[1.925*t,3.95,.139],[1.925*t,3.312,1.242],.024);
  diamondClock(site,face);
 }
 function build(B,sp){
  const key=B.i+','+B.j;
  if(!sp||parcels[key]!==sp.kind)return false;
  if(sites.has(B))return true;
  if(!common)init();
  const site=create(B,sp);
  if(sp.kind==='hospital')hospital(site,B);
  if(sp.kind==='bank')bank(site);
  if(sp.kind==='police')archive(site);
  if(sp.kind==='jewelry')jewelry(site);
  site.finish();
  tick(0,{pos:globalThis.DistrictTest?.start||site.root.position});
  return true;
 }
 function tick(dt,p){
  const pos=p?.car?.pos||p?.pos;
  if(!pos)return;
  for(const s of sites.values()){
   const distance=s.bounds.distanceToPoint(pos);
   s.root.visible=distance<129;
   if(!s.root.visible)continue;
   const reach=[24,36,46][QUALITY.level];
   s.detail.visible=distance<reach+(s.detail.visible?4:0);
   const {x,z}=s.root.position;
   s.lights.emissiveIntensity=cityPowerAt(x,z)?.105+weather.lamps*1.48:0;
   s.motion?.(weather.hour);
  }
 }
 return {build,tick};
})();
