/* Coached for Verve Street. See Blender Sources/Coastal Renewal/References/coastal-coupe.png.
 * Original section drawings in metres, road at y=0, nose +z. The sport chassis, wheel
 * transforms, plate, drive train and service joints belong to the existing car. */
globalThis.CoastalCoupe=(()=>{
 const T=THREE,PI=Math.PI,TAU=PI*2,lerp=T.MathUtils.lerp;
 const review=()=>!!globalThis.VerveSite&&!VerveSite.closed;
 const charcoal=0x282829,seal=0x181819,black=0x101113,nickel=0xb3b3ac;
 const finishes=[
  {paint:0x711b29,cloth:0x494745,trim:0x363534,rim:0xc9c7bd,spokes:5},
  {paint:0x174448,cloth:0x866c51,trim:0x574636,rim:0xb7ada1,spokes:7},
  {paint:0xb7afa0,cloth:0x34393d,trim:0x343334,rim:0x83868a,spokes:6}
 ];
 const axis=(n,a=0,b=1)=>Array.from({length:n+1},(_,k)=>lerp(a,b,k/n));
 const line=(p,q,t)=>p.map((x,i)=>lerp(x,q[i],t));
 const join=(...rows)=>rows.flatMap((row,i)=>i?row.slice(1):row);
 // One indexed mesh per finish and moving part. Preserve crease normals at a
 // separate patch boundary, share vertices along a continuous stamped surface.
 function surfaces(){
  const xyz=[],rgb=[],uv=[],idx=[],caps=[],color=new T.Color();
  function grid(us,vs,point,ink=0xffffff){
   const start=xyz.length/3,w=us.length;
   color.setHex(ink).convertSRGBToLinear();
   for(let j=0;j<vs.length;j++)for(let i=0;i<w;i++){
    const u=us[i],v=vs[j],p=point(u,v);
    xyz.push(p[0],p[1],p[2]);
    uv.push(p[3]??i/(w-1),p[4]??j/(vs.length-1));
    rgb.push(color.r,color.g,color.b);
    if(i&&j){
     const k=start+i+j*w;
     idx.push(k-w-1,k-w,k,k-w-1,k,k-1);
    }
   }
  }
  function band(points,ink){
   grid(axis(points[0].length-1,0,points[0].length-1),axis(points.length-1,0,points.length-1),
    (i,j)=>points[Math.round(j)][Math.round(i)],ink);
  }
  function silverFace(rings,ink){
   band(rings,ink);
   // Fan across the convex 1 mm inner rim. Omit its repeated seam
   // vertex and follow the loop opposite the band's inner edges.
   const seam=xyz.length/3-1,first=seam+1-rings[0].length;
   for(let i=first+1;i+1<seam;i++)caps.push(first,i,i+1);
  }
  function box(x,y,z,w,h,d,ink){
   const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
   const levels=[y-h/2,y+h/2].map(t=>[[a,t,c],[b,t,c],[b,t,e],[a,t,e]]);
   for(let i=0;i<4;i++)band(levels.map(row=>[row[i],row[(i+1)%4]]),ink);
   for(const [p,q,r,s] of levels)band([[p,q],[s,r]],ink);
  }
  function bead(points,r,ink,n=5){
   const rows=[];
   let previous;
   for(let i=0;i<points.length;i++){
    const v=new V3().fromArray(points[Math.min(i+1,points.length-1)]).sub(new V3().fromArray(points[Math.max(0,i-1)])).normalize();
    const ref=previous||(Math.abs(v.y)<.9?new V3(0,1,0):new V3(0,0,1));
    const a=new V3().crossVectors(v,ref).normalize(),b=new V3().crossVectors(a,v);
    previous=b;
    rows.push(axis(n,0,TAU).map(t=>new V3().fromArray(points[i]).addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t)).toArray()));
   }
   band(rows,ink);
  }
  function mesh(parent,name,material,dent=false){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();
   // Keep every original vertex normal, UV and breakaway index span.
   if(caps.length)geo.setIndex(idx.concat(caps));
   const node=new T.Mesh(geo,material);
   node.name=name;node.castShadow=node.receiveShadow=!material.transparent;
   node.userData.coachwork=dent;
   if(material.userData.lacquer)node.userData.lacquer=true;
   parent.add(node);return node;
  }
  return {grid,band,silverFace,box,bead,mesh,get count(){return xyz.length/3;}};
 }
 function group(parent,name){
  const node=new T.Group();node.name=name;parent.add(node);return node;
 }
 function curve(rows){
  // Cubic Hermite ordinates. Each row gives station, height and slope.
  return z=>{
   let i=1;while(i<rows.length-1&&z>rows[i][0])i++;
   const [a,p,f]=rows[i-1],[b,q,g]=rows[i],d=b-a,t=clamp((z-a)/d,0,1);
   return lerp(p,q,t*t*(3-2*t))+t*(1-t)*d*((1-t)*f-t*g);
  };
 }
 const deck=curve([[-2.1,.895,.04],[-1.8,.906,0],[-.6,.866,-.028],[.72,.832,-.02],[1.40,.804,-.126],[1.84,.708,-.24],[2.10,.625,-.44]]);
 const width=curve([[-2.1,.87,.3],[-1.43,.94,0],[0,.918,0],[1.39,.94,0],[2.10,.865,-.34]]);
 const crown=curve([[-1.82,.906,.255],[-.87,1.221,.154],[-.43,1.25,0],[-.065,1.225,-.217],[.72,.832,-.53]]);
 const belt=z=>deck(z)-.012;
 const shoulder=z=>width(z)-.088;
 const sill=z=>.17+.06*clamp((-z-1.06)/1.04,0,1);
 const latch=-.695,hinge=.742;
 // Sections are dimensioned outward from each axle centre. The lining ends at
 // the inner wing, leaving a real opening through to the underside of the car.
 function* coachwork(shell,spec,m){
  const skin=surfaces(),rubber=surfaces(),bright=surfaces(),liner=rubber,cards={};
  const bonnet=group(shell,'Bonnet'),lid=surfaces(),under=surfaces();
  bonnet.userData.engineBay={centre:[0,.244,1.366],size:[.838,.413,.987]};
  const axle=spec.wb,radius=.393,top=spec.wr;
  const wingZ=sign=>axis(24,0,PI).map(u=>sign*axle-radius*Math.cos(u));
  const wingFloor=z=>{
   const d=Math.abs(Math.abs(z)-axle);
   return d<=radius+1e-6?top+Math.sqrt(Math.max(0,radius*radius-d*d)):sill(z);
  };
  function sideProfile(z,y,side){
   const w=width(z),b=belt(z),t=clamp((y-sill(z))/(b-sill(z)),0,1);
   const end=clamp((Math.abs(z)-1.78)/.32,0,1);
   const sweep=.034*(1-t)**4+.013*Math.max(0,t-.52)**2+.046*end*end*(1-t)**5-.022*end*end*Math.exp(-((y-.417)**2)/.006);
   const flare=.0065*Math.exp(-((Math.hypot(Math.abs(z)-axle,Math.max(0,y-top))-.401)**2)/.002);
   return [side*(w-.013-sweep+flare),y,z];
  }
  const roofEdge=(z,side)=>[side*shoulder(z),belt(z),z];
  function roll(z,side){
   const [x,y]=sideProfile(z,belt(z)-.039,1),q=shoulder(z);
   return [[x,y],[x-.004,y+.018],[lerp(x,q,.32),y+.033],[q+.021,y+.038],[q,belt(z)]].map(([u,v])=>[side*u,v,z]);
  }
  const sweep=(z,side)=>roll(z,side)[0];
  const wingStations=sign=>join(axis(6,sign<0?-2.10:hinge,sign*axle-radius),wingZ(sign),axis(6,sign*axle+radius,sign<0?latch:2.10));
  for(const side of [-1,1]){
   yield;
   const sign=side<0?'L':'R';
   const door=group(shell,'DoorFront'+sign),outer=surfaces(),card=surfaces();
   cards[sign]=card;
   door.userData.hinge=[side*.896,.559,hinge-.016];
   const doorZ=axis(16,latch,hinge);
   const hem=z=>.248+.006*(z/.75)**2;
   for(const direction of [-1,1]){
    const zs=wingStations(direction);
    // The last 18 cm of each wheel opening are vertical, below the axle.
    for(const part of [zs.slice(0,7),zs.slice(6,31),zs.slice(30)]){
     const arch=part.length>7;
     skin.grid(part,[0,.055,.16,.35,.53,.66,.73,.9,1],(z,t)=>sideProfile(z,lerp(arch?wingFloor(z):sill(z),sweep(z,side)[1],t),side));
    }
    skin.band(zs.map(z=>roll(z,side)));
    const start=direction*axle-radius,end=direction*axle+radius;
    const edge=[[start,sill(start)],...wingZ(direction).map(z=>[z,wingFloor(z)]),[end,sill(end)]];
    const lip=edge.map(([z,y])=>sideProfile(z,y,side));
    liner.band(lip.map(([x,y,z])=>[[x,y,z],[side*.78,y+.004,z],[side*.46,y+.009,z]]),0x151516);
    liner.band(lip.map(([,y,z])=>[[side*.46,y+.009,z],[side*.46,sill(z),z]]),0x252425);
    skin.bead(lip,.008,0xffffff,6);
   }
   skin.grid(doorZ,[0,.1,.26,.4,.84,1],(z,t)=>{
    const p=sideProfile(z,lerp(sill(z),hem(z),t),side);
    p[0]+=side*.009*Math.sin(t*PI);return p;
   });
   const doorPoint=(z,t)=>{
    const kick=.083*Math.max(0,1-t/.36)**3;
    const taper=.035*t**6;
    const u=z+Math.max(0,1-(z-latch)/.22)*(kick+.017*t)-Math.max(0,1-(hinge-z)/.22)*(kick*.67+taper);
    return sideProfile(u,lerp(hem(z),sweep(z,side)[1],t),side);
   };
   outer.grid(doorZ,[0,.05,.21,.38,.54,.69,.78,.94,1],doorPoint);
   outer.band(doorZ.map(z=>roll(doorPoint(z,1)[2],side)));
   for(const z of [latch,hinge]){
    const seam=axis(10).map(t=>doorPoint(z,t)).concat(roll(doorPoint(z,1)[2],side).slice(1));
    skin.band(seam.map((p,i)=>[i<=10?sideProfile(z,p[1],side):roll(z,side)[i-10],p]));
    rubber.bead(seam,.0045,seal);
    card.band(seam.map(p=>[p,[side*.789,p[1],p[2]]]),m.trim);
    liner.band(seam.map(p=>[[p[0]-side*.003,p[1],z],[side*.73,p[1],z]]),charcoal);
   }
   rubber.bead(doorZ.map(z=>doorPoint(z,0)),.0048,seal);
   card.band(doorZ.map(z=>[doorPoint(z,0),[side*.792,hem(z),z]]),seal);
   card.band(doorZ.map(z=>[roofEdge(z,side),[side*.787,belt(z),z]]),charcoal);
   card.band(doorZ.map(z=>[[side*.792,hem(z),z],[side*.797,.47,z],[side*.788,.631,z],[side*.787,belt(z),z]]),m.trim);
   card.box(side*.778,.545,-.03,.061,.046,.67,seal);
   card.box(side*.763,.55,.14,.055,.083,.18,charcoal);
   card.box(side*.782,.688,.15,.022,.042,.142,seal);
   card.box(side*.769,.699,.148,.017,.017,.112,nickel);
   card.box(side*.774,.348,.03,.058,.112,.84,charcoal);
   card.box(side*.774,.401,.03,.047,.008,.79,black);
   // A continuous rubber guard with three separately moving sections.
   for(const [a,b] of [[-2.10,-axle-radius-.018],[-axle+radius+.015,latch],[latch,hinge],[hinge,axle-radius-.02],[axle+radius+.018,2.10]]){
    const strip=a===latch?card:rubber;
    strip.band(axis(8,a+.003,b-.003).map(z=>[
     [-.022,0],[-.017,.012],[-.012,.015],[.014,.015],[.022,.002]
    ].map(([dy,dx])=>{
     const p=sideProfile(z,.447-z*.009+dy,side);p[0]+=side*dx;return p;
    })),charcoal);
   }
   const grip=sideProfile(-.494,.726,side)[0];
   const recess=(dx,s)=>axis(16,0,TAU).map(t=>{
    const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.41);
    return [grip+side*dx,.726+s*.034*f(Math.cos(t)),-.494+s*.091*f(Math.sin(t))];
   });
   card.band([recess(-.004,1),recess(.006,.98),recess(.009,.82),recess(.002,.001)],seal);
   card.box(grip+side*.012,.739,-.494,.016,.023,.147,0x444242);
   card.box(grip+side*.018,.712,-.568,.01,.018,.018,nickel);
   // Pedestal, faired mirror back, rubber surround and inset silver glass.
   card.box(side*.889,.865,.535,.19,.036,.094,seal);
   const skinStart=outer.count,trimStart=card.count;
   const mirror=(z,rx,ry,silver=false)=>axis(16,0,TAU).map(t=>{
    const x=rx*Math.cos(t),y=ry*Math.sin(t);
    const p=[side*(.985+x),.915+y,z-.17*x];
    if(silver)p.push(4.5+2*side+side*x/.168,.5+y/.098);
    return p;
   });
   outer.band([mirror(.477,.091,.056),mirror(.506,.093,.062),mirror(.551,.083,.057),mirror(.586,.051,.044),mirror(.603,.002,.002)]);
   card.band([mirror(.477,.092,.057),mirror(.47,.093,.056),mirror(.469,.082,.047)],black);
   card.silver=card.count;
   card.silverFace([mirror(.47,.084,.049,true),mirror(.462,.061,.034,true),mirror(.46,.001,.001,true)],0x8c989c);
   card.bead(axis(8,.13,2.83).map(t=>[side*(.985+.077*Math.cos(t)),.915+.043*Math.sin(t),.468-.013*Math.cos(t)]),.0019,nickel,4);
   outer.mesh(door,'Pressed door and mirror',m.paint,true).userData.mirror=[skinStart,outer.count];
   card.mirror=[trimStart,card.count];
   const marker=sideProfile(1.907,.53,side);
   rubber.box(marker[0],.53,1.907,.015,.032,.097,0xe88919);
   if(side>0)rubber.bead(axis(32,0,TAU).map(t=>{
    const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.44),z=-1.78+.073*f(Math.cos(t)),y=.686+.072*f(Math.sin(t));
    return sideProfile(z,y,side);
   }),.003,seal);
   // Floor and rocker return stop at each tyre, with no false panel across the wheel.
   for(const [a,b] of [[-2.10,-axle-radius],[-axle+radius,axle-radius],[axle+radius,2.10]]){
    liner.band(axis(10,a,b).map(z=>[sideProfile(z,sill(z),side),[side*.45,sill(z),z]]),charcoal);
   }
  }
  yield;
  liner.box(0,.201,0,.922,.044,4.19,0x252525);
  if(review()){
   // Stamped floor stiffeners, rear valance return and exhaust shield.
   // Keep the fixed channels inside the wheelhouse at full lock.
   for(const side of [-1,1]){
    liner.box(side*.38,.178,-.1,.068,.032,3.73,0x343334);
    liner.box(side*.27,.177,-1.785,.034,.022,.342,0x55504a);
    liner.box(side*.602,.223,-1.938,.284,.045,.214,0x302e2c);
   }
   for(const z of [-1.604,-.724,.732,1.66])liner.box(0,.179,z,.685,.021,.068,0x413f3f);
   bright.box(.517,.232,-1.928,.214,.104,.226,0x71695e);
  }
  // A central bonnet stamping flanked by fixed wings. Shape a pair of shallow swages.
  const hoodPoint=(z,u)=>{
   const x=u*(.615-.036*(z-.761));
   return [x,deck(z)+.009*(1-u*u)+.007*Math.exp(-((Math.abs(u)-.729)**2)/.012),z];
  };
  const hoodZ=axis(21,.761,2.071);
  const hoodX=axis(24,-1,1);
  lid.grid(hoodX,hoodZ,(u,z)=>hoodPoint(z,u));
  under.grid(axis(8,-1,1),axis(12,.761,2.071),(u,z)=>{
   const [x,y]=hoodPoint(z,u);return [x,y-.018,z];
  },charcoal);
  for(const side of [-1,1]){
   for(const path of [hoodZ.map(z=>hoodPoint(z,side)),hoodX.map(u=>hoodPoint(side>0?.761:2.071,u))]){
    under.band(path.map(([x,y,z])=>[[x,y,z],[x,y-.018,z]]),seal);
    rubber.bead(path.map(([x,y,z])=>[x,y+.0018,z]),.0046,black,6);
   }
   under.bead([[side*.501,.809,.82],[side*.428,.752,1.47],[side*.5,.65,1.97]],.012,0x434340);
   skin.band(hoodZ.map(z=>[hoodPoint(z,side),[side*.68,deck(z)+.003,z],roofEdge(z,side)]));
   liner.box(side*.442,.4,1.403,.032,.367,1.31,seal);
  }
  under.box(.55,.765,1.544,.025,.028,.045,0x55514a);
  liner.box(0,.228,1.404,.882,.033,1.31,seal);
  skin.grid(axis(24,-1,1),axis(4,-2.10,-1.82),(u,z)=>[shoulder(z)*u,deck(z)+.009-.021*u**4,z]);
  // Sample each end of the joint from the same edge as the bonnet and wing.
  for(const [z,q] of [[.761,.72],[2.071,2.10]]){
   const ring=[roofEdge(z,-1),[-.68,deck(z)+.003,z],...hoodX.map(u=>hoodPoint(z,u)),[.68,deck(z)+.003,z],roofEdge(z,1)];
   skin.band([ring,ring.map(([x])=>{
    const u=x/shoulder(z);
    return [u*shoulder(q),deck(q)+(q>1?.009-.021*u**4:-.012*u**4),q];
   })]);
  }
  liner.box(0,.484,-1.551,1.016,.577,1.06,seal);
  lid.mesh(bonnet,'Swaged bonnet',m.paint,true);
  under.mesh(bonnet,'Insulation and box sections',m.vinyl,true);
  glasshouse(shell,m,skin,rubber,cards);
  yield;
  faces(shell,m,skin,rubber,bright,sideProfile,roll);
  yield;
  skin.mesh(shell,'Fixed wings, sills, roof and bumpers',m.paint,true);
  rubber.mesh(shell,'Gaskets, wheelhouses, trim and grilles',m.vinyl,true);
  bright.mesh(shell,'Badges and reflectors',m.metal,true);
 }
 function glasshouse(shell,m,skin,trim,cards){
  const top=z=>clamp((crown(z)-deck(z))/.385,0,1);
  const rail=z=>shoulder(z)-.19*top(z);
  const cap=(z,u)=>[rail(z)*u,crown(z)-(.012+.026*top(z))*u**4,z];
  const flank=(z,side,t)=>{
   const p=line([side*shoulder(z),belt(z),z],cap(z,side),t);
   p[0]+=side*.007*Math.sin(t*PI)*top(z);return p;
  };
  const screen=(z,u)=>cap(z,u*.931);
  const quarters=[[-1.82,-1.65],[-1.65,latch-.071],[latch-.071,latch],[latch,latch+.027],[latch+.027,.586],[.586,.72]];
  for(const [a,b,name] of [[-1.82,-1.795],[-1.795,-.876,'RearGlass'],[-.876,-.036],[-.036,.694,'Windshield'],[.694,.72]]){
   const stations=axis(name?16:10,a,b);
   if(!name){skin.grid(axis(20,-1,1),stations,(u,z)=>cap(z,u));continue;}
   const pane=surfaces();
   pane.grid(axis(20,-1,1),stations,(u,z)=>screen(z,u));
   pane.mesh(shell,name,m.glass);
   for(const side of [-1,1]){
    skin.grid(axis(3,.931,1),stations,(u,z)=>cap(z,side*u));
    trim.bead(stations.map(z=>screen(z,side)),.014,charcoal,6);
    trim.bead(axis(20,-1,1).map(u=>screen(side<0?a:b,u)),.012,seal,6);
   }
  }
  for(const side of [-1,1]){
   const post=side<0?'L':'R';
   for(const [i,[a,b]] of quarters.entries()){
    const zs=axis(i===4?18:10,a,b);
    if(i!==1&&i!==4){
     const pillar=i===2||i===3;
     (pillar?trim:skin).grid(zs,axis(5),(z,t)=>flank(z,side,t),pillar?charcoal:0xffffff);
     continue;
    }
    const pane=surfaces();
    const toe=z=>clamp((z-.42)*1.7,0,.33)+clamp((-z-1.42)*.75,0,.22);
    const foot=z=>.048+toe(z)*.64,head=z=>.934-toe(z);
    const point=(z,t)=>flank(z,side,lerp(foot(z),head(z),t));
    pane.grid(zs,axis(5),point);
    pane.mesh(shell,'Glass'+(i===1?'Rear':'Front')+post,m.glass);
    const sealPart=i===4?cards[post]:trim;
    sealPart.grid(zs,[0,1],(z,t)=>flank(z,side,foot(z)*t),seal);
    trim.grid(zs,[0,1],(z,t)=>flank(z,side,lerp(head(z),1,t)),seal);
    sealPart.bead(zs.map(z=>flank(z,side,0)),.004,0x626363);
    for(const edge of [0,1]){
     sealPart.bead(zs.map(z=>point(z,edge)),.008,seal);
     sealPart.bead(axis(5).map(t=>point(edge?b:a,t)),.009,seal);
    }
    if(i===4){
     const card=sealPart.mesh(shell.getObjectByName('DoorFront'+post),'Door card, mirrors and seals',m.vinyl,true);
     card.userData.mirror=sealPart.mirror;card.userData.silver=sealPart.silver;
    }
   }
   trim.bead(axis(36,-1.79,.689).map(z=>flank(z,side,1)),.009,charcoal);
  }
  trim.grid(axis(12,-.982,.982),axis(9,-.884,-.025),(u,z)=>{
   const p=cap(z,u);p[1]-=.019;return p;
  },0x47423d);
  // Tailgate heating wires and three parked wipers follow the curved glass.
  for(const z of axis(12,-1.718,-.94)){
   trim.grid(axis(14,-.94,.94),[-.00073,.00073],(u,d)=>screen(z+d,u),0x3e2c22);
  }
  for(const [u,z,w,k] of [[-.07,.707,.83,.637],[-.92,.707,-.14,.633],[-.06,-1.804,.79,-1.7]]){
   const onPane=(x,y,d)=>{const p=screen(y,x);p[1]+=d;return p;};
   trim.bead([onPane(u,z,.011),onPane((u+w)/2,k,.013)],.009,seal);
   trim.bead(axis(9,u+.027,w).map(x=>onPane(x,k,.008)),.0065,charcoal,6);
   trim.box(onPane(u,z,0)[0],onPane(u,z,.011)[1],z,.03,.022,.037,black);
  }
 }
 function faces(shell,m,skin,trim,metal,sideProfile,roll){
  const plates=surfaces(),heads=surfaces(),tails=surfaces(),covers=surfaces();
  const signal=surfaces();
  // Roll both bumpers around the corners. Each recess, strip, lens and badge uses
  // the very same map as the end panel, including the return into the wings.
  for(const sign of [1,-1]){
   const front=sign===1,z=sign*2.10;
   const shoulderY=deck(z)-.051;
   const low=sill(z),upper=deck(z)+.009;
   const profile=curve(front?[
    [low,2.171,.3],[.209,2.205,0],[.245,2.199,0],[.339,2.234,.37],
    [.394,2.258,0],[.429,2.254,-.21],[.464,2.205,-.23],[.48,2.181,.04],[.592,2.139,-.52],[upper,2.10,-1.4]
   ]:[
    [low,2.137,.4],[.283,2.188,.38],[.424,2.249,.13],[.469,2.258,0],
    [.521,2.251,-.24],[.557,2.198,-.13],[.597,2.176,.07],[.764,2.171,-.13],[upper,2.10,-.64]
   ]);
   const edge=(x,y,d=0)=>{
    const pace=Math.max(0,profile(y)-2.10);
    const f=(Math.abs(x)/.87)**3.67;
    const soften=.096*clamp(1-(y-low)/.23,0,1)**3;
    return [x*(1-soften),y+.014*f*soften/.096,sign*(2.1+pace*(1-f)+d)];
   };
   const heights=front?[low,.18,.201,.214,.24,.339,.377,.395,.43,.452,.466,.478,.493,shoulderY]:
    [low,.25,.283,.32,.398,.432,.468,.49,.521,.541,.553,.571,.594,.628,.759,.782,shoulderY];
   const xs=axis(32,-.825,.825);
   const seam=front?.451:.55;
   for(const hs of [heights.filter(y=>y<seam).concat(seam),[seam,...heights.filter(y=>y>=seam)]]){
    skin.grid(xs,hs,(x,y)=>edge(x,y));
    for(const side of [-1,1]){
     skin.band(hs.map(y=>[edge(side*.825,y),edge(side*.843,y),sideProfile(z,y,side)]));
    }
   }
   const centre=(x,t)=>{
    const p=line(edge(x,shoulderY),[x,upper-.021*(x/shoulder(z))**4,z],t);
    p[1]+=.008*Math.sin(PI*t);p[2]+=sign*.006*Math.sin(PI*t);return p;
   };
   skin.grid(axis(28,-shoulder(z),shoulder(z)),[0,.29,.63,.83,1],centre);
   for(const side of [-1,1]){
    const rollPoints=roll(z,side);
    skin.band(rollPoints.map((p,i)=>[centre(side*shoulder(z),i/4),line(p,edge(side*.825,shoulderY),1-i/4),p]));
   }
   trim.band(xs.map(x=>[edge(x,low),[x*.915,low,z]]),seal);
   const panel=(batch,x0,x1,y0,y1,d,tint,n=10)=>{
    const path=axis(n,x0,x1);
    batch.grid(path,axis(y1-y0<.06?1:3,y0,y1),(x,y)=>edge(x,y,d),tint);
   };
   const border=(x0,x1,a,b,d)=>{
    panel(trim,x0-.01,x1+.01,a-.009,b+.009,d,black);
    if(review())for(const y of [a,b]){
     trim.band(axis(8,x0,x1).map(x=>[edge(x,y,d),edge(x,y,.024)]),seal);
    }
   };
   // A tight crease gives the rub-strip and squared bumper openings a radiused lip.
   const by=front?.427:.468;
   trim.bead(axis(32,-.844,.844).map(x=>edge(x,seam,.002)),.0035,seal,4);
   for(const side of [-1,1]){
    const x0=side*(front?.504:0),x1=side*.842;
    trim.band(axis(12,x0,x1).map(x=>[[-.023,.002],[-.018,.009],[.014,.009],[.023,.003]].map(([y,d])=>edge(x,by+y,d))),charcoal);
    panel(trim,x0,x1,by+.019,by+.025,.004,0x50504b);
    trim.band([-.023,.023].map(offset=>[edge(x1,by+offset,.007),[side*(width(z)-.002),.447-z*.009+offset,z]]),charcoal);
    const a=front?.49:.626,b=front?.602:.753;
    if(side>0)signal.grid(axis(5,front?.739:.834,front?.838:.723),axis(3,a+.009,b-.008),
     (x,y)=>edge(x,y,.034));
    const inside=side*(front?.316:.28),outside=side*(front?.724:.845);
    border(Math.min(inside,outside),Math.max(inside,outside),a,b,.009);
    const lens=(x,y,d)=>{
     const v=(y-a)/(b-a),u=(x-inside)/(outside-inside);
     const bevel=front?.023*(1-v)*(1-u):.009*(2*v-1)**4*(1-u);
     return edge(x+side*bevel,y,d);
    };
    const sector=(x,y)=>lens(x,y,.016+.004*Math.sin(PI*(y-a)/(b-a)));
    const lamps=front?heads:tails;
    lamps.grid(axis(14,inside,outside),axis(4,a,b),sector);
    covers.grid(axis(10,inside,outside),axis(4,a,b),(x,y)=>lens(x,y,.024+.007*Math.sin(PI*(y-a)/(b-a))),front?0xeeeeec:0x941415);
    // Reflector borders and refracting ribs. Keep individually sized reverse,
    // indicator and driving lights outside the main brake/headlamp circuits.
    for(const x of axis(front?2:4,inside,outside)){
     trim.bead(axis(4,a,b).map(y=>lens(x,y,.021)),.003,front?0x605d53:0x631b1e,4);
    }
    for(const y of [a,b])metal.bead(axis(12,inside,outside).map(x=>lens(x,y,.021)),.003,front?nickel:0x752020,4);
    if(front){
     panel(trim,side*.734,side*.843,.486,.595,.011,seal);
     panel(metal,side*.735,side*.841,.492,.589,.015,0xea8a25);
     for(const x of axis(10,.74,.833))metal.bead([edge(side*x,.494,.017),edge(side*x,.587,.017)],.0019,0xffb534,3);
     panel(trim,side*.541,side*.689,.396,.433,.012,0x932e11);
     panel(trim,side*.414,side*.68,.224,.336,.011,seal);
     panel(metal,side*.49,side*.645,.239,.314,.018,0xe0a323);
     for(const x of axis(7,.494,.64))metal.bead([edge(x*side,.242,.019),edge(x*side,.309,.019)],.002,0xffd474,3);
    }else{
     metal.grid(axis(6,side*.296,side*.396),axis(5,a+.009,b-.009),(x,y)=>edge(x,y,.024),0xc8c2ae);
     for(const x of axis(5,.304,.389))metal.bead([edge(x*side,a+.01,.027),edge(x*side,b-.01,.027)],.002,0xefebe1,3);
     trim.bead(axis(5,.753,.895).map(y=>edge(side*.733,y,.002)),.003,seal);
    }
   }
   if(front){
    for(const [w,a,b] of [[.303,.49,.558],[.475,.223,.335]]){
     panel(trim,-w,w,a,b,.006,black,16);
     for(const y of axis(2,a+.008,b-.009))trim.bead(axis(14,-w,w).map(x=>edge(x,y,.011)),.006,0x383737,4);
    }
   }else{
    panel(trim,-.282,.282,.565,.76,.011,seal);
    trim.bead(axis(27,-.852,.852).map(x=>edge(x,.768,.003)),.004,seal);
    // A low integrated lip with a recessed high brake light.
    skin.band(axis(30,-1,1).map(t=>{
     const x=t*.736,y=.93-.022*t**4;
     return [[x,.895,-1.938],[x,y-.011,-2.051],[x,y,-2.139],[x,y-.004,-2.175],[x,y-.028,-2.157],[x,.874,-2.113]];
    }));
    for(const side of [-1,1])skin.band([[[side*.736,.895,-1.938],[side*.736,.897,-2.051],[side*.736,.908,-2.139],[side*.736,.904,-2.175]],[[side*.736,.889,-1.938],[side*.736,.882,-2.051],[side*.736,.874,-2.113],[side*.736,.88,-2.157]]]);
    tails.box(0,.911,-2.168,.27,.017,.014,0xffffff);
    const rim=(r,z)=>axis(20,0,TAU).map(t=>[.536+Math.cos(t)*r,.231+Math.sin(t)*r*.6,z]);
    metal.band([rim(.076,-1.87),rim(.076,-2.234),rim(.073,-2.24),rim(.065,-2.24)],0xa49680);
    trim.band([rim(.065,-2.24),rim(.064,-2.14),rim(.0001,-2.14)],black);
   }
   const wave=front?.581:.822;
   metal.bead(axis(16,-1,1).map(u=>edge(.056*u,wave+Math.sin(u*PI)*.009,.008)),.005,nickel,6);
   const y=front?.344:.664;
   const lip=front?2.264:2.204;
   const tag=(u,v,d)=>[sign*(u-.5)*.346,y+(v-.5)*.126,sign*(lip+d)];
   plates.grid(axis(10),axis(4),(u,v)=>tag(u,v,0));
   for(const t of [0,1]){
    const delta=t?.035:-.035;
    for(const flip of [false,true])trim.band(axis(12,-.036,1.036).map(s=>
     [[t,-.002],[t+delta,-.001],[t+delta,-.04]].map(([r,d])=>flip?tag(s,r,d):tag(r,s,d))),seal);
   }
   for(const x of [-.145,.145])metal.box(x,y+.046,sign*(lip+.001),.01,.01,.004,0x94857b);
  }
  const lamp=signal.mesh(shell,'Blinker',m.metal);
  shell.remove(lamp);m.indicator=lamp.geometry;
  plates.mesh(shell,'Registration plates',m.plate,true);
  heads.mesh(shell,'Head mirrors',m.head,true);
  covers.mesh(shell,'Lens glass',m.covers,true);
  tails.mesh(shell,'Tail lenses',m.tail,true);
 }
 // The same wheel prototype serves both sides. The city's heroWheel turns the
 // left set through pi before applying the pose from each suspension ray.
 function wheel(m){
  const hub=new T.Group(),tyre=surfaces(),rim=surfaces();
  hub.name='WheelPrototype';
  const turn=axis(40,0,TAU);
  const polar=(a,r,x)=>[x,r*Math.cos(a),r*Math.sin(a)];
  const rings=(batch,profile,ink,steps=turn)=>batch.band(profile.map(([r,x])=>steps.map(t=>polar(t,r,x))),ink);
  // Soft sidewall, shallow bead, three circumferential rain channels. The
  // siping in the contact band comes from a single tiled height field.
  rings(tyre,[[.225,-.086],[.271,-.111],[.307,-.108],[.333,-.092],[.343,-.077],[.345,-.047],[.341,-.044],
   [.345,-.041],[.345,-.005],[.341,0],[.345,.005],[.345,.041],[.341,.044],[.345,.047],[.343,.077],
   [.333,.096],[.313,.109],[.287,.115],[.267,.113],[.245,.109],[.241,.114],[.232,.11],[.227,.101]],0x313132);
  rings(rim,[[.225,-.088],[.232,-.088],[.233,.095],[.231,.108],[.226,.113],[.218,.111],[.216,.102],[.212,.098]],nickel);
  rings(rim,[[.212,.098],[.21,.073],[.21,-.077],[.223,-.082]],0x585955);
  const detail=review(),rotor=axis(detail?24:32,0,TAU);
  rings(rim,[[.0001,.047],[.081,.047],[.083,.043],[.176,.043],[.174,.024],[.0001,.024]],detail?0xa7a5a0:0x73736f,rotor);
  for(const r of [.105,.16])rings(rim,[[r,.044],[r+.0015,.044]],0x525551,rotor);
  if(detail)rings(tyre,[[.255,.112],[.258,.115],[.261,.113]],0x494848,axis(32,0,TAU));
  for(const t of axis(detail?14:18,0,TAU).slice(1)){
   const point=polar(t,.145,.045);
   rim.band([.004,.0001].map(r=>axis(5,0,TAU).map(a=>[point[0],point[1]+r*Math.cos(a),point[2]+r*Math.sin(a)])),black);
  }
  rings(rim,[[.082,.045],[.086,.068],[.069,.093],[.036,.095],[.035,.101],[.00001,.103]],m.rim,axis(24,0,TAU));
  for(let k=0;k<m.spokes;k++)for(const side of [-1,1]){
   const a=k*TAU/m.spokes;
   rim.band([[.054,.24,.168,.086],[.087,.166,.159,.094],[.193,.069,.238,.106],[.219,.092,.258,.103]].map(([r,w,offset,x])=>
    [[-1,-.032],[-1,-.006],[-.71,0],[.65,0],[1,-.006],[1,-.031],[-1,-.032]].map(([s,d])=>polar(a+side*offset+w*s,r,x+d))),m.rim);
  }
  for(let k=0;k<5;k++){
   const a=k*TAU/5,bore=(r,x,n)=>axis(n,0,TAU).map(t=>[x,.055*Math.cos(a)+r*Math.sin(t),.055*Math.sin(a)+r*Math.cos(t)]);
   rim.band([bore(.014,.096,8),bore(.0001,.096,8)],charcoal);
   rim.band([bore(.009,.096,6),bore(.009,.104,6),bore(.0001,.104,6)],0xd9d5c9);
  }
  tyre.mesh(hub,'Directional tyre',m.rubber);
  rim.mesh(hub,'Machined alloy, lugs and rotor',m.metal);
  const brake=surfaces();
  brake.band([[.021,.124],[.052,.124],[.061,.14],[.061,.186],[.046,.196],[.018,.196],[.015,.127]]
   .map(([x,r])=>axis(8,.56,1.415).map(a=>polar(a,r,x))),detail?0xb44f36:0x89483a);
  for(const a of [.66,1.311])brake.bead([polar(a,.136,.062),polar(a,.188,.062)],.006,0xc08866,5);
  brake.mesh(hub,'Fixed caliper',m.vinyl);
  return hub;
 }
 function tread(){
  const w=1024,h=128,a=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++){
   const y=j/h,shift=Math.round(Math.abs(y-.41)*80);
   const rain=Math.abs(.274-y)<.012||Math.abs(.412-y)<.012||Math.abs(.548-y)<.012;
   const sidewall=y>.694,bead=Math.abs(y-.744)<.006||Math.abs(y-.88)<.006;
   for(let i=0;i<16;i++){
    const channel=y>.144&&y<.682&&(rain||((i+shift)&15)<3);
    const ribs=review()&&sidewall&&y<.789&&(i+j)%8<2;
    const height=channel?24:sidewall?(bead?186:ribs?88:131)+(i*3+j*7)%8:169+(i*67+j*71)%18;
    const k=4*(j*w+i);
    a[k]=a[k+1]=a[k+2]=height;a[k+3]=255;
   }
   const row=j*w*4;
   for(let n=64;n<w*4;n*=2)a.copyWithin(row+n,row,row+n);
  }
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const g=c.getContext('2d'),image=g.createImageData(w,h);image.data.set(a);g.putImageData(image,0,0);
   g.fillStyle='#c8c8c8';g.font='bold 12px sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.translate(w,0);g.scale(-1,1);
   g.fillText('C O A S T A L    T O U R I N G',w*.25,104);
   g.fillText('225 / 50 R18    95 V    ·    RADIAL',w*.75,104);
   const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.flipY=false;map.anisotropy=4;return finishMap(map);
  }
  return finishMap(new T.DataTexture(a,w,h,T.RGBAFormat));
 }
 function cabin(shell,m){
  const interior=group(shell,'Cabin'),vinyl=surfaces(),cloth=surfaces(),wheel=surfaces(),print=surfaces();
  function legend(cx,cy,z,w,h,u,v,du,dv){
   print.grid([0,1],[0,1],(x,y)=>[cx+(.5-x)*w,cy+(.5-y)*h,z,(u+x*du)/1024,1-(v+y*dv)/512]);
  }
  vinyl.box(0,.212,0,1.56,.021,1.914,charcoal);
  vinyl.box(0,.637,-1.329,1.548,.302,.76,0x29292b);
  vinyl.box(0,.534,-.86,1.421,.206,.28,m.cloth);
  // Closed rounded cross-sections. Raised front edges, scalloped side bolsters,
  // folding seat backs and headrest posts follow the same measured seat centres.
  function pad(batch,x,levels,tint){
   const loop=axis(16,0,TAU),arc=t=>Math.sign(t)*Math.abs(t)**.56;
   const ring=([y,z,w,d])=>loop.map(a=>[x+w*arc(Math.cos(a)),y,z+d*arc(Math.sin(a))]);
   batch.band(levels.map(ring),tint);
   for(const level of [levels[0],levels.at(-1)]){
    const [y,z]=level;
    batch.band([ring(level),ring([y,z,.0001,.0001])],tint);
   }
  }
  for(const side of [-1,1]){
   const cx=side*.414;
   pad(cloth,cx,[[.613,-.969,.246,.066],[.852,-1.052,.233,.067],[.895,-1.079,.215,.05]],m.cloth);
   vinyl.box(cx,.232,-.231,.383,.021,.449,seal);
   pad(cloth,cx,[[.233,-.197,.213,.214],[.253,-.17,.249,.242],[.263,-.169,.218,.244]],m.cloth);
   pad(cloth,cx,[[.254,-.426,.217,.052],[.458,-.474,.236,.073],[.732,-.688,.205,.074],[.862,-.681,.169,.062]],m.cloth);
   for(const hand of [-1,1]){
    const x=cx+.179*hand;
    pad(cloth,x,[[.246,-.16,.041,.215],[.273,-.156,.05,.206],[.301,-.14,.036,.181]],m.trim);
    pad(cloth,x,[[.319,-.397,.033,.054],[.503,-.473,.051,.083],[.734,-.667,.043,.043]],m.trim);
    cloth.bead([[x,.302,.034],[x,.302,-.312],[x,.502,-.39],[x,.734,-.623]],.003,0x897e6d,4);
    vinyl.box(cx+.078*hand,.888,-.686,.017,.072,.017,nickel);
   }
   pad(cloth,cx,[[.907,-.682,.129,.052],[.96,-.697,.146,.074],[1.078,-.702,.14,.072],[1.096,-.705,.114,.049]],m.trim);
   vinyl.box(side*.148,.466,-.275,.033,.074,.052,black);
   vinyl.box(side*.148,.506,-.275,.022,.009,.039,0xbf3026);
   vinyl.box(side*.748,.245,-.007,.083,.012,1.223,0x504f4c);
  }
  // Dash top and return, central tunnel and hand brake.
  vinyl.band(axis(12,-.788,.788).map(x=>{
   const t=x*x;
   return [[x,.532,.701],[x,.538,.345+t*.04],[x,.661,.302+t*.04],[x,.765,.295+t*.049],
    [x,.811,.327+t*.056],[x,.826,.41+t*.084],[x,.803,.741],[x,.394,.743]];
  }),m.trim);
  vinyl.box(0,.346,-.09,.238,.132,.904,charcoal);
  vinyl.box(0,.523,.303,.254,.332,.108,seal);
  vinyl.box(0,.574,.238,.22,.074,.022,charcoal);
  for(const y of [.634,.535,.421])vinyl.box(0,y,.237,.246,.006,.02,0x57534f);
  for(const x of [-.078,0,.078]){
   vinyl.bead([[x,.483,.21],[x,.483,.263]],.025,0x444447,10);
   vinyl.box(x,.483,.211,.038,.038,.006,black);
   vinyl.box(x,.494,.207,.004,.013,.005,0xf1e1c6);
  }
  for(const cx of [-.668,-.08,.08,.681]){
   const z=.293+cx*cx*.047;
   vinyl.box(cx,.738,z,.139,.071,.012,0x4e4b47);
   vinyl.box(cx,.738,z-.006,.127,.059,.01,black);
   for(const k of axis(3,-.021,.021))vinyl.box(cx,.738+k,z-.012,.116,.003,.006,0x575653);
  }
  vinyl.box(-.391,.614,.305,.451,.009,.061,black);
  vinyl.box(-.39,.579,.296,.089,.031,.077,seal);
  vinyl.box(0,.413,.063,.138,.018,.147,black);
  pad(vinyl,0,[[.419,.061,.072,.059],[.441,.055,.048,.052],[.457,.056,.054,.043],[.48,.052,.019,.018]],charcoal);
  vinyl.bead([[0,.42,.061],[0,.548,.041]],.011,0x96938e,8);
  pad(vinyl,0,[[.526,.041,.021,.019],[.555,.039,.031,.029],[.571,.039,.018,.017]],charcoal);
  vinyl.bead([[-.084,.404,-.307],[-.083,.481,-.112]],.017,black,8);
  vinyl.box(.045,1.157,.046,.023,.086,.021,black);
  const mirror=(width,height,z,silver=false)=>axis(20,0,TAU).map(a=>{
   const f=v=>Math.sign(v)*Math.abs(v)**.385;
   const x=width*f(Math.cos(a)),y=height*f(Math.sin(a));
   const p=[.045+x,1.116+y,z+x*.24];
   if(silver)p.push(4.5+x/.218,.5+y/.062);
   return p;
  });
  vinyl.band([mirror(.091,.029,.061),mirror(.117,.036,.045),mirror(.115,.036,.023),mirror(.108,.03,.023)],seal);
  vinyl.silverFace([mirror(.109,.031,.024,true),mirror(.079,.021,.02,true),mirror(.001,.001,.019,true)],0x787f80);
  for(const x of [.308,.402,.522])vinyl.box(x,.361,x<.4?.671:.633,.051,.087,.012,black);
  // Hooded cluster and twin clocks with scale, minor ticks and individual hands.
  vinyl.box(.414,.77,.361,.442,.134,.16,seal);
  vinyl.bead(axis(14,0,PI).map(t=>[.414+.211*Math.cos(t),.767+.119*Math.sin(t),.293]),.029,m.trim,8);
  legend(.414,.775,.275,.435,.136,0,0,1024,320);
  legend(0,.577,.225,.216,.064,0,323,640,188);
  legend(0,.48,.228,.223,.092,640,330,384,179);
  for(const x of [-.09,.09])vinyl.bead([[x,.593,.216],[x,.593,.226]],.009,0x48443f,8);
  print.mesh(interior,'Analogue clocks and stereo',m.print);
  // Set the column reach and tilt so the scale sits inside the rim at eye height.
  const hub=[.414,.770,.024];
  vinyl.bead([hub,[.414,.651,.414]],.032,seal,10);
  wheel.bead(axis(36,0,TAU).map(t=>[.158*Math.cos(t),.158*Math.sin(t),0]),.015,0x212023,8);
  wheel.band([[.001,.001,-.033],[.054,.031,-.032],[.081,.047,-.025],[.089,.052,-.015],[.085,.047,.013],[.02,.004,.025]]
   .map(([rx,ry,z])=>axis(20,0,TAU).map(a=>[rx*Math.cos(a),ry*Math.sin(a)-.015*Math.cos(a*2),z])),0x333132);
  for(const a of [-.11,PI+.11,-PI/2])wheel.bead([[0,0,0],[.149*Math.cos(a),.149*Math.sin(a),0]],.019,charcoal,7);
  wheel.bead(axis(8,-1,1).map(t=>[.023*t,.003*Math.sin(t*PI)+.012,-.034]),.002,nickel,4);
  const steering=wheel.mesh(interior,'Steering wheel',m.vinyl);
  steering.rotation.x=.294;steering.position.fromArray(hub);
  const first=vinyl.count;
  for(const x of [.344,.484])vinyl.grid([0,1],[0,1],(u,v)=>[x+u*.003,.77+v*.05,.271,8+u,v],0xe85a15);
  const fascia=vinyl.mesh(interior,'Instruments, fascia and fittings',m.vinyl);
  fascia.userData.firstHand=first;
  cloth.mesh(interior,'Woven sport seats',m.clothMat);
 }
 const linear=hex=>new T.Color(hex).convertSRGBToLinear();
 // Cut-glass lenses. Two silvered, faceted bowls in each headlamp, individual
 // red fresnel cells in each tail cluster. The same relief carries the filament light.
 function lensMap(rear){
  const w=256,h=64,data=new Uint8Array(w*h*4),cells=rear?4:2,span=w/cells;
  for(let j=0;j<h;j++){
   const v=j/h,y=v*2-1,ridge=.055*Math.sin(Math.floor(9*y)*4.41),bend=.11*Math.sin(v*5.1);
   for(let i=0;i<span;i++){
    const x=i/span*2-1,d=Math.sqrt(x*x+y*y);
    const facets=.1*Math.sin(Math.floor(26*x)*5.78)+ridge,bulb=Math.exp(-d*d*42);
    const ribs=i%6===0?-.24:i%6===1?.18:j%4===0?-.12:0;
    const skirt=Math.max(0,Math.min(1,(1-Math.abs(x))*9,(1-Math.abs(y))*11));
    const tone=rear?.62+.29*Math.max(0,1-d)+.12*Math.sin(d*39)+bend:
      .45+Math.sin(d*9+x*3)*.22+y*.27+Math.sin(Math.atan2(y,x)*7)*.125;
    const value=clamp(.041+(tone+facets+ribs+bulb*.54)*skirt,0,1)**1.65;
    for(let cell=0;cell<cells;cell++){
     const k=4*(j*w+i+cell*span);
     data[k]=data[k+1]=data[k+2]=value*255;data[k+3]=255;
    }
   }
  }
  return finishMap(new T.DataTexture(data,w,h,T.RGBAFormat));
 }
 function finishMap(map){
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map;
 }
 function clothMap(){
  const n=64,data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const chevron=(j+Math.abs(i%16-8))%8;
   const light=chevron<3?237:chevron===3?184:chevron===7?142:201;
   const k=4*(j*n+i);
   data[k]=data[k+1]=data[k+2]=light-((i*73+j*39)%19);data[k+3]=255;
  }
  const map=finishMap(new T.DataTexture(data,n,n,T.RGBAFormat));
  map.repeat.set(13,4);map.anisotropy=4;return map;
 }
 function instrumentMap(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d');
  function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function round(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
  function label(x,y,s,c,size){
   g.textAlign='center';g.textBaseline='middle';g.font='600 '+size+'px sans-serif';g.fillStyle=c;g.fillText(s,x,y);
  }
  fill(0,0,1024,512,'#19181a');
  const cream='#eadcc5';
  for(const [cx,r,max,step,title] of [[109,85,6,3,'E     F'],[347,151,8,1,'×1000 RPM'],[675,151,240,20,'km/h'],[915,85,6,3,'C     H']]){
   const cy=164;
   round(cx,cy,r,'#56524c');round(cx,cy,r-4,'#0c0c0e');round(cx,cy,r-9,'#232121');
   for(let k=0;k<=4*max/step;k++){
    const value=k*step/4,a=PI*(.766+1.462*value/max),x=Math.cos(a),y=Math.sin(a);
    const major=k%4===0,ink=(max===8&&value>=6.5)?'#f08b54':cream;
    g.strokeStyle=ink;g.lineWidth=major?4:2.1;g.beginPath();
    g.moveTo(cx+(r-13)*x,cy+(r-13)*y);g.lineTo(cx+(r-(major?32:21))*x,cy+(r-(major?32:21))*y);g.stroke();
    if(major&&r>100)label(cx+(r-53)*x,cy+(r-53)*y,value,ink,26);
   }
   label(cx,cy+43,title,cream,17);
   if(max!==6)continue;
   const angle=5.21;
   g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+(r-32)*Math.cos(angle),cy+(r-32)*Math.sin(angle));
   g.strokeStyle='#ed8558';g.lineWidth=5;g.stroke();round(cx,cy,12,'#55504b');round(cx,cy,8,'#151413');
  }
  fill(0,322,640,190,'#353330');fill(7,329,626,175,'#1b1917');
  fill(97,344,438,52,'#120f0e');label(316,373,'FM    89.3     ST      8:24','#dfb475',25);
  for(const x of [49,589]){
   round(x,370,31,'#66625a');round(x,370,26,'#2e2d2c');fill(x-2,349,4,9,cream);
  }
  for(let i=0;i<8;i++){
   fill(20+i*76,454,64,32,'#413e39');
   label(52+i*76,471,['1','2','3','4','5','6','FM','AM'][i],cream,17);
  }
  fill(123,410,381,23,'#080707');fill(128,410,369,3,'#514b42');
  for(const x of [709,830,951]){
   round(x,423,54,'#56534d');round(x,423,52,'#0e0d0c');
   for(const a of axis(16,.73*PI,2.27*PI)){
    round(x+43*Math.cos(a),423+43*Math.sin(a),3,x===830?(a<1.5*PI?'#5885a6':'#cd6041'):cream);
   }
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;return map;
 }
 function materials(finish){
  const standard=(roughness,metalness,extra)=>new T.MeshStandardMaterial({roughness,metalness,vertexColors:true,side:T.DoubleSide,...extra});
  const clear=typeof QUALITY==='undefined'||QUALITY.physical;
  const base={color:linear(finish.paint),roughness:.244,metalness:.52,side:T.DoubleSide,envMapIntensity:1.02};
  const paint=clear?new T.MeshPhysicalMaterial({...base,clearcoat:.92,clearcoatRoughness:.118}):new T.MeshStandardMaterial(base);
  paint.name='Garnet enamel';paint.userData.lacquer=true;
  const plate=new T.MeshStandardMaterial();
  const head=lensMap(false),tail=lensMap(true),weave=clothMap(),rubber=tread(),cluster=instrumentMap();
  return {...finish,paint,plate,
   metal:standard(.29,.68),vinyl:standard(.59,.13),clothMat:standard(.94,.01,{map:weave,bumpMap:weave,bumpScale:.001}),
   print:standard(.54,.05,{map:cluster,emissiveMap:cluster}),
   rubber:standard(.78,.06,{map:rubber,bumpMap:rubber,bumpScale:.009}),
   head:standard(.232,.58,{color:linear(0xf3efdc),map:head,bumpMap:head,bumpScale:.004,emissiveMap:head}),
   tail:standard(.241,.47,{color:linear(0xad060a),map:tail,bumpMap:tail,bumpScale:.004,emissiveMap:tail}),
   covers:standard(.155,.13,{transparent:true,opacity:.091,color:linear(0xf3eef1),envMapIntensity:.46,depthWrite:false}),
   glass:new T.MeshStandardMaterial({color:linear(0x685e54),transparent:true,depthWrite:false,opacity:.395,
    metalness:.045,roughness:.325,side:T.DoubleSide,envMapIntensity:.45})};
 }
 // A low seat puts the standard player under the roof without scaling the
 // rig. The native two-link solver controls knees, wrists and finger grips.
 function seat(c,name){
  const model=T.SkeletonUtils.clone(TPL[name].scene),bones=nodeMap(model);
  model.updateMatrixWorld(true);
  const bone=key=>bones[BMAP[key]],head=bone('Head');
  const look=head.getWorldQuaternion(new T.Quaternion());
  pointBone(bone('Spine'),bone('Spine1'),new V3(0,.844,-.536));
  pointBone(bone('Neck'),head,new V3(0,.96,.19));
  head.quaternion.copy(head.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(look));
  const hip=bone('Hips').getWorldPosition(new V3());
  model.position.add(new V3(.414,.336,-.227).sub(hip));model.updateMatrixWorld(true);
  for(const [side,sign] of [['Left',1],['Right',-1]]){
   const ankle=new V3(.414+sign*.105,.346,sign>0?.407:.447);
   reachDriverLimb(bone(side+'UpLeg'),bone(side+'Leg'),bone(side+'Foot'),ankle,new V3(sign*.08,1,.14));
   pointBone(bone(side+'Foot'),bone(side+'ToeBase'),new V3(0,.21,1));
  }
  model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.frustumCulled=false;}});
  c.mesh.add(model);
  const arms=[1,-1].map(sign=>{
   const side=sign>0?'Left':'Right',prefix='Bip01_'+(sign>0?'L':'R')+'_Finger';
   const shoulder=bone(side+'Arm'),elbow=bone(side+'ForeArm'),wrist=bone(side+'Hand');
   const fingers=Array.from({length:5},(_,i)=>['','1','2'].map(suffix=>bones[prefix+i+suffix]));
   const bind=[shoulder,elbow,wrist,...fingers.flat()].map(b=>[b,b.quaternion.clone()]);
   return {sign,shoulder,elbow,wrist,fingers,bind,middle:fingers[2][0]};
  });
  c.seatedDriver={role:'player',model,name,bones,angle:NaN,arms};globalThis.StreetWardrobe?.dress(c.seatedDriver);
  steering(c);
 }
 // Seat the palms at nine and three. Determine the elbow using the forearm
 // plus palm as the second link, then shorten it by the player's actual palm
 // length to find the wrist. This avoids imposing the wheel tilt on a wrist.
 const steeringAngle=c=>-.881*Math.tanh((c.steerA||0)*4.6);
 function steering(c){
  const seated=c.seatedDriver,angle=steeringAngle(c);
  if(Math.abs(angle-seated.angle)<.012)return;
  seated.angle=angle;
  const wheel=c.steeringWheel;wheel.rotation.z=angle;
  const world=b=>b.getWorldPosition(new V3());
  wheel.updateWorldMatrix(true,false);
  for(const arm of seated.arms){
   const {sign,shoulder,elbow,wrist,middle,fingers,bind}=arm;
   for(const [bone,q] of bind)bone.quaternion.copy(q);
   shoulder.updateWorldMatrix(true,true);
   // The middle knuckle sits outside the rim by the depth of the palm.
   const grip=wheel.localToWorld(new V3(sign*.187,.045,.002));
   const pole=new V3(sign*.49,-1,-.13).applyQuaternion(c.mesh.quaternion);
   const a=world(shoulder),b=world(elbow),p=world(wrist),palm=p.distanceTo(world(middle));
   const upper=a.distanceTo(b),lower=b.distanceTo(p)+palm,reach=grip.clone().sub(a);
   const d=clamp(reach.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
   const along=(upper*upper-lower*lower+d*d)/(2*d);
   reach.normalize();pole.addScaledVector(reach,-pole.dot(reach)).normalize();
   const joint=a.addScaledVector(reach,along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
   const axis=grip.clone().sub(joint).normalize();
   reachDriverLimb(shoulder,elbow,wrist,grip.clone().addScaledVector(axis,-palm),pole);
   pointBone(wrist,middle,axis);
   // Index and little knuckles follow the rim tangent. Thumb opposes curled fingers.
   const tangent=new V3(-sign*.045,.187,0).transformDirection(wheel.matrixWorld).projectOnPlane(axis).normalize();
   const across=world(fingers[1][0]).sub(world(fingers[4][0])).projectOnPlane(axis).normalize();
   const roll=Math.atan2(axis.dot(new V3().crossVectors(across,tangent)),across.dot(tangent));
   const q=wrist.getWorldQuaternion(new T.Quaternion()).premultiply(new T.Quaternion().setFromAxisAngle(axis,roll));
   wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));
   wrist.updateWorldMatrix(false,true);
   // Each finger wraps its own cross-section of the 30 mm rim. Aim the
   // first link over the far face and curl the pad towards the inner face.
   // The fitted hand has no terminal helpers; its last bone runs along +X.
   const inverse=wheel.matrixWorld.clone().invert();
   // The descending hand rolls across the wheel rather than remaining
   // square to it. Bring its opposing thumb back to the inner rubber.
   const opposition=review()?clamp(.38-1.4*sign*angle,0,1):0;
   for(const [i,[base,mid,tip]] of fingers.entries()){
    const p=world(base).applyMatrix4(inverse);
    const radial=i?Math.atan2(p.y,p.x):Math.atan2(.042,sign*.155);
    const aim=(bone,r,z)=>new V3(r*Math.cos(radial),r*Math.sin(radial),z).applyMatrix4(wheel.matrixWorld).sub(world(bone)).normalize();
    if(i){
     pointBone(base,mid,aim(base,i===1 ? .184 : .172,.032));
     pointBone(mid,tip,aim(mid,.143,.023));
    }else{
     pointBone(base,mid,aim(base,.149,-.056));
     pointBone(mid,tip,aim(mid,.137+.010*opposition,-.028+.009*opposition));
    }
    const radius=i===0?.135+.008*opposition:i===1?.13:.135;
    const direction=aim(tip,radius,i ? .007 : .001).applyQuaternion(mid.getWorldQuaternion(new T.Quaternion()).invert());
    tip.quaternion.setFromUnitVectors(new V3(1,0,0),direction);
   }
  }
 }
 function driver(c){
  const active=c.driver==='player'&&c.phys&&!c.dead;
  if(!active&&c.seatedDriver)removeSeatedDriver(c);
  if(active){
   if(!c.seatedDriver)seat(c,player.c.name);
   else steering(c);
  }
  needles(c);
 }
 // Keep both pointers in the fascia batch. The speedometer reads m/s in
 // the vehicle record. Use the same engine pitch curve as the roadster.
 function needles(c){
  const cluster=c.hero.coastal.cluster,velocity=Math.abs(c.speed);
  const rpm=c.driver&&!c.dead?clamp((enginePitch(velocity)-.25)*.75+.106,0,.94):0;
  const speed=clamp(velocity*3.6/240,0,1);
  if(cluster.speed===speed&&cluster.rpm===rpm)return;
  cluster.speed=speed;cluster.rpm=rpm;
  const p=cluster.node.geometry.attributes.position;
  for(const [k,fraction] of [rpm,speed].entries()){
   const a=PI*(.766+1.462*fraction),dx=-Math.cos(a),dy=-Math.sin(a);
   const x=.414+(.5-(k?675:347)/1024)*.435,y=.773;
   for(let i=0;i<4;i++){
    const r=i<2?-.009:.054,t=(i%2?1:-1)*(i<2?.0032:.0016);
    p.setXYZ(cluster.first+k*4+i,x+dx*r-dy*t,y+dy*r+dx*t,.271);
   }
  }
  p.needsUpdate=true;
 }
 function showDriver(stand){
  if(stand.loading||stand.c.seatedDriver||typeof document==='undefined')return;
  stand.loading=true;
  const name='Male_Adult_07',loader=new T.GLTFLoader();
  globalThis.CityTextures?.attach(loader);
  Promise.all(['anim_x',name].map(id=>loader.loadAsync('models/'+id+'.json'))).then(([motion,model])=>{
   addAnimSource('coupe',motion,0,null);addTemplate(name,model,'player','coupe',{});
   seat(stand.c,name);stand.c.seatedDriver.model.visible=stand.playing;
  }).catch(error=>console.warn('Driver preview unavailable',error));
 }
 function lights(c){
  const {head,tail,print}=c.hero.coastal.mats;
  const backlight=c.beam.visible ? .77 : c.driver&&!c.dead ? .54 : 0;
  print.emissive.setRGB(.61,.49,.33).multiplyScalar(backlight);
  const brake=c.mats[4]===LENS.tailBrake;
  head.emissive.setRGB(2.2,2.03,1.7).multiplyScalar(c.beam.visible?1:0);
  tail.emissive.setRGB(1,.035,.017).multiplyScalar(brake?2.45:c.beam.visible?.58:0);
 }
 // Separate short, CPU-only steps for the loading screen. No second copy is
 // retained once the car takes its components. The Workshop builds one trim
 // directly, without preparing anything for the street.
 function* construct(spec,variant){
  const finish=finishes[variant]||finishes[0],m=materials(finish);
  const shell=new T.Group();shell.name='VehicleShell';
  yield;
  yield* coachwork(shell,spec,m);
  yield;
  cabin(shell,m);
  yield;
  const prototype=wheel(m);
  return {shell,m,wheels:[prototype,prototype.clone(),prototype.clone(),prototype.clone()]};
 }
 let ready;
 // Review only. Keep the car paint's existing weather and snow program.
 // The lower, more exposed part of each panel scatters reflections more
 // than the upper belt. A shallow rolled highlight follows the waist.
 function panelFinish(mat){
  const before=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'coupe-clearcoat-review';
  mat.onBeforeCompile=(sh,r)=>{
   before.call(mat,sh,r);
   sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>',`
    float skirt=1.-smoothstep(.20,.71,vPanel.y);
    float swage=exp(-abs(vPanel.y-.625+.027*vPanel.z)*48.)*smoothstep(.70,.89,abs(vPanel.x));
    float ripple=sin(vPanel.z*17.+vPanel.y*6.)*sin(vPanel.y*25.+vPanel.x*13.);
    roughnessFactor=clamp(roughnessFactor+.102*skirt+.016*ripple-.037*swage,.08,1.);
    diffuseColor.rgb*=1.-.09*skirt+.046*swage;
    #include <lights_physical_fragment>
    #ifdef CLEARCOAT
     material.clearcoatRoughness+=.017*skirt+.009*ripple;
    #endif`);
  };
 }
 // Fit the visible contact band to a common supporting plane only when
 // all four suspension rays agree. The rolling radius stays at 345 mm.
 function loadTyres(m){
  const plane={value:new T.Vector4(0,0,0,1)};
  m.rubber.customProgramCacheKey=()=>'coupe-loaded-rubber';
  m.rubber.onBeforeCompile=sh=>{
   sh.uniforms.tyreSupport=plane;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 tyreSupport;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     float height=dot(tyreSupport,modelMatrix*vec4(position,1.));
     float pressure=1.-smoothstep(.007,.030,height);
     vec3 up=tyreSupport.xyz*mat3(modelMatrix);
     transformed-=up*clamp(height,-.009,.007)*pressure;
     transformed.x+=.0025*sign(position.x)*pressure;`);
  };
  return {plane,at:new V3(),normal:new V3(),p:new V3(),size:{tyreWidth:1.05,wr:2.93}};
 }
 function contact(c){
  const h=c.hero.coastal,s=h.support;
  if(!s)return;
  const {at,normal,p,plane}=s;
  plane.value.set(0,0,0,1);
  if(c.hero.far||!c.mesh.visible||c.upY<.92||!c.phys)return;
  at.set(0,0,0);normal.set(0,0,0);
  const wheels=c.veh.wheelInfos;
  for(const w of wheels){
   const ray=w.raycastResult;
   if(!ray.body){
    if(c.body.sleepState!==CANNON.Body.SLEEPING)return;
    const floor=groundY(c.pos.x,c.pos.z,c.pos.y);
    if(Math.abs(c.mesh.position.y-floor)>.018)return;
    at.set(c.pos.x,floor,c.pos.z);normal.set(0,1,0);
    break;
   }
   if(ray.hitNormalWorld.y<.92)return;
   at.addScaledVector(ray.hitPointWorld,.25);normal.add(ray.hitNormalWorld);
  }
  normal.normalize();
  for(const w of wheels)if(w.raycastResult.body&&Math.abs(p.copy(w.raycastResult.hitPointWorld).sub(at).dot(normal))>.01)return;
  plane.value.set(normal.x,normal.y,normal.z,-normal.dot(at));
  drawWheelContact(at,normal,c.h,s.size);
 }
 async function prepare(){
  if(ready)return;
  const build=construct(CARSPEC.sport,0);
  for(let part=build.next();;part=build.next()){
   if(part.done){ready=part.value;return;}
   await new Promise(resolve=>setTimeout(resolve,0));
  }
 }
 function mount(c,world,variant=0){
  let kit=world!==c.mesh&&variant===0&&ready;
  if(kit)ready=null;
  else{
   const build=construct(c.spec,variant);
   let part;do{part=build.next();}while(!part.done);
   kit=part.value;
  }
  const {shell,m,wheels}=kit;
  m.plate.copy(c.mats[5]);m.plate.side=T.DoubleSide;
  m.paint.color.copy(linear(c.paintColor));
  if(c.snowDepth){
   const original=m.paint;
   m.paint=coatVehicle(original,c.snowDepth);
   if(review())panelFinish(m.paint);
   shell.traverse(node=>{if(node.material===original)node.material=m.paint;});
   original.dispose();
  }
  c.mesh.add(shell);
  for(let i=0;i<4;i++){
   const node=wheels[i],side=i%2?-1:1;
   node.position.set(side*(c.spec.W*.5-.14),c.spec.wr,i<2?c.spec.wb:-c.spec.wb);
   node.rotation.y=i%2?PI:0;
   if(world!==c.mesh){node.position.applyQuaternion(c.mesh.quaternion).add(c.mesh.position);node.quaternion.premultiply(c.mesh.quaternion);}
   world.add(node);
  }
  const coastal={world,loose:new Map(),footprint:new V3(),mats:m,originalSignal:c.turnLamps?.left.geometry,steering:shell.getObjectByName('Steering wheel'),
   calipers:wheels.map(w=>w.getObjectByName('Fixed caliper'))};
  if(review()&&world!==c.mesh)coastal.support=loadTyres(m);
  const node=shell.getObjectByName('Instruments, fascia and fittings');
  coastal.mirrors=globalThis.RoadMirrors?.finish(m.vinyl);
  coastal.cluster={node,first:node.userData.firstHand};
  c.steeringWheel=coastal.steering;
  c.hero={shell,wheels,lenses:[],deformed:false,coastal};
  needles(c);
  c.heroLoading=true;c.body3.visible=false;
  const v=createVehicleAssembly(c,shell);
  v.cabin=shell.getObjectByName('Cabin');lights(c);near(c,true);
  return c.hero;
 }
 // The removable engine template occupies the middle of the bay. The
 // surrounding wheel tubs, cowl, supports and hoses stay with the body.
 function update(c,v){
  if(!c.seatedDriver)c.steeringWheel.rotation.z=steeringAngle(c);
  const j=v.joints.get('Bonnet');
  const h=c.hero.coastal;
  const active=j.state.phase>.012&&c.components.near;
  if(!active){if(h.bay)h.bay.visible=false;return;}
  if(!h.bay){
   const root=h.bay=group(c.hero.shell,'Service tray');
   const tub=surfaces(),hardware=surfaces(),ink=0x53262b;
   tub.box(0,.475,.795,1.259,.521,.065,0x343235);
   tub.box(0,.419,1.989,1.126,.308,.075,charcoal);
   tub.box(0,.577,1.967,1.153,.041,.116,ink);
   tub.box(0,.743,.822,1.193,.053,.104,seal);
   for(let i=-23;i<=23;i++)tub.box(i*.023,.771,.827,.009,.014,.072,0x383838);
   for(const side of [-1,1]){
    const x=side*.471;
    // Join the side panel to the daylight opening. Return the leading end
    // below the latch plate, tapering down with the nose.
    tub.band(axis(19,.761,2.062).map(z=>{
     const y=Math.max(deck(z)-.056,.769-1.39*(z-1.398)**2);
     return [[side*.423,.267,z],[side*.424,y-.086,z],[side*.437,y-.031,z],
      [side*.463,y-.014,z],[side*.496,y-.012,z],[side*.584,y,z],[side*.631,y+.031,z]];
    }),ink);
    tub.bead(axis(18,.78,2.047).map(z=>[side*(.59-.028*(z-.76)),deck(z)-.035,z]),.008,seal,6);
    for(const z of [.834,1.109,1.316,1.74,1.925]){
     const y=deck(z)-.043;
     hardware.bead([[side*.535,y-.017,z],[side*.535,y,z]],.011,0xaca593,6);
    }
    const disc=(r,y)=>axis(16,0,TAU).map(a=>[x+r*Math.cos(a),y,1.245+r*Math.sin(a)]);
    tub.band([disc(.072,.675),disc(.069,.745),disc(.05,.757),disc(.028,.756)],0x373539);
    hardware.band([disc(.029,.758),disc(.026,.767),disc(.002,.767)],0x918780);
    for(const a of axis(3,.143,TAU+.143).slice(1)){
     const tx=x+.047*Math.cos(a),z=1.245+.047*Math.sin(a);
     hardware.bead([[tx,.747,z],[tx,.767,z]],.009,0xb2aaa0,6);
    }
    for(let k=0;k<2;k++)tub.bead([[x,.726,.872],[x,.736,.962+k*.024],
     [side*(.35+k*.024),.694,.979],[side*(.308+k*.031),.626,1.024]],.012,seal,7);
    tub.bead([[side*.206,.485,1.79],[side*.411,.527,1.87],[side*.455,.594,1.734],
     [side*.455,.651,1.599],[side*.41,.632,1.536]],.023,0x1d1d1f,8);
    hardware.bead([[side*.455,.641,1.627],[side*.455,.646,1.616]],.026,0x999995,9);
    tub.box(side*.55,.754,1.015,.051,.026,.056,charcoal);
    hardware.bead([[side*.55,.748,1.015],[side*.55,.774,1.015]],.015,0x918e86,8);
   }
   // Radiator cap, spring latch, safety markings and fasteners.
   for(const side of [-1,1]){
    hardware.box(side*.379,.599,1.961,.045,.013,.061,0x9e978b);
    hardware.box(side*.103,.599,1.961,.023,.013,.033,0x9e978b);
   }
   hardware.bead(axis(10,0,PI).map(a=>[.032*Math.cos(a),.592+.026*Math.sin(a),1.975]),.007,0xa4a29b);
   tub.box(.17,.599,1.965,.084,.003,.04,0xe3b840);
   tub.box(-.204,.599,1.966,.126,.003,.049,0xc6c4b7);
   for(const z of [1.952,1.961,1.972])tub.box(-.204,.602,z,.097,.002,.003,0x333230);
   tub.mesh(root,'Aprons, cowl, latch bridge and hoses',h.mats.vinyl);
   hardware.mesh(root,'Top mounts, clips and latch',h.mats.metal);
   const sleeve=surfaces(),rod=surfaces();
   for(const [batch,r,color] of [[sleeve,.013,0x282528],[rod,.007,nickel]]){
    batch.band([0,1].map(y=>axis(9,0,TAU).map(a=>[.55+r*Math.cos(a),y,r*Math.sin(a)])),color);
   }
   // The lower ball is fixed to the apron. The upper ball is in bonnet
   // coordinates and follows its hinge instead of following a timer.
   h.sleeve=sleeve.mesh(root,'Bonnet stay barrel',h.mats.vinyl);
   h.rod=rod.mesh(root,'Bonnet stay piston',h.mats.metal);
   h.tip=new V3();
  }
  h.bay.visible=true;
  const p=h.tip.set(.55,.756,1.544).sub(j.pivot).applyQuaternion(j.joint.quaternion).add(j.pivot);
  const y=.774,z=1.015,angle=Math.atan2(p.z-z,p.y-y),length=Math.hypot(p.z-z,p.y-y);
  for(const shaft of [h.rod,h.sleeve]){
   shaft.position.set(0,y,z);shaft.rotation.x=angle;
   shaft.scale.y=shaft===h.rod?length:.422;
  }
 }
 // A door must not jump past a thin post on a long frame. Sample the sweep
 // against the same compound children used by the fixed-step contact pass.
 // The largest stride at the latch is < 45 mm, less than the door thickness.
 function doorTravel(c,j,requested){
  const old=j.state.phase;
  if(!c.phys||old===requested||j.name==='Bonnet')return requested;
  const at=j.pivot.clone().applyQuaternion(c.mesh.quaternion).add(c.mesh.position);
  const low=new CV(at.x-1.56,at.y-.74,at.z-1.56),high=new CV(at.x+1.56,at.y+.74,at.z+1.56);
  const bounds=new CANNON.AABB({lowerBound:low,upperBound:high}),probes=[];
  for(const body of PH.w.broadphase.aabbQuery(PH.w,bounds)){
   if(body===c.body||body===PH.ground||!body.collisionResponse)continue;
   for(const [i,shape] of body.shapes.entries()){
    if(!shape.collisionResponse||!(shape.halfExtents||shape.vertices||shape.radius))continue;
    probes.push(contactShape(body,i,body.quaternion,body.position));
   }
  }
  if(!probes.length)return requested;
  const size=j.bounds.getSize(new V3()),halfExtents=new CV(.0365,size.y/2,size.z/2);
  const stride=Math.ceil(Math.abs(requested-old)/.019),axis=new V3(0,1,0),still=new CV();
  let pass=old;
  for(let k=1;k<=stride;k++){
   const t=lerp(old,requested,k/stride),angle=t*t*(3-2*t)*(j.name.endsWith('R')?-1.04:1.04);
   const q=new T.Quaternion().setFromAxisAngle(axis,angle);
   const p=j.centre.clone().sub(j.pivot).applyQuaternion(q).applyQuaternion(c.mesh.quaternion).add(at);
   q.premultiply(c.mesh.quaternion);
   const leaf=contactPart({halfExtents},new CV(p.x,p.y,p.z),new CANNON.Quaternion(q.x,q.y,q.z,q.w));
   if(probes.some(obstacle=>contactInterval(leaf,obstacle,still,true)))break;
   pass=t;
  }
  return pass;
 }
 function near(c,on){
  const h=c.hero,v=c.components;
  if(v)v.section.visible=on;
  h.shell.visible=on;c.body3.visible=!on;h.far=!on;
  if(c.turnLamps)for(const [node,side] of [[c.turnLamps.left,1],[c.turnLamps.right,-1]]){
   node.position.x=on?0:side*c.spec.W*.435;
   node.scale.x=on?side:1;
   node.geometry=on?h.coastal.mats.indicator:h.coastal.originalSignal;
  }
  if(!on)for(const w of h.wheels)w.visible=false;
 }
 function dispose(c){
  const {shell,wheels,coastal}=c.hero;delete c.steeringWheel;
  globalThis.RoadMirrors?.release(coastal.mirrors);
  collectMirrors(c);clearLenses(shell);near(c,false);
  const geos=new Set([coastal.mats.indicator]),mats=new Set();
  for(const root of [shell,wheels[0]])root.traverse(node=>{
   if(!node.isMesh)return;
   geos.add(node.geometry);
   if(node.userData.undented)geos.add(node.userData.undented);
  });
  for(const geo of geos)geo.dispose();
  for(const m of Object.values(coastal.mats))if(m.isMaterial)mats.add(m);
  for(const m of mats)m.dispose();
  for(const key of ['clothMat','print','rubber','head','tail'])coastal.mats[key].map?.dispose();
 }
 // Both mirror backs stay in the door batches until their mounting breaks.
 // Copy only their own triangles and remove exactly those indices from the
 // damaged door. The original buffers remain untouched for the repair shop.
 function releaseMirror(c,side){
  const h=c.hero.coastal,loose=h.loose;
  if(loose.has(side)||!PH.w)return;
  const door=c.components.joints.get('DoorFront'+(side>0?'R':'L')).part;
  const centre=new V3(side*.985,.915,.535);
  const root=group(h.world,'Detached mirror');
  for(const node of door.children){
   const range=node.userData.mirror;
   if(!range)continue;
   const [start,end]=range,source=node.userData.undented;
   const geo=new T.BufferGeometry(),ids=[];
   for(const [key,attr] of Object.entries(source.attributes)){
    geo.setAttribute(key,new T.BufferAttribute(attr.array.slice(start*attr.itemSize,end*attr.itemSize),attr.itemSize));
   }
   geo.translate(-centre.x,-centre.y,-centre.z);
   for(let i=0;i<source.index.count;i++){
    const k=source.index.getX(i);if(k<start||k>=end)continue;
    ids.push(k-start);node.geometry.index.setX(i,0);
   }
   node.geometry.index.needsUpdate=true;
   geo.setIndex(ids);
   const piece=new T.Mesh(geo,node.material);piece.receiveShadow=piece.castShadow=true;root.add(piece);
  }
  door.updateWorldMatrix(true,false);
  const p=centre.applyMatrix4(door.matrixWorld),q=door.getWorldQuaternion(new T.Quaternion());
  const mass=.82,body=physDyn(new CANNON.Box(new CV(.093,.062,.067)),mass,p.x,p.y,p.z);
  body.quaternion.copy(q);body.previousPosition.copy(body.position);body.previousQuaternion.copy(body.quaternion);
  if(c.body){
   c.body.getVelocityAtWorldPoint(body.position,body.velocity);
   body.angularVelocity.copy(c.body.angularVelocity);
   c.body.mass-=mass;c.body.updateMassProperties();
  }
  const follow=()=>{
   root.position.copy(body.position);root.quaternion.copy(body.quaternion);
  };
  follow();PH.w.addEventListener('postStep',follow);
  loose.set(side,{root,body,follow});
 }
 function collectMirrors(c){
  const loose=c.hero.coastal.loose;
  for(const {root,body,follow} of loose.values()){
   if(c.body){c.body.mass+=body.mass;c.body.updateMassProperties();}
   body.world?.removeEventListener('postStep',follow);
   physRemove(body);root.parent.remove(root);
   for(const piece of root.children)piece.geometry.dispose();
  }
  loose.clear();
 }
 // Cracks stay on the deformed lens rather than a flat decal in front of it.
 function lensFracture(c,x,z){
  const {shell}=c.hero,front=z>0,side=x<0?-1:1;
  const cover=shell.getObjectByName('Lens glass'),name='Cracked '+(front?'head':'tail')+side;
  if(cover.getObjectByName(name))return;
  const face=shell.getObjectByName(front?'Head mirrors':'Tail lenses');
  const colors=face.geometry.attributes.color;
  for(let i=0;i<colors.count;i++){
   if(side*face.geometry.attributes.position.getX(i)>.26)colors.setXYZ(i,.31,.285,.276);
  }
  colors.needsUpdate=true;
  const ray=new T.Raycaster(),points=[],cx=clamp(Math.abs(x),.412,.637),cy=front?.547:.689;
  cover.updateWorldMatrix(true,false);
  const local=cover.matrixWorld.clone().invert(),dir=new V3(0,0,front?-1:1).transformDirection(cover.matrixWorld);
  function surface(a,b){
   const p=new V3(side*a,b,front?2.61:-2.61).applyMatrix4(cover.matrixWorld);
   ray.set(p,dir);
   const hit=ray.intersectObject(cover,false)[0];
   return hit?.point.addScaledVector(dir,-.002).applyMatrix4(local);
  }
  for(let i=0;i<13;i++){
   const a=i*2.4;
   let prev=surface(cx,cy);
   for(let k=1;k<7;k++){
    const px=cx+.029*k*Math.cos(a),py=cy+.011*k*Math.sin(a)+.005*Math.cos(i*k);
    const next=surface(px,py);if(!next)break;
    if(prev)points.push(prev,next);
    prev=next;
   }
  }
  const crack=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),glassCrackMaterial);
  crack.name=name;crack.renderOrder=5;cover.add(crack);
 }
 function clearLenses(shell){
  const cover=shell.getObjectByName('Lens glass');
  for(const crack of [...cover.children]){cover.remove(crack);crack.geometry.dispose();}
 }
 // Compress each affected panel in the same undeformed coordinates as its
 // liner and lamp cluster. Side crush is limited at the tyre and cabin.
 function dent(c,lx,ly,lz,amount){
  const end=Math.abs(lz)>1.73,sign=Math.sign(end?lz:lx)||1;
  const at=new V3(lx,ly,lz);
  if(amount<=0)return;
  for(const root of [c.hero.shell,c.components.section])root.traverse(node=>{
   if(!node.userData.coachwork)return;
   const source=node.userData.undented||node.geometry;
   if(source.boundingBox.distanceToPoint(at)>.96)return;
   if(!node.userData.undented){
    node.userData.undented=source;node.geometry=source.clone();c.hero.deformed=true;
   }
   const points=node.geometry.attributes.position,base=source.attributes.position;
   for(let i=0;i<points.count;i++){
    const x=base.getX(i),y=base.getY(i),z=base.getZ(i);
    const gap=end?x-lx:z-lz,depth=end?z*sign-1.79:x*sign-.61;
    if(depth<=0||Math.abs(gap)>.89)continue;
    let ramp=clamp(1-gap*gap/.79-(y-ly)**2*.8,0,1);
    // The carrier is stiffer than the surrounding panel. Blend its crush
    // position into the adjacent skin, including rubber end strips.
    const lens=end?clamp((Math.abs(x)-.22)*10,0,1)*clamp(1.6-Math.abs(y-(sign>0?.547:.689))*8,0,1):0;
    if(lens){
     const local=clamp(1-(Math.sign(x)*.53-lx)**2/.79-((sign>0?.547:.689)-ly)**2*.8,0,1);
     ramp=lerp(ramp,local,lens*.7);
    }
    const compliance=end?depth/.474:Math.min(1,depth/.29);
    const prev=end?z-points.getZ(i):x-points.getX(i);
    const limit=end?.243:Math.abs(Math.abs(z)-c.spec.wb)<.39?.016:.118;
    const crush=Math.min(limit*compliance,Math.max(0,prev*sign)+amount*ramp*ramp*compliance);
    const fold=crush*(1-lens)*Math.sin(z*26+x*7)*clamp((y-.477)*1.4,0,.4);
    points.setXYZ(i,end?x:x-sign*crush,y+fold,end?z-sign*crush:z);
   }
   points.needsUpdate=true;node.geometry.computeVertexNormals();node.geometry.computeBoundingSphere();
  });
  if(end&&amount>.135&&Math.abs(lx)>.245&&Math.abs(ly-(sign>0?.547:.689))<.3)lensFracture(c,lx,lz);
  if(amount>=.155&&Math.hypot(Math.abs(lx)-.985,ly-.915,lz-.535)<.32)releaseMirror(c,sign);
 }
 function repair(c){
  if(!c.hero.deformed)return;
  collectMirrors(c);clearLenses(c.hero.shell);
  for(const root of [c.hero.shell,c.components.section])root.traverse(o=>{
   const original=o.userData.undented;if(!original)return;
   o.geometry.dispose();o.geometry=original;delete o.userData.undented;
  });
  c.hero.deformed=false;
 }
 // The inspection table exercises the actual service hinges and damage functions.
 // Store the assembly outside userData to keep Three's clone serialization acyclic.
 const stands=new WeakMap();
 function build({variant=0}={}){
  const root=new T.Group();root.userData.vehicleCoordinates=true;
  const c={type:'sport',spec:CARSPEC.sport,paintColor:finishes[variant]?.paint??finishes[0].paint,
   plate:'AH 8142',mesh:root,body3:{},beam:{visible:false},mats:[null,null,null,LENS.headOff,LENS.tailOff,null],
   h:0,speed:0,vel:new V3(),pos:new V3(),steerA:0};
  const plate=new T.MeshStandardMaterial({roughness:.45});
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#f4f0dc';ctx.fillRect(0,0,256,96);
   ctx.strokeStyle=ctx.fillStyle='#232a35';ctx.lineWidth=4;ctx.strokeRect(4,4,248,88);
   ctx.textAlign='center';ctx.font='bold 48px monospace';ctx.fillText(c.plate,128,69);
   plate.map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);plate.map.encoding=T.sRGBEncoding;
  }
  c.mats[5]=plate;
  mount(c,root,variant);
  plate.dispose();
  // The city uses the shared instanced shadow batch. This studio-only receiver
  // shows the same four contact points without importing the renderer or world.
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;
   const g=canvas.getContext('2d');
   for(const wheel of c.hero.wheels){
    const x=64+wheel.position.x*56,z=128+wheel.position.z*56;
    const gradient=g.createRadialGradient(x,z,1,x,z,16);
    gradient.addColorStop(0,'rgba(18,16,14,.81)');gradient.addColorStop(.4,'rgba(18,16,14,.54)');
    gradient.addColorStop(1,'rgba(18,16,14,0)');g.fillStyle=gradient;g.fillRect(x-16,z-16,32,32);
   }
   const contact=new T.Mesh(new T.PlaneGeometry(128/56,256/56),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas),transparent:true,depthWrite:false}));
   contact.name='Studio tyre footprints';contact.rotation.x=-PI/2;contact.position.y=.001;root.add(contact);
  }
  stands.set(root,{c,t:0,last:-1});
  return root;
 }
 const motionView=6,serviceView=7,damageView=8;
 function advance(root,dt,index){
  const stand=stands.get(root),{c}=stand;
  if(index===stand.last&&![motionView,serviceView,11,12,13,14,15].includes(index))return false;
  if(index!==stand.last){
   if(stand.last===damageView||stand.last===14)repairVehicleComponents(c);
   stand.last=index;stand.t=0;
   if(index===damageView){
    root.updateMatrixWorld(true);
    carDent(c,.524,.518,2.134,.21);
    impactVehicleGlass(c,new V3(.26,.71,2.07),17);
   }
  }
  const t=stand.t+=dt;
  if(index===14){
   if(!PH.w)physInit();
   if(t>.68&&!c.hero.coastal.loose.size)carDent(c,.994,.83,.553,.177);
   physStep(dt);
  }
  const rolling=index===motionView||index===12||index===13||index===15,opening=index===serviceView||index===11;
  const steer=rolling?.49*Math.sin(t*1.75):0;
  stand.playing=rolling;
  if(rolling)showDriver(stand);
  c.driver=rolling?'player':null;
  c.speed=rolling?9*(1-Math.cos(t*1.07)):0;
  const spin=rolling?9*(t-Math.sin(t*1.07)/1.07)/c.spec.wr:0;
  needles(c);
  for(const [i,node] of c.hero.wheels.entries()){
   node.rotation.set(spin,i<2?steer:0,0,'YXZ');
   if(i%2)node.rotateY(PI);
   c.hero.coastal.calipers[i].rotation.x=(i%2?1:-1)*spin;
  }
  c.steerA=steer*.48;
  c.mats[4]=rolling&&t%4>3?LENS.tailBrake:LENS.tailOff;
  c.beam.visible=rolling&&t%4>1;lights(c);
  for(const j of c.components.joints.values()){
   j.state.target=opening&&(index===11||t%6<4)&&j.name!=='DoorFrontL'?1:0;
  }
  if(opening&&typeof requestScenery==='function')streamVehicleComponents(c,true);
  updateVehicleAssembly(c,opening&&index!==11?dt:1);
  if(c.seatedDriver){
   c.seatedDriver.model.visible=rolling;
   steering(c);
  }
  return true;
 }
 const layouts={coupe:{title:'Coastal Coupe',size:[1.88,1.25,4.52],span:3,build,advance,lamps:[],
  views:[
   ['Front three-quarter',[4.86,1.79,5.96],[0,.57,.19],27],
   ['Front',[0,.71,6.84],[0,.62,.36],25],
   ['Side',[8.28,.945,0],[0,.62,0],26],
   ['Rear',[0,.79,-6.84],[0,.62,-.36],25],
   ['Rear three-quarter',[4.96,1.69,-6.01],[0,.59,-.17],27],
   ['Wheel',[2.15,.519,1.75],[.814,.374,1.396],39],
   ['Motion',[5.29,1.53,5.15],[0,.59,.1],28],
   ['Service',[4.15,2.55,5.08],[.32,.67,.225],32],
   ['Impact',[2.56,1.86,4.52],[.09,.682,1.12],36],
   ['Cabin',[.026,1.024,-.58],[.065,.685,.283],70],
   ['Roof',[0,8.21,-.744],[0,0,0],44],
   ['Engine',[.77,2.05,2.88],[0,.53,1.448],43],
   ['Driver',[2.74,1.34,.686],[.195,.71,-.176],35],
   ['Cockpit',[.414,1.026,-.384],[.414,.838,.71],72],
   ['Mirror',[2.29,.968,-.346],[.962,.526,.522],48],
   ['Windscreen',[.677,1.37,2.712],[.275,.852,-.19],29]
  ],proof:[2,1,4,3]}};
 return {layouts,prepare,mount,driver,update,near,lights,dispose,repair,doorTravel,dent,contact};
})();
