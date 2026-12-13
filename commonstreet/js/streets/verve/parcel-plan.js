/* Proposed Verve St plans. No renderer, live registrations or resident bindings.
 * World metres. +x east, +z south. W/E describe which side of Verve the lot is on.
 * Rectangles meet on partition centrelines. Allow 60 mm each side for linings.
 * Room openings are measured along 'axis'. Interior bedroom and bath leaves slide
 * in paired wall pockets. The apartment door swings into the clear entrance hall.
 * Addresses and programmes are proposals. Existing sites, stair cores,
 * storeys and street openings are checked against the city in verve-parcel-plan-test.
 */
globalThis.VerveParcels=(()=>{
 const round=n=>Math.round(n*1e6)/1e6;
 const point=(x,z)=>({x:round(x),z:round(z)});
 const box=(a,b)=>({x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z)});
 const area=r=>round((r.x1-r.x0)*(r.z1-r.z0));
 const door=(at,width,base,height,side,leaf)=>({...at,axis:'z',width,base,height,side,leaf});
 // One entry per floor, north to south within the floor. The first number
 // counts sleeping places, including any spare bed. Letters refer to flats.
 const sites=[
  {
   id:'studio',number:101,name:'Verve Nail Studio',z:[330.5,340.9],roofY:18.5,stock:335.94,
   architecture:{
    identity:'Studio corner · fluted stone piers turn onto Studio Boulevard under a stepped cornice.',
    structure:'Brick bearing returns and paired steel lintels carry shallow joists over the salon.',
    palette:['Rose buff brick','Fluted limestone','Bronze sash','Plum enamel'],
    roof:'Zinc coping steps down to a screened salon exhaust and a rear rain hopper.',
    circulation:'Enter the west lane from Studio. Keep the three manicure pairs clear of the stock aisle.',
    back:'Polish stock and towels behind the glazed leaf. Vent separately from the flats.',
    common:'Linen press'
   },
   stack:[[[3,'Two rooms for a small family']],[[2,'Corner flat with a cutting table']],
    [[3,'Nursery beside the main bedroom']],[[2,'Top-floor flat with a reading alcove']]]
  },
  {
   id:'books',number:103,name:'Paper & Pine Books',z:[340.9,349.05],roofY:18.5,stock:342.01,
   architecture:{
    identity:'The bindery · narrow pine reveals, recessed shop door and paired display cases on the passage.',
    structure:'Brick piers support steel shop beams and timber floors. Keep the passage lintels independent.',
    palette:['Soot red brick','Oiled pine','Green grey sash','Aged brass'],
    roof:'Folded zinc edges, north-facing stair lantern and a screened rear downpipe.',
    circulation:'Walk through the passage to the west lane. Turn around the crosswise stair on its north side.',
    back:'Rear book boxes stay dry behind the stock door. Retain the atlas desk, lamp and passage glass.',
    common:'Book exchange'
   },
   stack:[[[2,'Passage flat with a desk']],[[2,'Reading room and one bedroom']],
    [[2,'Flat with a map table']],[[2,'Top-floor writing room']]]
  },
  {
   id:'donuts',number:105,name:'Night Shift Donuts',z:[351.8,361.1],roofY:15,
   architecture:{
    identity:'Bakers’ walk · cream tile at hand height, brick soldier courses and deep northern reveals.',
    structure:'Steel transfer beam above the counter, insulated slab over the bakery, masonry end walls.',
    palette:['Ochre brick','Cream ceramic','Oxide red steel','Walnut'],
    roof:'A separated oven flue rises above the parapet away from opening lights. Drain to the lane.',
    circulation:'Take the passage to the west lane and approach the stair from the west. Leave the shop front clear.',
    back:'Keep the two lit cases and stock shelves. Reserve sealed extraction above the warm preparation bench.',
    common:'Drying cupboard'
   },
   stack:[[[2,'Two separate beds by the passage']],[[4,'Parent room and three children’s beds']],
    [[2,'Quiet morning flat with a breakfast table']]]
  },
  {
   id:'laundry',number:107,name:'Wash House',z:[361.1,373.5],roofY:15,
   architecture:{
    identity:'Wash House · broad glazed bays with a blue tile plinth wrapping the Foundry corner.',
    structure:'Reinforced concrete on masonry cross walls. Isolate the washer bed from the suspended floors.',
    palette:['Ironspot brick','Cobalt tile','Warm limewash','Galvanised steel'],
    roof:'Separate lint exhaust and plumbing vents, with a caged drying area outside the stair head.',
    circulation:'Enter the west lane from Foundry. Reach the stair without walking through the machine row.',
    back:'Retain the washer bank, folding benches, emergency clothes rail allowance and service manifold.',
    common:'Laundry drying room'
   },
   stack:[[[2,'One bedroom with a wardrobe wall']],[[4,'Family flat with twin children’s beds']],
    [[3,'Two bedrooms and a homework nook']]]
  },
  {
   id:'deli',number:102,name:'Ferris Market',z:[330.5,344.5],roofY:18.4,stock:343.39,
   architecture:{
    identity:'Ferris corner · glazed produce bays under a green fascia, heavy lintels on Studio Boulevard.',
    structure:'Concrete columns set behind brick piers carry a beam over the wide shop and cold cases.',
    palette:['Pale stock brick','Bottle green enamel','Grey terrazzo','Brushed brass'],
    roof:'Rubber-isolated condenser rail behind a louvred screen, internal gutter to the rear.',
    circulation:'Use the east lane from Studio. Retain the separate southern delivery aisle inside the market.',
    back:'Cold stock through the delivery leaf, till on its original side. Keep the cooler vents clear.',
    common:'Household stores'
   },
   stack:[[[4,'Twin beds and a corner dining room']],[[3,'Two bedrooms with workroom']],
    [[4,'Family table and shared study']],[[2,'One bedroom with a drawing studio']]]
  },
  {
   id:'tailor',number:104,name:'Juniper Tailor',z:[344.5,355.1],roofY:18.4,
   architecture:{
    identity:'Juniper · four slender bays with linen shades and recessed navy shop joinery.',
    structure:'Steel over the fitting windows, parallel brick party walls and timber joists.',
    palette:['Sand brick','Indigo paint','Pale oak','Nickel'],
    roof:'Standing seams fall to a rear box gutter. Keep the stair head and vent access open.',
    circulation:'Reach the stairs along the east lane. The fitting booth stays private behind its curtain.',
    back:'Live sewing bench, garment rail and loose chair remain on the sales floor. No invented rear shop door.',
    common:'Pressing room'
   },
   stack:[[[2,'Table for pattern cutting']],[[3,'Two bedrooms with a sewing nook']],
    [[2,'Dressmaker’s worktable and bedroom']],[[3,'Two bedrooms and a window seat']]]
  },
  {
   id:'cafe',number:106,name:'Maré Coffee Co.',z:[355.1,373.5],roofY:22.2,
   architecture:{
    identity:'Maré · seven upper bays, two shop canopies and a rounded render return at Foundry.',
    structure:'Concrete frame and flush infill. The shared dwelling wall lands at the third street pier.',
    palette:['Ivory render','Teal glaze','Patinated bronze','Rift oak'],
    roof:'Screen the coffee extract and tanks behind the high parapet. Drain to the east lane.',
    circulation:'Enter from Foundry via the east lane. A shared landing divides north A from south B.',
    back:'Keep the long banquette, working espresso bench, cold service and café door independent of residents.',
    common:'Shared south rooms on Foundry'
   },
   stack:[[[1,'Single bedroom and breakfast counter'],[3,'Family flat on Foundry']],
    [[1,'Work desk beside the window'],[2,'One bedroom with a piano alcove']],
    [[1,'Single bedroom and reading table'],[3,'Small family flat and play corner']],
    [[1,'Writing desk and galley'],[2,'Corner studio with a large lounge']],
    [[1,'Single bedroom and easel'],[3,'Two bedrooms and a roof-level outlook']]]
  }
 ];

 // Each household brief reserves a different use by the living-room window.
 // [name, length along the return, depth into the room]. These are envelopes,
 // not props. The measured door path must still work with each zone occupied.
 const windowUses={
  '101-1A':['Play table',1.05,.76], '101-2A':['Cutting table',1.86,.95],
  '101-3A':['Nursing chair',.95,.93], '101-4A':['Reading chaise',1.72,.77],
  '102-1A':['Dining table',2,1.10], '102-2A':['Bookcase',1.64,.43],
  '102-3A':['Family bench',1.92,.62], '102-4A':['Drafting board',1.56,.91],
  '103-1A':['Writing desk',1.32,.67], '103-2A':['Reading chair',.94,.87],
  '103-3A':['Map table',1.81,1.15], '103-4A':['Manuscript desk',1.6,.75],
  '104-1A':['Pattern table',1.84,.94], '104-2A':['Sewing machine',1.13,.64],
  '104-3A':['Dress form and bench',1.95,.78], '104-4A':['Window seat',1.56,.59],
  '105-1A':['Writing desk',1.1,.55], '105-2A':['Toy storage',1.42,.48],
  '105-3A':['Breakfast table',1.22,.76], '106-1A':['Low bookshelves',1.23,.41],
  '106-1B':['Family settee',1.89,.81], '106-2A':['Work desk',1.36,.76],
  '106-2B':['Upright piano and stool',1.54,1.15], '106-3A':['Reading table',1.15,.62],
  '106-3B':['Play mat',1.82,1.38], '106-4A':['Writing desk',1.27,.69],
  '106-4B':['Daybed',2.03,1.01], '106-5A':['Easel and stool',1.09,1.02],
  '106-5B':['Low window bench',1.59,.56], '107-1A':['Shirt press',1.33,.66],
  '107-2A':['Two-place school desk',1.97,.71], '107-3A':['Low window bench',1.21,.66]
 };
 // Preserve the actual two-flight core. Every site has the same controlling
 // rise (ground to 4.10). Its orientation follows the clear rear shell.
 function stairs(rect){
  const alongX=rect.x1-rect.x0>rect.z1-rect.z0;
  const uc=(alongX?rect.z0+rect.z1:rect.x0+rect.x1)/2;
  const vc=(alongX?rect.x0+rect.x1:rect.z0+rect.z1)/2;
  const run=11*.275,landing=1.21,v0=vc-(run+landing)/2,v1=v0+run;
  const xy=(u,v)=>alongX?point(v,u):point(u,v);
  const zone=(u,v,w)=>box(xy(uc-u,v),xy(uc+u,w));
  return {alongX,uc:round(uc),v0:round(v0),v1:round(v1),run:round(run),landing,
   opening:zone(1.305,v0,v1+landing),approach:zone(1.525,v0-landing-.23,v1+landing+.23),
   foot:zone(1.305,v0-landing,v0),up:xy(uc-.68,v0-.60),down:xy(uc+.68,v0-.60)};
 }

 // Local d runs from the shop glass toward the rear lane. Local t runs
 // across a flat. The return to world coordinates also handles mirrored plans.
 function dwelling(p,f,letter,brief,a,b,bays,flip){
  const [capacity,purpose]=brief;
  const label=f.level+letter,id=p.number+'-'+label;
  const at=(d,t)=>p.at(d,flip?b-t:a+t),rect=(d0,d1,t0,t1)=>box(at(d0,t0),at(d1,t1));
  const w=b-a,pitch=w/bays,start=.27,end=w-.27,D=p.depth;
  const rooms=[],openings=[];
  function room(key,name,d0,d1,t0,t1){
   const r={id:key,name,rect:rect(d0,d1,t0,t1),furniture:[]};
   rooms.push(r);
   return (item,d,t,length,width)=>r.furniture.push({name:item,rect:rect(d,d+length,t,t+width)});
  }
  function link(from,to,d,t,width,kind='open'){
   const o={...at(d,t),from,to,axis:'z',width,kind};
   // 36 mm flush leaves, 10 mm extra travel to clear the stops, 30 mm
   // beyond each parked leaf for the track buffer. No pocket runs around
   // a corner. Keep 60 mm for the return lining plus an end stud.
   if(kind==='slider'){
    const half=width/2;
    o.pockets=[-1,1].map(dir=>{
     const travel=(flip?-1:1)*dir*(half+.01);
     const leaf=(a,b,r)=>rect(d-r,d+r,t+dir*a,t+dir*b);
     return {closed:leaf(0,half,.018),open:leaf(half+.01,width+.01,.018),
      rect:leaf(half,width+.04,.033),travel:round(travel)};
    }).sort((a,b)=>a.travel-b.travel);
   }
   openings.push(o);
  }
  const family=capacity>=3||id==='105-1A',kids=id==='105-2A';
  // In narrow four-bay family homes the smaller room comes first.
  // Divisions move off pier centres but stay inside the solid masonry.
  // The wider middle bedroom gives two adults independent bedside aisles.
  const middle=family&&bays===4;
  const first=middle?pitch-.10:(bays>=4?2:1)*pitch+(p.id==='books'?.535:id==='105-3A'?.36:0);
  const second=middle?2*pitch+.43:family?first+pitch:first;
  const day=kids?4.28:3.96+(f.level%3)*.12,cross=day+(id==='107-3A'?2.35:1.36);
  const l=middle?first:start,r=middle?second:first;
  const bed=room('bed','Bedroom',.32,day,l,r);
  const single=capacity===1||id==='105-1A'||kids;
  const bedWidth=single?.94:r-l<3.08?1.30:r-l<3.33?1.38:1.5;
  bed(single?'Single bed':'Double bed',.46,single?l+.13:(l+r-bedWidth)/2,2.02,bedWidth);
  const dualDesk=id==='106-5B';
  // The sliding wardrobe faces the foot aisle. It never masks the
  // bedroom opening, including when the panels are fully drawn.
  bed(dualDesk?'Weather desk':'Wardrobe',day-.61,l+.10,.52,Math.min(1.45,r-l-1.73));
  link('hall','bed',day,r-(id==='107-3A'?1.49:1.11),.94,'slider');
  if(family){
   const left=middle?start:first,right=middle?first:second;
   const nursery=id==='101-3A';
   const small=room('bed2',nursery?'Nursery':kids?'Children’s room':'Second bedroom',.32,day,left,right);
   const twin=capacity===4&&!kids,size=twin?Math.min(.90,(pitch-.98)/2):middle?.80:.91,offset=twin||middle?.07:.10;
   if(nursery){
    small('Cot',1.37,left+.12,1.42,.76);
    small('Changing chest',1.36,right-.54,1.07,.45);
   }else{
    small(kids?'Two bunks':'Single bed',.71,left+offset,2.02,size);
    if(capacity===4)small('Single bed',.71,right-size-offset,2.02,size);
    else small(dualDesk?'Illustration desk':'Desk',.92,right-(middle?.50:.56),1.16,middle?.425:.46);
   }
   link('hall','bed2',day,(left+right)/2,.94,'slider');
  }
  const living=room('living','Living room',.32,day,second,end);
  living('Sofa',1.03,second+.14,1.86,.85);
  const [task,length,width]=windowUses[id];
  living(task,.82,end-width-.13,length,width);
  const activity=[];
  if(id==='106-2B'){
   living('Padded cello cradle',.55,second+1.17,.50,.72);
   living('Low cello chair',2.04,second+2,.49,.48);
   // Seated facing the window. The bow sweeps across the string plane,
   // in front of the chair and clear of the keyboard stool at both ends.
   activity.push({name:'Cello bow sweep',rect:rect(1.18,1.96,second+1.10,second+3.47)});
  }
  link('hall','living',day,(second+end)/2,Math.min(2.46,end-second-.4));
  const hall=room('hall','Cross hall',day,cross,start,end);
  if(id==='107-3A'){
   hall('Cork homework desk',day+.09,first-.62,.54,1.24);
   activity.push({name:'Desk chair in use',rect:rect(day+.63,day+1.27,first-.31,first+.31)});
  }
  const foyer=start+1.92,wet=foyer+2.36;
  const entry=room('entry','Entrance',cross,D,start,foyer);
  entry(dualDesk?'Wardrobe':'Coat cupboard',cross+.2,start+.12,1.05,.46);
  const entryT=foyer-.81;
  link('hall','entry',cross,entryT,1.22);
  const leaf=door(at(D,entryT),1.06,f.y,2.16,p.side,'inward');
  leaf.hinge=at(D,entryT+.53);
  const bath=room('bath','Bathroom',cross,D,foyer,wet);
  bath('Shower',D-1.07,foyer+.12,.94,.94);
  bath('WC',D-1.44,wet-.88,.72,.63);
  bath('Basin',cross+.25,foyer+.11,.64,.49);
  link('hall','bath',cross,(foyer+wet)/2,.94,'slider');
  // The narrow bookshop has a deeper stockroom. Keep its stack behind
  // the inside face of the 9.01 m rear wall, clear of the existing book boxes and ceiling.
  const shaft=rect(D-(p.id==='books'?.26:.56),D,wet-.48,wet+.24);
  const service={rect:shaft,panel:at(D,wet-.12),uses:['soil','water','extract','power in separate sleeve']};
  const wide=end-wet>5.8,cut=wide?end-2.72:end;
  const kitchen=room('kitchen','Kitchen and dining',cross,D,wet,cut);
  kitchen('Sink and hob',D-.82,wet+.42,.63,Math.min(cut-wet-.56,3.36));
  const dining=cut-wet>3.62;
  if(dining){
   kitchen('Fridge',cross+.17,wet+.12,.70,.71);
   kitchen('Dining table',cross+.15,cut-.93,1.32,.77);
   link('hall','kitchen',cross,wet+2.06,1.32);
  }else{
   kitchen('Fridge',cross+.2,cut-.84,.7,.71);
   kitchen('Breakfast bar',cross+.23,wet+.12,1.25,.52);
   link('hall','kitchen',cross,wet+1.36,1.32);
  }
  if(wide){
   const work=room('study','Workroom',cross,D,cut,end);
   work('Worktable',D-1.01,cut+.22,.78,1.83);
   link('hall','study',cross,cut+1.24,.98,'slider');
  }
  // These are reservations for operations, not new walls or furniture.
  // A fridge opens across the aisle, away from the person at its handle.
  // Sliding storage fronts stay inside their cabinet footprint.
  const fridgeFront=dining?wet+.83:cut-.84;
  const operations=[
   {name:'Fridge',stand:at(cross+1.35,fridgeFront+(dining?.52:-.52)),
    sweep:rect(cross+(dining?.17:.20),cross+(dining?.87:.90),fridgeFront,fridgeFront+(dining?.70:-.70))},
   {name:'Sink and hob',stand:at(D-1.28,wet+1.15),
    aisle:rect(D-1.72,D-.82,wet+.42,wet+.42+Math.min(cut-wet-.56,3.36))},
   {name:dualDesk?'Wardrobe':'Coat cupboard',stand:at(cross+.72,start+1.04)},
   {name:dualDesk?'Weather desk':'Wardrobe',stand:at(day-1.04,l+.57)},
   {name:'Shower',stand:at(D-1.52,foyer+.59)},
   {name:'Basin',stand:at(cross+.55,foyer+1.03)},
   {name:'WC',stand:at(D-1.92,wet-.58)}
  ];
  if(id==='106-5B')operations.push({name:'Illustration desk',stand:at(1.47,start+1.29)});
  if(id==='107-3A')operations.push({name:'Cork homework desk',stand:at(day+1.06,first)});
  if(id==='101-3A')operations.push({name:'Changing chest',stand:at(2.06,start+1.28)});
  const footprint=rect(.32,D,start,end);
  return {id,label,purpose,capacity,rect:footprint,area:area(footprint),door:leaf,rooms,openings,service,activity,operations};
 }

 // Cut the two stair routes and their turning areas out of the common
 // rooms. The remaining open floor is the residents' gallery. Its rectangles
 // are a paving schedule, so their shared edges have no walls or curbs.
 function circulation(shell,cuts){
  let tiles=[shell];
  for(const b of cuts){
   tiles=tiles.flatMap(r=>{
    const x0=Math.max(r.x0,b.x0),x1=Math.min(r.x1,b.x1);
    const z0=Math.max(r.z0,b.z0),z1=Math.min(r.z1,b.z1);
    if(x0>=x1||z0>=z1)return [r];
    return [{...r,x1:x0},{...r,x0:x1},{x0,x1,z0:r.z0,z1:z0},{x0,x1,z0:z1,z1:r.z1}]
     .filter(a=>a.x1>a.x0&&a.z1>a.z0);
   });
  }
  return tiles;
 }
 // Shared facilities with lane daylight. The north bay gives up extra
 // width for the first stair tread and the continuous route around it.
 const rearUses={
  studio:['Seasonal storage','Suitcases','Linen shelves'],books:['Archive','Map drawers','Reading shelf'],
  donuts:['Pram store','Folding prams','Hanging rail'],laundry:['Mending room','Sewing bench','Folding table'],
  deli:['Repair bench','Hand tools','Storage racks'],tailor:['Fabric store','Bolt racks','Pressing board'],
  cafe:['Residents’ room','Library wall','Sorting table']
 };
 function sharedRooms(p,f,w,zone,at,face){
  const [north,rack,bay]=rearUses[p.id],m=w/2;
  const south=p.id==='cafe'?[
   ['Laundry','Linen counter','Mobile drying rack'],
   ['Music room','Case lockers','Instrument bench'],
   ['Playroom','Toy cubbies','Activity table'],
   ['Growing room','Potting bench','Plant stand'],
   ['Reading room','Bookcases','Reading table']
  ][f.level-1]:[p.architecture.common,bay];
  const northEnd=m-(p.core.alongX?2.73:3.78),southStart=m+(p.core.alongX?1.85:2.63);
  const d=p.depth+1.52;
  function room(name,a,b,fixture,northern){
   const center=(a+b)/2;
   const entry=door(at(d,center),b-a<1.15?.86:.94,f.y,2.14,face,'inward');
   entry.hinge=at(d,center+(northern?-1:1)*entry.width/2);
   const furniture=[];
   const item=(name,d0,d1,t0,t1)=>furniture.push({name,rect:zone(d0,d1,t0,t1)});
   if(b-a<1.9){
    // Narrow stores use a short end rack below the lane sill. No shelf
    // narrows the approach to it or crosses the opening leaf.
    item(fixture,16.59,17.10,a+.12,b-.12);
   }else{
    item(fixture,d+1.35,16.65,a+.14,a+.74);
    if(b-a>3.5)item('Storage bench',d+1.52,16.28,b-.72,b-.13);
   }
   if(p.id==='cafe'){
    if(northern){
     item(['Parcel table','Repair table','Games table','Potting bench','Reading table'][f.level-1],
      d+2.06,d+3.88,center-.49,center+.49);
    }else item(south[2],d+1.92,d+3.62,center-.38,center+.38);
   }
   return {name,rect:zone(d,17.23,a,b),door:entry,furniture};
  }
  const rooms=[room(south[0],southStart,w-.27,south[1],false)];
  if(northEnd-.27>=1.07)rooms.push(room(north,.27,northEnd,rack,true));
  return rooms;
 }

 function parcel(site){
  const {id,number,name,roofY,architecture,stack,z:[z0,z1]}=site;
  const west=number%2===1,side=west?'W':'E',face=west?'E':'W',front=west?244:268;
  const at=(d,t)=>point(front+(west?-d:d),z0+t);
  const zone=(d0,d1,t0=0,t1=w)=>box(at(d0,t0),at(d1,t1));
  const w=z1-z0,m=w/2,n=Math.round(w/2.73),pitch=w/n;
  const shop={
   rect:zone(0,6.65),floor:.174,door:door(at(id==='books'?.47:.027,m),1.289,.175,2.6,face,'glass'),
   stock:site.stock?zone(6.65,8.89):null,
   stockDoor:site.stock?door(at(6.57,site.stock-z0),1.10,id==='books'?.172:.175,2.19,face,
    id==='studio'?'glass':'wood'):null
  };
  const rear={rect:zone(site.stock?9.01:7.75,17.5),door:door(at(17.485,m),1.168,.15,2.158,side,'wood')};
  const core=stairs(rear.rect);
  const depth=core.alongX?(site.stock?9.50:8.84):(site.stock?10.30:9.70);
  const p={id,number,name,side,block:[west?3:4,5],rect:zone(0,17.5),roofY,architecture,
   shop,rear,core,depth,at,floors:[],party:{}};
  for(const [edge,z] of [['N',z0],['S',z1]]){
   const other=sites.find(s=>s.number%2===number%2&&s.z[edge==='N'?1:0]===z);
   if(other)p.party[edge]={neighbor:other.number,sharedTop:Math.min(other.roofY,roofY),z};
  }
  const height=(roofY-4.10)/stack.length;
  for(const [i,briefs] of stack.entries()){
   const y=round(4.10+i*height),top=round(4.10+(i+1)*height);
   const f={level:i+1,y,top,landing:zone(depth,depth+1.35,.27,w-.27),
    windows:[],units:[]};
   f.shared=sharedRooms(p,f,w,zone,at,face);
   f.common=f.shared[0];
   f.circulation=circulation(zone(depth,17.23,.27,w-.27),
    [f.landing,core.opening,...f.shared.map(r=>r.rect)]);
   for(const [index,brief] of briefs.entries()){
    const a=index?3*pitch:0,b=briefs.length===2&&!index?3*pitch:w;
    f.units.push(dwelling(p,f,index?'B':'A',brief,a,b,Math.round((b-a)/pitch),index===1||number===107||number===104));
   }
   for(let k=0;k<n;k++){
    const ac=(k+2*i+5)%5===2;
    const t=west?w-(k+.5)*pitch:(k+.5)*pitch;
    f.windows.push({...at(0,t),side:face,width:round(2*Math.min(pitch*.277,.70)),
     sill:round(y+.37*height),head:round(y+.908*height),ac,kind:'street'});
   }
   // A solid party edge stays blind even where the next roof steps down.
   // The two open ends and the book passage receive real side light.
   for(const edge of ['N','S']){
    if(p.party[edge])continue;
    for(const d of [2.12,depth-1.58,15.72]){
     f.windows.push({...at(d,edge==='N'?0:w),side:edge,width:1.25,
      sill:round(y+1.10),head:round(y+2.78),kind:'flank'});
    }
   }
   const north=f.shared[1],northWidth=north?north.rect.z1-north.rect.z0:2.30;
   for(const t of [.27+northWidth/2,m,w-1.31]){
    f.windows.push({...at(17.5,t),side,width:round(t<m?Math.min(1.18,northWidth-.32):1.18),sill:round(y+1.12),head:round(y+2.67),kind:'lane'});
   }
   p.floors.push(f);
  }
  rear.risers=p.floors[0].units.map(u=>u.service.rect);
  // Follow createStoreys and flightMetrics before rounding. At a nominal
  // 3.60 m rise the last binary digit can change the number of treads.
  const slab=i=>i===0?.174:4.10+(roofY-4.10)*(i-1)/stack.length;
  core.flights=[{y:.174,top:4.1},...p.floors].map(({y,top},i)=>{
   const steps=Math.ceil((slab(i+1)-slab(i))/2/.18);
   return {y,top,stepsPerFlight:steps,riser:round((top-y)/(2*steps)),tread:round(core.run/steps)};
  });
  delete p.at;
  return p;
 }
 const parcels=sites.map(parcel);
 return {street:'Verve St',segment:'ns:4:5',parcels,passage:{x0:226.5,x1:244,z0:349.05,z1:351.80},
  rules:{
   addressing:'Odd west, even east, increasing toward Foundry. Ground shops below level 1. At 106, A faces north and B south.',
   party:'Close all touching edges in both shells, including phantom panes, rear lobby glass, colliders and distant proxies. Keep flank lights only on open boundaries.',
   access:'Rear-lane doors serve the stair independently. Keep the street, passage and both rear lanes open. Service panels face the common landing.',
   construction:'Use 120 mm internal partitions on room edges. Centre the openings, use paired pocket sliders, light internal workrooms through glazed heads and carry plumbing vertically.',
   roof:'Retain the stair through the top slab. Protect the exit with a weather hood and keep the approach clear of equipment.'
  }};
})();
