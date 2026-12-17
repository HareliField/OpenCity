/* Juniper Tailor, Verve Street west-facing frontage (4,5). Dimensions are
 * metres, +Z towards the street, zero at the entrance. The reference rear
 * door is omitted because this room has no stockroom. Hardware and clothes
 * are shop fittings, with one loose bentwood chair and a live sewing bench. */
globalThis.JuniperTailor=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,sides=[-1,1],F=.174,title='Juniper Tailor';
 const ink=0x1e2a39,navy=0x2c394a,edge=0x48505b,brass=0xd5a661,bronze=0x855934,oak=0xaf7348,
  walnut=0x74442a,linen=0xe8d0a6,cream=0xf4e9d5,white=0xffffff,black=0x201c1a,silver=0xc7bdb1;
 const doors=[{x:0,v:.027,base:.175,w:1.289,h:2.60,name:'Glazed entry'}];
 const panes=[[-2.858,4.14,.667,3.153],[2.858,4.14,.667,3.153],[0,1.344,2.866,3.153]];
 const lamps=[[-2.9,2.56,-1.28],[2.84,2.56,-1.28],[-3.03,2.53,-3.72],[1.035,2.43,-3.3],[.05,2.6,-5.24]];
 const blank=[992,995,22,20],stone=[774,135,239,238],limestone=[519,133,244,246],grain=[9,139,489,229],wear=[5,390,1009,87],
  sign=[7,5,1010,115],cloth=[6,492,242,491],check=[263,492,242,491],twill=[517,492,240,490],
  stripe=[774,493,239,243],tape=[776,755,233,33],draft=[776,808,215,166];
 const {batch,grid,random,cube,plane}=ShopGeometry.create({blank,stone});
 const clamp=t=>Math.max(0,Math.min(t,1)),lerp=(a,b,t)=>a+(b-a)*t;
 function atlas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext?.('2d');if(!g)return null;
  const rnd=random(14857);
  function rect(color,...a){g.fillStyle=color;g.fillRect(...a);}
  function text(color,str,x,y,font,w){
   g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,w);
  }
  function line(color,w,...points){
   g.beginPath();g.strokeStyle=color;g.lineWidth=w;
   for(const p of points)g.lineTo(...p);
   g.stroke();
  }
  rect('#fff',0,0,1024,1024);g.clearRect(0,0,1024,124);
  text('#ffdfac',title,512,65,'bold 119px Georgia, serif',997);
  // Quarter-sawn oak, limewash and salt worn paint. The chipped edges sit
  // on the mouldings, leaving a quiet panel behind the sign.
  for(let i=0;i<910;i++){
   const y=131+241*rnd(),s=rnd()*2.6;
   line(i%4?'#46251011':'#a370531d',.3+rnd(),...Array.from({length:26},(_,j)=>
    [j*20.45,y+s*Math.sin(y*.09+j*.56)+rnd()*1.7]));
  }
  rect('#283547',0,384,1024,100);
  for(let i=0;i<12300;i++){
   rect(i%2?'#4625051a':'#7246191f',514+245*rnd(),130+243*rnd(),1+6*rnd()**4,1+3*rnd()**5);
   rect('#92696008',769+238*rnd(),131+242*rnd(),5*rnd(),2.25*rnd());
   rect(i%3?'#06101b22':'#aac8d91b',rnd()*1017,386+rnd()*93,rnd()**4*19+1,rnd()*1.2);
   if(i<660)rect('#debb8366',rnd()*1013,(i%2?390:474)+(rnd()**5*13)*(i%2?1:-1),rnd()**3*11+1,rnd()*2);
  }
  // Woven wool, windowpane check, herringbone and ticking.
  for(let i=0;i<500;i++){
   rect('#42372718',2,488+i,761,.68);
   if(i<248)for(const x of [4,260,516,771])rect('#42372715',x+i,488,.69,x===771?250:500);
  }
  for(let i=0;i<12;i++){
   if(i<6){
    rect('#2814064b',266+i*42,486,5,503);rect('#68251451',275+i*42,486,1,503);
    rect('#4c341d41',773+i*42,490,2,251);
    rect('#4c341d41',794+i*42,490,2,251);
   }
   rect('#21160a42',258,494+i*42,251,5);rect('#6b140f66',258,503+i*42,251,1);
  }
  for(let y=489;y<978;y+=4)for(let x=516;x<741;x+=22)
   line('#30261a30',1.7,[x,y],[x+11,y+9],[x+22,y]);
  rect('#ffc562',769,750,249,44);
  for(let i=0;i<40;i++){
   rect('#462e16',776+5.8*i,753,1.25,i%5?8:17);
   if(i%5===0)text('#34221a',String(34+i/5),785+5.8*i,778,'bold 13px Georgia',19);
  }
  // One continuous line of measurements along the coiled workbench tape.
  // Leave a gutter below the cloth swatches and before the blank square.
  rect('#f7c262',0,992,968,32);
  for(let i=0;i<40;i++){
   const x=5+24*i;
   for(let k=0;k<4;k++)rect('#482b13',x+6*k,994,1.3,k===0?12:k===2?8:5);
   text('#422410',String(i+1),x+8,1013,'bold 12px Georgia',18);
  }
  rect('#f2dcb8',770,800,240,183);
  for(const x of [794,902]){
   line('#6b4c33',1.8,[x,959],[x+6,876],[x,833],[x+27,819],[x+44,834],[x+65,835],[x+73,951],[x,959]);
   line('#9a6546',1,[x+29,821],[x+42,895],[x+50,834]);
   for(let i=0;i<16;i++)rect('#5b4533',x+62,840+i*7,1,3);
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=8;return map;
 }
 function finishes(room){
  const map=atlas(),both={side:T.DoubleSide};
  function surface(name,roughness,metalness,options={},shade=true){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...options});m.name=name;
   return room&&shade?roomLightMaterial(m,room):m;
  }
  const m={
   wood:surface('Waxed oak and weathered paint',.49,0,{map,bumpMap:map,bumpScale:.0004}),
   metal:surface('Antique brass and fittings',.245,.405,both),
   fabric:surface('Cut wool, linen and cotton',.87,0,{map,bumpMap:map,bumpScale:.00069,...both}),
   enamel:surface('Black enamel',.235,.245,both),
   bulb:surface('Opal shades',.36,0,{...both,emissive:0xffbf77},false),
   lettering:surface('Gold leaf',.30,.25,{map,alphaTest:.33,emissive:0xffcd84},false),
   mirror:room?shopGlazing(true):surface('Silvered fitting mirror',.08,.77),
   glass:room?shopGlazing(false,null,true):surface('Glazed entrance',.09,.37,{...both,transparent:true,opacity:.062,depthWrite:false})
  };
  // Powered display lighting and soft contact on fixed furniture. The
  // moving assemblies use local coordinates outside these light pools.
  const feed=m.feed={value:1};
  for(const material of [m.wood,m.fabric,m.metal,m.enamel]){
   const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>key+'-juniper-'+material.name;
   material.onBeforeCompile=(sh,renderer)=>{
    compile.call(material,sh,renderer);sh.uniforms.juniperPower=feed;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 tailorPoint;varying float isSewing;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\ntailorPoint=position;isSewing=step(.8,modelMatrix[3].y);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
     '#include <common>\nvarying vec3 tailorPoint;varying float isSewing;uniform float juniperPower;')
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 tp=tailorPoint;
      if(tp.y>.673&&tp.y<.675&&tp.z> -1.1&&abs(tp.x)>1.){
       vec2 at=vec2(abs(tp.x),tp.z+.66);
       float base=length(at-vec2(3.08,0.))-.161;
       float bundle=length(max(abs(at-vec2(1.753,0.))-vec2(.326,.193),vec2(0.)));
       float bolts=tp.x<0.?9.:length(max(abs(at-vec2(4.12,0.))-vec2(.495,.106),vec2(0.)));
       diffuseColor.rgb*=1.-.79*exp(-18.*max(0.,min(base,min(bundle,bolts))));
      }
      if(tp.y>.975&&tp.y<.977&&tp.x< -4.1){
       float bed=length(max(abs(tp.xz-vec2(-4.57,-3.55))-vec2(.115,.269),vec2(0.)));
       float thread=length(max(abs(tp.xz-vec2(-4.821,-3.097))-vec2(.084,.403),vec2(0.)));
       diffuseColor.rgb*=1.-.74*exp(-37.*min(bed,thread));
      }
      if(tp.y<.176&&tp.z<0.){
       float cut=length(max(abs(tp.xz-vec2(1.035,-3.30))-vec2(.44,1.18),vec2(0.)));
       float seam=length(max(abs(tp.xz-vec2(-4.60,-3.55))-vec2(.39,1.27),vec2(0.)));
       float edge=min(5.13-abs(tp.x),tp.z+6.48);
       diffuseColor.rgb*=1.-.54*exp(-6.*max(0.,min(min(cut,seam),edge)));
      }`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(abs(tp.x)<.6&&tp.y<.5&&abs(tp.z)<.4&&isSewing>.5){
       float gleam=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
       totalEmissiveRadiance+=juniperPower*(.19*diffuseColor.rgb+vec3(.087,.073,.052)*gleam);
      }
      if(tp.z<0.&&tp.z> -1.6){
       vec2 delta=vec2(abs(tp.x)-3.08,(tp.z+.66)*1.7);
       float pool=.5*exp(-1.78*dot(delta,delta))+.155;
       pool*=smoothstep(-1.6,-.9,tp.z)*(1.-smoothstep(-.31,0.,tp.z));
       pool*=smoothstep(.28,.82,tp.y)*(1.-smoothstep(2.06,2.68,tp.y));
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.53,.18)*pool*juniperPower;
      }
      if(tp.z< -4.96){
       float wall=(1.-smoothstep(-6.16,-4.96,tp.z))*smoothstep(.59,1.43,tp.y);
       wall*=1.-smoothstep(1.97,2.98,tp.y);
       wall*=.62+.38*exp(-.34*pow(abs(tp.x+.5),2.));
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(.23,.15,.081)*wall*juniperPower;
      }
      if(tp.z>.07&&tp.y>3.18&&tp.y<3.91){
       vec2 hood=vec2(abs(tp.x)-3.15,(tp.y-3.63)*1.4);
       totalEmissiveRadiance+=vec3(1.,.60,.24)*.18*exp(-6.*dot(hood,hood))*juniperPower;
      }`);
   };
  }
  return m;
 }
 function tube(a,color,points,r,steps=12,mat='metal',closed=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
  a.add(new T.TubeGeometry(curve,steps,r,6,closed),mat,color,0,0,0);
 }
 function frontage(a,b,solids,city){
  const {box,metal,add}=a;
  box(white,0,3.632,-.04,10.54,.934,.364,wear);
  for(const [y,h,d,col] of [[3.173,.066,.41,ink],[3.23,.052,.49,navy],[3.268,.015,.43,edge],
   [3.978,.024,.41,edge],[4.024,.069,.47,navy],[4.087,.054,.586,ink]])box(col,0,y,.007,10.57,h,d);
  add(plane,'lettering',white,0,3.62,.151,4.52,.55,1,sign);
  for(const s of sides){
   const x=s*3.15;
   metal(brass,s*3.75,3.586,.148,1.95,.014,.009);
   box(white,s*5.11,2.04,-.088,.36,3.76,.582,wear);
   box(navy,s*5.105,1.86,.207,.258,2.48,.042);
   box(ink,s*.743,1.664,-.035,.09,3.013,.19);
   box(navy,s*.672,1.473,.023,.072,2.603,.031);
   for(const u of [.784,4.934])box(edge,s*u,1.915,.066,.017,2.50,.016);
   const mid=s*2.858;
   box(0xdbc8ad,mid,.379,-.065,4.144,.46,.402,limestone);
   box(cream,mid,.609,-.042,4.19,.04,.482);
   box(navy,mid,.647,-.035,4.16,.038,.166);
   solids.push([mid-2.07,mid+2.07,-.18,.267,F,.667],[s*.743-.045,s*.743+.045,-.06,.13,F,3.17],
    [s*5.11-.18,s*5.11+.18,-.225,.379,.15,4.10]);
   tube(b,brass,[[x,4,.21],[x,4.26,.43],[x,4.19,.57],[x,3.96,.63]],.019);
   b.line(bronze,[x,4,.17],[x,4,.25],.063);
   b.turn('metal',brass,x,3.828,.63,[[.147,0],[.145,.014],[.111,.036],[.073,.114],[.038,.12],[.026,.15],[0,.15]],20);
   b.turn('bulb',cream,x,3.828,.63,[[0,-.033],[.073,-.021],[.123,.001],[0,.003]],16);
  }
  box(navy,0,2.823,-.035,1.396,.086,.19);
  if(!city)for(const s of sides)metal(ink,s*.685,3.0095,-.035,.026,.287,.126);
  metal(brass,0,.17,-.035,1.34,.008,.221);
  solids.push([-.672,.672,-.06,.13,2.78,2.866],[-5.27,5.27,-.25,.25,3.153,4.11]);
  if(!city)for(const [x,w,lo,hi] of panes)add(plane,'glass',white,x,(lo+hi)/2,-.035,w,hi-lo);
 }
 function entry(a){
  const {metal,line,add}=a,{w,h}=doors[0];
  for(const s of sides){
   metal(navy,s*(w/2-.059),h/2,0,.118,h,.058);
   metal(edge,s*(w/2-.104),h/2,.031,.012,h,.005);
   const x=w/2-.066;
   for(const y of [.865,1.259]){
    line(bronze,[x,y,.029*s],[x,y,.107*s],.015);
    line(brass,[x,y,.028*s],[x,y,.04*s],.034);
   }
   line(brass,[x,.829,.107*s],[x,1.296,.107*s],.021);
   line(brass,[x,.769,.029*s],[x,.769,.037*s],.022);
   metal(black,x,.769,.038*s,.004,.022,.003);
  }
  for(const y of [.23,1.28,2.36])line(brass,[-w/2,y-.066,0],[-w/2,y+.066,0],.013);
  metal(navy,0,.13,0,w-.236,.26,.058);
  metal(bronze,0,.041,.031,w-.026,.069,.005);
  metal(navy,0,h-.065,0,w-.236,.13,.058);
  add(plane,'glass',white,0,(h+.13)/2,0,w-.236,h-.39);
  return a.finish();
 }
 function envelope(a,b,solids){
  a.box(0x784825,0,.16,-3.23,10.6,.025,6.84,blank);
  a.box(0xe4d6c4,0,3.595,-3.285,10.60,.15,6.73);
  a.box(0xd9c5aa,0,1.835,-6.565,10.26,3.37,.17);
  solids.push([-5.13,5.13,6.48,6.65,.15,3.52]);
  for(const s of sides){
   a.box(0xf0ddc4,s*5.215,1.835,-3.325,.17,3.37,6.65);
   solids.push([s*5.215-.085,s*5.215+.085,0,6.65,.15,3.52]);
  }
  for(const [y,h,d,col] of [[.272,.198,.05,ink],[.391,.04,.066,navy],[3.456,.13,.119,cream],[3.371,.042,.074,linen]]){
   for(const s of sides)b.box(col,s*(5.13-d/2),y,-3.30,d,h,6.36);
   b.box(col,0,y,-6.48+d/2,10.26,h,d);
  }
  const rnd=random(641),w=10.26/62;
  for(let i=0;i<62;i++){
   for(let z=.185;z>-6.48;){
    const len=Math.min(z+6.48,1.15+rnd()*1.48);
    if(len>.002)b.add(plane,'wood',[0x9e6842,0xa97147,0x996241,0x9d6b45,0x895735][Math.floor(rnd()*5)],
     -5.13+(i+.5)*w,F,z-len/2,len-.0007,w-.0006,1,grain,[-H,H,0]);
    z-=len;
   }
  }
  for(const [x,y,z] of lamps){
   b.line(black,[x,y+.21,z],[x,3.51,z],.009);
   b.turn('metal',bronze,x,3.44,z,[[.033,0],[.041,.036],[.083,.049],[.086,.081]],12);
   b.turn('metal',brass,x,y,z,[[.262,0],[.261,.015],[.233,.026],[.213,.099],[.16,.145],[.069,.177],[.06,.227],[0,.232]],24);
   b.turn('bulb',cream,x,y,z,[[0,-.036],[.129,-.022],[.24,.006],[0,.014]],18);
  }
 }
 // All panels use the same vertical pattern stations. Keep the opening,
 // sleeve rims and hem free, put extra fullness at the elbow and let
 // stripes follow the pattern. The mounted clothes are static rest shapes,
 // not a substitute for the Field Jacket solver on a moving actor.
 const profile=(rows,v)=>{
  const t=clamp(v)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(t));
  return rows[i].map((x,k)=>lerp(x,rows[i+1][k],t-i));
 };
 function coat(a,x,y,z,yaw,color,uv,height,style,seed,display=false,marked=false){
  const shirt=style==='shirt',spread=display?1.08:1,depth=display?1:.69,phase=seed*1.87;
  const rot=[0,yaw,0],c=Math.cos(yaw),s=Math.sin(yaw);
  const at=([u,v,w])=>[x+u*c+w*s,y+v,z-u*s+w*c];
  const panel=(g,col=color,material=uv)=>a.add(g,'fabric',col,x,y,z,1,1,1,material,rot);
  const rows=[
   [.188,.125,.31],[.185,.12,.188],[.176,.116,.101],[.164,.11,.059],[.156,.105,.054],
   [.162,.111,.16],[.177,.125,.32],[.189,.124,.408],[.202,.106,.48],[.183,.082,.515],[.063,.064,.69]
  ];
  const sleeve=[[.256,.046,.047,.059],[.247,.049,.051,.044],[.241,.049,.054,.024],[.237,.058,.06,.018],
   [.235,.057,.062,.011],[.233,.061,.066,.006],[.23,.065,.072,0],[.226,.066,.075,-.003],
   [.221,.066,.075,0],[.218,.058,.07,0],[.19,.034,.042,0]];
  const cols=display?24:10,steps=display?30:10;
  for(const side of sides){
   function bodice(u,v){
    const [w,d,gap]=profile(rows,v);
    const ang=lerp(gap*(shirt?.24:1),pi,u);
    const wave=Math.sin(ang*9+phase+side*.4*Math.sin(ang)+v*1.6)*.006+Math.sin(ang*15-v*2.8)*.004;
    const fullness=wave*(1-v*.81)+.004*Math.cos(ang*4+v*23)*Math.sin(pi*v);
    return [side*(w+fullness)*spread*Math.sin(ang),v*height+
     .009*Math.sin(ang*3+phase)*(1-v)**4-.025*Math.sin(ang)**2*v**5,
     ((d+fullness)*Math.cos(ang)+.015*Math.sin(v*pi))*depth];
   }
   panel(grid(cols,steps,bodice));
   if(marked){
    // Chalk and the order slip follow the actual first row of triangles.
    const mark=(i,t,proud)=>{
     const p=bodice(i/cols,0),q=bodice(i/cols,1/steps);
     return [lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)+proud];
    };
    for(let i=0;i<3;i++){
     const p=mark(i,.54,.0018),q=mark(i+1,.54,.0018);
     for(let j=0;j<3;j++){
      const end=t=>at(p.map((v,k)=>lerp(v,q[k],t/3)));
      a.line(cream,end(j),end(j+.75),.0011,'fabric');
     }
    }
    const pin=mark(1,.54,.006),head=at([pin[0],pin[1],pin[2]+.009]);
    a.line(silver,at(mark(1,.54,-.006)),head,.001);
    a.add(new T.SphereGeometry(.0045,8,5),'metal',0xd15e39,...head);
    if(side>0){
     const slip=(dx,dy,dz,w,h,d,col)=>a.add(cube,'fabric',col,
      ...at([pin[0]+dx,pin[1]+dy,pin[2]+dz]),w,h,d,blank,rot);
     slip(0,-.051,.002,.067,.124,.0016,cream);
     slip(0,-.015,.003,.067,.008,.0005,0xb55637);
     for(let j=0;j<4;j++)slip(-.004,-.031-j*.014,.003,.037+.009*(j%2),.002,.0005,ink);
    }
   }
   const arm=grid(display?16:9,steps+2,(u,w,i,j)=>{
    const v=Math.min(1,j/steps),cap=Math.max(0,j-steps)/2;
    const [dx,r,d,dz]=profile(sleeve,v),t=u*pi*2;
    const wrinkle=.005*Math.sin(t*3+phase+v*4)+.006*Math.sin(v*37+Math.cos(t)*1.6)*Math.sin(v*pi);
    return [side*((dx-.047*cap)*spread+(r+wrinkle)*Math.cos(t)*(1-cap*.9)),
     height-.122-.627*(1-v)+.017*(1-Math.cos(t))*v**5+.003*Math.cos(3*t+phase)+.011*cap,
     (dz+(d+wrinkle)*Math.sin(t)*(1-cap*.7))*depth];
   });
   panel(arm);
   // Turned front facing, collar, gorge and a breast welt.
   const lapel=shirt?[[.86,.012],[.81,.054],[.98,.018]]:[[.416,.006],[.57,.047],[.76,.082],[.818,.093],
    [.827,.055],[.853,.079],[.926,.047],[.978,.021],[1,.011]];
   panel(grid(3,lapel.length-1,(u,v,i,j)=>{
    const [row,width]=lapel[j],p=bodice(.008,row);
    const roll=1-clamp((row-.845)*6.45);
    return [p[0]+side*(u*width-.004),p[1]+(shirt?.016:.014)*u*roll,p[2]+.003+.011*roll-.016*u*u*roll];
   }),color,cloth);
   panel(grid(9,2,(u,v)=>{
    const p=bodice(u,1);
    return [p[0]*(1+.06*v),p[1]+.021*v,p[2]*(1+.09*v)];
   }),color,cloth);
   const welt=(u,v)=>grid(5,1,(t,r)=>{
    const p=bodice(u+t*.202,v+r*.049+.017*t);
    return [p[0]+side*.003,p[1],p[2]+.004];
   });
   if(!shirt)panel(welt(.037,.233),color,cloth);
   if(side===1&&!shirt)panel(welt(.023,.711),color,cloth);
   if(side===1)for(const v of (shirt?[.32,.47,.62,.77]:[.33,.43])){
    const p=bodice(.015,v),button=shirt?cream:0x69422a;
    a.line(button,at(p),at([p[0],p[1],p[2]+.008]),shirt?.0055:.009);
   }
   if(display)for(let i=0;i<3;i++)
    a.line(0x613f28,at([side*.29,.11+i*.021,.061]),at([side*.296,.11+i*.021,.061]),.0065);
  }
 }
 const wool=[0xc29b6a,0x5b514c,0x3e454e,0xece3d4,0x7e654e,0x25374d,0xb6895f,0x484644,
  0xdad0bc,0x65594d,0x764338,0xe7d3b3,0x727667,0x2d3542,0xac875d,0x4a413c];
 // Separate alteration orders, collection and folded lengths. Fixed
 // hanging silhouettes, in metres. The hook stays square to the rail
 // while the swivel in the beech yoke sets each garment's facing.
 function alterations(c){
  const cuts=[
   [-4.49,1.49,.818],[-4.175,1.62,1.13],[-3.865,1.45,.759],[-3.55,1.54,.744,true],[-3.23,1.42,.891],
   [-2.64,-.06,.812],[-2.003,.04,.755,true],[-1.459,1.68,.837],[-1.14,1.48,1.051],
   [-.608,1.62,.788],[-.279,1.42,.816],[.067,1.52,.744,true],[.667,-.23,.864],
   [1.26,1.48,.856],[1.602,1.67,.75,true],[1.96,1.39,.799,true],[2.311,1.56,1.131]
  ];
  cuts.forEach(([x,yaw,height,shirt],i)=>{
   const z=-6.07,marked=i===12;
   // Crown tangent to the 42 mm pole. The next segment bends back
   // underneath the pole before descending into the neck socket.
   const hook=[];
   for(let k=-2;k<=9;k++){
    const t=k*pi/12;
    hook.push([x,2.24942+.025*Math.sin(t),z+.027*Math.cos(t)]);
   }
   hook.push([x,2.25,z-.028],[x,2.225,z-.016],[x,2.207,z],[x,2.131,z]);
   tube(c,brass,hook,.004,27);
   c.line(bronze,[x,2.104,z],[x,2.146,z],.009);
   for(const s of sides){
    const at=(d,y)=>[x+s*d*Math.cos(yaw),y,z-s*d*Math.sin(yaw)];
    const shoulder=at(.097,2.098-.044*height);
    c.line(oak,at(0,2.111),shoulder,.010,'wood');
    c.line(oak,shoulder,at(.16,2.091-.10*height),.010,'wood');
   }
   const fabric=[check,cloth,twill,stripe][i%4];
   coat(c,x,2.137-height,z,yaw,shirt?0xf3e4d3:marked?0x324660:wool[i%wool.length],
    marked?twill:fabric,height,shirt?'shirt':'jacket',i,false,marked);
  });
  pile(c,.79,.892,-6.10,3,.516,.067,.403,6,-.04);
  pile(c,1.61,.892,-6.14,2,.462,.057,.386,2,.09);
 }
 function rail(b,c,solids,review){
  for(const x of [-4.77,-.886,2.53]){
   b.line(brass,[x,2.309,-6.48],[x,2.309,-6.07],.019);
   b.line(bronze,[x,2.309,-6.48],[x,2.309,-6.416],.068);
   b.line(brass,[x,2.309,-6.07],[x,2.235,-6.07],.024);
  }
  b.line(brass,[-4.86,2.25,-6.07],[2.62,2.25,-6.07],.021);
  for(const x of [-4.86,2.62])b.line(brass,[x-.032,2.25,-6.07],[x+.032,2.25,-6.07],.041);
  if(review)alterations(c);
  else{
   // Tight side-on groups at the ends, with the featured cuts turned
   // outward. Keep the oak hanger entirely inside the shoulders.
   const centers=[-4.54,-4.312,-4.083,-3.851,-3.615,-3.38,-3.145,-2.507,-1.829,
    -1.386,-1.113,-.619,-.368,-.123,.13,.718,1.364,1.598,1.835,2.076,2.309];
   centers.forEach((x,i)=>{
    const face=[7,8,15].includes(i),shirt=[3,8,11,14,17].includes(i);
    const yaw=face?-.07:1.32+.103*Math.sin(i*.45),z=-6.07;
    const height=shirt?.744:(i%4===1&&!face?1.06:.807+.018*Math.cos(i*2));
    tube(c,brass,[[x,2.239,z+.026],[x,2.285,z+.008],[x,2.259,z-.04],[x,2.215,z],[x,2.106,z]],.005,7);
    for(const s of sides)b.line(oak,[x,2.113,z],[x+s*.151*Math.cos(yaw),2.014,z-s*.151*Math.sin(yaw)],.01,'wood');
    coat(c,x,2.137-height,z,yaw,shirt?0xf3e4d3:i===7?0x343e55:wool[i%wool.length],[check,cloth,twill,stripe][i%4],height,shirt?'shirt':'jacket',i);
   });
  }
  // A shallow bank of labelled alteration drawers below the hanging hems.
  for(let i=0;i<4;i++){
   const x=-3.785+i*1.79;
   b.box(ink,x,.512,-6.11,1.79,.676,.632,grain);
   b.box(walnut,x,.871,-6.104,1.79,.042,.664,grain);
   for(const s of sides)for(const y of [.389,.666]){
    const u=x+s*.433;
    b.box(navy,u,y,-5.781,.849,.26,.034,grain);
    b.metal(bronze,u,y,-5.757,.176,.068,.014);
    b.box(cream,u,y+.006,-5.747,.122,.036,.006);
    c.line(brass,[u-.052,y-.029,-5.732],[u+.052,y-.029,-5.732],.011);
   }
  }
  solids.push([-4.68,2.48,5.74,6.43,F,.892],[-4.78,2.54,5.73,6.423,.91,2.33]);
 }
 const folded=grid(16,6,(u,v)=>{
  const pow=x=>Math.sign(x)*Math.pow(Math.abs(x),.29),a=pi*2*u;
  const r=Math.sin(pi*v)**.26;
  return [.5*pow(Math.cos(a))*r,-.5*pow(Math.cos(pi*v))+.019*Math.sin(a*4+v*3),-.5*pow(Math.sin(a))*r];
 });
 function pile(a,x,y,z,n,w,h,d,seed,yaw=0){
  for(let i=0;i<n;i++)a.add(folded,'fabric',wool[(seed+i)%wool.length],
   x+.012*Math.cos(i+seed),y+(i+.5)*h,z,w,h,d,[cloth,check,twill][i%3],[0,yaw+.041*Math.sin(seed+i),0]);
 }
 function dressForm(b,c,x,dressed){
  const z=-.659,base=.839;
  b.turn('metal',black,x,.674,z,[[.16,0],[.16,.012],[.087,.029],[.048,.066],[.031,.11],[.018,.126],
   [.018,.411],[.03,.422],[.031,.443],[.022,.457],[.035,.488],[.035,.517],[0,.517]],16);
  const sections=[[.156,.107,0],[.163,.114,.036],[.171,.118,.126],[.154,.106,.212],[.128,.091,.313],
   [.139,.102,.391],[.161,.124,.492],[.181,.122,.572],[.197,.089,.654],[.194,.068,.691],
   [.095,.069,.735],[.063,.061,.76],[.063,.063,.831]];
  function canvas(u,v){
   const [w,d,h]=profile(sections,v),t=u*2*pi;
   const shape=dressed?.855:1;
   return [x+shape*w*Math.sin(t),base+.325+h,z+shape*d*Math.cos(t)];
  }
  b.add(grid(32,24,canvas),'fabric',linen,0,0,0,1,1,1,cloth);
  for(const u of [0,.122,.375,.5,.625,.878])
   tube(c,0xab875c,sections.map((_,i)=>canvas(u,i/12)),.0016,12,'fabric');
  b.turn('wood',walnut,x,base+1.156,z,[[.066,0],[.071,.006],[.071,.019],[.053,.031],[0,.032]],16);
  b.turn('metal',brass,x,base+1.188,z,[[.019,0],[.012,.023],[.027,.038],[.026,.055],[0,.071]],14);
  if(dressed)coat(b,x,1.133,z,0,0xc18a42,twill,.806,'jacket',1,true);
  else{
   for(const s of sides){
    const path=[[.069,-.024,.773],[.08,.076,.722],[.084,.147,.534],[.087,.133,.315],[.084,.139,.089+.06*s]];
    for(let i=0;i<4;i++){
     const segment=grid(8,2,(v,u)=>{
      const [dx,dz,h]=profile(path,(i+1-v)/4);
      return [x+s*dx+(u-.5)*.036,base+.325+h,z+dz+.007*Math.sin(pi*v)];
     });
     c.add(segment,'fabric',0xffdc69,0,0,0,1,1,1,tape);
    }
   }
   tube(c,0xe9b45a,[[x-.069,base+1.098,z-.024],[x,base+1.1,z-.069],[x+.069,base+1.098,z-.024]],.012,12,'fabric');
  }
 }
 function display(b,c,solids){
  for(const s of sides){
   const x=s*2.932;
   b.box(ink,x,.409,-.667,3.99,.47,.79,grain);
   b.box(walnut,x,.659,-.657,3.99,.03,.816,grain);
   for(let i=0;i<5;i++){
    const p=x+(i-2)*.772;
    b.box(navy,p,.417,-1.077,.745,.344,.034,grain);
    c.line(brass,[p,.496,-1.091],[p,.496,-1.137],.022);
   }
   solids.push([x-1.995,x+1.995,.248,1.116,F,.674]);
   const u=s*3.08;
   dressForm(b,c,u,s<0);
   solids.push([u-.317,u+.317,.482,.83,.674,2.103]);
   pile(b,s*1.753,.674,-.66,4,.689,.081,.41,s<0?3:10);
  }
  for(let i=0;i<5;i++){
   const x=3.704+i*.209,h=1.183+.22*Math.sin(i*3.6);
   bolt(b,x,.674,-.677,.098,h,wool[3+i],i);
   c.turn('metal',brass,x,1.058,-.677,[[.099,0],[.099,.036]],16);
  }
  solids.push([3.594,4.648,.57,.79,.674,2.085]);
 }
 function bolt(a,x,y,z,r,h,color,i){
  const roll=grid(18,1,(u,v)=>[r*Math.sin(u*pi*2),h*v,r*Math.cos(u*pi*2)]);
  a.add(roll,'fabric',color,x,y,z,1,1,1,[check,twill,cloth,stripe][i%4]);
  a.turn('fabric',color,x,y+h,z,[[r,0],[.025,0],[.025,-.063]],16);
  a.turn('wood',0xb28755,x,y+h,z,[[.027,-.039],[.027,.014],[.022,.014],[.022,-.044]],12);
 }
 // The oak cutting table and the machine bench share pinned apron rails.
 function table(a,solids,x,y,z,w,d){
  const leg=.094;
  for(const s of sides){
   const dx=x+s*(w/2-.097),dz=z+s*(d/2-.097);
   for(const t of sides)a.box(walnut,dx,(F+y-.065)/2,z+t*(d/2-.097),leg,y-.065-F,leg,grain);
   a.box(oak,x,y-.146,dz,w-.29,.162,.064,grain);
   a.box(oak,dx,y-.146,z,.064,.162,d-.29,grain);
  }
  a.box(walnut,x,y-.04,z,w,.05,d,grain);
  for(let i=0;i<6;i++)a.box(i%2?0xba7f51:0xc4895f,x+(i-2.5)*w/6,y-.0075,z,d,.015,w/6-.0006,
   [9,139+(i%3)*60,489,97],[0,H,0]);
  solids.push([x-w/2,x+w/2,-z-d/2,-z+d/2,F,y]);
 }
 function shears(a,x,y,z,size){
  const point=(u,v,w)=>[x+size*u,y+size*v,z+size*w];
  for(const s of sides){
   const h=s*.003;
   a.add(new T.TorusGeometry(.021,.004,6,16),'enamel',black,...point(.075,h,.024*s),size*1.53,size,size,blank,[H,0,0]);
   a.line(black,point(.055,h,.024*s),point(.006,h,0),.004*size,'enamel');
   const blade=grid(1,1,(u,v)=>point(.014-u*.128,h,-s*(.024*u+.015*(1-u)*v)));
   a.add(blade,'metal',silver,0,0,0);
  }
  a.line(brass,point(0,-.005,0),point(0,.009,0),.005*size);
 }
 function cutting(b,c,solids){
  const x=1.035,y=1.091,z=-3.3;
  table(b,solids,x,y,z,1.069,2.579);
  b.box(walnut,x,.39,z,.931,.047,2.437,grain);
  for(const s of sides)for(let i=0;i<4;i++)
   pile(c,x+s*.205,.414,-2.405-i*.589,3,.378,.099,.53,(i+1)*(s+2));
  for(const dz of [.134,.593]){
   c.box(white,x,y+.001,z+dz,.754,.002,.448,draft,[0,.039*dz,0]);
   for(const s of sides)c.turn('metal',brass,x+s*.284,y+.002,z+dz+.138,
     [[.03,0],[.03,.027],[.013,.031],[.009,.043],[.018,.051],[.012,.065],[0,.065]],12);
  }
  // A rolled wool length continues over the back corner and hangs free.
  const fall=grid(27,32,(u,v)=>{
   const t=v*1.261;
   const wavy=.004*Math.sin(u*34+v*2)+.007*Math.sin(u*13+v*5);
   const turn=clamp((t-.869)/.095)*H;
   return [x+(u-.5)*.688+.044*v,y+.022-.06*(1-Math.cos(turn))-Math.max(0,t-.964)+wavy,
    -3.704-Math.min(.869,t)-(.06+wavy*1.4)*Math.sin(turn)];
  });
  b.add(fall,'fabric',0x6c625f,0,0,0,1,1,1,check);
  const roll=grid(30,1,(u,v)=>[(v-.5)*.691,.084*Math.cos(u*2*pi),.084*Math.sin(u*2*pi)]);
  b.add(roll,'fabric',0x6c625f,x,y+.104,-3.703,1,1,1,check);
  for(const s of sides)b.turn('fabric',0x645956,x+.345*s,y+.104,-3.703,
   [[.084,0],[.025,0],[.025,.018],[.022,.018],[.022,-.069]],20,[0,0,-H*s]);
  c.box(oak,x-.43,y+.004,z+.229,.05,.008,1.53,grain);
  for(let i=0;i<60;i++)c.box(black,x-.413,y+.0085,z-.514+i*.025,i%4?.008:.016,.001,.001);
  shears(c,x+.105,y+.011,z-.239,1.475);
 }
 function store(b,c,solids){
  // Built-in cloth press on the right wall. Two shelf widths, with
  // hangers and a fitting mirror further along the same aisle.
  const x=4.805,z=-2.69;
  b.box(ink,x,.666,z,.524,.984,2.321,grain);
  b.box(navy,x,1.179,z,.582,.061,2.409,grain);
  b.box(ink,5.031,2.026,z,.053,1.64,2.308,grain);
  b.box(navy,x,2.854,z,.601,.089,2.415,grain);
  b.box(edge,x,2.917,z,.657,.04,2.46,grain);
  for(const t of [-1,0,1])b.box(navy,x,2.012,z+1.131*t,.499,1.61,.053,grain);
  for(let j=0;j<4;j++){
   const h=1.21+j*.4;
   if(j)b.box(navy,x,h-.017,z,.486,.034,2.29,grain);
   for(const s of sides){
    const u=z+s*.565;
    if(j===3&&s===1){
     for(let i=0;i<5;i++)bolt(b,x,h,u+(i-2)*.181,.08,.289,wool[i+2],i);
    }else pile(c,x,h,u,3,.418,.104,.94,(j+2)*(s+2));
    const y=.335+j*.229;
    b.box(navy,x-.283,y,u,.053,.208,1.094,grain);
    for(const t of sides)c.line(brass,[x-.303,y,u+t*.35],[x-.354,y,u+t*.35],.021);
   }
  }
  solids.push([4.447,5.08,1.47,3.92,F,2.937]);
  // Framed cutting drafts above the worktop and beside the curtain.
  for(const u of [-2.53,-3.54,-4.55]){
   b.box(walnut,-5.078,2.047,u,.058,.851,.684,grain);
   b.box(cream,-5.046,2.047,u,.01,.774,.608);
   b.add(plane,'wood',white,-5.039,2.047,u,.512,.576,1,draft,[0,H,0]);
  }
 }
 function chair(a){
  a.turn('wood',walnut,0,.424,0,[[0,0],[.178,0],[.207,.017],[.204,.042],[.18,.054],[0,.054]],20);
  for(const s of sides){
   for(const [x,z] of [[s*.173,.16],[s*.171,-.191]])a.line(bronze,[x,0,z],[x,.024,z],.02);
   a.line(walnut,[s*.173,.016,.16],[s*.123,.437,.133],.019,'wood');
   tube(a,walnut,[[s*.171,.017,-.191],[s*.128,.44,-.144],[s*.18,.73,-.176],
    [s*.16,.853,-.19],[0,.904,-.205]],.018,15,'wood');
  }
  tube(a,oak,[[-.093,.46,-.151],[-.109,.741,-.167],[0,.786,-.187],[.109,.741,-.167],[.093,.46,-.151]],.012,15,'wood');
  a.add(new T.TorusGeometry(.193,.011,6,20),'wood',oak,0,.222,-.006,1,1,1,blank,[H,0,0]);
  const node=a.finish();node.position.set(2.068,F,-1.592);node.rotation.y=pi-.27;
  return node;
 }
 const silks=[0xcca36d,0xa74833,0x60453f,0xe3cfaf,0x48687b,0x607357,0x343441,0xb57532,0xd9b296];
 function spool(a,x,y,z,i,r=.024,h=.088){
  a.turn('wood',oak,x,y,z,[[r*1.14,0],[r*1.14,.006],[r*.718,.007],[r*.718,h-.007],[r*1.14,h-.006],
   [r*1.14,h],[.004,h],[.004,h-.012]],10);
  a.turn('fabric',silks[i%silks.length],x,y,z,[[r*.7,.006],[r,.008],[r,h-.008],[r*.7,h-.006]],12);
 }
 function tools(a){
  pile(a,-.741,0,-.031,3,.372,.055,.41,2);
  for(let j=0;j<2;j++){
   const y=.044+j*.121,z=-.208-j*.088;
   a.box(walnut,-.453,y/2,z,.813,y,.088,grain);
   for(let i=0;i<10;i++){
    const x=-.806+i*.078;
    spool(a,x,y,z,i+j*4,.028,.095);
    a.line(oak,[x,y+.093,z],[x,y+.106,z],.004,'wood');
   }
  }
  a.turn('fabric',0xaa3728,-.398,0,-.049,[[0,0],[.049,0],[.068,.022],[.058,.05],[.02,.068],[0,.063]],22);
  for(let i=0;i<10;i++){
   const theta=2.4*i,u=Math.sin(theta)*.054,v=Math.cos(theta)*.054,y=.103+.008*Math.sin(i);
   a.line(silver,[-.398+u*.5,.039,-.049+v*.5],[-.398+u,y,-.049+v],.00084);
   a.line(i%3?cream:brass,[-.398+u,y,-.049+v],[-.398+u,y+.004,-.049+v],.0033);
  }
  a.turn('wood',cream,.462,0,-.145,[[0,0],[.053,.002],[.059,.119],[.051,.119],[.045,.014],[0,.014]],16);
  for(let i=0;i<5;i++)a.line(i%2?oak:navy,[.461,.047,-.145],[.429+.019*i,.225+.029*Math.sin(i),-.154+.026*Math.sin(i)],.005,'wood');
  // Distribute the inch marks by arc length through each turn of the tape.
  const loop=new T.CatmullRomCurve3(Array.from({length:32},(_,i)=>{
   const t=i*pi/16;
   return new T.Vector3(-.413+.184*Math.sin(t),.001,.193+.051*Math.cos(t)+.043*Math.sin(2*t));
  }),true);
  for(let i=0;i<5;i++){
   const ribbon=grid(18,1,(u,v)=>{
    const p=loop.getPointAt((u+i)/5);
    return [p.x,.001+v*.025,p.z];
   });
   a.add(ribbon,'fabric',white,0,0,0,1,1,1,[5+192*i,994,192,27]);
  }
  shears(a,.166,.008,.198,1.16);
  a.turn('metal',brass,.439,0,.182,[[0,0],[.084,0],[.091,.021],[.089,.027],[.082,.025],[.078,.006],[0,.006]],18);
  for(let i=0;i<17;i++){
   const r=.016*Math.sqrt(i),x=.439+r*Math.sin(2.4*i),z=.182+r*Math.cos(2.4*i);
   a.line(i%2?cream:bronze,[x,.006,z],[x,.011,z],.009);
  }
  a.box(cream,-.151,.004,.21,.047,.008,.029,blank,[0,.3,0]);
 }
 const machineAt=[-4.57,.976,-3.55];
 // All heights are from the oak top. The needle enters a real opening
 // between the dogs, above the .045 cast deck. Working dimensions, spring
 // lift and timings are estimates for this tabletop machine.
 function stitchPlate(a,pivot){
  const x=-.15,chrome=0xe8e4dc;
  // Flush left bobbin slide with thumb recess. Mill the plate in strips
  // to leave both 5 mm feed slots and the shorter needle hole open.
  a.metal(0x9c9589,-.234,.0465,0,.058,.003,.119);
  a.metal(black,-.234,.0481,.039,.023,.0002,.006);
  a.metal(silver,-.234,.0484,.037,.022,.0007,.002);
  for(const s of sides){
   a.metal(silver,x+s*.032,.0465,0,.044,.003,.119);
   for(const t of sides)a.metal(silver,x+s*.0075,.0465,t*.03775,.005,.003,.0435);
   a.metal(silver,x,.0465,s*.03775,.010,.003,.0435);
   a.metal(silver,x,.0465,s*.0095,.005,.003,.013);
   const screw=s<0?-.213:x+.043;
   a.line(0x958977,[screw,.048,.042],[screw,.0486,.042],.0052);
   a.metal(black,screw,.0487,.042,.007,.0002,.0013,[0,.4*s,0]);
  }
  for(let i=0;i<5;i++)a.metal(0x73685c,x+.022+i*.006,.0481,0,.00055,.0002,.067-i*.005);
  for(const s of sides)a.metal(0x423d3c,x-.02,.0465,s*.082,.062,.003,.045);
  const dogs=pivot('Serrated feed dogs',x,.0475,.002);
  const foot=pivot('Spring bar and split toe',x,.0498,0);
  foot.line(chrome,[0,.004,-.018],[0,.129,-.018],.0048);
  foot.line(bronze,[0,.017,-.018],[0,.032,-.018],.006);
  foot.metal(chrome,0,.0045,-.016,.021,.009,.010);
  for(const s of sides){
   const u=s*.0075;
   dogs.metal(0x777171,u,-.0014,0,.0038,.0016,.024);
   for(let i=0;i<9;i++)dogs.metal(chrome,u,-.00067,.00263*(i-4),.0038,.00095,.0019,[.22,0,0]);
   // Polished toe curls up to receive the leading edge of a hem.
   const toe=grid(10,10,(a,t)=>{
    const [z,h,w,r]=profile([[-.014,.006,.004,.005],[-.011,.003,.0035,.003],
     [-.004,.00185,.003,.00185],[.009,.0017,.0029,.0017],[.015,.0025,.0031,.00175],
     [.017,.0037,.0028,.00145],[.019,.0045,0,0]],t);
    return [s*.0054+w*Math.cos(2*pi*a),h+r*Math.sin(2*pi*a),z];
   });
   foot.add(toe,'metal',chrome,0,0,0);
  }
  // Clamped, inextensible swatch. The raised feed grips it between the
  // teeth and the sprung foot. No unsupported cloth is simulated here.
  const sample=pivot('Test swatch',x,.0489,.024);
  sample.add(cube,'fabric',0x896049,-.0205,0,0,.058,.0018,.158,twill);
  sample.add(cube,'fabric',linen,-.046,.00095,0,.0009,.0001,.158);
  for(let j=0;j<10;j++)sample.line(cream,[0,.00124,-.064+.004*j],[0,.00124,-.06045+.004*j],.00040,'fabric');
  // One continuous thread, from the stationary wire eye to the moving
  // needle eye, then to the last puncture. Draw each locked span once.
  const guide=[-.172,.146,.043];
  tube(a,chrome,[[-.151,.171,.027],[-.17,.166,.042],[-.176,.146,.043]],.0022,8);
  a.add(new T.TorusGeometry(.004,.0011,6,12),'metal',chrome,...guide,1,1,1,blank,[H,0,0]);
  a.line(cream,[-.16,.227,.064],guide,.00085,'fabric');
  const thread=pivot('Needle thread',x,0,0);
  const seam=pivot('Locked stitches',x,.0498,.024);
  for(let j=0;j<12;j++){
   const z=-.024+j*.004;
   for(const s of sides)seam.line(cream,[0,.00048,z+.002],[0,.00008,z+.002+s*.002],.00041,'fabric');
  }
  const lines=[0,1].map(()=>{
   const g=new T.CylinderGeometry(.00052,.00052,1,6);
   thread.add(g,'fabric',cream,0,0,0);return g;
  });
  const footNode=foot.finish(),feedNode=dogs.finish(),seamNode=seam.finish(),cloth=sample.finish();
  const locked=seamNode.children[0].geometry,threadMesh=thread.finish().children[0];
  const g=threadMesh.geometry,positions=g.attributes.position,up=new T.Vector3(0,1,0),q=new T.Quaternion();
  const delta=new T.Vector3(),p=new T.Vector3(),eye=new T.Vector3(),last=new T.Vector3();
  const fixed=new T.Vector3(...guide);fixed.x-=x;
  function strand(i,from,to){
   delta.subVectors(to,from);
   const length=delta.length();
   q.setFromUnitVectors(up,delta.normalize());
   const src=lines[i].attributes.position;
   for(let j=0;j<src.count;j++){
    p.fromBufferAttribute(src,j);p.y=(p.y+.5)*length;
    p.applyQuaternion(q).add(from);
    positions.setXYZ(j+i*src.count,p.x,p.y,p.z);
   }
  }
  // Conservative bounds also cover the unpowered, partly raised pose.
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.098,0),.10);
  function pose(motor,rev){
   const turn=Math.floor(rev),phase=rev-turn,d=motor.direction;
   const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
   // Return below the plate. Advance 4 mm only after the tip has cleared.
   const pull=ease((phase-.685)/.24),reset=ease((phase-.06)/.28);
   const raise=ease((phase-.63)/.055)-ease((phase-.925)/.055);
   const y=machineAt[1],tip=.04525+.015375*(1+Math.cos(rev*2*pi));
   const bite=.0475+.00135*raise,lift=Math.max(0,bite-.048);
   feedNode.position.x=machineAt[0]+d*(.002*reset-.004*pull+.002*ease((phase-.98)/.02));
   feedNode.position.y=y+bite;
   footNode.position.y=y+.0498+lift;
   motor.needle.position.y=y+tip;
   cloth.position.x=seamNode.position.x=machineAt[0]+d*(.024-.004*(turn+pull));
   cloth.position.y=y+.0489+lift;
   seamNode.position.y=footNode.position.y;
   locked.setDrawRange(0,locked.index.count*(motor.stitched?12:turn)/12);
   eye.set(-.0015,tip+.0028,.0006);
   last.set(0,.0501+lift,-d*.004*pull);
   strand(0,fixed,eye);strand(1,eye,last);
   positions.needsUpdate=true;g.computeVertexNormals();
   if(turn===12)motor.stitched=true;
  }
  return {foot:footNode,dogs:feedNode,seam:seamNode,thread:threadMesh,sample:cloth,pose};
 }
 function sewing(root,m,b,solids,review){
  const [x,y,z]=machineAt;
  table(b,solids,x,y,z,.876,2.58);
  solids.push([x-.116,x+.116,-z-.276,-z+.271,y,y+.371]);
  const a=batch(root,m,'Juniper • enamel machine and sewing notions',3);
  const pivot=(name,dx,dy,dz)=>{
   const part=batch(root,m,name,3);
   part.node.position.set(x+dz,y+dy,z-dx);part.node.rotation.y=H;return part;
  };
  a.node.position.set(x,y,z);a.node.rotation.y=H;
  tools(a);
  // Continuous flared cast pillar, bent arm and needle housing.
  const cast=grid(24,38,(u,v)=>{
   const [dx,h,r,d,tilt]=profile([[.144,.042,.082,.077,0],[.144,.056,.076,.071,0],
    [.151,.121,.06,.056,.035],[.154,.196,.056,.049,.05],[.151,.247,.059,.051,.33],
    [.128,.273,.06,.05,.89],[.068,.287,.052,.046,H],[-.067,.287,.041,.039,H],
    [-.121,.284,.048,.043,H],[-.151,.265,.045,.048,2.61],[-.151,.213,.031,.039,pi],[-.15,.163,.024,.032,pi]],v);
   return [dx+Math.cos(tilt)*r*Math.cos(2*pi*u),h+Math.sin(tilt)*r*Math.cos(2*pi*u),d*Math.sin(2*pi*u)];
  });
  a.add(cast,'enamel',0x383438,0,0,0);
  for(const [h,w,d,c] of [[.022,.542,.231,0x353234],[.039,.526,.218,bronze],[.042,.519,.212,0x393532]])
   a.add(cube,'enamel',c,0,h,0,w,h===.022?.044:.006,d);
  // Bare metal exposed on the lip of the bed and brass beading around
  // the pillar. The chips are tiny, deterministic surface marks in metres.
  const rnd=random(111);
  for(let i=0;i<83;i++){
   const u=(rnd()-.5)*.533;
   a.add(plane,i%3?'metal':'enamel',i%4?0xc29554:0x665344,u,.042-rnd()**4*.029,.11561,.001+rnd()**3*.011,.001+rnd()*.0021);
  }
  a.turn('metal',bronze,.144,.046,0,[[.082,0],[.082,.004],[.079,.006]],24);
  if(!review){
   a.metal(0xe4e3dc,-.149,.046,0,.138,.002,.132);
   a.metal(black,-.15,.0475,0,.009,.001,.025);
  }
  for(const s of sides){
   a.metal(brass,0,.031,.116*s,.487,.0019,.001);
   a.metal(brass,0,.046,.093*s,.487,.001,.0018);
   for(const u of [.052,.073,.094])a.line(brass,[u,.29,.043*s],[u,.292,.048*s],.006);
   for(const u of [-.213,.23])a.line(brass,[u,.046,.084*s],[u,.047,.084*s],.007);
  }
  a.line(bronze,[.138,.261,0],[.25,.261,0],.024);
  let work;
  if(review)work=stitchPlate(a,pivot);
  else{
   a.line(silver,[-.114,.16,0],[-.114,.049,0],.006);
   a.metal(silver,-.127,.052,0,.031,.005,.021);
   for(const s of sides)a.metal(silver,-.151,.051,s*.008,.026,.003,.005);
   // Feed is kinematic. A 4 mm advance per revolution moves a checked
   // swatch under the foot, only during the clear part of the stroke.
   const sample=pivot('Test swatch',-.151,.0484,.024);
   sample.add(cube,'fabric',0x8d6b54,0,0,0,.093,.0018,.158,check);
   for(const u of [-.034,.034])sample.add(cube,'fabric',linen,u,.001,0,.0015,.0002,.154);
   work={sample:sample.finish()};
  }
  a.line(0xdfd9d1,[-.15,.161,0],[-.15,.175,0],.033);
  a.line(silver,[-.153,.197,.035],[-.153,.295,.047],.005);
  a.line(brass,[-.153,.254,.034],[-.153,.254,.052],.009);
  a.line(silver,[.155,.168,.052],[.155,.168,.067],.014);
  a.line(brass,[.155,.168,.067],[.155,.168,.073],.009);
  a.turn('metal',brass,.123,.331,0,[[.025,0],[.025,.015],[.004,.017],[.004,.111]],14);
  spool(a,.123,.348,0,3,.026,.081);
  a.line(silver,[-.151,.304,0],[-.151,.362,0],.005);
  a.add(new T.TorusGeometry(.009,.002,6,12),'metal',silver,-.151,.363,.002);
  a.add(new T.TorusGeometry(.019,.003,6,18),'metal',brass,-.153,.227,.06);
  a.line(cream,[.123,.397,.021],[-.151,.36,.002],.00103,'fabric');
  a.line(cream,[-.151,.36,.002],[-.16,.227,.064],.00104,'fabric');
  if(!review){
   a.line(cream,[-.16,.227,.064],[-.171,.15,.036],.00103,'fabric');
   a.line(cream,[-.171,.15,.036],[-.15,.095,.006],.00092,'fabric');
  }
  a.line(silver,[-.153,.227,.018],[-.153,.227,.06],.019);
  a.line(brass,[-.153,.227,.057],[-.153,.227,.073],.011);
  tube(a,black,[[.19,.098,0],[.271,.076,-.048],[.339,.014,-.119],[.34,.012,-.334],
   [.317,.045,-.398],[.317,.138,-.479]],.006,24,'enamel');
  a.box(cream,.317,.138,-.545,.094,.117,.031);
  a.line(black,[.317,.138,-.53],[.317,.138,-.475],.023,'enamel');
  a.line(bronze,[.317,.138,-.48],[.317,.138,-.465],.01);
  a.finish();
  // A nominal 32 mm stroke from the hand wheel. Dynamic batches are expressed
  // relative to the shaft / needle guide, independent of streaming.
  const wheel=pivot('Hand wheel and eccentric',.247,.261,0);
  wheel.add(new T.TorusGeometry(.095,.012,10,32),'metal',silver,0,0,0,1,1,1,blank,[0,H,0]);
  wheel.add(new T.TorusGeometry(.086,.007,8,26),'metal',black,0,0,0,1,1,1,blank,[0,H,0]);
  for(let i=0;i<6;i++){
   const t=i*pi/3;
   wheel.line(black,[0,0,0],[0,.086*Math.cos(t),.086*Math.sin(t)],.007);
  }
  wheel.line(bronze,[-.031,0,0],[.021,0,0],.026);
  wheel.line(brass,[.006,.086,0],[.026,.086,0],.01);
  const needle=pivot('Needle bar',-.15,.076,0);
  needle.line(silver,[0,0,0],[0,.057,0],.0014);
  needle.line(silver,[0,.043,0],[0,.163,0],.007);
  needle.line(brass,[0,.044,0],[0,.061,0],.01);
  needle.line(silver,[0,.054,0],[.014,.054,.008],.003);
  if(review){
   needle.line(bronze,[.011,.054,.007],[.019,.054,.007],.0068);
   for(let k=0;k<12;k++){
    const t=k*pi/6,v=.054+.0068*Math.cos(t),w=.007+.0068*Math.sin(t);
    needle.line(brass,[.012,v,w],[.018,v,w],.00075);
   }
   needle.line(silver,[.019,.054,.007],[.020,.054,.007],.0048);
   needle.metal(black,.0201,.054,.007,.0002,.0012,.007,[.55,0,0]);
   wheel.line(0x66534a,[.021,0,0],[.028,0,0],.019);
   wheel.metal(black,.0281,0,0,.0002,.003,.029,[.77,0,0]);
  }
  const motor={wheel:wheel.finish(),needle:needle.finish(),...work,direction:1,time:0,running:false};
  motor.pose?.(motor,0);
  return motor;
 }
 // Quarter-circle rod, attached at both walls. A 4.80 m cut of velvet
 // gathers at the right return. Ring centres move along the rod while the
 // folds deepen between the rings, with a little more ease at the hem.
 const railY=2.61;
 const arc=(t,r=2.02)=>[5.13-r*Math.cos(H*t),-6.48+r*Math.sin(H*t)];
 function fitting(root,m,b,solids){
  const x=4.12,z=-6.421;
  b.box(walnut,x,1.362,z-.027,1.036,2.296,.052,grain);
  for(const s of sides){
   b.metal(brass,x+.499*s,1.362,z,.037,2.299,.032);
   b.metal(brass,x,1.362+s*1.13,z,.993,.037,.032);
   b.metal(bronze,x+.469*s,1.362,z,.011,2.231,.017);
  }
  b.add(plane,'mirror',white,x,1.362,z,.942,2.231);
  solids.push([3.602,4.638,6.405,6.48,.214,2.513]);
  tube(b,brass,Array.from({length:9},(_,i)=>{
   const [u,v]=arc(i/8);return [u,railY,v];
  }),.018,32);
  for(const t of [0,.5,1]){
   const [u,v]=arc(t);
   b.line(brass,[u,railY,v],[u,3.52,v],.011);
   b.turn('metal',brass,u,railY,v,[[.029,-.028],[.029,.031],[.018,.053]],12);
  }
  // A low woven fitting mat with a stepped border stays clear of the
  // curtain hem. The player still stands on the shop's floor plane.
  for(const [i,col] of [0x614230,0xc69b78,0x865544,0xe3b883,0x845248].entries()){
   const inset=[0,.032,.053,.113,.128][i];
   b.add(plane,'fabric',col,3.677,.176+i*.00034,-5.134,2.162-inset*2,1.565-inset*2,1,cloth,[-H,0,0]);
  }
  for(let i=0;i<16;i++)for(const s of sides)
   b.add(plane,'fabric',linen,2.753+i*.123,.178,-5.134+s*.701,.04,.04,1,cloth,[-H,.785,0]);
  for(const [size,col,h] of [[.713,0xcea477,.1781],[.639,0x82523a,.1785],[.574,0x665442,.1789],[.211,0xd8b282,.1793]])
   b.add(plane,'fabric',col,3.677,h,-5.134,size,size,1,check,[-H,.785,0]);
  const folds=24,cols=folds*8,rows=9,upper=railY-.043;
  const a=batch(root,m,'Gathered moss velvet and brass eyes',2);
  a.add(grid(cols,rows,(u,v)=>[u,v,0]),'fabric',0x626e47,0,0,0,1,1,1,cloth);
  const ring=new T.TorusGeometry(.038,.005,5,10);
  for(let i=0;i<=folds;i++)a.add(ring,'metal',brass,0,0,0);
  const [sheet,eyes]=a.finish().children.map(o=>o.geometry);
  function pose(closed){
   const span=.259+closed*.705,offset=.982-span;
   const p=sheet.attributes.position,q=eyes.attributes.position;
   // Each 50 mm quarter-pleat is two 25 mm segments. Solve for the
   // depth from the current ring pitch, then bend the midpoint outwards.
   // This preserves the cut instead of shrinking the velvet on closing.
   const pitch=2.02*H*span/(folds*4),bend=.097+.202*closed;
   const amplitude=Math.sqrt((.05*Math.cos(bend))**2-pitch*pitch);
   for(let i=0;i<=cols;i++){
    const u=i/cols,t=offset+span*u,k=i%4;
    const side=i%8<4?1:-1;
    const shift=k%2?(k-2)*amplitude*.5*Math.tan(bend):0;
    const height=side*(k%2?(amplitude+pitch*Math.tan(bend))*.5:k===2?amplitude:0);
    for(let j=0;j<=rows;j++){
     const v=j/rows,ease=.0043*(1-v)*Math.sin(u*22+v*4);
     const [x,z]=arc(t+shift/(2.02*H),2.02+height+ease);
     const hem=.221+.009*Math.cos(u*11);
     p.setXYZ(j*(cols+1)+i,x,lerp(hem,upper-.003*(1-Math.cos(i*pi/4)),v),z);
    }
    if(i%8===0){
     const [x,z]=arc(t),r=ring.attributes.position;
     for(let k=0;k<r.count;k++)q.setXYZ(i/8*r.count+k,x+r.getX(k)*Math.cos(t*H)+r.getZ(k)*Math.sin(t*H),
      railY+r.getY(k),z-r.getX(k)*Math.sin(t*H)+r.getZ(k)*Math.cos(t*H));
    }
   }
   p.needsUpdate=q.needsUpdate=true;sheet.computeVertexNormals();eyes.computeVertexNormals();
  }
  // Keep conservative culling boxes for the entire sweep, even at rest.
  pose(1);
  for(const g of [sheet,eyes]){
   g.computeBoundingBox();g.boundingBox.expandByScalar(.085);
   g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  }
  pose(0);
  return {pose,closed:0,target:0};
 }
 function setPower(root,powered,dusk=0){
  const d=root.userData;
  d.powered=!!powered;d.feed.value=Number(!!powered);
  d.bulb.emissiveIntensity=powered?1.87:0;
  d.lettering.emissiveIntensity=powered?.057+.74*clamp(dusk):0;
  if(!powered)d.motor.running=false;
  const bounds=d.chair.userData.screenBounds;
  if(bounds){
   bounds.min.copy(d.chair.position).addScalar(-1);
   bounds.max.copy(d.chair.position).addScalar(1);
  }
 }
 function setDoor(root,value){
  const angle=clamp(value)*pi*.54,{v,w,base}=doors[0],leaf=root.userData.leaves[0];
  leaf.rotation.y=angle;leaf.position.set((Math.cos(angle)-1)*w/2,base,-v-Math.sin(angle)*w/2);
 }
 function advance(d,dt,visitor){
  const {motor,curtain}=d;
  let changed=false;
  if(motor.running&&d.powered){
   motor.time=Math.min(4,motor.time+dt);
   const phase=motor.time*2*pi*3;
   motor.wheel.rotation.set(phase,H,0,'YXZ');
   if(motor.pose)motor.pose(motor,motor.time*3);
   else{
    motor.needle.position.y=machineAt[1]+.044+.016*(1+Math.cos(phase));
    const rev=motor.time*3,t=clamp((rev%1-.66)/.29);
    const feed=Math.floor(rev)+t*t*(3-2*t);
    motor.sample.position.x=machineAt[0]+motor.direction*(.024-.004*feed);
   }
   if(motor.time>=4){motor.running=false;motor.time=0;motor.direction*=-1;}
   changed=true;
  }
  // Soft fabric gives way before a walker reaches it. Do not add an
  // invisible permanent wall across the entrance to the fitting area.
  if(visitor&&visitor.x>2.45&&visitor.z< -3.81){
   const dx=5.13-visitor.x,dz=visitor.z+6.48;
   const theta=Math.atan2(dz,dx)/H;
   if(Math.abs(Math.hypot(dx,dz)-2.02)<.47&&theta>.723-.705*curtain.closed-.147)curtain.target=0;
  }
  if(curtain.closed!==curtain.target){
   const travel=dt*.742;
   curtain.closed+=Math.max(-travel,Math.min(travel,curtain.target-curtain.closed));
   curtain.pose(curtain.closed);changed=true;
  }
  return changed;
 }
 let site=null;
 const local=new T.Vector3();
 function visitor(pos){
  if(!site||!pos||Math.abs(pos.y-F)>.86||Math.abs(pos.x-site.position.x)>7||Math.abs(pos.z-site.position.z)>7)return null;
  site.worldToLocal(local.copy(pos));
  return local.x> -5.13&&local.x<5.13&&local.z<0&&local.z> -6.48?local:null;
 }
 function interaction(pos){
  const p=visitor(pos);if(!p)return null;
  const d=site.userData,{motor,curtain}=d;
  if(p.x> -4.15&&Math.hypot(p.x-machineAt[0],p.z-machineAt[2])<1.38){
   return {label:!d.powered?'NO POWER':motor.running?'STOP SEWING':'TEST STITCH',fn:()=>{
    if(d.powered)motor.running=!motor.running;
   }};
  }
  if(p.x>2.43&&p.z< -4.12&&p.x<4.91){
   return {label:curtain.target?'OPEN CURTAIN':'DRAW CURTAIN',fn:()=>{curtain.target=1-curtain.target;}};
  }
  return null;
 }
 function update(dt,pos){
  if(!site)return;
  const d=site.userData;
  if(!d.motor.running&&!d.curtain.closed&&!d.curtain.target)return;
  advance(d,dt,visitor(pos));
 }
 function study(root,dt,index){
  const d=root.userData;
  if(index!==d.lastView){
   d.lastView=index;d.elapsed=0;
   if(index===3&&d.powered)d.motor.running=true;
   if(index===4)d.curtain.target=1;
   else d.curtain.target=0;
  }
  d.elapsed+=dt;
  if(index===4&&d.elapsed>2.6)d.curtain.target=0;
  return advance(d,dt);
 }
 function street(a){
  // Workshop only. The game already owns the sidewalk and upper flats.
  const rnd=random(641);
  a.box(0xb79f88,0,5.98,-.174,14.3,3.77,.344);
  for(let j=0;j<38;j++)for(let k=-22;k<=22;k++){
   const x=.314*k+.157*(j%2),y=4.147+j*.092;
   a.add(plane,'wood',[0x8f503a,0x854433,0x9e5a43,0x99523e][Math.floor(rnd()*4)],x,y,.002,.306,.084,1,stone);
  }
  for(const x of [-3.90,-1.30,1.30,3.90]){
   a.box(ink,x,6.29,.027,1.41,1.936,.044);
   for(const y of [5.27,7.31])a.box(0xd1b69b,x,y,.068,1.68,.142,.153);
   for(const y of [5.866,6.73])for(const s of sides)a.metal(0x495057,x+s*.314,y,.054,.572,.769,.034);
  }
  for(let j=0;j<9;j++)for(let k=-7;k<=7;k++)
   a.box([0x9c9893,0xaaa39b,0xb3a99c][Math.floor(rnd()*3)],k*1.18,.075,.59+j*1.18,1.174,.15,1.174);
  a.finish();
 }
 function build(room=null){
  const root=new T.Group(),solids=[],m=finishes(room);
  const a=batch(root,m,'Ink blue fascia and limewashed shell',1);
  const b=batch(root,m,'Displays, fittings and oak floorboards',2);
  const c=batch(root,m,'Garments, supplies and tools',3);
  frontage(a,b,solids,!!room);envelope(a,b,solids);display(b,c,solids);
  const review=!room||globalThis.VerveSite?.revision==='street';
  rail(b,c,solids,review);cutting(b,c,solids);store(b,c,solids);
  const motor=sewing(root,m,b,solids,review),curtain=fitting(root,m,b,solids);
  const leaves=[entry(batch(root,m,doors[0].name,1))];
  const seat=chair(batch(root,m,'Bentwood chair',2));
  for(const part of [a,b,c])part.finish();
  root.name=title;
  Object.assign(root.userData,{solids,leaves,chair:seat,motor,curtain,feed:m.feed,bulb:m.bulb,lettering:m.lettering});
  setPower(root,true);setDoor(root,0);
  if(!room){
   ShopGeometry.mirrorStudy(b.node,m.mirror,-6.421);
   street(batch(root,m,'Workshop context',1));
  }
  return root;
 }
 function windows(block,M,center){
  const glass=Glazing.surface(shopGlazing(false,null,true));
  glass.customProgramCacheKey=()=>'juniper-fixed-glass';
  const holder={...lrect(M,center-4.928,center+4.928,-.02,.092),y0:.667,h:3.153,
   block,glazing:true,parts:[],modified:new Map(),sashes:[]};
  block.bld.push(holder);(block.lightsGlazing||=[]).push(holder);
  for(const [x,w,lo,hi] of panes){
   const u=center+x;
   const part=partBox(lrect(M,u-w/2,u+w/2,.029,.041),lo,hi,'glass',glass);
   part.paneKey='juniper-'+holder.parts.length;part.side='W';holder.parts.push(part);
   const g=new T.PlaneGeometry(w,hi-lo).translate(u,(lo+hi)/2,-.035).applyMatrix4(M);
   if(!holder.glassProxy)g.aperture=holder.glassProxy={};
   collectBuildingProxy(block,architecturalGlass(true),g);
  }
  // The two transom beads share the aperture's frame proxy, so damage
  // and repairs survive the near-to-far switch on a single wide lite.
  for(const s of sides){
   const u=center+s*.685;
   holder.parts.push(partBox(lrect(M,u-.013,u+.013,-.028,.098),2.866,3.153,'frame',MAT.darkMetal));
   const g=new T.BoxGeometry(.026,.287,.126).translate(u,3.0095,-.035).applyMatrix4(M);
   if(!holder.frameProxy)g.aperture=holder.frameProxy={};
   collectBuildingProxy(block,MAT.darkMetal,g);
  }
 }
 function place(block,M,u0,u1,depth){
  const center=(u0+u1)/2,yaw=Math.atan2(M.elements[8],M.elements[10]),room=shopLightingRoom(M,u0,u1,depth);
  weatherCeilings.push({...lrect(M,u0,u1,-.08,depth),h:3.67});
  (block.shopFloors||=[]).push({...lrect(M,u0,u1,-.19,depth),y:F,y0:.148,h:F});
  const root=site=room.juniper=build(room),d=root.userData;
  root.position.copy(lpt(M,center,0));root.rotation.y=yaw;
  scene.add(root);root.updateMatrixWorld(true);
  if(globalThis.Retail)Retail.row(M,u0,u1,depth,F,[.28,3.34],[[-3.45,5.48,Retail.clothes[0]],[1.85,5.47,Retail.clothes[1]]]);
  windows(block,M,center);
  for(const [x0,x1,v0,v1,lo,hi] of d.solids)addRoomCollider(block,M,center+x0,center+x1,v0,v1,hi,lo);
  rememberShopGlass(M,center+3.649,center+4.591,6.421,room);
  for(const [x,y,z] of lamps){
   const p=lpt(M,center+x,-z);
   INTERIORS.emitters.push({x:p.x,y,z:p.z,colour:0xffdfb2,intensity:1.18,reach:5.69});
  }
  const {v,base,w,h}=doors[0],door=registerDoor(M,center,v,base,w,h,'glass');
  door.model=d.leaves[0];scene.add(door.model);syncDoorMesh(door);
  globalThis.CityView?.screen(door.model,new T.Box3().setFromObject(door.model).expandByScalar(w),1);
  scene.attach(d.chair);
  const {x,y,z}=d.chair.position;
  registerLooseFixture(d.chair,'seat',x,y,z,yaw+pi-.27,[.424,.922,.45],6.1);
  d.chair.userData.screenBounds=new T.Box3().setFromObject(d.chair);
  globalThis.CityView?.screen(d.chair,d.chair.userData.screenBounds,2);
  for(const node of root.children)globalThis.CityView?.screen(node,new T.Box3().setFromObject(node),node.userData.range);
  return root;
 }
 const layout={
  title,size:[10.6,4.1,6.65],span:8.1,build:()=>build(),lamps,advance:study,
  views:[
   ['Street',[0,1.72,9.62],[0,2.32,-.1],42],
   ['Entrance',[.47,1.72,-.28],[.55,1.43,-4.28],65],
   ['Reverse',[-1.12,1.71,-5.19],[1.12,1.31,-1.1],64],
   ['Stitch',[-3.763,1.34,-4.118],[-4.57,1.117,-3.497],37],
   ['Fitting',[2.12,1.62,-2.245],[3.832,1.415,-5.781],55],
   ['Rail',[-3.404,1.633,-4.388],[-1.941,1.704,-6.09],49],
   ['Linen',[-2.846,1.694,.947],[-3.071,1.522,-.66],48],
   ['Cutting',[-.259,1.54,-2.15],[1.157,1.091,-3.26],47]
  ],proof:[0,1,2,3]
 };
 return {layout,doors,place,setPower,setDoor,interaction,update};
})();
