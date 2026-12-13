/* The drawing book consumes the very same coordinates as the proposed build.
 * North is always up in plan. No game, textures or character meshes are loaded. */
globalThis.VerveBook=(()=>{
 const P=VerveParcels,W=VerveWorksPlan,H=VerveHouseholds;
 const parcels=[...P.parcels].sort((a,b)=>a.number-b.number),units=parcels.flatMap(p=>p.floors.flatMap(f=>f.units));
 const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const paper='#fcfcf6',ink='#204648',line='#7e9690',clay='#b7723b',teal='#116b62',muted='#526963';
 const fill={home:'#d9ebe1',business:'#f3d9ad',kitchen:'#f3e5c8',service:'#cbd3ca',common:'#e7e4d7',bath:'#cbe3e9'};
 const material={soil:'#b99d80',sand:'#ebd6a8',fill:'#d2b089',gravel:'#a69a83',stone:'#839392',binder:'#5d6a6d',asphalt:'#34474e',concrete:'#bdc5bf'};
 const pipe={sanitary:'#8a4329',water:'#1d6c9b',storm:'#127660',power:'#945f08'};
 const stroke=(x1,y1,x2,y2,c=ink,w=1,dash='')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+w+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+' fill="none"/>';
 const box=(x,y,w,h,color,c='none',weight=1,cl='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" stroke="'+c+'" stroke-width="'+weight+'" class="'+cl+'"/>';
 const circle=(x,y,r,color,c='none',weight=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="'+c+'" stroke-width="'+weight+'"/>';
 const label=(x,y,text,size=13,c=ink,anchor='middle',cl='',weight=500)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" class="'+cl+'" style="fill:'+c+';font-size:'+size+'px;font-weight:'+weight+'">'+esc(text)+'</text>';
 const vertical=(x,y,text,c=ink,size=12)=>'<g transform="translate('+x+' '+y+') rotate(-90)">'+label(0,0,text,size,c,'middle','measure')+'</g>';
 const drawing=(name,contents)=>'<svg viewBox="0 0 840 610" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+esc(name)+'">'+
  '<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="#516d68" stroke-opacity=".27" stroke-width="1"/></pattern></defs>'+contents+'</svg>';
 function north(){
  return '<path d="M789 58l11 -29 11 29-11 -7z" fill="'+ink+'"/>'+label(800,73,'N',13,ink,'middle','measure');
 }
 function ruler(scale,x=40,y=566,k=1){
  let s='';
  for(let i=0;i<4;i++)s+=box(x+scale*i*k,y,scale*k,6,i%2===0?ink:paper,ink);
  for(const i of [0,2,4])s+=label(x+i*scale*k,y+19,i===4?4*k+' m':i*k,11,muted);
  return s;
 }
 function dim(x,y,end,txt){
  return stroke(x,y,end,y,line)+stroke(x-4,y+4,x+4,y-4,ink)+stroke(end-4,y+4,end+4,y-4,ink)+label((end+x)*.5,y-12,txt,12,ink,'middle','measure');
 }
 function plan(x,z,k,cx=420,cy=302){
  const X=n=>cx+(n-x)*k,Y=n=>cy+(n-z)*k;
  const rect=(r,...style)=>box(X(r.x0),Y(r.z0),k*(r.x1-r.x0),k*(r.z1-r.z0),...style);
  const mid=r=>[X((r.x1+r.x0)/2),Y((r.z0+r.z1)/2)];
  return {X,Y,rect,mid,k};
 }
 const legend=items=>items.map(([c,t])=>'<span class="key"><i style="background:'+c+'"></i>'+esc(t)+'</span>').join('');
 const totals=items=>'<div class="sum">'+items.map(([a,b])=>'<div><b>'+esc(a)+'</b><span>'+esc(b)+'</span></div>').join('')+'</div>';
 function pick(id,name,content){
  return '<g class="lot" tabindex="0" role="button" aria-label="'+esc(name)+'" data-go="'+id+'"><title>'+esc(name)+'</title>'+content+'</g>';
 }
 function list(p){
  return '<button class="part" data-go="'+p.number+'"><b>'+p.number+'</b>'+esc(p.name)+'<span>'+(p.floors.length+1)+' floors ↑</span></button>';
 }
 function ground(plan,p){
  const {X,Y,k,rect}=plan;
  let s=rect(p.rect,fill.common,ink,1.7,'block')+rect(p.shop.rect,fill.business,ink,.8);
  if(p.shop.stock)s+=rect(p.shop.stock,'url(#hatch)',line);
  s+=rect(p.core.opening,fill.service,muted,.9);
  for(const d of [p.shop.door,p.rear.door]){
   const w=d.width*k*.5,x=X(d.x),y=Y(d.z);
   s+=stroke(x,y-w,x,y+w,paper,3)+circle(x,y,3.1,teal,paper,.6);
  }
  return s;
 }
 function site(services){
  const q=plan(256,352,7.94,420,294),{X,Y,rect,mid,k}=q;
  let s=north();
  for(const [z,t] of [[320,'STUDIO BOULEVARD'],[384,'FOUNDRY STREET']]){
   s+=box(82,Y(z)-15,676,30,'#dce3df')+label(256,Y(z),t,14,ink,'middle','streetLabel');
  }
  s+=rect({x0:248,x1:264,z0:321.7,z1:382.3},'#dce3df');
  for(const x of [244,264])s+=box(X(x),Y(328),4*k,48*k,'#edebe0',line,.65);
  for(const x of [248,264])s+=stroke(X(x),Y(328),X(x),Y(376),ink,.9);
  for(const p of W.markings)s+=rect(p,p.color==='yellow'?'#c28222':'#fff');
  for(const p of parcels){
   const y=mid(p.rect)[1],west=p.side==='W',x=west?82:758;
   let body=ground(q,p);
   body+=stroke(x+(west?72:-72),y,X(p.rear.door.x)+(west?-5:5),y,line,1)+
    box(x-72,y-24,144,48,paper,'#bcc9c0',.8,'block')+
    label(x,y-10,p.number,13,teal,'middle','measure')+label(x,y+9,p.name,14,ink,'middle','',640);
   s+=pick(p.number,p.number+' · '+p.name,body);
  }
  s+=rect(P.passage,paper,line)+label(...mid(P.passage),'Brick passage',11,teal);
  for(const x of [222.8,289.2])s+=label(X(x),Y(378),'SERVICE LANE',12,muted,'middle','measure');
  for(const [a,b] of [[226.5,244],[268,285.5]])s+=dim(X(a),Y(327.6),X(b),'17.50 m');
  if(!services)s+=dim(X(248),Y(327.6),X(264),'16 m');
  s+=vertical(X(266.5),294,'48 m  /  CARRIAGEWAY',muted);
  s+=stroke(X(265),Y(328),X(265),Y(376),line)+stroke(X(264.5),Y(328),X(265.5),Y(328))+stroke(X(264.5),Y(376),X(265.5),Y(376));
  s+=ruler(k,87,573,3);
  if(services){
   for(const r of [...W.utilities.mains,...W.utilities.branches]){
    const [a,,b]=r.a,[c,,d]=r.b;
    s+=stroke(X(a),Y(b),X(c),Y(d),paper,5)+stroke(X(a),Y(b),X(c),Y(d),pipe[r.service],2.5);
   }
  }else{
   s+=vertical(X(246),Y(352),'VERVE ST',ink,13);
   for(const side of [-1,1]){
    const x=X(256+side*2.5),y=Y(351);
    s+=stroke(x,y+24*side,x,y-24*side,ink,1.6);
    for(const e of [-1,1])s+=stroke(x,y-24*side,x+e*5,y-15*side,ink,1.6);
   }
  }
  s+=pick('cover','Section through sewer cover',circle(X(W.cover.x),Y(W.cover.z),5,ink,paper,1)+circle(X(W.cover.x),Y(W.cover.z),14,'none'));
  for(const r of W.drains){
   const mark=box(X(r.x)-3,Y(r.z)-5,6,10,teal,paper,.6);
   s+=r===W.drains[0]?pick('inlet','Section through east inlet',mark+circle(X(r.x),Y(r.z),13,'none')):mark;
  }
  return drawing('Site plan of the two Verve shop rows',s);
 }

 function stairs(q,p,level){
  const {X,Y,rect}=q,c=p.core,r=c.opening,f=c.flights[level]||c.flights[0];
  let s=rect(r,fill.service,ink,1.5);
  for(let i=0;i<=f.stepsPerFlight;i++){
   const t=c.v0+i*f.tread;
   s+=c.alongX?stroke(X(t),Y(r.z0),X(t),Y(r.z1),line,.8):stroke(X(r.x0),Y(t),X(r.x1),Y(t),line,.8);
  }
  const at=t=>c.alongX?[X(t),Y(c.uc)]:[X(c.uc),Y(t)];
  s+=stroke(...at(c.v0),...at(c.v1),ink,2.4);
  const pos=at(c.v1+.56);
  return s+(c.alongX?vertical(...pos,'STAIR',ink,10):label(...pos,'STAIR',11,ink,'middle','measure'));
 }
 function door(q,o){
  if(!o)return '';
  const {X,Y,k}=q,x=X(o.x),y=Y(o.z),w=o.width*k,h=o.axis==='x';
  const edge=h?[x-w/2,y,x+w/2,y]:[x,y-w/2,x,y+w/2];
  let s=stroke(...edge,paper,5.5)+stroke(...edge,teal,.85,'3 2');
  for(const pocket of o.pockets||[]){
   const travel=Math.round(pocket.travel*1000);
   s+='<g class="pocket"><title>Sliding leaf · '+travel+' mm travel</title>'+
    q.rect(pocket.rect,paper,teal,1)+q.rect(pocket.closed,'none',teal,.6)+q.rect(pocket.open,teal,teal,1.4)+'</g>';
  }
  if(o.hinge){
   const z=Y(o.hinge.z),sign=o.side==='W'?1:-1,opp=z>y?-1:1;
   s+=stroke(x,z,x+sign*w,z,teal,1.55);
   s+='<path d="M'+x+' '+(z+opp*w)+'A'+w+' '+w+' 0 0 '+(opp*sign>0?0:1)+' '+(x+sign*w)+' '+z+'" stroke="'+teal+'" stroke-width=".8" fill="none"/>';
  }
  return s;
 }
 function fixture(q,obj){
  const {rect,X,Y,k}=q,r=obj.rect,a=X(r.x0),b=Y(r.z0),w=(r.x1-r.x0)*k,d=(r.z1-r.z0)*k;
  let f=rect(r,'#fdfbf1','#849991',.92);
  if(/bed|bunk/i.test(obj.name)){
   f+=box(a+1.7,b+1.7,(w>d?w*.22:w)-3.4,(w>d?d:d*.22)-3.4,'#e4e8d3',line,.7);
   f+=w>d?stroke(a+w*.31,b,a+w*.31,b+d,line,.75):stroke(a,b+d*.31,a+w,b+d*.31,line,.75);
  }else if(/table/i.test(obj.name)){
   for(const t of [-1,1])f+=stroke(a+w/2-4,b+d/2+t*d*.31,a+w/2+4,b+d/2+t*d*.31,line,1.8);
  }else if(/basin|wc|shower/i.test(obj.name))f+=circle(a+w/2,b+d/2,Math.min(w,d)*.32,paper,line,.6);
  else if(/sofa|bench/i.test(obj.name))for(const n of [1,2])f+=w>d?stroke(a+n*w/3,b,a+n*w/3,b+d,line,.65):stroke(a,b+n*d/3,a+w,b+n*d/3,line,.65);
  else f+=stroke(a,b,a+w,b+d,line,.6);
  return '<g><title>'+esc(obj.name)+'</title>'+f+'</g>';
 }
 function activity(q,zone){
  return '<g class="activity"><title>'+esc(zone.name)+'</title>'+q.rect(zone.rect,'#f0c494',clay,1.4)+'</g>';
 }
 function clearance(q,u){
  let s='';
  for(const op of u.operations){
   if(op.sweep||op.aisle)s+=activity(q,{name:op.name+' · clearance',rect:op.sweep||op.aisle});
   s+='<g><title>'+esc(op.name)+' · standing position</title>'+
    circle(q.X(op.stand.x),q.Y(op.stand.z),.18*q.k,paper,clay,1.2)+'</g>';
  }
  return s;
 }
 // Place names in open floor area where possible. A short name stays
 // centered on a narrow room when the furniture fills the available space.
 function roomName(q,room,title,avoid=[]){
  const {x0,x1,z0,z1}=room.rect,w=(x1-x0)*q.k,d=(z1-z0)*q.k;
  const [x,y]=q.mid(room.rect),turn=w<title.length*7.8+6&&d>w;
  const size=Math.min(13.8,((turn?d:w)-5)/(.6*title.length));
  const length=size*.58*title.length+4,height=size+3;
  const hw=(turn?height:length)/2,hh=(turn?length:height)/2;
  const occupied=[...room.furniture,...avoid].map(o=>o.rect);
  const overlap=(a,b,l,h)=>Math.max(0,Math.min(b,h)-Math.max(a,l));
  let best=-Infinity,a=x,b=y;
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const u=x+i*(w/2-hw-3)/3,v=y+j*(d/2-hh-3)/3;
   let score=-(i*i+j*j);
   for(const r of occupied){
    score-=overlap(u-hw,u+hw,q.X(r.x0),q.X(r.x1))*overlap(v-hh,v+hh,q.Y(r.z0),q.Y(r.z1));
   }
   if(score>best){best=score;a=u;b=v;}
  }
  return '<g class="room-name" transform="translate('+a+' '+b+') rotate('+(turn?-90:0)+')">'+
   label(0,0,title,size,ink,'middle','',600)+'</g>';
 }
 function floor(p,lvl,letter,clear=false){
  const {x0,x1,z0,z1}=p.rect,h=z1-z0,facade=p.side==='W'?'EAST':'WEST';
  const k=Math.min(37,474/h);
  const q=plan((x0+x1)/2,(z0+z1)/2,k,420,287),{X,Y,mid,rect}=q;
  const f=p.floors[lvl-1];
  let s=rect(p.rect,'#efeadd',ink,3);
  if(f){
   s+=rect(f.landing,fill.common);
   for(const tile of f.circulation)s+=rect(tile,fill.common,'none',0,'gallery');
   for(const room of f.shared){
    s+='<g class="shared"><title>'+esc(room.name)+'</title>'+rect(room.rect,'#d6daca',ink,1.6);
    for(const obj of room.furniture)s+=fixture(q,obj);
    s+=door(q,room.door)+roomName(q,room,room.name,[{rect:{
     x0:Math.min(room.door.x,room.door.x+(p.side==='W'?-1:1)*room.door.width),
     x1:Math.max(room.door.x,room.door.x+(p.side==='W'?-1:1)*room.door.width),
     z0:room.door.z-room.door.width/2,z1:room.door.z+room.door.width/2}}])+'</g>';
   }
   for(const u of f.units){
    const hit=u.label===letter||f.units.length===1;
    let body=rect(u.rect,paper,ink,2);
    for(const room of u.rooms){
     const color=room.id==='bath'?fill.bath:room.id==='hall'?paper:room.id==='kitchen'?fill.kitchen:hit?fill.home:'#edf1e8';
     body+=rect(room.rect,color,ink,1.6,'block');
     for(const obj of room.furniture)body+=fixture(q,obj);
    }
    const labels={bed:'Bed 1',bed2:'Bed 2',living:'Living',hall:'Hall',entry:'Entry',bath:'Bath',kitchen:'Kitchen',study:'Study'};
    for(const o of u.openings)body+=door(q,o);
    for(const zone of u.activity)body+=activity(q,zone);
    if(clear)body+=clearance(q,u);
    else for(const room of u.rooms)body+=roomName(q,room,labels[room.id]||room.name,u.activity);
    body+=rect(u.service.rect,teal,ink,1)+door(q,u.door);
    const dx=X(u.door.x)+(p.side==='W'?-1:1)*.67*k;
    body+=circle(dx,Y(u.door.z),13,hit?teal:paper,teal,1)+
      label(dx,Y(u.door.z),u.label,12,hit?paper:teal,'middle','',650);
    s+=pick(u.id,u.id+' · '+u.purpose,body);
   }
   for(const w of f.windows){
    const x=X(w.x),y=Y(w.z),a=w.width*k/2;
    const ends=['E','W'].includes(w.side)?[x,y-a,x,y+a]:[x-a,y,x+a,y];
    s+=stroke(...ends,paper,6)+stroke(...ends,'#589aaa',3.4)+stroke(...ends,paper,.75);
   }
  }else{
   s+=rect(p.rear.rect,fill.common,line,1)+rect(p.shop.rect,fill.business,ink,1.75);
   if(p.shop.stock)s+=rect(p.shop.stock,'url(#hatch)',ink,1.4)+vertical(...mid(p.shop.stock),'STOCK',ink,11);
   const [cx,cy]=mid(p.shop.rect);
   s+=label(cx,cy-42,p.name,Math.min(17,9*k/p.name.length),ink,'middle','',650);
   for(const r of p.rear.risers)s+=rect(r,teal,ink,1);
   s+=door(q,p.shop.door)+door(q,p.rear.door)+door(q,p.shop.stockDoor);
   for(const [d,name] of [[p.shop.door,'Shop'],[p.rear.door,'Homes']]){
    const dir=d.x<(x0+x1)/2?-1:1;
    s+=label(X(d.x)-dir*1.08*k,Y(d.z),name,12,teal,'middle','',600);
   }
  }
  s+=stairs(q,p,lvl)+north();
  s+=dim(X(x0),Y(z0)-19,X(x1),(x1-x0).toFixed(2)+' m');
  s+='<g transform="translate('+(X(x0)-23)+' '+Y(z1)+') rotate(-90)">'+dim(0,0,h*k,h.toFixed(2)+' m')+'</g>';
  s+=vertical(X(x1)+25,287,p.side==='E'?'SERVICE LANE':'VERVE ST',muted);
  s+=vertical(X(x0)-50,287,p.side==='W'?'SERVICE LANE':'VERVE ST',muted);
  s+=label(420,Y(z1)+20,(p.side==='W'?'West':'East')+' row · '+facade.toLowerCase()+' facing',12,muted);
  s+=ruler(k,69,566);
  s+=label(803,576,'Floor +'+(f?f.y:p.shop.floor).toFixed(3)+' m',12,ink,'end','measure');
  return drawing(p.name+' · '+(lvl?'Level '+lvl:'Ground floor'),s);
 }
 const cuts=[
  {id:'cover',name:'Sewer cover',z:W.cover.z},
  {id:'inlet',name:'East inlet',z:W.drains[0].z},
  {id:'road',name:'Open road',z:351.25}
 ];
 const iron='#233b44',steel='#708087',yellow='#f6c23e';
 // Section and enlarged detail share the same X/Y transform, datum and
 // grade. The chamber offsets follow the riser and basket in ironwork.js.
 function cutTools(X,Y,z){
  const solid=(x0,x1,low,high,c,outline='none')=>{
   const at=(h,x)=>Y(typeof h==='function'?h(x):h);
   const path='M'+X(x0)+' '+at(low,x0)+'L'+X(x0)+' '+at(high,x0)+
    'L'+X(x1)+' '+at(high,x1)+'L'+X(x1)+' '+at(low,x1)+'Z';
   return '<path d="'+path+'" fill="'+c+'" stroke="'+outline+'" stroke-width=".6"/>';
  };
  const grade=depth=>x=>W.surface(x,z)-depth;
  return {solid,grade};
 }
 function assembly(tools,cut,framed){
  const {solid,grade}=tools,isCover=cut.id==='cover';
  const d=isCover?W.cover:W.drains[0],{x,frame:f}=d;
  const band=(a,b,low,high,color)=>solid(x+a,x+b,low,high,color);
  const sides=(a,b,...args)=>band(-b,-a,...args)+band(a,b,...args);
  const concrete=material.concrete;
  let s='';
  if(isCover){
   const {chamber:h,collar:c,lid:l}=d,r=h.outerRadius;
   s+=band(-r,r,h.bottom,h.top,concrete)+band(-h.innerRadius,h.innerRadius,h.bottom+.08,h.top,paper);
   for(let y=h.top-.21;y>h.bottom+.72;y-=.31)s+=band(.292,.315,y,y+.022,iron);
   s+=sides(f.boreRadius,f.radius,c.bottom,grade(c.topDepth),concrete)+
    sides(f.radius,r,c.bottom,grade(0),concrete);
   if(framed){
    s+=sides(f.boreRadius,f.radius,grade(f.depth),grade(f.seatDepth),steel)+
     sides(f.seatRadius,f.radius,grade(f.seatDepth),grade(0),steel)+
     sides(f.boreRadius,f.seatRadius,grade(f.seatDepth),grade(l.depth),'#a34b24')+
     sides(.303,l.radius,grade(l.depth),grade(0),iron)+band(-.303,.303,grade(.025),grade(.004),iron);
   }
  }else{
   const {sump:h,grate:g}=d,r=h.width/2,u=r-h.wall;
   s+=band(-r,r,h.bottom,h.top,concrete)+band(-u,u,h.bottom+h.wall,h.top,paper);
   for(let i=0;i<9;i++)s+=sides(.143,.149,-.475+i*.03,-.470+i*.03,steel);
   s+=sides(.141,.151,-.194,-.185,steel)+band(-.146,.146,-.483,-.475,steel);
   if(framed){
    // The station is in a slot between bars. Only the centre brace,
    // bearing edges and two frame rails cross the section plane.
    const half=g.barLength/2;
    s+=sides(.165,f.width/2,f.bottom,-f.seatDepth,steel)+sides(half+.0006,f.width/2,-f.seatDepth,grade(.001),steel)+
     sides(.165,half,grade(g.depth),grade(0),iron)+band(-g.braceWidth/2,g.braceWidth/2,grade(g.depth),grade(0),iron);
   }
  }
  return '<g class="assembly"><title>'+esc(cut.name)+(framed?' · seated':' · open')+'</title>'+s+'</g>';
 }
 function section(index,cutId='cover'){
  const stage=W.stages[index],cut=cuts.find(c=>c.id===cutId)||cuts[0],{z}=cut;
  const done=id=>index>=W.stages.findIndex(s=>s.id===id);
  const k=45,X=x=>60+(x-W.bounds.x0)*k,Y=y=>82-y*k;
  const tools=cutTools(X,Y,z),{solid,grade}=tools;
  const cover=cut.id==='cover'?W.cover:null,inlet=cut.id==='inlet'?W.drains[0]:null;
  const run=inlet&&W.utilities.branches.find(b=>b.id===inlet.outlet);
  const at=(m,t)=>{const i=m.a[0]===m.b[0]?2:0;return m.a[1]+(m.b[1]-m.a[1])*(t-m.a[i])/(m.b[i]-m.a[i]);};
  const marks=W.markings.filter(m=>m.z0<=z&&m.z1>=z);
  let s=dim(60,38,780,'16.00 m  /  KERB TO KERB');
  const columns=new Set(W.widths);
  for(const m of W.utilities.mains)for(const dir of [-1,1])columns.add(m.a[0]+dir*m.trenchWidth/2);
  if(inlet){
   for(const dir of [-1,1])for(const q of [inlet.frame,inlet.sump])columns.add(inlet.x+dir*q.width/2);
   // The grade transition is triangulated across each survey strip.
   const j=W.stations.findIndex(v=>v>=z),v=(z-W.stations[j-1])/(W.stations[j]-W.stations[j-1]);
   W.widths.slice(1).forEach((x,i)=>columns.add(W.widths[i]+(x-W.widths[i])*v));
  }
  const sorted=[...columns].sort((a,b)=>a-b);
  for(let i=1;i<sorted.length;i++){
   const a=sorted[i-1],b=sorted[i],mid=(a+b)/2,e=.000001;
   const start=W.column(a+e,z,stage.id),end=W.column(b-e,z,stage.id);
   const hole=done('utilities')&&W.opening(mid,z);
   if(start.length!==end.length)throw Error('Section misses a material boundary at '+mid);
   for(const [j,r] of start.entries()){
    const n=end[j],color=material[r.material];
    const base=hole&&j>1?hole.top:-Infinity;
    if(r.top<=base&&n.top<=base)continue;
    const low=x=>Math.max(base,x===a?r.bottom:n.bottom),high=x=>x===a?r.top:n.top;
    s+=solid(a,b,low,high,color,color);
    if(['soil','gravel','stone'].includes(r.material))s+=solid(a,b,low,high,'url(#hatch)');
   }
  }
  if((cover||inlet)&&done('utilities'))s+=assembly(tools,cut,done('frames'));
  if(run&&done('utilities')){
   const start=run.a[0],end=inlet.x-.16;
   if(done('backfill')){
    // Where the branch crosses a deeper trench, column() only supplies
    // the lowest bed. Restore the shallower pipe's own sand bearing.
    const invert=x=>at(run,x)-run.radius;
    s+=solid(start,inlet.x-inlet.sump.width/2,x=>invert(x)-W.utilities.bedding,invert,material.sand);
   }
   s+=solid(start,end,x=>at(run,x)-run.radius,x=>at(run,x)+run.radius,pipe.storm)+
    solid(start,end,x=>at(run,x)-run.radius+run.wall,x=>at(run,x)+run.radius-run.wall,paper);
  }
  if(done('markings'))for(const m of marks){
   s+='<g class="stripe"><title>'+esc(m.id)+'</title>'+solid(m.x0,m.x1,grade(0),grade(-m.thickness),yellow,yellow)+'</g>';
  }
  if(done('markings'))s+=label(X(256),56,'DOUBLE YELLOW  /  2 mm',12,ink,'middle','measure')+
   stroke(X(256),65,X(256),Y(W.surface(256,z))-3,ink,1);
  s+=stroke(X(248),Y(0),X(264),Y(0),ink,.8,'4 5');
  s+=label(X(248),58,'WEST',12,ink,'start','measure')+label(X(264),58,'EAST',12,ink,'end','measure');
  for(let i=0;i<=7;i++){
   s+=stroke(48,Y(-i),57,Y(-i),ink)+label(43,Y(-i),i?'−'+i:'0',12,muted,'end','measure');
  }
  if(done('utilities'))for(const [i,m] of W.utilities.mains.entries()){
   const center=X(m.a[0]),y=Y(at(m,z)),radius=k*m.radius,t=pipe[m.id];
   s+=circle(center,y,radius,t,ink,.9)+circle(center,y,k*(m.radius-m.wall),paper);
   const ix=[170,365,551,713][i];
   s+=stroke(center,y+radius+.8,ix,432,t,1);
   s+=label(ix,446,m.id.toUpperCase(),12,t,'middle','measure')+label(ix,463,'Ø '+Math.round(2000*m.radius)+' mm',12,ink);
  }
  s+=stroke(46,484,794,484,line)+ruler(k,60,552,.5)+label(60,512,'Z = '+z+' m',13,ink,'start','measure');
  if((cover||inlet)&&done('utilities')){
   const c=cover||inlet,zoom=cover?283:480;
   const detail=cutTools(x=>476+(x-c.x)*zoom,y=>515-(y-W.surface(c.x,z))*zoom,z);
   s+='<clipPath id="detail"><rect x="307" y="495" width="338" height="99"/></clipPath><g clip-path="url(#detail)">'+
    assembly(detail,cut,done('frames'))+'</g>';
   s+=label(665,512,cover?'COVER':'INLET',12,ink,'start','measure')+
    label(665,534,done('frames')?(cover?'47 mm rim':'38 mm grate'):'Open seat',13,ink,'start')+
    label(665,557,done('frames')?(cover?'4 mm gasket':'Slot & brace'):'Frame pending',13,muted,'start')+
    label(665,580,'× '+(zoom/k).toFixed(1),12,muted,'start','measure');
  }else{
   const note=stage.id==='frames'?'Choose the sewer cover or east inlet to see the fitted frames.':'Depth from street datum · metres';
   s+=label(783,516,cut.name,16,ink,'end','',640)+label(783,542,note,13,muted,'end');
  }
  return drawing(stage.title+' · '+cut.name+' · section at z '+z+' m',s);
 }
 function markingDetail(){
  const [a,b]=W.markings.filter(m=>m.color==='yellow'),k=650,X=x=>175+(x-256)*k;
  let s=box(16,10,318,68,material.asphalt);
  for(const m of [a,b])s+=box(X(m.x0),10,(m.x1-m.x0)*k,68,yellow);
  for(const [x,y] of [[a.x0,a.x1],[a.x1,b.x0],[b.x0,b.x1]])s+=label((X(x)+X(y))/2,44,Math.round((y-x)*1000),16,x===a.x1?paper:ink,'middle','measure');
  return '<svg class="marking" viewBox="0 0 350 90" role="img" aria-label="Double yellow lines, widths and spacing in millimetres">'+s+'</svg>'+
   '<p class="tip">Plan in millimetres · '+Math.round(1000*a.thickness)+' mm paint. The two lines stop short of both crossings.</p>';
 }

 function city(){
  const c=PeninsulaPlan,scale=.326,xx=x=>scale*x+279,yy=z=>scale*z+175;
  const pts=a=>a.map(([x,z])=>xx(x)+','+yy(z)).join(' ');
  let s=box(0,0,840,610,'#ccdfdf');
  const path=pts(c.coast);
  s+='<defs><clipPath id="land"><polygon points="'+path+'"/></clipPath></defs>';
  for(let y=15;y<608;y+=21)s+=stroke(0,y,840,y,'#b6d1d2',.6);
  s+='<polygon points="'+path+'" fill="#ede9d8" stroke="#759c98" stroke-width="2"/><g clip-path="url(#land)">';
  const patch=(x,z,w,h,color)=>box(xx(x),yy(z),w*scale,h*scale,color);
  s+=patch(-300,-260,300,1330,'#c8dcbe')+patch(0,0,190,196,'#ebcf9d')+patch(192,128,192,256,'#dea17b')+
     patch(512,320,256,320,'#e4b593')+patch(704,64,192,256,'#c9dfba')+patch(880,-190,190,1110,'#d2dfc0')+
     patch(118,1024,524,228,'#b4bbb1')+patch(875,885,160,330,'#b7c6bd');
  for(let i=0;i<=16;i++){
   const d=i*64;
   s+=stroke(xx(d),yy(0),xx(d),yy(1024),'#f9f9ef',i%4?1.85:3.5);
   s+=stroke(xx(0),yy(d),xx(1024),yy(d),'#f9f9ef',i%4?1.85:3.5);
  }
  for(const [,points] of c.links){
   for(const [color,w] of [['#98a69c',4.4],['#fdfcf4',2.75]])
    s+='<polyline points="'+pts(points)+'" fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-width="'+w+'"/>';
  }
  for(let i=0;i<8;i++)s+=stroke(xx(154+i*61),yy(1100),xx(154+i*61),yy(1220),'#e0e0cf',8);
  s+='</g>';
  for(const [name,x,z] of c.districts){
   // Keep the Market Flats label to the east of the Verve callout.
   s+=label(xx(x)+(name==='Market Flats'?26:0),yy(z),name,13.5,ink,'middle','district',650);
  }
  for(const z of [953,971,988])s+=stroke(xx(1034),yy(z),xx(1116),yy(z),'#476b65',2);
  const at=c.verve,x=xx(at.x),y=yy((at.north+at.south)/2);
  s+=pick('map','Open the marked block',box(xx(at.west),yy(at.north),(at.east-at.west)*scale,(at.south-at.north)*scale,'#f6d69a',ink,1.5)+circle(x,y,24,'none','#ae4a23',1.6));
  s+='<g pointer-events="none">'+stroke(x,yy(at.north),x,yy(at.south),'#b34b20',4)+'</g>';
  s+=stroke(171,y,x-24,y,ink,1.4);
  s+=pick('map','Open Verve Street',box(26,y-28,150,56,'#173d3c',ink,.2,'cityblock')+
    label(43,y-10,'FIRST BLOCK',10,'#f2c982','start','measure')+label(43,y+9,'Verve Street',17,'#ffffff','start','',650));
  s+=label(734,339,'OPEN SEA',13,'#416f77','middle','measure')+label(722,548,'South harbor',12,'#416f77')+
     label(112,175,'WEST BAY',12,'#416f77','middle','measure')+label(435,62,'NORTH RIDGE',12,muted,'middle','measure');
  s+=ruler(scale,40,559,100)+north();
  return drawing('Proposed peninsula with the first Verve Street block marked',s);
 }
 const views=['city','site','works','floor'];
 function boot(){
  const el=id=>document.getElementById(id),aside=el('brief'),controls=el('controls');
  let page='site',id=101,lvl=0,letter='1A',index=W.stages.length-1,services=false,cut='cover',clear=false;
  function address(n,unit){
   const p=parcels.find(r=>r.number===+n)||parcels[0];
   id=p.number;const f=p.floors.find(f=>f.units.some(u=>u.label===unit));
   lvl=f?.level??0;letter=f?unit:'1A';page='floor';
  }
  function hash(){
   const [route,n,u,layer]=location.hash.slice(1).split('/');
   page=views.includes(route)?route:'site';
   if(page==='floor'){address(n||101,u);clear=layer==='use';}
   if(page==='works'){cut=cuts.find(c=>c.id===u)?.id||'cover';index=W.stages.findIndex(s=>s.id===n);if(index<0)index=W.stages.length-1;}
   services=page==='site'&&n==='utilities';
   show();
  }
  function locationFor(){
   if(page==='works')return '#works/'+W.stages[index].id+'/'+cut;
   if(page==='floor')return '#floor/'+id+'/'+(lvl?letter:'G')+(lvl&&clear?'/use':'');
   if(page==='city')return '#city';
   return services?'#site/utilities':'#site';
  }
  function go(){
   if(location.hash!==locationFor())history.pushState(null,'',locationFor());
   show();
  }
  function row(data,a,b){return '<button data-'+data+'="'+esc(a)+'">'+esc(b)+'</button>';}
  function toggle(key,value,name,active){
   return '<button data-'+key+'="'+esc(value)+'" aria-pressed="'+(!!active)+'">'+esc(name)+'</button>';
  }
  function option(a,b,selected){return '<option value="'+esc(a)+'" '+(selected?'selected':'')+'>'+esc(b)+'</option>';}
  const txt=(t,d)=>'<h3>'+esc(t)+'</h3><p>'+esc(d)+'</p>';
  function show(){
   let title,kicker,number,legendItems,canvas,body,ctrl;
   if(page==='city'){
    title='The peninsula';kicker='Commonstreet  /  City outline';number='C–01   /   Regional concept';
    ctrl=row('view','site','Zoom to Verve →');canvas=city();
    legendItems=[['#dea17b','Commercial core'],['#c8dcbe','Ridge and gardens'],['#b4bbb1','Port'],['#f6d69a','Current block']];
    const n=PeninsulaPlan.narrative;
    body='<p class="side-label">Start at Verve</p><h2>Between the hill and the market</h2><p>'+esc(n[0])+'</p>'+
     totals([[parcels.length,'Storefronts'],[units.length,'Homes'],[H.occupants,'People planned']])+txt('Street pattern',n[1])+txt('Location',n[2])+
     '<button class="go" data-view="site">Open the street plan →</button><p class="tip" style="margin-top:16px">The coastline and new links are a proposal. This drawing does not change the live city or load other districts.</p>';
   }else if(page==='site'){
    title='Verve Street';kicker='01  /  Studio Boulevard to Foundry Street';number='V–01   /   Site plan';
    ctrl=toggle('pipes',0,'Ground plans',!services)+toggle('pipes',1,'Utility routes',services);
    canvas=site(services);
    legendItems=services?Object.entries(pipe).map(([name,color])=>[color,name[0].toUpperCase()+name.slice(1)]):
     [[fill.business,'Shop floor'],[fill.common,'Back of house'],[fill.service,'Stairs'],[teal,'Entrances'],['#dce3df','Road']];
    body='<p class="side-label">Two street fronts</p><h2>Life above the shops</h2>'+
     '<p>Seven independent addresses share one street. Customers enter from Verve. Residents reach the upper floors from the service lanes.</p>'+
     totals([[parcels.length,'Shops'],[units.length,'Flats'],[H.occupants,'People planned']])+
     '<p class="tip">Choose a building to explore its floors.</p>'+
     parcels.map(list).join('')+
     '<button class="go" data-view="works">See the road section →</button>';
   }else if(page==='works'){
    title='Beneath Verve';kicker='02  /  Road and utilities';number='V–02   /   '+cuts.find(c=>c.id===cut).name+' section';
    const st=W.stages[index];
    ctrl='<select aria-label="Section location" id="cut">'+cuts.map(c=>option(c.id,c.name+' · '+c.z+' m',c.id===cut)).join('')+'</select>'+
     '<div class="switch"><button aria-label="Previous stage" data-step="-1" '+(index===0?'disabled':'')+'>←</button>'+
     '<select aria-label="Construction stage" id="stage">'+W.stages.map((v,i)=>option(i,(i+1)+' · '+v.title,i===index)).join('')+'</select>'+
     '<button aria-label="Next stage" data-step="1" '+(index===W.stages.length-1?'disabled':'')+'>→</button></div>';
    canvas=section(index,cut);
    legendItems=[['#b99d80','Native soil'],['#ebd6a8','Bedding'],['#d2b089','Compacted fill'],['#a69a83','Gravel'],['#839392','Stone'],['#34474e','Asphalt'],[material.concrete,'Concrete'],[iron,'Iron']];
    body='<p class="side-label">Stage '+(index+1)+' of '+W.stages.length+'</p><h2>'+esc(st.title)+'</h2><p>'+esc(st.work)+'</p>'+
     (st.id==='markings'?'<h3>Centre lines</h3>'+markingDetail():'')+
     '<h3>Inspection</h3><p class="step">'+esc(st.check)+'</p>'+
     '<h3>Pavement build-up</h3>'+
     [...W.layers].reverse().map(l=>{
      const n=W.stages.findIndex(v=>v.id===l.stage);
      return '<button class="part" data-stage="'+n+'"><i style="background:'+material[l.material]+';width:12px;height:12px"></i>'+
       esc(W.stages[n].title)+'<span>'+(l.thickness*1000).toFixed(0)+' mm</span></button>';
     }).join('')+
     totals([['620 mm','Total layers'],['2%','Crown'],['48 m','Paved length']])+
     '<p class="tip">Looking north, with west on the left. Depths are relative to the street datum. These are game simulation estimates. The storm outlet at the site edge is proposed.</p>';
   }else{
    const p=parcels.find(p=>p.number===id),f=p.floors[lvl-1],arch=p.architecture;
    const u=f?.units.find(u=>u.label===letter)||f?.units[0];
    title=p.name;kicker='03  /  '+p.number+' Verve Street  ·  '+(p.side==='W'?'West':'East')+' row';
    number='V–'+p.number+'   /   '+(f?'Floor '+lvl:'Ground floor');
    canvas=floor(p,lvl,u?.label,clear);ctrl='<select aria-label="Building" id="building">'+parcels.map(v=>option(v.number,v.number+' · '+v.name,v.number===p.number)).join('')+'</select>';
    legendItems=[[fill.common,f?'Gallery':'Rear lobby'],[f?fill.kitchen:fill.business,f?'Kitchen':'Shop'],[fill.service,'Stair core'],[teal,'Service shaft']];
    if(f){
     ctrl+=toggle('use',0,'Rooms',!clear)+toggle('use',1,'Clearances',clear);
     legendItems.push([fill.home,'Selected flat'],[fill.bath,'Bath'],['#589aaa','Windows'],['#d6daca','Common rooms'],[teal,'Pocket doors']);
     if(clear||f.units.some(unit=>unit.activity.length))legendItems.push([clay,'Activity zones']);
    }
    body='<div class="levels" role="group" aria-label="Floor">'+toggle('level',0,'Ground',!lvl)+p.floors.map(f=>toggle('level',f.level,f.level,lvl===f.level)).join('')+'</div>';
    if(!f){
     body+='<p class="side-label">Building design</p><h2>'+arch.palette[0]+'</h2><p>'+esc(arch.identity)+'</p>'+
      totals([[(p.rect.z1-p.rect.z0).toFixed(2)+' m','Frontage'],[p.roofY+' m','Roof'],[p.floors.flatMap(f=>f.units).length,'Flats']])+
      txt('Structure',arch.structure)+txt('Access',arch.circulation)+txt('Service spaces',arch.back)+txt('Roof',arch.roof)+txt('Finishes',arch.palette.join(' · '));
    }else{
     const h=H.byId[u.id];
     const leaves=u.openings.filter(o=>o.pockets).map(o=>{
      const room=u.rooms.find(r=>r.id===o.to);
      return room.name+' · '+Math.round(o.width*1000)+' mm opening, '+Math.round(o.pockets[1].travel*1000)+' mm travel per leaf';
     });
     body+=f.units.length>1?'<div class="levels">'+f.units.map(unit=>toggle('flat',unit.label,'Flat '+unit.label,unit===u)).join('')+'</div>':'';
     body+='<p class="side-label">Flat '+esc(u.label)+'  /  Proposed household</p><h2>'+esc(h.title)+'</h2>'+
      (clear?'<p class="step">Rings show standing positions. Orange outlines reserve space for movement. Each sliding door has two leaves that park inside the wall.</p>'+
       '<ul class="travel">'+leaves.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>':'')+
      (u.activity.length?'<p class="step">'+esc(u.activity.map(a=>a.name).join(' · '))+'</p>':'')+
      '<p>'+esc(h.story)+'</p>'+totals([[u.area.toFixed(1)+' m²','Envelope'],[h.occupants,'Occupants'],[u.capacity,'Sleeps']])+
      txt(h.name+' · '+h.occupation,h.tenancy+' '+h.appearance+' '+h.clothing)+
      (h.personId?'<p class="tip">Existing resident · '+esc(h.personId)+' · Recorded home — '+esc(h.home)+'. This flat assignment is proposed.</p>':'')+
      h.companions.map(m=>txt(m.name+' · '+m.occupation,m.detail)).join('')+
      txt('Inside the flat',h.interior)+txt('Personal objects',h.objects.join(' · '))+
      txt('A typical day',h.day)+txt('Motion and response',h.motion+' '+h.reaction)+txt('Shared on this floor',f.shared.map(r=>r.name).join(' · '))+txt('Layout',u.purpose)+
      txt('Furniture schedule',u.rooms.flatMap(r=>r.furniture.map(v=>v.name)).join(' · '));
    }
   }
   document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.view===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
   el('title').textContent=title;el('kicker').textContent=kicker;el('number').textContent=number;
   el('paper').innerHTML=canvas;el('legend').innerHTML=legend(legendItems);
   controls.innerHTML=ctrl;aside.innerHTML=body;aside.scrollTop=0;el('paper').scrollLeft=0;el('paper').scrollTop=0;
  }
  function choose(b){
   if(!b)return;
   if(b.id==='zoom'){
    const large=el('paper').classList.toggle('enlarged');
    b.setAttribute('aria-pressed',large);b.textContent=large?'Fit drawing':'Enlarge';
    return;
   }
   const d=b.dataset;
   if(d.view)page=d.view;
   else if(d.go==='map')page='site';
   else if(cuts.some(c=>c.id===d.go)){cut=d.go;page='works';index=W.stages.length-1;}
   else if(d.go)address(...d.go.split('-'));
   else if(d.use!==undefined)clear=!!+d.use;
   else if(d.pipes!==undefined)services=!!+d.pipes;
   else if(d.stage!==undefined)index=+d.stage;
   else if(d.step)index=Math.min(W.stages.length-1,Math.max(0,index+Number(d.step)));
   else if(d.level!==undefined){lvl=+d.level;letter=lvl+'A';}
   else if(d.flat)letter=d.flat;
   else return;
   go();
   const key=Object.keys(d)[0];
   if(key==='go'||key==='view'&&!b.closest('nav')){
    el('title').focus({preventScroll:true});window.scrollTo(0,0);
   }else if(['level','flat','use','pipes','step','stage'].includes(key)){
    const other=document.querySelector('[data-'+key+'="'+d[key]+'"]');
    (other?.disabled?el('stage'):other)?.focus({preventScroll:true});
   }
  }
  document.addEventListener('click',e=>choose(e.target.closest('button,[data-go]')));
  document.addEventListener('keydown',e=>{
   if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-go]')){e.preventDefault();choose(e.target);}
  });
  document.addEventListener('change',e=>{
   if(e.target.id==='building')address(e.target.value);
   else if(e.target.id==='stage')index=Number(e.target.value);
   else if(e.target.id==='cut')cut=e.target.value;
   else return;
   const id=e.target.id;go();el(id).focus({preventScroll:true});
  });
  addEventListener('hashchange',hash);hash();
 }
 return {city,site,section,floor,boot};
})();
if(typeof document!=='undefined')VerveBook.boot();
