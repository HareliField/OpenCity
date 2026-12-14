/* CS01 · optional estate study. The street fleet remains the authority
 * for dimensions, tyre size, steering and body dynamics. Local +Z nose.
 * Follow Targets/estate-views for the glazing, split head restraints and
 * rubber waist trim. Section and mounting dimensions are artistic estimates.
 * Load before the first vehicle is built, in the review scene only. */
globalThis.EstateReview=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,sides=[-1,1],white=0xffffff;
 const paint=0,glass=1,trim=2,rubber=0x252628,black=0x15171a,chrome=0xa6aaa9,
  tan=0x8c7763,charcoal=0x393c40;
 const fittings=new T.MeshStandardMaterial({vertexColors:true,metalness:.20,roughness:.54});
 fittings.name='Estate · weather seals, woven door cards and satin rails';
 const unit=new T.BoxGeometry(),up=new V(0,1,0);
 // A continuous shell at distance, the exact same indexed faces on the
 // individual hinges up close. Faces acquire their owner as they are made.
 // Closed rings with shared vertices. Both the aperture and the rounded
 // outer edge continue around the upholstered opening without endcaps.
 function ring(steps,profile,point){
  const xyz=[],uv=[],ids=[];
  for(let j=0;j<profile;j++)for(let i=0;i<steps;i++){
   const next=(i+1)%steps,upper=(j+1)%profile;
   const a=j*steps+i,b=j*steps+next,c=upper*steps+i,d=upper*steps+next;
   xyz.push(...point(i*2*pi/steps,j*2*pi/profile));uv.push(i/steps,j/profile);
   ids.push(a,b,c,c,b,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);
  return g;
 }
 const curve=(x,a)=>Math.sign(x)*Math.abs(x)**a;
 function pillow(cols,rows,power){
  const g=new T.SphereGeometry(1,cols,rows),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setXYZ(i,curve(p.getX(i),power),curve(p.getY(i),power),curve(p.getZ(i),power));
  return g;
 }
 const mirror=pillow(16,8,.59);
 function builder(){
  const xyz=[],uv=[],color=[],owners=new Map(),tint=new T.Color();
  const smooth=[];
  let bins;
  function part(name){
   if(!owners.has(name))owners.set(name,Array.from({length:6},()=>[]));
   bins=owners.get(name);
  }
  part('Frame');
  function vertex(p,m,col,u,v){
   xyz.push(...p);
   // Door reveals and handles are geometry. Sample only the unlettered
   // edge of the fleet's vertical dirt gradient on the metal skins.
   uv.push(m===paint?.007:u,m===paint?p[1]/2.4:v);
   tint.setHex(col).convertSRGBToLinear();color.push(tint.r,tint.g,tint.b);
  }
  function add(g,m,col,x,y,z,w=1,h=1,d=1,q=null){
   const base=xyz.length/3,{position,uv}=g.attributes,p=new V(),scale=new V(w,h,d),offset=new V(x,y,z);
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).multiply(scale);
    if(q)p.applyQuaternion(q);
    vertex(p.add(offset).toArray(),m,col,uv.getX(i),uv.getY(i));
   }
   for(const i of g.index.array)bins[m].push(i+base);
  }
  function box(col,x,y,z,w,h,d,m=trim,angle=0){
   add(unit,m,col,x,y,z,w,h,d,angle?new T.Quaternion().setFromAxisAngle(new V(1,0,0),angle):null);
  }
  function beam(col,a,b,w,d=w,m=trim){
   const v=new V(...b).sub(new V(...a)),h=v.length(),p=v.clone().multiplyScalar(.5).add(new V(...a));
   add(unit,m,col,p.x,p.y,p.z,w,h,d,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function sheet(m,col,points,out,normal){
   const base=xyz.length/3,[a,b,c]=points.map(p=>new V(...p));
   const reverse=b.sub(a).cross(c.sub(a)).dot(new V(...out))<0;
   for(let i=0;i<4;i++){
    vertex(points[i],m,col,i%2,i>>1);
    if(normal)smooth.push([base+i,normal(...points[i]).normalize()]);
   }
   for(const i of reverse?[0,2,1,1,2,3]:[0,1,2,1,3,2])bins[m].push(base+i);
  }
  function finish(){
   const geo=new T.BufferGeometry(),sections=new Map();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
   function index(g,bins){
    const ids=[];
    bins.forEach((list,m)=>{if(list.length)g.addGroup(ids.length,list.length,m);for(const i of list)ids.push(i);});
    g.setIndex(ids);
    g.boundingBox=new T.Box3();
    const p=new V();
    for(const i of ids)g.boundingBox.expandByPoint(p.fromBufferAttribute(geo.attributes.position,i));
    g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
   }
   index(geo,Array.from({length:6},(_,m)=>[...owners.values()].flatMap(o=>o[m])));
   geo.computeVertexNormals();
   for(const [i,n] of smooth)geo.attributes.normal.setXYZ(i,n.x,n.y,n.z);
   for(const [name,bins] of owners){
    const g=new T.BufferGeometry();
    for(const [key,a] of Object.entries(geo.attributes))g.setAttribute(key,a);
    index(g,bins);sections.set(name,g);
   }
   return {geo,sections};
  }
  return {part,add,box,beam,sheet,finish};
 }

 const apron=.925,belt=.947,rail=1.402;
 function flank(b,s,side){
  const {part,box,beam,sheet,add}=b,suffix=side<0?'L':'R',normal=[side,0,0];
  const W=s.W/2,arch=s.wr+.098;
  // A slight draw around the arch fades into the same curved steel on
  // both sides of the door cut. Compute its normal in metres, independently
  // of the differing row intervals over the wheel and on the long flank.
  const wall=(y,z)=>{
   const dist=Math.hypot(y-s.wr,Math.abs(z)-s.wb)-arch;
   const flare=Math.max(0,1-Math.abs(dist)/.109);
   return W-.034*((y-.66)/.39)**2+.018*flare*flare;
  };
  const draw=(x,y,z)=>new V(side*.002,wall(y-.001,z)-wall(y+.001,z),wall(y,z-.001)-wall(y,z+.001));
  const waist=z=>belt-Math.max(0,z-apron)*.091;
  const foot=z=>Math.abs(z)>2.17?.266:s.gc+.065;
  // Keep the rear wheel opening under the rear door. The liner remains
  // fixed while the short painted lip at the trailing edge swings with it.
  const bays=[['Frame',-2.343,-1.198],['DoorRear'+suffix,-1.191,-.257],
   ['DoorFront'+suffix,-.25,.896],['Frame',.903,2.341]];
  for(const [name,lo,hi] of bays){
   part(name);
   const cuts=[lo,hi];
   for(const axle of [-s.wb,s.wb]){
    for(const sign of sides)for(const d of [.016,.105]){
     const z=axle+sign*(arch+d);if(z>lo&&z<hi)cuts.push(z);
    }
    for(let j=0;j<=20;j++){
     const z=axle+arch*Math.cos(j*pi/20);
     if(z>lo&&z<hi)cuts.push(z);
    }
   }
   cuts.sort((a,b)=>a-b);
   for(let i=1;i<cuts.length;i++){
    const z0=cuts[i-1],z1=cuts[i],inside=Math.abs(Math.abs((z0+z1)/2)-s.wb)<arch;
    const edge=z=>Math.abs(Math.abs(z)-s.wb)<=arch+1e-6?s.wr+Math.sqrt(Math.max(0,arch**2-(Math.abs(z)-s.wb)**2)):foot(z);
    const row=(z,t)=>{
     const y=edge(z)+(waist(z)-edge(z))*t;
     return [side*wall(y,z),y,z];
    };
    const a=row(z0,0),c=row(z1,0),d=row(z0,1),e=row(z1,1);
    for(const t of [0,.14,.45,.82]){
     const u=t===0?.14:t===.14?.45:t===.45?.82:1;
     sheet(paint,white,[row(z0,t),row(z1,t),row(z0,u),row(z1,u)],normal,draw);
    }
    const inset=p=>[side*.764,p[1],p[2]];
    sheet(trim,black,[a,c,inset(a),inset(c)],[0,-1,0]);
    sheet(trim,rubber,[inset(a),inset(c),inset(d),inset(e)],[-side,0,0]);
    sheet(paint,white,[d,e,inset(d),inset(e)],[0,1,0]);
    if(i===1||i===cuts.length-1){
     for(const [p,q,t] of [[a,d,-1],[c,e,1]])if(p[2]===lo||p[2]===hi)
      sheet(trim,black,[p,q,inset(p),inset(q)],[0,0,t]);
    }
    if(inside){
     const roll=([x,y,z],k)=>[x+side*.003,y+(y-s.wr)*k,z+(z-Math.sign(z)*s.wb)*k];
     sheet(trim,charcoal,[roll(a,0),roll(c,0),roll(a,.047),roll(c,.047)],normal);
    }
   }
   const mid=(lo+hi)/2;
   beam(rubber,[side*.855,waist(lo)-.134,lo],[side*.855,waist(hi)-.134,hi],.019,.021);
   const left=Math.max(lo,-.862),right=Math.min(hi,.864);
   if(right>left)box(charcoal,side*.85,.446,(left+right)/2,.018,.029,right-left);
   if(name==='Frame')continue;
   // Recessed armrest and pull are inside the door return at |X|=.764.
   const front=name.startsWith('DoorFront'),z=front?mid:-.568,w=front?1.08:.553;
   box(tan,side*.754,.625,z,.020,.46,w);
   box(rubber,side*.751,.891,mid,.026,.072,hi-lo);
   box(black,side*.734,.738,z+.079,.024,.055,.106);
   box(charcoal,side*.709,.600,z,.078,.049,.332);
   box(black,side*.852,.877,lo+.145,.039,.053,.154);
   box(charcoal,side*.875,.884,lo+.145,.014,.017,.136);
   if(front){
    beam(black,[side*.818,.941,.791],[side*.903,1.003,.791],.042,.058);
    const turn=new T.Quaternion().setFromAxisAngle(up,side*.18);
    add(mirror,trim,rubber,side*.934,1.032,.807,.107,.068,.058,turn);
    add(mirror,trim,black,side*.926,1.032,.769,.098,.060,.025,turn);
    add(mirror,trim,0x94a0a9,side*.921,1.032,.749,.087,.051,.009,turn);
   }
  }
  part('Frame');
  // Rubber seals at the parting lines block light while allowing the
  // door leaves to rotate clear of the fixed skins.
  for(const [z,low] of [[-1.1945,.692],[-.2535,.261],[.8995,.261]])
   box(black,side*.779,(low+.949)/2,z,.034,.949-low,.015);
  box(black,side*.79,.229,0,.101,.064,1.796);
  for(const axle of [-s.wb,s.wb]){
   // Steel wheelhouse behind the swept tyre. No floor spans the wheel.
   const edge=t=>[side*.453,s.wr+Math.sin(t)*arch,axle+Math.cos(t)*arch];
   for(let j=0;j<20;j++){
    const a=edge(j*pi/20),c=edge((j+1)*pi/20);
    sheet(trim,black,[a,c,[side*.772,a[1],a[2]],[side*.772,c[1],c[2]]],[0,-1,0]);
   }
   box(black,side*.451,.476,axle,.012,.523,.824);
  }
  for(let n=0;n<8;n++)box(black,side*.851,.875,-2.219+n*.022,.014,.056,.011);
  if(side<0){
   box(black,-.855,.68,-1.985,.014,.168,.19);
   box(white,-.862,.68,-1.985,.004,.159,.181,paint);
  }
 }

 // The front and back screen jambs bridge the cowl and roof. The two
 // cargo quarter lights remain on the car when the rear doors open.
 function sideLights(b,side){
  const {part,beam,sheet}=b,suffix=side<0?'L':'R';
  const base=.96,top=1.386,point=(z,y)=>[side*(.81-.068*(y-base)/(top-base)),y,z];
  part('Frame');
  for(const [lo,hi,w] of [[-2.274,-2.135,.088],[-1.177,-1.115,.065],[-.254,-.254,.06],[.985,.545,.075]]){
   const a=point(lo,.929),c=point(hi,1.414);
   beam(white,a,c,.075,w,paint);
   beam(rubber,[a[0]-side*.05,...a.slice(1)],[c[0]-side*.05,...c.slice(1)],.045,w);
  }
  for(const [id,l,r,a,c] of [['Cargo',-2.23,-1.205,-2.094,-1.146],
    ['Rear',-1.14,-.28,-1.074,-.28],['Front',-.224,.944,-.224,.505]]){
   const p=point(l,base),q=point(r,base),u=point(a,top),v=point(c,top);
   part('Glass'+id+suffix);
   sheet(glass,white,[p,q,u,v],[side,0,0]);
   part(id==='Cargo'?'Frame':'Door'+id+suffix);
   for(const [from,to] of [[p,u],[u,v],[v,q],[q,p]])beam(black,from,to,.036,.033);
   if(id==='Cargo')beam(rubber,point(-1.63,base),point(-1.568,top),.027,.031);
  }
 }

 function upper(b){
  const {part,box,beam,sheet}=b;
  part('Frame');
  function roof(x,z){return [x,1.46-.039*(x/.767)**4-.016*((z+.794)/1.39)**4,z];}
  for(const z of [-2.17,-1.48,-.79,-.10]){
   for(let i=-6;i<6;i++){
    const x=i*.128,y=x+.128;
    sheet(paint,white,[roof(x,z),roof(y,z),roof(x,z+.69),roof(y,z+.69)],[0,1,0],
     (x,y,z)=>new V(.156/.767*(x/.767)**3,1,.064/1.39*((z+.794)/1.39)**3));
   }
  }
  for(const s of sides){
   box(white,s*.74,rail,-.79,.063,.048,2.76,paint);
   box(chrome,s*.766,1.402,-.79,.014,.013,2.753);
   box(chrome,s*.612,1.528,-.848,.032,.024,1.636);
   for(const i of [-1,0,1])beam(chrome,[s*.612,1.422,-.848+i*.887],[s*.612,1.527,-.848+i*.802],.047,.046);
  }
  for(const [name,z1,z2] of [['Windshield',1.019,.579],['RearGlass',-2.317,-2.165]]){
   const face=name==='Windshield'?1:-1;
   const p=(s,top)=>[s*(top?.724:.783),top?1.399:.941,top?z2:z1];
   part(name);
   sheet(glass,white,[p(-1,false),p(1,false),p(-1,true),p(1,true)],[0,0,face]);
   part('Frame');
   for(const t of [false,true])beam(black,p(-1,t),p(1,t),.035,.039);
   for(const s of sides)beam(rubber,p(s,false),p(s,true),.035,.038);
   const y=face>0?.976:.982,z=face>0?1.018:-2.321;
   for(const x of face>0?[-.4,.30]:[0]){
    beam(black,[x-.17,.941,z],[x+.026,y,z],.016);
    box(rubber,x+.02,y,z,.42,.012,.017);
   }
  }
  box(white,0,1.413,.570,1.508,.052,.051,paint);
  box(white,0,1.411,-2.152,1.506,.051,.054,paint);
  box(black,0,1.317,-2.149,.342,.159,.036);
  box(rubber,0,1.275,-2.178,.352,.055,.026);
 }

 function ends(b,s){
  const {part,box,sheet,beam}=b;
  part('Frame');
  box(rubber,0,.244,0,.88,.074,4.607);
  box(black,0,.276,.02,1.515,.038,1.693);
  box(black,0,.754,-1.585,1.52,.041,1.476);
  box(black,0,.525,.858,1.51,.465,.071);
  box(black,0,.559,-1.181,.88,.367,.048);
  // Pressed cowl and inner wings. Bonnet lifts from a transverse hinge.
  box(white,0,.921,.966,1.57,.051,.153,paint);
  box(black,0,.918,1.046,1.435,.031,.043);
  box(black,0,.803,2.327,1.447,.034,.036);
  for(const side of sides){
   const wing=(z,t)=>[side*(.649+.164*t),.949-.091*(z-.925)-.002*t,z];
   sheet(paint,white,[wing(1.028,0),wing(1.028,1),wing(2.341,0),wing(2.341,1)],[0,1,0]);
   beam(black,[side*.649,.922,1.041],[side*.649,.803,2.335],.042,.025);
  }
  part('Bonnet');
  for(let i=-6;i<6;i++){
   const hood=(i,z)=>[i*.108,.965-.091*(z-.925)-.016*(i/6)**4,z];
   sheet(paint,white,[hood(i,1.044),hood(i+1,1.044),hood(i,2.338),hood(i+1,2.338)],[0,1,0],
    x=>new V(.064/.648*(x/.648)**3,1,.091));
  }
  part('Frame');
  for(const sign of sides){
   const front=sign>0,z=sign*2.314;
   box(white,0,front?.536:.614,z,1.622,front?.556:.67,.067,paint);
   box(rubber,0,.366,sign*2.343,1.703,.156,.157);
   box(charcoal,0,.407,sign*2.346,1.714,.033,.164);
   box(black,0,.298,sign*2.331,1.592,.042,.141);
   for(const t of sides)box(rubber,t*.834,.366,sign*2.182,.066,.156,.267);
   const y=front?.362:.65,plateZ=sign*(front?2.424:2.357);
   box(black,0,y,plateZ,.435,.132,.023);
   const p=(a,t)=>[a*sign*.208,y+t*.053,plateZ+sign*.014];
   sheet(5,white,[p(-1,-1),p(1,-1),p(-1,1),p(1,1)],[0,0,sign]);
  }
  box(black,0,.628,2.357,.69,.315,.032);
  for(let i=-4;i<=4;i++)box(charcoal,0,.629+i*.031,2.381,.675,.009,.027);
  for(let i=-3;i<=3;i++)box(charcoal,i*.091,.629,2.379,.007,.277,.019);
  for(const t of sides){
   box(charcoal,0,.628+t*.156,2.387,.705,.018,.029);
   box(charcoal,t*.58,.631,2.362,.458,.312,.064);
   const lens=(col,m,x,y,z,w,h)=>{
    const p=(a,b)=>[x+Math.sign(z)*a*w/2,y+b*h/2,z];
    sheet(m,col,[p(-1,-1),p(1,-1),p(-1,1),p(1,1)],[0,0,z]);
   };
   lens(white,3,t*.520,.631,2.396,.316,.273);
   lens(0xe08b31,trim,t*.747,.585,2.404,.108,.114);
   lens(0xdfd7c2,trim,t*.747,.717,2.404,.108,.132);
   box(rubber,t*.742,.7,-2.353,.149,.484,.063);
   for(const y of [.518,.619,.879])lens(white,4,t*.742,y,-2.391,.131,.085);
   lens(0xede1d1,trim,t*.742,.705,-2.391,.131,.073);
   lens(0xff8c2c,trim,t*.742,.784,-2.391,.131,.077);
   beam(black,[t*.655,.446,-2.352],[t*.655,.934,-2.352],.011);
  }
  box(black,0,.831,-2.36,.305,.046,.043);
 }

 // Separate cabin mesh for the near tier. Clone the object hierarchy only.
 // Seat cushions have a rounded shoulder, two bolsters and a stitched insert.
 let furnished;
 function cabin(){
  if(furnished)return furnished.clone();
  const b=builder(),{add,box,beam}=b;
  const pad=pillow(12,6,.51);
  const headrest=ring(24,10,(a,t)=>{
   const r=curve(Math.cos(t),.74),x=curve(Math.cos(a),.51),y=curve(Math.sin(a),.51);
   return [(.109+.039*r)*x*(1-.042*y),(.078+(.037+.006*y)*r)*y,
    .057*curve(Math.sin(t),.75)-.012*y-.009*x*x];
  });
  const cushion=(col,x,y,z,w,h,d,angle=0)=>add(pad,trim,col,x,y,z,w/2,h/2,d/2,
   new T.Quaternion().setFromAxisAngle(new V(1,0,0),angle));
  for(const side of sides){
   const x=.394*side;
   for(const [z,base] of [[.185,.430],[-.736,.430]]){
    const front=z>0;
    for(const t of sides){
     box(charcoal,x+t*.172,base-.061,z,.044,.118,.436);
     cushion(0x786656,x+t*.204,base+.046,z,.096,.137,.469);
     cushion(0x76604d,x+t*.20,base+.32,z-.238,.101,.493,.133,-.16);
    }
    cushion(tan,x,base+.041,z,.413,.127,.453);
    cushion(0x897865,x,base+.316,z-.236,.418,.504,.132,-.16);
    for(let j=-3;j<=3;j++){
     box(0x715d4e,x+j*.046,base+.104,z,.002,.002,.263);
     box(0x715d4e,x+j*.046,base+.328,z-.173,.002,.283,.002,trim,-.16);
    }
    // Split padded head restraints. Keep the aperture open on both sides.
    const u=z-.286,h=base+.696;
    for(const t of sides){
     box(chrome,x+t*.085,h-.126,u,.013,.087,.013);
     cushion(charcoal,x+t*.085,h-.146,u,.042,.016,.048);
    }
    add(headrest,trim,tan,x,h,u);
    if(front){
     box(black,x-side*.257,.468,z-.086,.038,.122,.054);
     box(0xaa422e,x-side*.257,.533,z-.086,.034,.017,.05);
    }
   }
   beam(rubber,[side*.698,1.299,-.248],[side*.713,.337,-.296],.022,.047);
   box(charcoal,side*.695,1.294,-.25,.066,.086,.074);
   box(0xb2a18b,side*.385,1.353,.524,.531,.029,.18,trim,.14);
   for(const z of [.108,-.872])box(tan,side*.675,1.361,z,.04,.026,.182);
  }
  cushion(tan,0,.472,-.737,.372,.129,.44);
  cushion(tan,0,.744,-.976,.372,.489,.136,-.16);
  box(0x393735,0,.803,-1.697,1.465,.044,1.106);
  box(0x978673,0,1.408,-.803,1.453,.041,2.668);
  box(0xd5cbad,0,1.378,-.201,.14,.023,.085);
  box(black,0,1.335,.507,.034,.11,.036);
  cushion(rubber,0,1.262,.487,.231,.079,.052);
  box(chrome,0,1.262,.461,.208,.058,.008);
  // Padded dash, glove box, heater, instrument cowl and manual selector.
  cushion(charcoal,0,.786,.725,1.502,.219,.328);
  box(rubber,0,.604,.772,1.442,.21,.203);
  box(black,0,.679,.661,.341,.373,.112);
  box(charcoal,0,.395,.453,.262,.221,.428);
  for(let j=0;j<5;j++)box(0x595b5d,0,.783+j*.015,.55,.212,.006,.033);
  const dial=new T.CylinderGeometry(1,1,1,18).rotateX(pi/2);
  for(const x of [-.105,0,.105])add(dial,trim,0x4e4945,x,.637,.587,.034,.034,.043);
  box(rubber,0,.424,.216,.183,.111,.184);
  beam(charcoal,[0,.436,.237],[0,.647,.219],.027);
  cushion(black,0,.657,.219,.064,.075,.065);
  cushion(rubber,.387,.863,.611,.413,.188,.171);
  for(const x of [.304,.465]){
   add(dial,trim,black,x,.851,.526,.067,.067,.018);
   beam(0xef9c45,[x,.851,.512],[x-.031,.884,.512],.005);
  }
  beam(rubber,[.39,.699,.663],[.39,.848,.394],.066);
  const node=furnished=new T.Group();node.name='Taupe cabin · split head restraints, cargo deck and instruments';
  const threads=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const p=(64*j+i)*4,value=213+((i^j)&1)*18+(i*31+j*11)%23;
   threads[p]=threads[p+1]=threads[p+2]=value;threads[p+3]=255;
  }
  const weave=new T.DataTexture(threads,64,64,T.RGBAFormat);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,3);
  weave.minFilter=T.LinearMipmapLinearFilter;weave.generateMipmaps=true;weave.needsUpdate=true;
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,map:weave});
  const inside=new T.Mesh(b.finish().geo,cloth);inside.name='Bench, front seats, roof lining and controls';
  inside.receiveShadow=true;node.add(inside);
  const wheel=builder();
  wheel.add(new T.TorusGeometry(.166,.014,8,32),trim,rubber,0,0,0);
  wheel.box(charcoal,0,0,0,.322,.041,.027);
  wheel.box(black,0,0,-.01,.156,.078,.039);
  const rim=new T.Mesh(wheel.finish().geo,cloth);
  rim.name='Steering wheel';rim.position.set(.39,.848,.394);rim.rotation.x=.37;node.add(rim);
  return node.clone();
 }
 function build(s){
  const b=builder();
  for(const sign of sides){flank(b,s,sign);sideLights(b,sign);}
  upper(b);ends(b,s);
  const result=b.finish();
  for(const [name,g] of result.sections){
   if(name.startsWith('Door'))g.userData.hinge=[name.endsWith('R')?.842:-.842,.728,name.startsWith('DoorFront')?.892:-.261];
   if(name==='Bonnet')g.userData.hinge=[0,.947,1.044];
  }
  const h=s.L/2,pr=carProfile(s);
  return {...result,s,pr,zg0:-h+s.tr,zg1:-h+s.tr+s.rg,zg2:h-s.hood-s.ws,zg3:h-s.hood,zB:-.254,
   fittings,cabin,quarters:['GlassCargoL','GlassCargoR']};
 }
 // Share the wheel batch and its existing model selector. Only the estate
 // tyre gets the siping and subdued shoulder reflections in this study.
 function tyreFinish(mesh,tiles){
  mesh.geometry.setAttribute('wheelTile',tiles);
  const material=mesh.material.clone(),tile=CARSPEC.volvo240.wheelTile;
  // Rear-view proxy cylinders borrow this material without a tile atlas.
  material.defaultAttributeValues={wheelTile:[-1]};
  material.customProgramCacheKey=()=>'estate-tread-'+tile;
  material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>',
    '#include <common>\nattribute float wheelTile;varying vec4 estateTyre;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nestateTyre=vec4(position,wheelTile);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
    '#include <common>\nvarying vec4 estateTyre;')
    .replace('#include <tonemapping_fragment>',`if(abs(estateTyre.w-${tile.toFixed(1)})<.25){
      float x=abs(estateTyre.x);
      float grooves=smoothstep(.001,.0035,abs(x-.039))*smoothstep(.001,.003,x);
      float cuts=abs(fract(atan(estateTyre.z,estateTyre.y)*9.5493+x*7.)-.5);
      float rib=mix(.55,1.,smoothstep(.035,.125,cuts));
      gl_FragColor.rgb*=mix(.21,.51,grooves*rib);
     }
     #include <tonemapping_fragment>`);
  };
  mesh.material=material;
 }
 return {build,cabin,tyreFinish};
})();
