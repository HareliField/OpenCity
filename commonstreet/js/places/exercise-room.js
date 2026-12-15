/* Seabright Court, west stretch rail. Local exercise trial only. Dimensions
 * in metres, referenced to the installed fitness deck. Hardware loads,
 * rubber thickness and geared feed speed are artistic estimates. */
globalThis.ExerciseRoom=(()=>{
 if(typeof location==='undefined'||!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||
    typeof qp==='undefined'||qp.get('exercise')!=='review')return null;
 const T=THREE,H=Math.PI/2,axis=[0,0,H],steel=1,rubber=2;
 const iron=0x33393b,black=0x1e2426,brass=0xba8d4f,chrome=0xb6b8b5,ivory=0xf3e4bf,amber=0xe6aa42;
 // The carriage end seals reach 95 + 10.5 mm either side of the bar.
 function stops(rack,x,z,high,stroke){
  const low=high-stroke-.1055,top=high+.1055;
  const base=.613+.083/2,pad=rack.lod?0:.018;
  rack.rod([x,(base+low-pad)/2,z],.037,low-pad-base,chrome,steel);
  rack.rod([x,top+(.046+pad)/2,z],.045,.046-pad,iron,steel);
  if(!rack.lod){
   for(const y of [low-.009,top+.009])rack.rod([x,y,z],.047,.018,amber,rubber);
   // The seven travel marks are on the upright behind each guide.
   for(let i=0;i<=6;i++)rack.slab([Math.sign(x)*.652,high-stroke*i/6,-.6935],
    [i%3?.021:.044,.006,.002],i%3?ivory:amber);
  }
 }
 // Raised 10 KG stamp, laid out as short moulded strokes on the outer land.
 // Positive horizontal on the right-hand weight faces -Z.
 function stamp(bar,s){
  const lines=[[[0,2],[1,3],[1,-3]],[[-.25,-3],[2,-3]],
   [[4,-3],[4,3],[7,3],[7,-3],[4,-3]],[[11,-3],[11,3]],[[14,3],[11,0],[14,-3]],
   [[19,2],[19,3],[16,3],[16,-3],[19,-3],[19,0],[17.6,0]]];
  const u=.007;
  for(const line of lines)for(let i=1;i<line.length;i++){
   const [x,y]=line[i-1],[a,b]=line[i],dy=(b-y)*u,dz=s*(x-a)*u;
   bar.slab([s*.881,.123+(y+b)*u/2,s*(9.5-(x+a)/2)*u],
    [.002,Math.hypot(dy,dz)+.004,.0055],ivory,0,rubber,[Math.atan2(dz,dy),0,0]);
  }
 }
 function plates(bar,s){
  // Three touching 60 mm captive plates on a 56 mm sleeve. The 10 kg
  // markings leave 20 kg of the existing 80 kg moving mass for the hardware.
  const lod=bar.lod,n=[36,16,12][lod];
  const profile=lod?
   [[.028,-.03],[.196,-.03],[.205,-.023],[.205,.023],[.196,.03],[.028,.03]]:
   [[.028,-.03],[.195,-.03],[.202,-.027],[.205,-.022],[.205,.022],[.202,.027],[.195,.03],
    [.173,.03],[.169,.028],[.166,.03],[.028,.03]];
  const path=profile.map(([r,y])=>new T.Vector2(r,y));
  for(const x of [.73,.79,.85]){
   bar.add(new T.LatheBufferGeometry(path,n),[s*x,0,0],x===.79?0x424445:0x313337,rubber,[0,0,-s*H]);
  }
  for(const t of [-1,1]){
   const edge=.79+t*.09;
   bar.rod([s*(edge+t*.014),0,0],.055,.028,iron,steel,axis,n);
   if(!lod){
    bar.rod([s*(edge+t*.036),0,0],.044,.016,chrome,steel,axis,24);
    bar.rod([s*(edge+t*.014),.058,0],.009,.012,brass,steel,[],6);
   }
  }
  if(!lod)stamp(bar,s);
 }
 // One continuous jacket. Tangents are horizontal at the strain reliefs
 // and at both ends of the slack section lying on the rubber floor.
 function flex(x,wall,motor,deck){
  const material=INTERIORS.materials.rubber;
  const radius=.008,y=deck+radius,plug=.394,inlet=deck+.233;
  const p=(h,z)=>new T.Vector3(x,h,z);
  const path=new T.CurvePath();
  path.add(new T.CubicBezierCurve3(p(plug,wall+.09),p(plug,wall+.3),p(y,wall+.15),p(y,wall+.43)));
  path.add(new T.LineCurve3(p(y,wall+.43),p(y,motor-.46)));
  path.add(new T.CubicBezierCurve3(p(y,motor-.46),p(y,motor-.18),p(inlet,motor-.28),p(inlet,motor-.084)));
  const jacket=new T.TubeBufferGeometry(path,56,radius,10,false);
  jacket.name='Treadmill flex';addGeo(material,jacket,true);
  const start=wall+.57,end=motor-.59;
  plainBox(material,x-.034,x+.034,deck,deck+.019,start,end);
  for(const s of [-1,1]){
   plainBox(material,x+s*.044-.01,x+s*.044+.01,deck,deck+.008,start,end);
   for(const z of [start+.04,end-.04])
    worksBeam(CITY_WORKS.m.iron,[x+s*.044,deck+.008,z],[x+s*.044,deck+.011,z],.006);
  }
  for(const [z,h,s] of [[wall,plug,1],[motor,inlet,-1]]){
   const piece=(start,end,r,m=material)=>worksBeam(m,[x,h,z+s*start],[x,h,z+s*end],r);
   piece(-.003,.016,.039,CITY_WORKS.m.iron);
   piece(.016,.062,.028);
   piece(.062,.097,.013);
   for(const t of [.064,.074,.084])piece(t,t+.005,.016);
  }
 }
 // A powered floor mat winds into the enclosed lower reel. The two spare
 // rolls rest in cradles above it. Only the fitted mat is controllable.
 const run=1.84,width=.64;
 let corner;
 function cabinet(Part,x,y,z){
  const root=new T.Group();root.userData.lod=0;
  root.name='Stretch rail · mat station';root.position.set(x,y,z);
  const body=new Part(root,'Mat locker and shelf'),wood=0xb6834e,sea=0x38605c;
  body.slab([0,.156,.18],[.784,.262,.33],sea,.016);
  for(const s of [-1,1]){
   body.slab([s*.38,.143,.18],[.034,.286,.33],iron,.006);
   for(const t of [.043,.317])body.slab([s*.38,.539,t],[.037,.506,.032],iron);
   // A rubber lip returns the mat flat through the slot.
   body.slab([s*.353,.013,.032],[.04,.026,.037],black);
  }
  body.slab([0,.039,.013],[.69,.037,.017],black,.004,rubber);
  body.slab([0,.065,.011],[.662,.007,.014],chrome,0,steel);
  body.slab([0,.814,.18],[.82,.044,.36],wood,.009);
  for(let i=-3;i<=3;i++)body.slab([.106*i,.837,.18],[.103,.002,.327],i%2?0xc69158:0xc08a52);
  for(const j of [0,1]){
   const level=.389+.238*j,r=.086;
   const support=level-Math.sqrt(r*r-.061**2)-.017;
   for(const s of [-1,1]){
    // Tangency at the inner top corners of the cradle rails.
    body.slab([0,support,.18+s*.077],[.73,.034,.032],iron,0,steel);
    body.slab([s*.38,support,.18],[.03,.034,.246],iron,0,steel);
   }
   const colour=j?0xb77350:0x476c79;
   body.rod([0,level,.18],r,.675,colour,rubber,axis,24);
   for(const s of [-1,1]){
    body.rod([s*.201,level,.18],r+.002,.034,black,rubber,axis,24);
    body.rod([s*.338,level,.18],.026,.003,black,rubber,axis,16);
    for(const a of [.04,.059,.078])
     body.add(new T.TorusBufferGeometry(a,.0016,3,20),[s*.3375,level,.18],iron,rubber,[0,H,0]);
   }
  }
  // Start/stop switch on the aisle-facing end. Keep it out of the fan bay.
  body.slab([.375,.744,.18],[.04,.096,.26],iron,.005);
  body.rod([.4,.744,.18],.036,.01,black,rubber,axis);
  body.rod([.4075,.744,.18],.027,.005,amber,rubber,axis);
  body.finish();
  const sheet=new Part(root,'Retractable warmup mat');
  sheet.slab([0,.003,-run/2+.009],[width,.006,run+.018],0x53877c,0,rubber);
  for(const s of [-1,1]){
   sheet.slab([s*.298,.0065,-run/2+.009],[.008,.001,run+.018],ivory);
   sheet.slab([s*.233,.0065,-run+.071],[.107,.001,.013],ivory);
  }
  sheet.slab([0,.0065,-run+.071],[.07,.001,.013],amber);
  sheet.finish();
  const mesh=sheet.node.children[0],pos=mesh.geometry.attributes.position;
  mesh.castShadow=false;
  mesh.geometry.computeBoundingSphere();
  // Feed only the leading edge and the woven markers. The lip stays fixed.
  const edge=[];
  for(let i=0;i<pos.count;i++)if(pos.getZ(i)<-1)edge.push([i,pos.getZ(i)+run]);
  return {root,feed(length){
   for(const [i,d] of edge)pos.setZ(i,d-length);
   pos.needsUpdate=true;
  }};
 }
 function obstruction(){
  const {x,y,z}=corner;
  const occupies=p=>p&&Math.abs(p.y-y)<.56&&Math.abs(p.x-x)<width/2+.35&&
   p.z>z-run-.35&&p.z<z+.35;
  if(occupies(player.pos)||typeof peds!=='undefined'&&peds.some(p=>occupies(p.pos)))return true;
  let occupied=false;
  // visitPropFootprints starts its vertical slice 10 cm above the supplied
  // datum. Lower that slice here to include small items lying on the mat.
  if(typeof visitPropFootprints==='function')
   visitPropFootprints(x-width/2,x+width/2,z-run,z,y-.11,()=>{occupied=true;});
  return occupied;
 }
 function unavailable(){
  if(weather.hour<6||weather.hour>=22)return 'Fitness room · 06–22';
  if(!cityPowerAt(corner.x,corner.z))return 'Mat reel offline';
  if(obstruction())return 'Clear the stretch mat';
  return '';
 }
 function install(block,r,y,Part){
  const x=r.x0+22.44,z=r.z0+5.30;
  block.bld.push({x0:x-.41,x1:x+.41,z0:z,z1:z+.36,y0:y,h:y+.838});
  const deck={x0:x-width/2,x1:x+width/2,z0:z-run,z1:z,y:y+.006};
  CITY_WORKS.floors.push(deck);
  corner={x,y,z,Part,deck,length:run,goal:.105,moving:false};
  worksPanel(x+.53,y,z+.15,()=>corner.moving?'STOP MAT':corner.goal===run?'LAY OUT MAT':'RETURN MAT',()=>{
   if(corner.moving){corner.moving=false;return;}
   const reason=unavailable();
   if(reason)return toast(reason,1400);
   corner.moving=true;
  },.54);
 }
 function step(dt,pos){
  if(!corner)return;
  const c=corner;
  if(Math.hypot(pos.x-c.x,pos.z-c.z,2*(pos.y-c.y))>45){
   if(c.view?.root.parent)scene.remove(c.view.root);
   c.moving=false;return;
  }
  c.view??=cabinet(c.Part,c.x,c.y,c.z);
  if(!c.view.root.parent)scene.add(c.view.root);
  if(!c.moving||!Number.isFinite(dt)||dt<=0)return;
  const reason=unavailable();
  if(reason){c.moving=false;toast(reason,1400);return;}
  const travel=c.goal-c.length;
  c.length+=Math.sign(travel)*Math.min(Math.abs(travel),dt*.74);
  if(Math.abs(c.goal-c.length)<1e-7){
   c.length=c.goal;c.moving=false;c.goal=c.length===run?.105:run;
  }
  c.deck.z0=c.z-c.length;
  c.view.feed(c.length);
 }
 // The hall tile's negative polygon offset can put it in front of rubber
 // 5 mm above it at grazing angles. Cut around the deck in the same draw,
 // preserving the original room-wide UVs for tile and contact shadows.
 function limestone(w,d){
  const g=new T.PlaneBufferGeometry(w-.54,d-.54,3,3);
  const xs=[.27,w-17,w-.42,w-.27],zs=[.27,.42,9.6,d-.27];
  for(let i=0;i<16;i++){
   const x=xs[i%4],z=zs[i>>2];
   g.attributes.position.setXY(i,x-w/2,d/2-z);
   g.attributes.uv.setXY(i,(x-.27)/(w-.54),1-(z-.27)/(d-.54));
  }
  g.setIndex(Array.from(g.index.array).filter((_,i)=>i<24||i>=30));
  return g;
 }
 return {stops,plates,flex,install,step,limestone};
})();
