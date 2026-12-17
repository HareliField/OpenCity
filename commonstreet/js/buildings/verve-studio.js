/* Verve Nail Studio, east frontage (3,5). Measured in metres with +Z
 * towards the pavement and origin at the door. The opposite views in
 * Coastal Renewal/References/verve-studio.png disagree about the desks.
 * Keep three facing pairs across the shop and the through aisle to stock.
 */
globalThis.VerveStudio=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,sides=[-1,1],F=.174,title='Verve Nail Studio';
 const bronze=0x4a3934,ink=0x332927,gold=0xd9ab6b,plum=0x724954,oak=0xb88760,
  sage=0xa5a389,rose=0xc58482,cream=0xf5eadb,white=0xffffff;
 const doors=[
  {x:0,v:.027,base:.175,w:1.289,h:2.60,name:'Street door'},
  {x:-.24,v:6.57,base:.175,w:1.10,h:2.19,name:'Stockroom door'}
 ];
 const desks=[-2.60,1.05,3.10],zDesk=-3.27;
 const lamps=desks.map(x=>[x,2.53,zDesk]).concat([[-2.75,2.68,-1.16],[2.75,2.68,-1.16],[0,2.72,-7.7]]);
 const panes=[];
 for(const s of sides)for(const [a,b] of [[.736,2.608],[2.676,4.54]]){
  panes.push([s*(a+b)/2,b-a,.308,2.786]);
  for(const t of sides)panes.push([s*(a+b)/2+t*((b-a)/4+.011),(b-a)/2-.022,2.86,3.255]);
 }
 panes.push([0,1.376,2.86,3.255]);
 const blank=[975,982,28,28],cloth=[4,136,248,246],grain=[260,136,504,246],
  limestone=[772,136,248,246],stone=[530,719,226,272],terry=[774,537,228,312],sign=[4,4,1016,118],hours=[5,393,498,221],
  coast=[520,398,218,302],label=[760,400,200,98],weave=[4,650,490,366];
 const {batch,grid,random,cube,plane}=ShopGeometry.create({blank,stone});
 // One atlas for the entire room. Wood fibres, limestone inclusions, slubs,
 // coast print, decals and sign faces are drawn from the editable palette.
 function atlas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const ctx=c.getContext?.('2d');if(!ctx)return null;
  const rand=random(3251);
  function rect(color,...a){ctx.fillStyle=color;ctx.fillRect(...a);}
  function text(color,str,x,y,font,w){
   ctx.fillStyle=color;ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,x,y,w);
  }
  rect('#fff',0,0,1024,1024);
  ctx.clearRect(0,0,1024,128);
  text('#fff',title,512,66,'108px Georgia, serif',996);
  for(let i=0;i<256;i++){
   rect(i%2?'#54483928':'#b58b651b',0,128+i,256,1);
   rect(i%2?'#42312127':'#e8d6c917',i,128,1,256);
  }
  for(let i=0;i<1400;i++){
   const y=rand()*242+135;
   ctx.beginPath();
   for(let j=0;j<=24;j++)ctx.lineTo(256+j*21.25,y+2.6*Math.sin(j*.42+y*.066)+rand()*.7);
   ctx.strokeStyle=i%3?'#4625100e':'#a3705320';ctx.lineWidth=.35+rand();ctx.stroke();
  }
  for(let i=0;i<13500;i++){
   rect(i%2?'#532a151b':'#97706e3c',769+rand()*249,129+rand()*252,rand()**4*5+1,rand()*2);
   if(i<4800)rect('#492d1f15',260+rand()*480,130+rand()*251,1+rand()**4*24,rand()*2);
  }
  // Fine matte plaster is nearly uniform. Visible inclusions stay outside
  // on the limestone. Terry gets a separate dense, two-scale loop pile.
  for(let i=0;i<9200;i++)rect('#98696008',516+rand()*238,717+rand()*278,rand()*5,rand()*3);
  for(let i=0;i<31000;i++){
   const x=769+rand()*239,y=531+rand()*325;
   rect('#90735753',x,y,rand()*1.65+1,2.2);
   rect('#ffffffaa',x+1,y+1,rand()+.63,1.2);
  }
  for(let y=640;y<1024;y++)rect(y%3?'#99785a20':'#583c293f',0,y,498,1);
  for(let x=0;x<498;x+=3)rect(x%2?'#8150334b':'#59382333',x,640,1,384);
  // Painted lettering follows the reference. No till or opening schedule
  // is registered for this business.
  ctx.clearRect(0,388,510,235);
  text('#fff','Hours',254,432,'italic 52px Georgia, serif',430);
  text('#fff','Mon – Sat    9 am – 7 pm',254,507,'38px Georgia, serif',482);
  text('#fff','Sun    10 am – 5 pm',254,564,'38px Georgia, serif',462);
  text('#644231','VERVE',860,444,'38px Georgia, serif',181);
  rect('#cbd8d7',515,390,230,318);rect('#8da5a6',515,524,230,180);
  for(let i=0;i<660;i++)rect('#fce2bf34',516+rand()*211,530+rand()*153,rand()*17,1.7);
  for(let x=0;x<230;x++){
   const cliff=464+x*.53+Math.sin(x*.07)*9+rand()*8;
   rect('#786558',515+x,cliff,1,708-cliff);
   const beach=568+46*Math.sin(x*.014)+rand()*3;
   rect('#dfc7a9',515+x,beach,1,708-beach);
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=8;return map;
 }
 function finishes(glass,mirror,room){
  const map=atlas();
  function surface(name,roughness,metalness=0,opts={},shade=true){
   const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...opts});
   mat.name=name;
   return room&&shade?roomLightMaterial(mat,room):mat;
  }
  const materials={
   wood:surface('Oak, limestone and eggshell',.63,0,{map,bumpMap:map,bumpScale:.00051}),
   fabric:surface('Woven upholstery',.92,0,{map,bumpMap:map,bumpScale:.0011,side:T.DoubleSide}),
   enamel:surface('Enamel, ceramic and polish',.24,.07,{map,side:T.DoubleSide}),
   metal:surface('Satin brass and bronze',.32,.57,{side:T.DoubleSide}),
   lettering:surface('Champagne leaf',.31,.34,{map,alphaTest:.33,emissive:0xffce8a},false),
   vinyl:surface('Window paint',.57,0,{map,alphaTest:.42,side:T.DoubleSide},false),
   bulb:surface('Opal shades and task lighting',.36,0,{emissive:0xffb970,side:T.DoubleSide},false),
   leaves:surface('Rubber fig and pothos',.44,0,{side:T.DoubleSide}),
   mirror:mirror||surface('Silvered arch',.065,.75),
   glass:glass||surface('Clear glass',.09,.41,{transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide})
  };
  // Soft spill from LED recesses, table shades and pendants supplements
  // the city light field between its samples. Use local room coordinates.
  const power=materials.current={value:1};
  for(const material of [materials.wood,materials.enamel]){
   const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>key+'-verve-spill';
   material.onBeforeCompile=(sh,renderer)=>{
    compile.call(material,sh,renderer);sh.uniforms.vervePower=power;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 studioPoint;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nstudioPoint=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec3 studioPoint;uniform float vervePower;')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 vp=vec3(abs(studioPoint.x),studioPoint.y,-studioPoint.z);
      float glow=0.;
      if(vp.x>4.4 && vp.y>1.03 && vp.y<2.2 && vp.z>2. && vp.z<5.82){
       float below=mod(2.196-vp.y,.391);
       glow=1.17*exp(-6.5*below-6.*abs(4.99-vp.x))*smoothstep(.0,.07,abs(vp.z-3.91));
      }
      if(vp.z>6.40 && vp.z<6.49 && vp.y>1.03){
       float rim=abs(length(vec2(vp.x-2.704,max(0.,vp.y-2.129)))-.55);
       glow=1.94*exp(-17.*rim);
      }
      float dx=min(abs(studioPoint.x+2.60),min(abs(studioPoint.x-1.05),abs(studioPoint.x-3.10)));
      if(vp.y>.94 && vp.y<1.27 && abs(vp.z-3.27)<.42){
       float offset=min(abs(studioPoint.x+2.80),min(abs(studioPoint.x-.85),abs(studioPoint.x-2.90)));
       glow=.63*exp(-8.*(offset*offset+pow(abs(vp.z-3.23),2.)));
      }
      if(vp.y<.18 && vp.z>0.){
       float dz=abs(vp.z-3.27);
       float contact=length(max(vec2(dx-.59,dz-.29),vec2(0.)));
       diffuseColor.rgb*=1.-.53*exp(-6.*contact);
       glow=.23*exp(-.51*(dx*dx+dz*dz));
      }
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.675,.36)*vervePower*glow;`);
   };
  }
  return materials;
 }
 // A soft pad with a rolled edge, rounded corners and crowned centre.
 const pad=grid(28,10,(u,v)=>{
  const power=x=>Math.sign(x)*Math.abs(x)**.56,ring=Math.sin(pi*v)**.53;
  return [.5*ring*power(Math.cos(2*pi*u)),-.5*power(Math.cos(pi*v)),-.5*ring*power(Math.sin(2*pi*u))];
 });

 function frontage(a,b,solids,city){
  const {box,metal,add}=a;
  box(plum,0,3.678,-.07,9.40,.844,.436,grain);
  for(const [y,w,h,d,col] of [[3.249,9.42,.064,.415,ink],[3.306,9.38,.045,.485,bronze],
   [3.352,9.34,.018,.39,gold],[3.997,9.34,.018,.39,gold],[4.043,9.37,.056,.49,bronze],[4.1,9.46,.06,.58,ink]])
   metal(col,0,y,.004,w,h,d);
  // The projecting gilded face has a shadow return against the frieze.
  add(plane,'vinyl',0x342323,.018,3.65,.151,5.64,.64,1,sign);
  add(plane,'lettering',0xffdd9e,0,3.675,.178,5.64,.64,1,sign);
  for(const s of sides){
   const x=4.89*s;
   box(0x978271,x,2.12,-.17,.62,3.94,.68,limestone);
   for(let i=0;i<8;i++)box([0xd5bfaa,0xdfcbb7,0xdcc3ae][i%3],x,.397+i*.494,-.18,.615,.484,.768,limestone);
   for(const [y,h,w] of [[.493,.68,.674],[.849,.043,.695],[3.61,.067,.668],[4.012,.178,.689],[4.119,.044,.715]])
    box(0xd1b59d,x,y,-.167,w,h,.82,limestone);
   const mid=s*2.635;
   metal(bronze,mid,.239,-.035,3.86,.134,.18);
   metal(ink,mid,.297,-.035,3.86,.024,.196);
   metal(bronze,s*2.642,1.547,-.035,.068,2.478,.125);
   for(const t of (city?[2.642]:[1.672,2.642,3.608]))metal(bronze,s*t,3.058,-.035,t===2.642?.068:.044,.395,.109);
   for(const [u,w] of [[.712,.048],[4.572,.064]])metal(bronze,s*u,1.714,-.035,w,3.083,.173);
   for(const t of [2.642,4.572,.712])b.metal(0x926f50,s*t,1.56,t===2.642?.028:.052,.009,2.45,.003);
   solids.push([x-.31,x+.31,-.218,.559,.15,4.1],
    [mid-1.93,mid+1.93,-.055,.125,F,.308],
    [s*.712-.024,s*.712+.024,-.051,.121,F,3.255],
    [s*2.642-.034,s*2.642+.034,-.027,.097,.308,3.255],
    [s*4.572-.032,s*4.572+.032,-.051,.121,F,3.255]);
  }
  metal(bronze,0,2.823,-.035,9.13,.074,.178);
  metal(gold,0,.172,-.027,1.33,.006,.214);
  solids.push([-4.58,4.58,-.054,.124,2.786,2.86],[-4.58,4.58,-.15,.29,3.255,4.10]);
  if(!city)for(const [x,w,lo,hi] of panes)add(plane,'glass',white,x,(lo+hi)/2,-.035,w,hi-lo);
 }
 function makeDoor(a,spec,jamb){
  const {metal,line,add}=a,{w,h}=spec;
  for(const s of sides){
   // Exterior stops close the weather gap without occupying the inside
   // return, where the heel of the leaf travels beyond a right angle.
   jamb.metal(bronze,spec.x+s*(w/2+.025),spec.base+h/2,.049-spec.v,.065,h,.024);
   metal(bronze,s*(w/2-.047),h/2,0,.094,h,.058);
   metal(0x7b604c,s*(w/2-.075),h/2,.030,.009,h,.003);
   const x=w/2-.05;
   line(gold,[x,.809,.103*s],[x,1.41,.103*s],.016);
   for(const y of [.857,1.361]){
    line(gold,[x,y,.027*s],[x,y,.104*s],.011);
    line(gold,[x,y,.027*s],[x,y,.038*s],.022);
   }
   line(gold,[x,.714,.028*s],[x,.714,.035*s],.019);
   metal(ink,x,.714,.036*s,.004,.019,.002);
  }
  metal(bronze,0,.082,0,w-.188,.164,.058);
  metal(bronze,0,h-.049,0,w-.188,.098,.058);
  metal(gold,0,.042,.031,w-.026,.067,.004);
  for(const y of [.23,h/2,h-.24]){
   const pin=spec.x-w/2;
   jamb.metal(bronze,pin-.029,spec.base+y,-spec.v,.048,.108,.013);
   line(0xad8156,[-w/2,y-.071,0],[-w/2,y+.071,0],.011);
  }
  add(plane,'glass',white,0,(h+.066)/2,0,w-.188,h-.262);
  return a.finish();
 }
 function walls(a,solids){
  const {box,metal}=a;
  box(0x8d694c,0,.16,-4.35,10.4,.026,9.08);
  box(0xf1e5d6,0,3.592,-4.405,10.4,.144,8.97);
  for(const s of sides){
   // The outer jamb used to share the plaster plane for the first 44 cm.
   box(0xe6c1ab,s*5.103,1.835,-4.43,.146,3.37,8.92);
   box(0x866958,s*5.192,1.835,-.255,.062,3.37,.49);
   box(0xc5927d,s*5.006,.238,-3.26,.048,.128,6.42);
   box(0xefcdb8,s*4.924,3.345,-3.28,.212,.35,6.45);
   solids.push([s*5.115-.085,s*5.115+.085,0,8.89,.15,3.52]);
  }
  // Stock room keeps its surveyed offset and the complete inward swing.
  const dx=doors[1].x;
  for(const [l,r] of [[-5.03,dx-.614],[dx+.614,5.03]]){
   box(0x9e9c81,(l+r)/2,1.835,-6.565,r-l,3.37,.17);
   box(0x676758,(l+r)/2,.24,-6.46,r-l,.132,.04);
   solids.push([l,r,6.48,6.65,.15,3.52]);
  }
  for(const s of sides){
   metal(bronze,dx+s*.604,1.845,-6.565,.020,3.35,.192);
   solids.push([dx+s*.604-.010,dx+s*.604+.010,6.469,6.661,F,3.52]);
  }
  metal(bronze,dx,2.41,-6.565,1.188,.06,.17);
  a.add(plane,'glass',white,dx,2.942,-6.565,1.188,1.004);
  metal(bronze,dx,3.482,-6.565,1.188,.076,.17);
  solids.push([dx-.594,dx+.594,6.48,6.65,2.38,3.52]);
  box(0xdbc4b4,0,1.835,-8.805,10.06,3.37,.17);
  solids.push([-5.03,5.03,8.72,8.89,.15,3.52]);
  for(const x of [-3.68,-1.48,1.48,3.68]){
   for(const s of sides)box(oak,x+s*.918,1.204,-8.47,.034,2.06,.476,grain);
   for(let i=0;i<5;i++){
    const y=.27+.487*i;
    box(oak,x,y,-8.47,1.802,.04,.47,grain);
    if(i===4)continue;
    for(let j=0;j<4;j++){
     const u=x+(j-1.5)*.43,h=.24+.051*((j+i)%3);
     box(i%2?0xc79765:0xe6d6c1,u,y+.02+h/2,-8.448,.40,h,.365,grain);
     a.add(plane,'wood',white,u,y+.02+h/2,-8.264,.127,.064,1,label);
    }
   }
   solids.push([x-.935,x+.935,8.23,8.708,F,2.24]);
  }
 }
 // Herringbone, 5:1 blocks. Each pair spans ten distinct courses.
 // Clip blocks at the room boundary, interpolating the grain with the cut.
 function floor(a){
  const rand=random(149),w=.148,L=5*w,unit=Math.SQRT1_2;
  function trim(poly,axis,edge,sign){
   const out=[];
   for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length];
    const inside=v=>(v[axis]-edge)*sign>0;
    if(inside(p))out.push(p);
    if(inside(p)!==inside(q)){
     const t=(edge-p[axis])/(q[axis]-p[axis]);
     out.push(p.map((v,k)=>v+(q[k]-v)*t));
    }
   }
   return out;
  }
  for(let j=-5;j<=5;j++)for(let i=-25;i<=25;i++)for(const turn of [false,true]){
   const x=unit*(2*i*w+L/2+w/2+(turn?w:0)),z=unit*(2*j*L+L/2-w/2+(turn?L:0))-4.4;
   if(Math.abs(x)>5.44||z>.4||z< -9.13)continue;
   let poly=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{
    const dx=unit*(L-.0013)*(u-.5),dz=unit*(w-.0013)*(v-.5),s=turn?-1:1;
    return [x+dx+s*dz,z+s*dx-dz,u,v];
   });
   for(const [axis,edge,sign] of [[0,-5.12,1],[0,5.12,-1],[1,-8.81,1],[1,.08,-1]]){
    if(poly.some(p=>(p[axis]-edge)*sign<0))poly=trim(poly,axis,edge,sign);
   }
   if(poly.length<3)continue;
   const g=new T.BufferGeometry(),index=[];
   for(let k=2;k<poly.length;k++)index.push(0,k-1,k);
   g.setAttribute('position',new T.Float32BufferAttribute(poly.flatMap(([x,z])=>[x,F,z]),3));
   g.setAttribute('uv',new T.Float32BufferAttribute(poly.flatMap(p=>p.slice(2)),2));
   g.setIndex(index);g.computeVertexNormals();
   const color=[0xe2b990,0xd2ab83,0xe4c19a,0xc49a72,0xd4ac86,0xcfab87][Math.floor(rand()*6)];
   a.add(g,'wood',color,0,0,0,1,1,1,[266,138+rand()*129,481,106]);
  }
 }
 // The top welt runs around a scooped back. Follow the same changing
 // profile for the inner upholstery, crown, outer cover and piping.
 function chair(a,w,d,sofa=false){
  const color=sofa?rose:a.node.userData.technician?0x8c875e:rose;
  const y=.315,depth=sofa?.111:.062,r=w/2-depth*.5,l=d/2-depth*.5;
  const arch=(u,off,h)=>{
   const t=(u-.5)*(sofa?4.25:3.47),c=Math.cos(t),k=1+.057*h;
   const height=sofa?.38+.18*c:.25+.27*Math.max(0,c)**.46;
   return [(r*k+off)*Math.sin(t),y+h*height,-(l*k+off)*c];
  };
  const profile=[[-.19,0],[-.46,.05],[-.53,.38],[-.51,.88],[-.41,.976],[0,1],[.41,.974],[.5,.88],[.52,.35],[.45,.03],[.19,0],[-.19,0]];
  const shell=grid(26,profile.length-1,(u,v,i,j)=>arch(u,profile[j][0]*depth,profile[j][1]));
  a.add(shell,'fabric',color,0,0,0,1,1,1,cloth);
  for(const end of [0,1]){
   const edge=grid(3,profile.length-1,(u,v,i,j)=>{
    const [r,h]=profile[j],q=1-u;
    const pt=arch(end,r*depth*q,h*q+.5*u);
    pt[2]+=.018*Math.sin(H*u);return pt;
   });
   a.add(edge,'fabric',color,0,0,0,1,1,1,cloth);
  }
  a.add(grid(26,5,(u,v)=>arch(u,.005*Math.cos(2*pi*v),1+.011*Math.sin(2*pi*v))),
   'fabric',color===rose?0xdfa49a:0xb1a37a,0,0,0,1,1,1,cloth);
  a.add(pad,'fabric',color,0,.377,.024,w-.067,.158,d-.065,cloth);
  a.add(pad,'fabric',color===rose?0xad706b:0x767052,0,.305,0,w-.097,.098,d-.096,cloth);
  for(const s of sides)for(const t of sides){
   const x=s*w*.36,z=t*d*.366;
   a.line(0x81503b,[x,.034,z],[x*.79,.319,z*.78],sofa?.033:.024,'wood');
   a.line(gold,[x,0,z],[x,.042,z],sofa?.032:.024,'wood');
  }
  if(sofa)a.add(pad,'fabric',0xf2d8b3,-.29,.584,-.042,.365,.386,.178,weave,[-.34,.25,.22]);
 }
 // Sweep the rolled edge of each sheet around a rounded rectangle.
 // Project the weave in metres instead of bunching it at the corners.
 function roundTray(w,d,r,rows,n=32){
  rows=[[d*.5,0],...rows];
  const surface=grid(n,rows.length-1,(u,v,i,j)=>{
   const [inset,y]=rows[j],t=2*pi*u;
   const x=Math.cos(t),z=-Math.sin(t);
   const edge=t=>Math.abs(t)<1e-8?0:Math.sign(t)*Math.abs(t)**r;
   return [(w*.5-inset)*edge(x),y,(d*.5-inset)*edge(z)];
  });
  const {position,uv}=surface.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getZ(i)/d);
  return surface;
 }
 function flex(b,x,z,top,offset){
  const lamp=offset<0,xx=x+offset,zz=z-.272;
  const inlet=lamp?.22:.103;
  b.turn('metal',bronze,xx,top,zz,[[.017,0],[.017,.002],[.011,.003],[.005,.003]],12);
  const curve=new T.CatmullRomCurve3([
   new T.Vector3(xx,top+.002,zz),new T.Vector3(xx+.012,top+.011,zz+.021),
   new T.Vector3(xx+.026,top+.007,zz+(lamp?.031:.068)),new T.Vector3(xx+.019,top+.010,z-inlet-(lamp?.012:.042)),
   new T.Vector3(xx,top+.011,z-inlet)
  ]);
  b.add(new T.TubeGeometry(curve,10,.0035,6),'enamel',bronze,0,0,0);
 }
 // Suki's prepared table, as seen from the client chair. This is fixed
 // equipment. Her ten live comparison samples stay at the side cabinet.
 function prepared(b,x,z,top){
  const silver=0xd5ccc2;
  b.add(roundTray(.496,.378,.23,[[0,0],[0,.005],[.004,.006],[.189,.006]]),
   'fabric',0xdf9e7e,x+.004,top,z+.079,1,1,1,weave);
  // Flatten the base of the pad and darken the touched corners of the
  // cover. The surface uses the existing weave and is independent of power.
  const rest=roundTray(.41,.123,.35,[[.009,0],[.002,.004],[0,.015],[.003,.04],[.013,.055],[.026,.06],[.0615,.061]]);
  const color=[],p=rest.attributes.position;
  for(let k=0;k<p.count;k++){
   const u=p.getX(k),h=p.getY(k);
   const wear=Math.max(0,(Math.abs(u)-.145)*16)*Math.max(0,1-h/.042);
   const tone=1-wear*(.46+.23*Math.cos(k*53.4));
   color.push(tone,tone,tone);
  }
  rest.setAttribute('color',new T.Float32BufferAttribute(color,3));
  b.add(rest,'fabric',0xc98a7a,x+.009,top+.006,z+.173,1,1,1,cloth);
  // Wipeable rolled rim with a flat recessed floor. Leave a separate
  // channel for each of the two pushers, the file and the closed nipper.
  const tx=x-.419,tz=z+.099;
  const tray=roundTray(.282,.26,.39,[[.008,0],[.002,.007],[0,.019],[.002,.021],
   [.004,.020],[.006,.010],[.012,.003],[.13,.003]]);
  b.add(tray,'metal',0xb4a596,tx,top,tz);
  b.add(cube,'fabric',0xf6d7a7,tx,top+.005,tz+.079,.171,.004,.028,terry);
  for(const s of sides){
   const v=tz+.016+s*.016;
   b.line(silver,[tx-.093,top+.007,v],[tx+.083,top+.007,v],.004);
   b.line(0xb5a28e,[tx-.041,top+.007,v],[tx+.032,top+.007,v],.0041);
   for(let k=-4;k<=4;k++){
    const xx=tx+.008*k;
    b.line(silver,[xx-.0006,top+.007,v],[xx+.0006,top+.007,v],.00425);
   }
   b.metal(silver,tx+.088,top+.008,v,.023,.003,.012,[0,0,.20]);
   b.metal(silver,tx-.097,top+.007,v,.017,.003,.009);
   const hinge=[tx-.056,top+.007,tz-.056];
   const bow=new T.CatmullRomCurve3([new T.Vector3(tx-.08,top+.007,tz-.056+s*.002),
    new T.Vector3(...hinge),new T.Vector3(tx+.033,top+.007,tz-.056+s*.034),
    new T.Vector3(tx+.078,top+.007,tz-.056+s*.027)]);
   b.add(new T.TubeGeometry(bow,10,.004,6),'metal',silver,0,0,0);
  }
  b.line(gold,[tx-.056,top+.003,tz-.056],[tx-.056,top+.012,tz-.056],.006);
  for(const [i,col] of [0xcc674f,0x622936,0x218c88].entries()){
   const cx=x+.042+(i-1)*.078,cz=z-.199;
   b.add(roundTray(.052,.052,.4,[[.003,0],[0,.005],[0,.045],[.004,.048],[.026,.048]],16),
    'enamel',col,cx,top,cz);
   b.line(ink,[cx,top+.048,cz],[cx,top+.098,cz],.016);
   b.metal(gold,cx,top+.005,cz+.026,.041,.002,.0006);
  }
 }
 function desk(a,b,x,solids,index,review){
  const z=zDesk,top=.949;
  a.box(0xa89785,x,.84,z,1.222,.117,.592);
  a.box(cream,x,.849,z,1.209,.108,.624);
  if(review){
   a.add(roundTray(1.28,.65,.135,[[.004,0],[0,.005],[0,.043],[.005,.048],[.325,.048]],56),
    'enamel',cream,x,.901,z,1,1,1,stone);
   flex(b,x,z,top,-.514);flex(b,x,z,top,.425);
   // Access panel on the customer side below the rounded lip.
   a.box(0xcdb6a5,x,.841,z+.314,.688,.108,.005);
   a.box(cream,x,.841,z+.318,.681,.101,.006);
   b.metal(gold,x,.843,z+.331,.111,.009,.009);
   for(const s of sides)b.metal(gold,x+s*.048,.843,z+.324,.008,.008,.012);
  }else a.add(cube,'enamel',cream,x,.925,z,1.28,.048,.65,stone);
  for(const s of sides){
   const center=x+s*.48;
   a.box(0x8e7259,center,.224,z,.232,.10,.531);
   a.box(0xcfc0af,center,.580,z,.26,.642,.591);
   a.box(cream,center,.58,z+.303,.254,.63,.017);
   for(const [y,h] of [[.446,.364],[.71,.15],[.845,.111]]){
    a.box(cream,center,y,z-.306,.253,h-.006,.024);
    const yp=y+(h>.2?.118:0);
    b.metal(gold,center,yp,z-.343,.133,.013,.013);
    for(const t of sides)b.metal(gold,center+t*.047,yp,z-.331,.012,.012,.026);
   }
   solids.push([center-.13,center+.13,-z-.312,-z+.318,F,.901]);
  }
  solids.push([x-.64,x+.64,-z-.325,-z+.325,.79,top]);
  // Controls are on the technician side. The hood is hollow right through
  // to the removable violet tray and keeps its front opening unobstructed.
  const u=x+.425;
  b.add(cube,'enamel',0xb2a3b9,u,top+.006,z,.225,.012,.203);
  const hood=grid(18,8,(a,v,i,j)=>{
   const t=pi*a,q=[-.097,-.105,-.113,-.113,-.091,.091,.114,.114,.101][j];
   const k=[.81,.81,.86,.945,1,1,.945,.81,.81][j];
   const r=t=>Math.sign(t)*Math.abs(t)**.64;
   return [.125*k*r(Math.cos(t)),.115*k*r(Math.sin(t)),q];
  });
  b.add(hood,'enamel',0xfff9f1,u,top,z);
  b.add(cube,'enamel',0x56485a,u,top+.114,z-.047,.046,.005,.021);
  for(const t of sides)b.line(gold,[u+t*.039,top+.109,z-.044],[u+t*.039,top+.118,z-.044],.008);
  const ready=review&&index===1;
  if(ready)prepared(b,x,z,top);
  if(!review||index!==2){
   if(!ready)b.add(cube,'fabric',0xdab099,x-.016,top+.003,z+.035,.498,.006,.348,weave);
   if(!ready)b.turn('enamel',0xd88f81,x-.147,top+.006,z+.094,[[0,0],[.048,0],[.06,.005],[.073,.018],[.079,.031],[.082,.06],[.081,.065],[.078,.067],[.076,.065],[.072,.035],[.062,.017],[.045,.007],[0,.007]],32);
   // Terry roll, bound end and the exposed spiral of folded cloth.
   const tx=ready?x-.266:x+.074,tz=ready?z-.190:z+.061;
   const roll=grid(22,11,(u,v)=>{
    const t=2*pi*v,r=.048+.002*Math.sin(u*30)+.001*Math.sin(7*t+u*71)+.003*Math.cos(u*9.75);
    return [(u-.5)*.204,ready?Math.max(-.045,r*Math.cos(t)):r*Math.cos(t),r*Math.sin(t)];
   });
   b.add(roll,'fabric',0xffead0,tx,top+(ready?.045:.056),tz,1,1,1,terry);
   if(!ready)b.add(pad,'fabric',0xfce5c6,tx,top+.017,tz-.035,.208,.021,.104,terry);
   for(const s of sides){
    const spiral=grid(54,4,(u,v)=>{
     const r=.004+u*.038+.011*v,t=5.6*pi*u;
     return [s*(.103+.003*Math.sin(pi*v)),ready?Math.max(-.045,r*Math.cos(t)):r*Math.cos(t),r*Math.sin(t)];
    });
    b.add(spiral,'fabric',0xf4dcbf,tx,top+(ready?.045:.056),tz,1,1,1,terry);
   }
  }
  const ax=x-.514,az=z-.146;
  const A=[ax,top+.057,az],B=[ax-.028,top+.367,az],C=[ax+.258,top+.532,az+.081];
  b.turn('metal',gold,ax,top,az,[[0,0],[.084,0],[.084,.024],[.078,.03],[.022,.03],[.016,.069]],18);
  b.line(gold,A,B,.012);b.line(gold,B,C,.010);
  if(review){
   // The mains lead goes through the foot and along the back of both
   // brass arms, with a little slack around the knuckle.
   const wire=new T.CatmullRomCurve3([
    new T.Vector3(ax,top+.028,az-.019),new T.Vector3(ax-.016,top+.187,az-.016),
    new T.Vector3(ax-.028,top+.353,az-.029),new T.Vector3(ax-.012,top+.388,az-.028),
    new T.Vector3(ax+.113,top+.453,az+.023),new T.Vector3(C[0],C[1],C[2]-.019)
   ]);
   b.add(new T.TubeGeometry(wire,21,.0029,6),'enamel',bronze,0,0,0);
   for(const [xx,y,zz] of [B,C]){
    b.line(bronze,[xx,y,zz+.024],[xx,y,zz+.026],.007);
    b.metal(gold,xx,y,zz+.0261,.009,.0015,.0002,[0,0,.51]);
   }
  }
  for(const [xx,y,zz] of [B,C]){
   b.line(0x835832,[xx,y,zz-.021],[xx,y,zz+.021],.019);
   b.line(gold,[xx,y,zz-.024],[xx,y,zz+.024],.011);
  }
  const r=[-.13,0,.39];
  b.turn('metal',gold,...C,[[.092,-.125],[.09,-.092],[.079,-.061],[.056,-.036],[.026,-.032],[.022,.014],[0,.014]],18,r);
  b.turn('bulb',cream,...C,[[0,-.122],[.087,-.122]],18,r);
  solids.push([ax-.085,ax+.43,-az-.24,-az+.085,top,top+.554]);
  if(review&&index!==0)return;
  // Brush cup, applicators, lotion pump, polish and sample pots.
  const bx=x-.35;
  b.turn('glass',white,bx,top,z+.04,[[.032,0],[.04,.107],[.034,.107],[.028,.008]],18);
  b.turn('metal',gold,bx,top,z+.04,[[.034,0],[.034,.009],[.031,.01]],18);
  b.turn('metal',gold,bx,top,z+.04,[[.04,.105],[.04,.108],[.036,.108]],18);
  for(let j=0;j<13;j++){
   const t=2*pi*j/13;
   b.line(0xe3d4bb,[bx+.032*Math.cos(t),top+.009,z+.04+.032*Math.sin(t)],
    [bx+.04*Math.cos(t),top+.106,z+.04+.04*Math.sin(t)],.0017,'enamel');
  }
  for(let k=0;k<7;k++){
   const i=k-3,y=top+.158+(k%3)*.025;
   const p=[bx+i*.018,y,z+.04+.026*Math.cos(k*5.23)];
   b.line(k%2?ink:0xdec5b0,[bx+i*.004,top+.011,z+.04],p,.004);
   b.line(k%2?gold:bronze,p,[p[0]+i*.002,y+.021,p[2]],.0043);
  }
  b.turn('enamel',0xe3c0a5,bx-.103,top,z+.157,[[.033,0],[.033,.109],[.017,.119],[.015,.134],[.006,.135],[.006,.159]],12);
  b.box(cream,bx-.091,top+.16,z+.157,.043,.007,.011);
  for(let j=0;j<3;j++){
   const cx=x+.04+j*.072;
   b.turn('enamel',[0x894035,0xeaa8a9,0xa24554][(j+index)%3],cx,top,z-.22,[[.023,0],[.024,.042],[.016,.047]],10);
   b.line(ink,[cx,top+.047,z-.22],[cx,top+.093,z-.22],.014);
  }
 }

 // Broad leaves curve over the main vein. Smaller trailing stems share
 // the same blade shape and use a changing angle between successive nodes.
 const blade=grid(4,4,(u,v)=>{
  const a=u*2-1,w=Math.sin(v*pi)**.69;
  return [a*w*.34,.19*Math.sin(pi*v)+.095*w*Math.abs(a)-.16*v**4,v];
 });
 function plant(a,x,y,z,size,seed){
  const rand=random(seed),r=.236*size,h=.456*size;
  a.turn('wood',0xc3ab91,x,y,z,[[.76*r,0],[r,h*.86],[r,h],[.91*r,h],[.91*r,.88*h]],18);
  a.turn('wood',0x46372e,x,y,z,[[0,.924*h],[.91*r,.924*h]],16);
  for(let j=0;j<3;j++){
   const dx=size*(j-1)*.209,dz=size*(rand()-.5)*.245,dy=(1.86-j*.29)*size;
   a.line(0x765034,[x,y+h*.90,z],[x+dx,y+dy,z+dz],.015*size,'wood');
   for(let k=0;k<8;k++){
    const t=.24+k*.108,length=size*(.37+.143*rand());
    let angle=k*2.392+j*1.21;
    if(Math.abs(x)>4.7&&Math.sin(angle)*x>0)angle=-angle;
    if(z<-6&&Math.cos(angle)<0)angle=pi-angle;
    a.add(blade,'leaves',[0x304727,0x466038,0x415b2d,0x597238][(j+k)%4],
     x+dx*t,y+.9*h+t*(dy-.9*h),z+dz*t,length*.94,length,length,blank,[-.18-.69*t+rand()*.46,angle,.15*rand()]);
   }
  }
 }
 function mirror(a,x){
  // Brass shadow gap, light band and a continuous silvered arch.
  const arch=(w,h)=>grid(24,1,(u,v)=>{
   const angle=pi*(1-u);
   return [w*Math.cos(angle),v*(h+w*Math.sin(angle)),0];
  });
  for(const [w,z,m,c] of [[.57,-6.439,'metal',bronze],[.545,-6.433,'bulb',cream],
    [.527,-6.427,'metal',gold],[.507,-6.421,'mirror',white]])
   a.add(arch(w,1.06),m,c,x,1.069,z);
 }
 const polish=[0xe0af9c,0xf6bea9,0xe5a68f,0xdb9a98,0xbc6670,0xc74960,0xaa364c,0x782734,0x91304d,0x73334e,0x552b40,0x3c2434];
 function retail(a,b,solids,stationOnly=false){
  const rand=random(4007);
  for(const s of sides){
   if(stationOnly&&s>0)break;
   const x=4.776*s;
   a.box(0x766c58,x,.247,-3.86,.422,.146,4.36);
   a.box(0x706f5e,x,.644,-3.86,.465,.706,4.485);
   a.box(cream,x-s*.034,1.017,-3.86,.556,.046,4.58);
   solids.push([x-.278-s*.034,x+.278-s*.034,1.57,6.15,F,1.04]);
   for(let j=0;j<9;j++){
    const z=-1.87-j*.4975;
    a.box(sage,x-s*.243,.644,z,.024,.692,.492);
    b.metal(gold,x-s*.275,.949,z,.027,.014,.144);
   }
   for(let j=0;j<3;j++){
    const y=1.414+.391*j;
    for(const side of sides){
     const cz=-3.91+side*.957;
     a.box(0xcea57b,x+s*.138,y,cz,.232,.041,1.844,grain);
     b.add(cube,'bulb',cream,x+.058*s,y-.023,cz,.012,.006,1.812);
     if(j===2)continue;
     for(let k=0;k<25;k++){
      const z=cz-.848+k*.0705,off=(s+1)*3+j*7+(side+1)*5;
      const body=polish[(Math.floor(k*.48)+off)%12],cap=k<10?cream:ink;
      const bx=x+.124*s,base=y+.0205;
      b.turn('enamel',body,bx,base,z,[[.022,0],[.022,.052],[.013,.056]],7);
      b.turn('enamel',cap,bx,base,z,[[.013,.056],[.013,.112],[0,.112]],6);
     }
    }
   }
   for(const z of [-2.48,-5.34]){
    const px=x+s*.119;
    plant(b,px,2.2165,z,.366,642+Math.floor(rand()*100));
    for(let j=-1;j<=1;j++){
     let last=[px,2.383,z];
     const count=9+Math.floor(rand()*7);
     for(let k=0;k<count;k++){
      const t=k/count;
      const v=[px-s*(.194+.041*Math.sin(k*.7+j)),2.39-k*.083,z+.041*Math.sin(.66*k)+.162*j*(1+t*.47)];
      b.line(0x576834,last,v,.003,'leaves');
      const size=(.18+.096*rand())*(1.13-.43*t);
      b.add(blade,'leaves',[0x34501c,0x526d28,0x698537,0x839442][Math.floor(rand()*4)],...v,
       size,size,size,blank,[.67+.48*rand(),-s*((j+k)%2?.54:2.61),rand()-.5]);
      last=v;
     }
    }
   }
   for(let k=0;k<5;k++){
    const z=-2.354-k*.109,h=k%2?.176:.214;
    b.turn('enamel',k%2?0xe8d9c2:cream,x-s*.035,1.04,z,[[.038,0],[.038,h-.03],[.019,h-.021],[.019,h]],10);
    b.line(gold,[x-s*.035,1.04+h,z],[x-s*.035,1.056+h,z],.021);
   }
   if(stationOnly)continue;
   const mx=s*2.704;
   mirror(a,mx);
   a.box(oak,mx,.231,-6.22,2.13,.114,.346,grain);
   a.box(0x817b68,mx,.641,-6.227,2.18,.71,.436);
   for(let i=-1;i<=1;i++){
    a.box(sage,mx+.723*i,.64,-5.993,.717,.694,.032);
    b.metal(gold,mx+.723*i,.935,-5.954,.167,.015,.032);
   }
   a.box(cream,mx,1.016,-6.201,2.24,.048,.539);
   solids.push([mx-1.12,mx+1.12,5.9315,6.47,F,1.04]);
   plant(b,mx+.793*s,1.04,-6.202,.42,447+s);
   const f=mx-s*.78;
   a.box(0x906245,f,2.017,-6.435,.41,.57,.056,grain);
   a.box(cream,f,2.017,-6.404,.388,.545,.009);
   a.add(plane,'wood',white,f,2.017,-6.397,.284,.394,1,coast);
  }
 }
 // Same cabinet and shelf inventory, aligned to a worker at street datum.
 // The central 1.6 m of counter is reserved for Suki's swatch fan.
 function inspectStation(station){
  const root=new T.Group(),m=finishes(),a=batch(root,m,'Verve · sample counter',2);
  retail(a,a,[],true);a.finish();
  const dx=244-station.x,dz=335.7-station.z,co=Math.cos(station.yaw),si=Math.sin(station.yaw);
  root.position.set(dx*co-dz*si,-(station.y??F),dx*si+dz*co);
  root.rotation.y=H-station.yaw;
  root.name='Verve · left polish wall';
  m.bulb.emissiveIntensity=1.72;
  return root;
 }
 function fittings(a,b,solids){
  for(const x of desks){
   a.line(gold,[x,2.946,zDesk],[x,3.52,zDesk],.008);
   a.line(gold,[x,3.49,zDesk],[x,3.52,zDesk],.072);
   a.turn('metal',gold,x,2.94,zDesk,[[.046,-.028],[.046,.02],[0,.02]],14);
   a.turn('bulb',cream,x,2.72,zDesk,[[.179,0],[.177,.097],[.144,.156],[.094,.189],[.041,.204],[0,.205]],24);
   for(let k=0;k<30;k++){
    const t=pi*k/15,pt=(r,h)=>[x+r*Math.cos(t),2.72+h,zDesk+r*Math.sin(t)];
    b.line(0xdcb689,pt(.18,0),pt(.178,.097),.0023);
    b.line(0xdcb689,pt(.178,.097),pt(.14,.164),.0023);
   }
  }
  for(const x of [-4,-1.37,1.37,4])for(const z of [-1.055,-5.37,-7.774]){
   a.line(bronze,[x,3.498,z],[x,3.52,z],.083);
   a.line(cream,[x,3.49,z],[x,3.498,z],.067,'bulb');
  }
  const table=-1.583;
  a.line(cream,[table,.638,-.754],[table,.667,-.754],.282,'enamel');
  a.line(gold,[table,.614,-.754],[table,.639,-.754],.281);
  for(const s of sides)for(const t of sides)a.line(gold,[table+s*.16,F,-.754+t*.16],[table+s*.16,.615,-.754+t*.16],.012);
  b.box(cream,table,.684,-.754,.19,.034,.264,grain,[0,.32,0]);
  b.add(plane,'wood',white,table,.702,-.754,.18,.249,1,coast,[-H,.32,0]);
  solids.push([table-.282,table+.282,.472,1.036,F,.703]);
  plant(a,-4.042,F,-.74,1.036,843);
  solids.push([-4.30,-3.786,.494,.986,F,2.22]);
  const x=3.714;
  a.box(oak,x,.562,-.672,1.246,.776,.516,grain);
  for(const s of sides)a.box(sage,x+.307*s,.581,-.397,.603,.695,.038);
  a.box(cream,x,.973,-.672,1.30,.046,.553);
  solids.push([x-.65,x+.65,.395,.949,F,.996]);
  plant(a,3.365,.996,-.672,.391,15);
  a.line(gold,[4.029,.996,-.675],[4.029,1.016,-.675],.111);
  a.line(gold,[4.029,1.016,-.675],[4.029,1.36,-.675],.013);
  a.turn('bulb',cream,4.029,1.247,-.675,[[.171,0],[.114,.206]],24);
 }

 function setPower(root,powered,dusk=0){
  const d=root.userData;
  d.powered=!!powered;
  d.current.value=Number(!!powered);
  d.bulb.emissiveIntensity=powered?1.72:0;
  d.lettering.emissiveIntensity=powered?.065+Math.max(0,Math.min(dusk,1))*.83:0;
  d.decal.visible=!d.paintedPane?.damage?.missing;
  // Loose seats can travel outside the shop. Track their current positions
  // on the same 300 ms tick that refreshes room lighting.
  for(const seat of d.chairs){
   const bounds=seat.userData.screenBounds;
   if(bounds){
    bounds.min.copy(seat.position).addScalar(-1);
    bounds.max.copy(seat.position).addScalar(1);
   }
  }
 }
 function setDoor(root,value){
  const angle=Math.max(0,Math.min(1,value))*pi*.54;
  root.userData.leaves.forEach((node,i)=>{
   const {x,v,w,base}=doors[i];
   node.rotation.y=angle;
   node.position.set(x+(Math.cos(angle)-1)*w/2,base,-v-Math.sin(angle)*w/2);
  });
 }
 function build(room=null){
  const root=new T.Group(),city=!!room,solids=[],chairs=[];
  const m=finishes(city?shopGlazing(false,null,true):null,city?shopGlazing(true):null,room);
  const shell=batch(root,m,'Limestone, transoms and shop shell',1);
  const fitted=batch(root,m,'Cabinetry and stations',2);
  const close=batch(root,m,'Products, instruments and brass fittings',3);
  const parquet=batch(root,m,'Herringbone oak',2);
  const lettering=batch(root,m,'Window hours',2);
  lettering.add(plane,'vinyl',white,1.613,1.574,-.026,1.173,.518,1,hours);
  frontage(shell,close,solids,city);walls(shell,solids);
  floor(parquet);retail(fitted,close,solids);fittings(fitted,close,solids);
  const bench=batch(root,m,'Waiting settee',2);
  chair(bench,1.427,.74,true);
  bench.finish().position.set(-2.799,F,-.826);
  bench.node.rotation.y=.286;
  solids.push([-3.622,-1.982,.269,1.406,F,1.063]);
  desks.forEach((x,i)=>{
   desk(fitted,close,x,solids,i,!city||globalThis.VerveSite?.revision==='street');
   for(const s of sides){
    const a=batch(root,m,(s<0?'Technician':'Client')+' chair '+(i+1),2);
    a.node.userData.technician=s<0;
    chair(a,.551,.521);
    const node=a.finish();node.position.set(x,F,zDesk+s*.767);
    node.rotation.y=s<0?0:pi;
    chairs.push(node);
   }
  });
  const leaves=doors.map(spec=>makeDoor(batch(root,m,spec.name,1),spec,shell));
  for(const a of [shell,fitted,close,parquet,lettering])a.finish();
  root.name=title;
  Object.assign(root.userData,{solids,chairs,leaves,current:m.current,bulb:m.bulb,lettering:m.lettering,decal:lettering.node.children[0]});
  setPower(root,true);setDoor(root,0);
  if(!city){
   ShopGeometry.mirrorStudy(fitted.node,m.mirror,-6.421);
   // Workshop-only context. The block supplies its own upper masonry and paving.
   const a=batch(root,m,'Surrounding pavement and first floor',1);
   const rand=random(439);
   a.box(0xae9889,0,5.964,-.18,13.6,3.72,.344);
   for(let j=0;j<42;j++)for(let k=-22;k<=22;k++){
    const x=.308*k+.154*(j%2),y=4.151+j*.087;
    a.add(plane,'wood',[0x91523e,0x8b4e3e,0xa0644f,0x995c45][Math.floor(rand()*4)],x,y,.002,.297,.079,1,stone);
   }
   for(const x of [-3.90,-1.30,1.30,3.90]){
    a.box(ink,x,6.40,.027,1.40,1.936,.044);
    for(const y of [5.38,7.42])a.box(0xd1b69b,x,y,.068,1.68,.142,.153);
    for(const y of [5.972,6.83])for(const s of sides)a.metal(0x495057,x+s*.314,y,.054,.572,.769,.034);
   }
   for(let j=0;j<10;j++)for(let k=-9;k<=9;k++)
    a.box([0x9c9893,0xaaa39b,0xb3a99c][Math.floor(rand()*3)],k*1.18,.075,.59+j*1.18,1.174,.15,1.174);
   a.finish();
  }
  return root;
 }
 // Fixed, individually replaceable 12 mm panes. The same holder supplies
 // walker, contact solver, breakage, weather details and far geometry.
 function windows(block,M,center,root){
  const material=Glazing.surface(shopGlazing(false,null,true));
  material.customProgramCacheKey=()=>'verve-fixed-glass';
  const holder={...lrect(M,center-4.55,center+4.55,-.02,.092),y0:.308,h:3.255,
   block,glazing:true,parts:[],modified:new Map(),sashes:[]};
  block.bld.push(holder);(block.lightsGlazing||=[]).push(holder);
  for(const [x,w,lo,hi] of panes){
   const bounds=lrect(M,center+x-w/2,center+x+w/2,.029,.041);
   const p=partBox(bounds,lo,hi,'glass',material);
   p.paneKey='verve-'+holder.parts.length;p.side='E';
   holder.parts.push(p);
   if(x>0&&x<2&&lo<1)root.userData.paintedPane=p;
   const g=new T.PlaneGeometry(w,hi-lo).translate(center+x,(lo+hi)/2,-.035).applyMatrix4(M);
   if(!holder.glassProxy)g.aperture=holder.glassProxy={};
   collectBuildingProxy(block,architecturalGlass(true),g);
  }
  for(const s of sides)for(const x of [1.672,3.608]){
   const u=center+s*x;
   holder.parts.push(partBox(lrect(M,u-.022,u+.022,-.0195,.0895),2.86,3.255,'frame',MAT.darkMetal));
   const g=new T.BoxGeometry(.044,.395,.109).translate(u,3.0575,-.035).applyMatrix4(M);
   if(!holder.frameProxy)g.aperture=holder.frameProxy={};
   collectBuildingProxy(block,MAT.darkMetal,g);
  }
 }
 function place(block,M,u0,u1,depth){
  const center=(u0+u1)/2,yaw=Math.atan2(M.elements[8],M.elements[10]);
  const room=shopLightingRoom(M,u0,u1,depth+2.24);
  weatherCeilings.push({...lrect(M,u0,u1,-.08,depth+2.24),h:3.67});
  (block.shopFloors||=[]).push({...lrect(M,u0,u1,-.19,depth+2.24),y:F,y0:.148,h:F});
  const root=room.verve=build(room),d=root.userData;
  root.position.copy(lpt(M,center,0));root.rotation.y=yaw;
  scene.add(root);root.updateMatrixWorld(true);
  globalThis.Retail?.row(M,u0,u1,depth,F,[2.86,1.89],[[4.53,3.7,{name:'Coral polish',price:7}],[4.53,5,{name:'Rose polish',price:9}]]);
  windows(block,M,center,root);
  for(const [x0,x1,v0,v1,lo,hi] of d.solids)addRoomCollider(block,M,center+x0,center+x1,v0,v1,hi,lo);
  rememberShopGlass(M,center-3.27,center+3.27,6.421,room);
  for(const [x,y,z] of lamps){
   const p=lpt(M,center+x,-z);
   INTERIORS.emitters.push({x:p.x,y,z:p.z,colour:0xffdfb8,intensity:1.11,reach:5.9});
  }
  for(const x of desks){
   const p=lpt(M,center+x,-zDesk);
   INTERIORS.emitters.push({x:p.x,y:1.356,z:p.z,colour:0xffedcf,intensity:.32,reach:1.37,display:true});
  }
  for(const [i,{x,v,base,w,h}] of doors.entries()){
   const door=registerDoor(M,center+x,v,base,w,h,'glass');
   door.model=d.leaves[i];scene.add(door.model);syncDoorMesh(door);
   globalThis.CityView?.screen(door.model,new T.Box3().setFromObject(door.model).expandByScalar(w),1);
  }
  for(const node of d.chairs){
   scene.attach(node);
   const {x,y,z}=node.position;
   registerLooseFixture(node,'seat',x,y,z,yaw+(node.userData.technician?0:pi),[.576,.841,.544],8);
   node.userData.screenBounds=new T.Box3().setFromObject(node);
   globalThis.CityView?.screen(node,node.userData.screenBounds,2);
  }
  for(const node of root.children)globalThis.CityView?.screen(node,new T.Box3().setFromObject(node),node.userData.range);
  return root;
 }
 const layout={
  title,size:[10.4,4.1,8.89],span:8.4,build:()=>build(),lamps,
  views:[
   ['Street',[0,1.72,9.48],[0,2.22,-.1],43],
   ['Entrance',[-.07,1.69,-.91],[.16,1.42,-4.4],65],
   ['Stations',[3.81,1.66,-1.57],[-1.2,1.11,-3.84],58],
   ['Reverse',[-3.57,1.68,-5.49],[.12,1.33,-.77],61],
   ['Tools',[1.567,1.345,-2.094],[1,1.074,-3.29],46],
   ['Stock',[-.14,1.62,-5.49],[-.21,1.44,-7.98],62]
  ],proof:[0,1,3,4]
 };
 return {layout,doors,place,setDoor,setPower,inspectStation};
})();
