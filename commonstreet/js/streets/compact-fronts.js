/* Human-scale infill for the old waterfront, from Cedar to Studio.
 * All addresses use original grid metres. A frontage knows its shop, the
 * depth of its window bay, stair approach and which pavement it faces.
 * Upper floors stay on the common stairs, room, glass and damage systems.
 */
globalThis.CompactFronts=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,H=Math.PI/2,P=Math.PI,ink=0x2a3232,ivory=0xf2eadd,rail=0x303637,
  bronze=0xb99051,black=0x1e2222,walnut=0x75503b,sand=0xd4c1a5,stone=0xb7ae99,leaf=0x486333;
 const brass=bronze;
 const tool=ShopGeometry.create({width:1,height:1,blank:[.002,.002,.00025,.00025],stone:[.002,.002,.00025,.00025]});
 const {cube,rod,plane,batch,grid,random}=tool;
 const palettes=[
  [0x31534e,0xefe4ca,0x9a9f78], [0x793a2d,0xf4e5c5,0xb9a38a],
  [0xcabca2,0x273e40,0x446259], [0x25475b,0xf6e7c6,0x638993],
  [0x9f6631,0xfff2ce,0xdac196], [0x433841,0xf7e6c3,0x9b7273],
  [0x57603e,0xffedc8,0x748358], [0x9d3b32,0xffdfb4,0x917e64]
 ];
 // Primary street, foot passage orientation, interior widths and elevations.
 // Places sharing a block have a reason to share deliveries and foot traffic.
 const plans={
  '2,1':['S',1,[
   ['Calder Press','press','LETTERPRESS   •   BINDING',2,0,'brick_red','S'],
   ['The Ledger','books','OLD TOWN   /   NEW & USED',3,1,'brick_tan','E'],
   ['Juniper Rooms','lodge','GUEST HOUSE   08',2,2,'plaster','W'],
   ['Pip & Clay','table','HANDMADE CERAMICS',2,5,'brick_dark','N']]],
  '3,1':['E',2,[
   ['Studio North','office','DESIGN & PHOTOGRAPHY',4,3,'stone_light','E'],
   ['June Editions','prints','ART   /   PRINTS   /   MAPS',3,6,'brick_tan','S'],
   ['Room Tone','radio','RADIO   •   REPAIR',2,4,'brick_red','N'],
   ['Ferry Camera','camera','FILM   /   PROCESSING',3,5,'stucco','W']]],
  '4,1':['S',0,[
   ['Aster Optics','optics','EYEWEAR   /   REPAIRS',4,3,'stone_light','E'],
   ['Leaf & Spire','pantry','LOOSE TEA   /   HERBS',3,6,'plaster','S'],
   ['Cedar House','lodge','SHORT STAYS',4,0,'brick_red','W'],
   ['The Porter','bake','ROLLS   •   LUNCH   •   TAKE AWAY',2,1,'brick_tan','N']]],
  '6,1':['E',3,[
   ['The Pelican','lodge','OCEAN DRIVE   •   HOTEL',5,3,'stucco','E'],
   ['Whitecap','beach','BOARDS   /   WAX   /   RENTALS',1,4,'plaster','S'],
   ['Lido','cafe','ESPRESSO   •   SORBET',2,7,'brick_tan','W']]],
  '3,2':['W',1,[
   ['Union Copy','press','DOCUMENTS   •   SCANS',3,3,'brick_tan','W'],
   ['Broadway Lunch','bistro','SANDWICHES   /   SOUP',3,0,'plaster','S'],
   ['Vela','prints','STATIONERY   &   CARDS',4,1,'stucco','E'],
   ['Tessera','table','TILES   /   HOMEWARE',2,5,'brick_orange','N']]],
  '3,3':['E',3,[
   ['Mercantile','office','PARK STREET   •   OFFICES',7,3,'stone_light','E'],
   ['After Hours','radio','SOUND   /   HI-FI',3,5,'brick_dark','N'],
   ['Linden','books','PRINT   •   JOURNALS',3,2,'brick_tan','W']]],
  '5,3':['W',2,[
   ['Harbor Design','office','ARCHITECTURE   /   PLANNING',5,3,'concrete','W'],
   ['Blue Cable','radio','ELECTRONICS   •   SERVICE',3,0,'brick_red','N'],
   ['Steel & Lime','lighting','LIGHTING   /   HARDWARE',2,4,'brick_factory','E'],
   ['Hydrographic','prints','COASTAL CHARTS',2,6,'plaster','S']]],
  '2,4':['E',0,[
   ['Fig Tree House','home','UNION AVE',2,6,'stucco','E'],
   ['Harriet Court','home','STUDIO BLVD',3,0,'brick_red','S'],
   ['Juniper Terrace','home','JUNIPER ST',2,5,'plaster','W'],
   ['Half Moon','pantry','BREAD   /   MILK   /   FRUIT',2,1,'brick_tan','N']]],
  '3,4':['S',2,[
   ['Dahlia','bistro','KITCHEN   &   GARDEN',2,0,'plaster','S'],
   ['The Frame Room','prints','FRAMES   /   CONSERVATION',3,5,'brick_red','W'],
   ['Calçada','cafe','CAFÉ   •   PASTELARIA',3,3,'stucco','E'],
   ['Swallow Books','books','CHILDREN’S BOOKS',2,1,'brick_tan','N']]]
 };
 // Rotate the plan as one piece. Recesses form a different figure on
 // the ground for each address. The public passages are at least 5.6 m.
 const patterns=[
  [[1,16,1,17],[.55,16.8,23,38.5],[23,39,20.5,39],[23.7,39.5,1,14]],
  [[.65,17,.85,16],[23,38.9,.75,17],[23.4,39.1,23.4,38.7],[.9,15,22.8,39]],
  [[1.6,17,1.5,15.2],[23.1,39.7,1.5,15.4],[23.2,39.3,23,38.3],[2.3,16.6,21.3,38.7]],
  [[1.15,15.1,1,39],[21.4,39,1.2,14.5],[22.6,39,21.5,38.4]]
 ];
 // Plot order around the actual compass, not around a camera. Match
 // each address to a free exterior corner touching its advertised street.
 function lots(B){
  const plan=plans[B.i+','+B.j];if(!plan)return [];
  const [side,k,rows]=plan,wide=side==='E'||side==='W',flip=side==='S'||side==='E';
  const x0=B.i*64+12,z0=B.j*64+12;
  const candidates=patterns[k].map(([u,v,r,s],id)=>{
   let [a,c,d,e]=wide?[u,v,r,s]:[r,s,u,v];
   if(flip){if(wide)[a,c]=[40-c,40-a];else [d,e]=[40-e,40-d]}
   return {id,rect:{x0:x0+a,x1:x0+c,z0:z0+d,z1:z0+e},sides:[
    ...(a<3?['W']:[]),...(c>37?['E']:[]),...(d<3?['N']:[]),...(e>37?['S']:[])
   ]}
  });
  function place(i,available,result){
   if(i===rows.length)return result;
   for(const lot of available){
    if(!lot.sides.includes(rows[i][6]))continue;
    const chosen=place(i+1,available.filter(p=>p!==lot),result.concat([lot]));
    if(chosen)return chosen
   }
  }
  const ordered=place(0,candidates,[]);
  if(!ordered)throw Error('Unmatched street faces on '+B.i+','+B.j);
  return rows.map(([name,type,line,levels,colors,material,front],i)=>{
   const {id,rect,sides}=ordered[i];
   const side=sides.find(f=>f!==front);
   const inner=front==='E'?'W':front==='W'?'E':front==='N'?'S':'N';
   const addresses=[front,...side?[side]:[]];
   // Open the back side onto the covered walk, except at large lobby lots.
   if(!sides.includes(inner)&&k!==3&&type!=='home')addresses.push(inner);
   return {name,type,line,levels,colors,material,front,rect,addresses,id:i,lot:id,
    seed:B.i*1297+B.j*15401+i*647,k,swatch:palettes[colors],
    code:'town-'+name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')}
  });
 }
 const draws=[],list=[],signs=new Map(),updates=[];
 let materials,board,printed=0;
 function finishes(){
  const [canvas,g]=cvs(2048,2048);g.fillStyle='#fff';g.fillRect(0,0,2048,2048);
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const rough=(name,r,u={})=>{const m=new T.MeshStandardMaterial({name,vertexColors:true,roughness:r,...u});return m};
  const wood=rough('Aged brass, painted shop joinery',.71,{map,metalness:.063,side:T.DoubleSide});
  const metal=rough('Pressed iron',.56,{metalness:.39});
  const opal=rough('Shop lights and street displays',.41,{map,emissive:0xffe1af,emissiveMap:map,emissiveIntensity:.1});
  const fabric=rough('Rolled woven canvas',.94,{side:T.DoubleSide});
  const ceramic=rough('Tile and limestone profiles',.84,{side:T.DoubleSide});
  const leaves=rough('Balcony planting',.79,{side:T.DoubleSide});
  const soft=new T.MeshBasicMaterial({vertexColors:true,map,transparent:true,depthWrite:false});
  soft.name='Window recess and table contact';
  // Leave the top left corner unprinted for the unit color sample.
  board={g,map};const r=g.createRadialGradient(1900,1890,0,1900,1890,132);
  r.addColorStop(0,'rgba(25,18,12,.56)');r.addColorStop(.53,'rgba(24,19,14,.27)');r.addColorStop(1,'rgba(24,16,10,0)');
  g.clearRect(1764,1754,272,272);g.fillStyle=r;g.fillRect(1764,1754,272,272);
  return {wood,metal,fabric,opal,ceramic,leaves,soft}
 }
 const css=v=>'#'+v.toString(16).padStart(6,'0'),white=[.002,.002,.00025,.00025];
 function sign(title,subtitle,colors){
  const key=title+'|'+subtitle;if(signs.has(key))return signs.get(key);
  const {g,map}=board,id=printed++,x=id%4*512,y=36+Math.floor(id/4)*128,w=508,h=124;
  if(y+h>1740)throw Error('Shop signage exceeded the print sheet');
  const [base,face,trim]=colors;
  g.save();g.translate(x,y);g.fillStyle=css(base);g.fillRect(0,0,w,h);
  g.strokeStyle=css(trim);g.lineWidth=1.8;g.strokeRect(6,6,w-12,h-12);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=css(face);
  g.font=['bold 59px Georgia,serif','italic 66px Georgia,serif','600 52px Helvetica,Arial','bold 58px Georgia,serif'][id%4];
  g.fillText(id%4===2?title.toUpperCase():title,w/2,subtitle?47:65,w-35);
  if(subtitle){g.font='600 19px Helvetica,Arial';g.fillText(subtitle,w/2,94,w-30)}
  g.restore();map.needsUpdate=true;
  const uv=[(x+3)/2048,(y+3)/2048,(w-6)/2048,(h-6)/2048];
  signs.set(key,uv);return uv;
 }
 function layer(B){
  if(!materials)materials=finishes();
  const root=new T.Group();root.name='Neighborhood '+B.i+' / '+B.j;scene.add(root);
  const mass=batch(root,materials,'Architectural profiles and shade',1),fine=batch(root,materials,'Street furniture and stock',3);
  function finish(){
   mass.finish();fine.finish();
   const box=new T.Box3().setFromObject(root);
   const reach=QUALITY.level===2?41:QUALITY.level===1?32:21;
   draws.push({root,fine:fine.node,box,reach});
   fine.node.visible=false;
  }
  return {B,mass,fine,finish}
 }
 // Place a repeated set of parts without allocating a scene node per
 // bracket. One material batch covers all faces on the current block.
 function frame(sheet,M){
  const rot=new T.Quaternion().setFromRotationMatrix(M),tmp=new T.Quaternion();
  const p=new T.Vector3();
  const point=(x,y,z)=>p.set(x,y,z).applyMatrix4(M);
  function add(g,m,c,x,y,z,w,h,d,uv=white,turn){
   point(x,y,z);let q=rot;
   if(turn)q=tmp.setFromEuler(new T.Euler(...turn)).premultiply(rot);
   sheet.add(g,m,c,p.x,p.y,p.z,w,h,d,uv,q)
  }
  function box(c,x,y,z,w,h,d,m='wood',turn){add(cube,m,c,x,y,z,w,h,d,white,turn)}
  function bar(c,a,b,r,m='metal'){
   const left=point(...a).toArray(),right=point(...b).toArray();
   // Only the metal and plain material have no map on this atlas.
   sheet.line(c,left,right,r,m)
  }
  function pot(c,x,y,z,r,h){
   point(x,y,z);sheet.turn('ceramic',c,p.x,p.y,p.z,[[0,0],[.76*r,0],[.99*r,h*.86],[1.064*r,h*.88],[1.05*r,h],[.89*r,h],[.88*r,h*.87],[0,h*.85]],10)
  }
  const signboard=(uv,x,y,z,w,h,yaw=0,lit=false)=>add(plane,lit?'opal':'wood',0xffffff,x,y,z,w,h,1,uv,[0,yaw,0]);
  const shade=(x,y,z,w,h)=>add(plane,'soft',0xffffff,x,y,z,w,h,1,[1769/2048,1759/2048,262/2048,262/2048],[-H,0,0]);
  return {add,box,bar,pot,signboard,shade,point}
 }
 function margin(B,M,u,z,w,d,h,y0=.15){
  const r=lrect(M,u-w/2,u+w/2,-z-d/2,-z+d/2);
  B.bld.push({...r,y0,h})
 }

 const blade=grid(4,6,(u,v)=>[(u-.5)*.042*Math.sin(v*P)**.63,
   .161*v-.155*v*v+.006*Math.sin(u*P)+.0039*Math.sin(v*P*3.6+u),.148*v]);
 const greens=[];
 for(let k=0;k<blade.attributes.position.count;k++){
  const deep=k<5?.41:k<10?.70:1,vein=k%5===2;
  greens.push((vein?1.45:.91)*deep,(vein?1.36:.86)*deep,(vein?1.28:.75)*deep);
 }
 blade.setAttribute('color',new T.Float32BufferAttribute(greens,3));
 const petal=new T.IcosahedronGeometry(.029,0);
 // Index the faceted corollas so they can join the leaf batch.
 petal.setIndex(Array.from({length:petal.attributes.position.count},(_,i)=>i));
 function plant(b,x,y,z,seed,large=false,trail=false){
  const r=random(seed),f=large?1.87:1,v=large?2.35:1;
  b.pot(seed%5===1?0x596660:seed%4===0?0x898b7f:0xaa6649,x,y,z,.145*f,.24*f);
  const h=y+.213*f;
  b.add(rod,'ceramic',0x413124,x,h,z,.13*f,.014,.13*f);
  const top=h+v*.18;
  if(large)b.bar(0x6a5636,[x,h,z],[x,top+.215,z],.023,'ceramic');
  for(let j=0;j<(large?27:14);j++){
   const a=j*2.3999,sy=large?h+.045+j*.021:h+(j%5)*.031;
   const radius=(.015+r()*.081)*f,c=large?[0x385c2f,0x799449,0x59733e]:[0x476433,0x7c9b43,0x2c4b33];
   const u=x+Math.cos(a)*radius,w=z+Math.sin(a)*radius;
   b.add(blade,'leaves',c[j%3],u,sy,w,(1.52+r())*f,(2.2+r())*v,(.92+r())*f,white,
    [r()*.88-.69,P/2-a,.15*r()]);
   if(!large&&j%3===0)b.add(petal,'leaves',seed%2?0xb74743:0xe4ca9c,u,sy+.12+r()*.088,w,1.4,1,1.41)
  }
  if(trail)for(let n=-1;n<2;n++){
   let u=x+.074*n,at=[x,h+.053,z];
   for(let i=0;i<7;i++){
    const point=[u+.068*Math.sin(i*.83+n*1.3),h+.084-.101*i,z+.249+.04*r()];
    b.bar(leaf,at,point,.009,'leaves');
    b.add(blade,'leaves',i%2?0x597949:0x374e2e,...point,1.6,1.35,1.23,white,[.784,(i%2?1:-1)*.73,.18*n]);
    at=point
   }
  }
 }
 // Stone slabs project from the building, with their own clipped returns,
 // iron ties and a raised back edge. Keep the stair exit face free.
 function gallery(ctx,l,side){
  const {matrix:M,width}=lotFace(l.rect,side),a=frame(ctx.mass,M),d=frame(ctx.fine,M);
  const [base,,shutter]=l.swatch,r=random(l.seed+side.charCodeAt(0)*73);
  const count=Math.round(width/l.bay),pitch=width/count,start=-width/2;
  const primary=side===l.front;
  const modern=l.type==='office'&&l.levels>4,mode=(l.seed+side.charCodeAt(0))%4;
  const limestone=l.material==='brick_dark'||l.material==='brick_red'?0xab8f75:0xd6caba;
  const levels=modern?l.levels:Math.min(l.levels,5);
  const baseHeight=l.height;
  // A crown with a reveal and a weathering cap, not a solid roof band.
  a.box(limestone,0,baseHeight-.36,.134,width+.23,.17,.29,'ceramic');
  a.box(0x776758,0,baseHeight-.241,.174,width+.39,.074,.374,'ceramic');
  a.box(0xe1d8c6,0,baseHeight-.127,.195,width+.49,.122,.443,'ceramic');
  if(!modern&&primary)for(let j=0;j<Math.floor(width/.55);j++)
   d.box(limestone,start+.312+j*.55,baseHeight-.555,.119,.172,.24,.219,'ceramic');
  const zFront=modern?.245:.86;
  for(let level=0;level<levels;level++){
   const bottom=4.4+level*l.fh,baseY=bottom+(modern?.32:.715),lintel=bottom+l.fh*.86;
   const balcony=!modern&&(primary&&level===0||((level+l.seed)%3===0||mode===2&&level<2)&&level<4);
   a.box(limestone,0,bottom+.06,.057,width+.106,.106,.139,'ceramic');
   if(modern){
    a.box(shutter,0,bottom+.238,.19,width+.05,.075,.415,'metal');
    if(level%2===0)for(let j=0;j<=count;j++)
     a.box(rail,start+j*pitch,bottom+l.fh,.135,.082,Math.min(2,levels-level)*l.fh,.274,'metal');
    continue
   }
   for(let j=0;j<count;j++){
    const center=start+(j+.5)*pitch,wide=pitch-.735;
    const sill=baseY+.04;
    a.box(limestone,center,sill,.085,wide+.32,.114,.232,'ceramic');
    if(level>2&&!balcony)continue;
    d.box(limestone,center,lintel+.083,.081,wide+.28,.14,.204,'ceramic');
    if(mode===3||mode===0&&j%3===0){
     const color=j===count-1?base:shutter;
     for(const edge of [-1,1]){
      const off=center+edge*(wide/2+.136);
      a.box(color,off,(sill+lintel)*.5,.124,.219,lintel-sill,.083);
      if(level<2)for(let k=0;k<11;k++)d.box(ink,off,sill+.101+(lintel-sill-.21)*k/10,.168,.161,.029,.026,'metal',[.29,0,0]);
     }
    }
    if(!balcony||(!primary&&j%3===1)||mode===0&&(j+level)%3===2)continue;
    const bw=pitch-(mode===1?.031:.335),depth=zFront-(primary?0:.202),floor=baseY+.014;
    a.box(limestone,center,baseY-.091,depth/2,bw,.185,depth,'ceramic');
    a.box(0x9d836a,center,baseY-.181,depth-.053,bw+.062,.052,.112,'ceramic');
    a.box(rail,center,baseY+.94,depth-.085,bw-.063,.055,.067,'metal');
    a.box(0x82603c,center,baseY+.987,depth-.085,bw-.05,.037,.074);
    for(const edge of [-1,1]){
     const x=center+edge*(bw*.5-.058);
     a.box(rail,x,baseY+.479,depth-.085,.045,.979,.054,'metal');
     a.box(rail,x,baseY+.94,(depth-.08)/2,.045,.051,depth-.03,'metal');
     d.bar(0x6f6251,[x-edge*.22,baseY-.57,.04],[x-edge*.22,baseY-.165,depth-.174],.052);
     d.box(limestone,x-edge*.22,baseY-.299,.2,.185,.255,.42,'ceramic');
    }
    a.box(rail,center,baseY+.124,depth-.085,bw-.089,.039,.045,'metal');
    const n=Math.round(bw/.17);
    for(let k=1;k<n;k++){
     const where=center+bw*(k/n-.5);
     (level<2?a:d).box(rail,where,baseY+.521,depth-.081,.019,.826,.021,'metal');
     if(k%3===2&&level<2)d.box(bronze,where,baseY+.595,depth-.08,.053,.066,.053,'metal',[0,.5,.274])
    }
    // Return collision on the slab, rail and fascia. No pedestrian
    // contacts below the cantilever and no invisible box at the sill.
    margin(ctx.B,M,center,depth/2,bw,depth,baseY+.018,baseY-.19);
    margin(ctx.B,M,center,depth-.085,bw,.06,baseY+1,baseY);
    if(level<2&&r()<.64){
     const pos=center+(.15+r()*.14)*bw;
     plant(d,pos,floor,depth-.272,l.seed+j+level*497,false,r()>.23);
     if(r()>.44)plant(d,pos-.34,floor,depth-.285,l.seed+j+21)
    }
    if(level===1&&j===1&&l.type==='home'){
     for(let k=0;k<3;k++){
      const cloth=grid(7,4,(u,v)=>[(u-.5)*.43,-.64*v,.026*Math.sin(12*u+v)+.057*v]);
      d.add(cloth,'fabric',[0xd8dac1,0x7790ae,0xb78966][k],center+.458*(k-1),floor+.985,depth-.043);
     }
    }
   }
  }
 }
 function canopy(a,d,u,w,y,color,stripe,fall=1.24){
  const pitch=.253;
  const depth=fall/Math.cos(pitch),height=y-Math.tan(pitch)*fall;
  const n=stripe?2*Math.round(w/.43)+1:1;
  for(let k=0;k<n;k++){
   const x=u+w*((k+.5)/n-.5),c=k%2?0xe6d9bd:color;
   a.box(c,x,(y+height)*.5,fall/2+.12,w/n+.001,.045,depth,'fabric',[pitch,0,0]);
   a.box(c,x,height-.099,fall+.102,w/n+.001,.196,.045,'fabric');
   if(stripe){
    const hem=grid(5,1,(p,t)=>[(p-.5)*(w/n),-t*(.012+Math.sin(p*P)*.064),0]);
    d.add(hem,'fabric',c,x,height-.193,fall+.116);
   }
  }
  a.box(ink,u,y,.098,w+.083,.102,.161,'metal');
  for(const sign of [-1,1]){
   const x=u+sign*(w/2-.115);
   d.bar(rail,[x,y-.864,.099],[x,height+.022,fall+.091],.025);
   a.bar(rail,[x,y,.105],[x,height,fall+.092],.024)
  }
 }
 function entrance(ctx,l,side,hero){
  const {matrix:M,width}=lotFace(l.rect,side),a=frame(ctx.mass,M),d=frame(ctx.fine,M);
  if(hero){
   const entry=lpt(M,0,-1.512);
   list.push({id:l.code,kind:'site',name:l.name,x:entry.x,z:entry.z,yaw:SIDEANG[side]+P});
  }
  if(l.type==='home'&&globalThis.HomeEntrances)return HomeEntrances.build(ctx,l,side,hero);
  const [base,,trim]=l.swatch,s=width/2,wide=Math.min(5.48,width*.44);
  const uv=sign(l.name,l.line,l.swatch),seed=l.seed;
  const cater=['bake','cafe','bistro'].includes(l.type);
  const div=seed%3===0,home=l.type==='home';
  // Cast-iron storefront in separate vertical bays with limestone returns.
  a.box(0xbdaa90,0,4.29,.08,width+.075,.182,.32,'ceramic');
  a.box(rail,0,4.11,.131,width+.102,.068,.29,'metal');
  a.box(base,0,3.942,.091,width-.036,.312,.154);
  for(const sign of [-1,1]){
   const start=sign*(s-.225),half=(s-1.182)/2,x=sign*((s-.38+1.03)/2);
   a.box(base,start,2.137,.11,.369,3.97,.308);
   a.box(0xa1987d,start,.485,.176,.469,.675,.378,'ceramic');
   a.box(trim,start,3.71,.18,.452,.279,.389);
   d.box(bronze,start,3.528,.19,.396,.048,.388,'metal');
   a.box(base,sign*.837,1.969,.073,.351,3.66,.174);
   a.box(base,x,.378,.066,2*half,.442,.123);
   a.box(trim,x,.582,.135,2*half,.092,.225);
   a.box(base,x,2.874,.076,2*half,.078,.143);
   a.box(rail,x,3.711,.074,2*half,.089,.193,'metal');
   const divisions=Math.max(3,Math.round(half*1.04));
   for(let i=1;i<divisions;i++){
    const u=x+2*half*(i/divisions-.5);
    a.box(base,u,2.153,.043,.058,3.12,.106)
   }
   for(let i=0;i<6;i++)d.box(trim,x+2*half*((i+.5)/6-.5),.379,.14,.021,.311,.031);
   if(cater||l.type==='pantry'||div&&hero){
    canopy(a,d,x,2*half-.07,3.485,base,cater||seed%2,hero?1.27:.917)
   }else{
    const w=Math.min(half*1.95,6.3);
    for(let i=-1;i<=1;i++){
     const u=x+w*i*.29;
     d.add(rod,'metal',brass,u,3.461,.339,.123,.069,.123);
     d.add(rod,'opal',ivory,u,3.419,.339,.112,.021,.112);
     d.bar(rail,[u,3.716,.063],[u,3.491,.339],.023);
    }
   }
  }
  // Each panel is well clear of the swinging glass leaf.
  a.box(base,0,2.774,.133,1.736,.782,.223);
  // Ground-floor transom with slim glazing bars. Do not repeat a
  // permanent OPEN sign over every door, especially private residences.
  d.box(0x405356,0,2.775,.246,1.423,.526,.016,'metal');
  if(home||l.type==='lodge')d.signboard(uv,0,2.765,.264,1.348,.326);
  else for(let i=-3;i<=3;i++)d.box(trim,i*.195,2.77,.266,.018,.532,.032,'metal');
  if(hero||!home){
   a.box(rail,0,3.772,.196,wide+.14,.909,.379,'metal');
   a.signboard(uv,0,3.762,.393,wide,.831,0,true);
   for(const v of [-1,1])d.box(bronze,0,3.762+v*.432,.407,wide+.016,.028,.048,'metal');
  }
  if(!hero)return;
  // Two-sided hanging signs are set off the corner return. Their arms
  // carry a small brass feed and two metal suspension straps.
  const x=(s-.701)*(seed%2?1:-1);
  if(!home){
   a.box(rail,x,3.795,.838,.046,.063,1.652,'metal');
   for(const z of [.405,1.269])d.bar(bronze,[x,3.794,z],[x,3.438,z],.018);
   a.box(base,x,3.167,.863,.095,.591,1.161);
   for(const dir of [-1,1])d.signboard(uv,x+.053*dir,3.166,.866,1.124,.407,dir*H)
  }
  // Downpipe, collars, spliced utility feed and level meter.
  const u=-x+.164*Math.sign(x);
  a.bar(0x65706c,[u,.208,.273],[u,l.height-.18,.273],.043);
  for(let j=1;j<5;j++)d.box(rail,u,.636+j*.735,.273,.104,.048,.102,'metal');
  d.box(0x737d76,u+.21,1.51,.198,.264,.437,.18,'metal');
  d.box(0x283333,u+.21,1.556,.295,.153,.127,.017);
  d.box(0xa6b9a2,u+.21,1.555,.306,.11,.044,.009,'opal');
  d.bar(ink,[u+.209,1.732,.181],[u+.209,3.954,.181],.022)
 }

 const speaker=grid(14,2,(u,v)=>{
  const r=.102*(1-.98*v);
  return [r*Math.cos(u*2*P),r*Math.sin(u*2*P),-.031*v]
 });
 function display(ctx,l,M,x,z,wide){
  const a=frame(ctx.mass,M),d=frame(ctx.fine,M),r=random(l.seed),type=l.type;
  const [color,cream,edge]=l.swatch,home=type==='home';
  const cap=.854,height=cap-.157;
  a.box(walnut,x,.16+height/2,z,wide,height,.609);
  d.box(edge,x,.601,z+.299,wide-.113,.38,.037);
  for(const i of [-1,1])d.box(bronze,x+i*.155,.679,z+.341,.175,.024,.049,'metal');
  a.box(sand,x,cap+.025,z,wide+.139,.051,.701,'ceramic');
  d.shade(x,.171,z,wide+.396,1.09);
  margin(ctx.B,M,x,z,wide+.139,.701,.91);
  const y=.906;
  const inkColors=[0xa6472a,0x2c595a,0xdca362,0xa9be9b,0x34476a,0xe3cf9d,0x756057];
  if(type==='radio'||type==='camera'||type==='press'||type==='office'){
   for(let i=-1;i<=1;i++){
    const u=x+i*wide*.307,v=z+r()*.12-.044,high=.29+.134*r();
    if(type==='camera'){
     d.box(0x282a2a,u,y+.105,v,.344,.207,.148);
     d.box(0xa7a5a0,u,y+.213,v,.347,.041,.151,'metal');
     d.box(0x202120,u-.017,y+.248,v,.137,.064,.117);
     for(const [t,r,c] of [[.121,.085,ink],[.141,.088,0x797874],[.152,.077,black],[.174,.054,0x263d41]])
      d.add(rod,'metal',c,u,y+.112,v+t,r,.043,r,white,[H,0,0]);
    }else if(type==='radio'&&i){
     d.box(i===1?0xab855c:walnut,u,y+high/2,v,.341,high,.25);
     d.box(ink,u,y+high/2,v+.127,.319,high-.026,.021);
     d.add(speaker,'metal',0x515155,u,y+.124,v+.17);
     d.add(rod,'metal',0x252527,u,y+.125,v+.166,.044,.055,.044,white,[H,0,0]);
     d.add(rod,'metal',0x988268,u,y+high-.072,v+.147,.04,.026,.04,white,[H,0,0]);
    }else{
     d.box(ink,u,y+.017,v,.351,.034,.246,'metal');
     d.box(ink,u,y+.141,v-.049,.071,.256,.092,'metal');
     d.box(black,u,y+.359,v,.582,.366,.062);
     if(type==='radio'){
      const overlay=new T.Mesh(new T.PlaneGeometry(.537,.311),new T.MeshBasicMaterial({color:0x15181c}));
      overlay.name=l.name+' · LCD off';
      overlay.applyMatrix4(new T.Matrix4().makeTranslation(u,y+.364,v+.051).premultiply(M));
      overlay.visible=false;scene.add(overlay);
      updates.push(()=>{overlay.visible=l.silent===true||!cityPowerAt(overlay.position.x,overlay.position.z)})
     }
     d.box(i%2?0x6c9aa1:0x4d6476,u,y+.364,v+.033,.544,.317,.011,'opal');
     for(let line=0;line<5;line++){
      const w=.14+r()*.21;
      d.box(ivory,u-.226+w/2,y+.454-line*.043,v+.042,w,.012,.005,'opal')
     }
     d.box(0x303537,u,y+.044,v+.207,.383,.036,.154);
     for(let row=0;row<4;row++)d.box(0x75787a,u,y+.064,v+.159+.031*row,.357,.008,.016)
    }
   }
  }else if(type==='lighting'){
   for(let j=-2;j<=2;j++){
    const u=x+j*wide*.19,dir=j%2===0?1:-1;
    const height=.65+.16*Math.cos(j*2.01),mid=u-dir*.138,end=u+dir*.088;
    d.add(rod,'metal',j%2?brass:rail,u,y+.032,z,.142,.063,.142);
    d.bar(brass,[u,y+.058,z],[mid,y+height*.58,z],.019);
    d.bar(brass,[mid,y+height*.58,z],[end,y+height,z],.017);
    d.add(rod,'metal',ink,mid,y+height*.58,z,.041,.052,.041,white,[H,0,0]);
    const p=d.point(end,y+height-.203,z);
    ctx.fine.turn('metal',j%2?0x395454:0x8e442f,p.x,p.y,p.z,[[.186,0],[.177,.061],[.09,.142],[.063,.164],[.052,.207],[0,.207]],14);
    d.add(rod,'opal',0xffc583,end,y+height-.203,z,.162,.017,.162);
    d.bar(ink,[u-.137,y+.017,z],[u-.199,y+.025,z-.221],.007)
   }
  }else if(type==='optics'){
   const ring=new T.TorusGeometry(.051,.005,4,15);
   for(let i=-2;i<3;i++){
    const u=x+i*.438;
    const h=.115+Math.abs(i)*.085;
    d.add(rod,'metal',bronze,u,y+.014,z,.095,.026,.095);
    d.bar(bronze,[u,y,z],[u,y+h,z],.007);
    for(const dir of [-1,1]){
     d.add(ring,'metal',i%2?ink:bronze,u+dir*.064,y+h,z,.98,.835,1);
     d.box(ink,u+.115*dir,y+h+.019,z-.093,.009,.012,.185)
    }
    d.box(ink,u,y+h,z,.042,.013,.012)
   }
  }else if(type==='beach'){
   for(let i=0;i<4;i++){
    const g=grid(14,12,(u,v)=>{const q=2*u*P,f=Math.pow(Math.sin(P*v),.61);
     return [Math.cos(q)*.24*f,1.89*v,Math.sin(q)*.052*f-.066*v*v]});
    const u=x+(i-1.5)*.597;
    d.add(g,'ceramic',inkColors[i],u,y,z);
    d.add(g,'ceramic',ivory,u,y,z+.012,.16,.999,1);
    d.box(walnut,u,y+.024,z,.379,.047,.284)
   }
  }else if(['books','prints','lodge'].includes(type)){
   if(type==='prints'){
    const w=wide*.89;
    for(const sign of [-1,1])d.box(walnut,x+sign*w/2,y+.51,z-.15,.058,1.016,.061);
    d.box(walnut,x,y+1.018,z-.15,w+.093,.078,.081);
    for(let i=-1;i<=1;i++){
     const u=x+i*w*.305;
     Portico.art(d,M,u,y+.522,z-.135,.551,.826,(3+i+l.id)%8)
    }
    for(let j=0;j<6;j++){
     const u=x+(j-2.5)*.267;
     d.add(rod,'ceramic',j%2?ivory:0xc9b993,u,y+.07,z+.128,.068,.228,.068,white,[0,0,H]);
     d.add(rod,'ceramic',walnut,u,y+.07,z+.128,.071,.022,.071,white,[0,0,H])
    }
   }else for(let i=0;i<6;i++){
    const u=x+(i-2.5)*wide*.145;
    for(let j=0;j<3+i%3;j++)d.box(inkColors[(i+j)%7],u,y+.026+j*.049,z+.119,.316,.044,.26,'wood',[0,(r()-.5)*.12,0]);
    d.box(inkColors[(i+2)%7],u,y+.21,z-.143,.305,.412,.056,'wood',[-.14,0,0]);
    d.box(cream,u,y+.294,z-.095,.244,.057,.009,'wood',[-.14,0,0]);
    d.box(color,u,y+.142,z-.117,.229,.201,.007,'wood',[-.14,0,0]);
    d.add(rod,'ceramic',sand,u-.049,y+.173,z-.092,.038,.007,.038,white,[H,0,0])
   }
  }else if(type==='pantry'){
   for(let i=0;i<10;i++){
    const u=x+(i-4.5)*wide*.093,h=.21+r()*.116;
    d.add(rod,'ceramic',inkColors[(i*2)%7],u,y+h/2,z,.087,h,.087);
    d.add(rod,'ceramic',ivory,u,y+h*.43,z,.089,.086,.089);
    d.add(rod,'metal',bronze,u,y+h+.011,z,.088,.022,.088);
   }
  }else{
   for(let i=-2;i<=2;i++){
    const u=x+wide*i*.176;
    if(i===-1||i===2){plant(d,u,y,z,l.seed+i);continue}
    const [wx,wy,wz]=d.point(u,y,z).toArray();
    const c=inkColors[(i+3+l.id)%7];
    ctx.fine.turn('ceramic',c,wx,wy,wz,[[0,0],[.107,0],[.16,.18],[.13,.26],[.076,.331],[.074,.442],[.051,.442],[.049,.397],[0,.359]],15);
    ctx.fine.turn('ceramic',ivory,wx,wy,wz,[[.156,.195],[.145,.23]],15)
   }
  }
  if(!home){
   const label=sign(l.name,l.line,l.swatch);
   d.box(color,x,1.035,z+.335,.611,.166,.026);
   d.signboard(label,x,1.036,z+.353,.59,.148);
   d.box(bronze,x,.925,z+.288,.529,.038,.108,'metal')
  }
 }
 // Interiors are planned from the shop threshold. All furniture clearances
 // are checked in plan coordinates including both stair landings.
 function room(ctx,l,shell){
  const {matrix:M,width:w,depth:depth}=lotFace(l.rect,l.front),a=frame(ctx.mass,M),d=frame(ctx.fine,M);
  const yaw=SIDEANG[l.front],side=l.type,r=random(l.seed),s=w/2,used=[];
  const cafe=['bistro','cafe','bake'].includes(side),flat=side==='home',suite=['office','lodge','press'].includes(side);
  const obs=shell.core?.approach;
  if(obs)used.push(obs);
  for(const e of l.addresses)used.push(lrect(lotFace(l.rect,e).matrix,-1.538,1.538,-.16,3));
  const fits=(u,v,w,h)=>{
   const area=lrect(M,u-w/2-.08,u+w/2+.08,v-h/2-.08,v+h/2+.08);
   if(area.x0<l.rect.x0+.19||area.x1>l.rect.x1-.19||area.z0<l.rect.z0+.19||area.z1>l.rect.z1-.19||
    used.some(b=>b.x0<area.x1&&b.x1>area.x0&&b.z0<area.z1&&b.z1>area.z0))return false;
   used.push(area);return true
  };
  const furniture=(type,u,v,rotation=0)=>{
   const lib=RoomFurniture.items[type]?RoomFurniture:RetailFixtures,dim=lib.items[type].size,at=lpt(M,u,v);
   const wide=Math.abs(Math.sin(rotation))>.5;
   if(!fits(u,v,dim[wide?2:0],dim[wide?0:2]))return false;
   StreetFurniture.furnish(lib,type,at.x,.159,at.z,rotation+yaw,{variant:Math.floor(r()*3)});
   return true;
  };
  const x=Math.min(s*.546,4.31),full=Math.min(3.12,(s-1.096)*.68);
  if(!flat&&fits(-x,.96,full+.149,.71)){
   display(ctx,l,M,-x,-.96,full)
  }
  function seat(u,v,angle=0){
   if(fits(u,v,.47,.508))placeRoomFurniture(ctx.B,M,'seat',u,v,.15,[.46,.89,.51])
  }
  function group(u,v,wide){
   if(furniture(wide?'diner-table':'cafe-table',u,v)){
    for(const sign of [-1,1])seat(u,v+sign*.797)
   }
  }
  if(cafe){
   furniture('patisserie-case',x,1.03);
   furniture('coffee-counter',s-1.37,depth*.47,-H);
   group(-x,3.47,true);group(x,3.68,false);
   group(-x,depth-2.32,false);group(x,depth-2.64,true);
   furniture('pantry-shelf',-s+.66,depth*.668,H)
  }else{
   if(flat||suite){
    furniture('sofa',x,1.73);
    furniture('coffee-table',x,3.075);
    furniture('workstation',-x,3.41);
    seat(-x,4.276);
    furniture('bookcase',-x,depth-.694);
    furniture('sofa',-x,depth-3.09,P);
    furniture('coffee-table',-x,depth-4.512);
    furniture('workstation',x,depth-2.153,P);
    seat(x,depth-3.081)
   }else{
    const stock=side==='books'||side==='prints'?'bookcase':'pantry-shelf';
    if(side==='pantry'||side==='books')furniture(stock,x,1.04);
    else if(fits(x,1.17,full+.149,.71))display(ctx,l,M,x,-1.17,full);
    furniture('workstation',x,3.505,P);
    seat(x,2.637);
    for(const u of [-x,x])for(const v of [depth-.796,depth-3.66]){
     if(['pantry','books','prints'].includes(side))furniture(stock,u,v,v<depth-3?P:0);
     else if(v>depth-2&&fits(u,v,full+.15,.72))display(ctx,l,M,u,-v,full);
     else furniture('bookcase',u,v)
    }
    furniture('sofa',-x,3.208,P)
   }
  }
  for(const sign of [-1,1]){
   const u=sign*(s-1.041);
   for(let i=0;i<Math.ceil(depth/6);i++){
    const v=3.81+i*5.85;
    if(v>depth-1.71)break;
    if(side==='pantry'||(i===0&&cafe))furniture('pantry-shelf',u,v,-sign*H);
    else if(side==='books'||side==='prints'||suite)furniture('bookcase',u,v,-sign*H);
    else furniture('sofa',u,v,-sign*H);
   }
   if(s>10)for(let q=7.15;q<s-2;q+=3.18){
    if(cafe){group(sign*q,2.106,true);group(sign*q,depth-2.418,false)}
    else {furniture('sofa',q*sign,2.31);furniture('coffee-table',q*sign,3.88);furniture('workstation',q*sign,depth-1.74,P)}
   }
  }
  // Suspended shades and twisted cord use the shop interior's power.
  for(let j=0;j<w/5-1;j++){
   const u=(j-(Math.ceil(w/5)-2)*.5)*4.81;
   const v=2.14;
   const p=lpt(M,u,v);
   INTERIORS.emitters.push({x:p.x,y:2.825,z:p.z,colour:0xffdcaa,intensity:1.05,reach:5.69,floorY:.15});
   d.bar(ink,[u,4.31,-v],[u,3.215,-v],.017);
   ctx.fine.turn('metal',l.swatch[0],p.x,2.963,p.z,[[.313,0],[.309,.046],[.168,.194],[.072,.22],[.068,.273],[0,.273]],14);
   d.add(rod,'opal',ivory,u,2.959,-v,.292,.019,.292)
  }
  if(flat)return;
  const tr=side==='books'||side==='prints'?'BROWSE EDITIONS':side==='pantry'?'BUY TEA · $4':cafe?'ORDER '+(side==='bake'?'PASTRY · $3':'LUNCH · $7'):
   side==='lodge'?'GUEST DIRECTORY':side==='camera'?'VIEW CAMERAS':side==='optics'?'VIEW FRAMES':side==='office'?'OFFICE DIRECTORY':
   side==='table'||side==='lighting'?'VIEW COLLECTION':side==='beach'?'COAST CONDITIONS':side==='radio'?'TEST DISPLAY':'VIEW SERVICES';
  const at=lpt(M,-x,1.989);
  let item=0;
  const signs={
   books:['After Rain','A Guide to the Jetty','Low Tide'],prints:['Lighthouse Cove','North Pier','Old Town'],
   press:['Copies and printing','Book binding','Paper cutting'],office:['Ground floor · Reception','Level 1 · Design','Level 2 · Planning'],
   lodge:['Ground floor · Reception','Level 1 · Rooms','Check out · 11 am'],
   camera:['35 mm film','Portrait lens','Wide-angle lens'],table:['Stoneware','Glazed clay','Ceramic lighting'],lighting:['Brass task lamp','Adjustable reading light','Enamel desk lamp'],
   optics:['Round brass frames','Tortoiseshell frames','Black acetate frames']
  };
  worksPanel(at.x,.15,at.z,()=>tr,()=>{
   if(cafe||side==='pantry'){
    const cost=side==='pantry'?4:side==='bake'?3:7;
    payAtCounter(at.x,at.z,l.name,cost===4?'Loose tea':cost===3?'Pastry':'Lunch',cost,cost+2);
   }else if(side==='beach')toast(weather.description+' · '+Math.round(weather.gust)+' m/s wind',1800);
   else if(side==='radio'){
    if(!cityPowerAt(at.x,at.z))return toast('Outlet offline',1400);
    const zero=l.silent===true;l.silent=!zero;
    toast(zero?'Display on':'Display off',1200)
   }else{
    const choices=signs[side];if(choices)toast(choices[item++%choices.length],1600)
   }
  },1.08)
 }

 // A central public passage and the edgings at the walls share the
 // district's pavement grade. No arcade stall sits on the through line.
 function plaza(ctx,B,address){
  const x=B.i*64+32,z=B.j*64+32;
  const M=new T.Matrix4().makeTranslation(x,0,z),a=frame(ctx.mass,M),d=frame(ctx.fine,M);
  const w=address[0].k;
  const items=address.map(l=>l.rect);
  // The small diagonal pieces are fired clay and pale stone set into
  // the existing paving. Change their direction with the block entrance.
  topQuad(w===3?MAT.stone:MAT.plaza,x-20,x+20,.152,z-20,z+20,3.2,null,false);
  const centerAxis=plans[B.i+','+B.j][0];
  const xWalk=centerAxis==='N'||centerAxis==='S';
  const lean=w===3?3.946:0;
  const offset=(centerAxis==='N'||centerAxis==='W')?-lean:lean;
  const mat=(B.i+B.j)%2?0xc6b79d:0x9e9383;
  const r=random(7203+B.i*271+B.j*17);
  const path=new T.Matrix4().makeRotationY(xWalk?-H:0);
  path.setPosition(x+(xWalk?0:offset),0,z+(xWalk?offset:0));
  const walk=frame(ctx.mass,path),detail=frame(ctx.fine,path);
  for(const dir of [-1,1]){
   walk.box(mat,dir*1.33,.155,0,.268,.008,39.8,'ceramic');
   walk.box(0x4a4942,dir*1.502,.156,0,.084,.009,39.8,'ceramic');
   for(let j=-32;j<=32;j++){
    detail.box(j%2?ink:ivory,dir*1.33,.162,j*.586,.126,.006,.126,'ceramic',[0,P/4,0])
   }
  }
  const space=(u,v,radius)=>!items.some(q=>Math.abs(u-Math.max(q.x0,Math.min(u,q.x1)))<radius&&
     Math.abs(v-Math.max(q.z0,Math.min(v,q.z1)))<radius);
  // Check new beds against both the building and its approach before
  // adding the tree, soil, trunk guard and grate to the same footprint.
  for(let j=0;j<4;j++){
   const b=j%2?1:-1,h=j>1?-1:1;
   const at=walk.point(b*2.17,0,h*(13.8+r()*1.81)).clone();
   if(!space(at.x,at.z,1.04))continue;
   const u=at.x-x,v=at.z-z;
   a.box(0x4a3c2c,u,.179,v,1.43,.049,1.43,'ceramic');
   const soil=grid(9,9,(s,t)=>[(s-.5)*1.33,r()*.034,(.5-t)*1.33]);
   d.add(soil,'ceramic',0x584633,u,.204,v);
   for(let chip=0;chip<39;chip++){
    const angle=r()*P*2,mag=.13+r()*.55;
    const where=mag*Math.sin(angle),depth=mag*Math.cos(angle);
    d.box([0x9b783e,0xae8949,0x604d35,0x827139][chip%4],u+where,.233+r()*.011,v+depth,.086*r()+.02,.009,.032,'leaves',[.149*r(),angle,.283*r()]);
    if(chip%4===0)d.add(blade,'leaves',0x688448,u+where,.226,v+depth,.71,1,.77,white,[-.504,angle,.26]);
   }
   for(const side of [-1,1]){
    a.box(0xb9aa8e,u+.706*side,.224,v,.106,.127,1.532,'ceramic');
    a.box(0xb9aa8e,u,.224,v+.702*side,1.4,.127,.109,'ceramic');
   }
   if(j===0||j===3)TREES.push([at.x,at.z,.792+(B.i%3)*.07]);
   else for(const sign of [-1,1])plant(d,u+.266*sign,.204,v,145*j+37*b,true);
   margin(B,M,u,v,1.53,1.53,.306);
   d.shade(u,.17,v,2.18,2.18);
  }
  // A close-spaced stone mosaic at the wide main entrance.
  const panel=frame(ctx.fine,sideFrame(B,centerAxis));
  for(let n=0;n<18;n++)for(let j=0;j<4;j++){
   const u=(n-8.5)*.224,v=.316+j*.222;
   const p=panel.point(u,.16,v);
   if(!space(p.x,p.z,.17))continue;
   panel.box((n+Math.floor(2.2*Math.sin(u+j*.82)))%4?0xd0c6b5:0x4d5654,u,.156,v,.216,.014,.218,'ceramic')
  }
 }
 function terrace(ctx,l){
  const {matrix:M,width}=lotFace(l.rect,l.front);
  const s=width/2,d=frame(ctx.fine,M),a=frame(ctx.mass,M),seed=l.seed;
  const [base,top]=l.swatch;
  // Inside the parcel or just under the storefront awning. The original
  // sidewalk also carries the door approach, bins, utility poles and trees.
  const run=Math.min(s*.554,5.4);
  const paved=l.front==='E'?l.rect.x1-(64*ctx.B.i+52):l.front==='W'?64*ctx.B.i+12-l.rect.x0:
   l.front==='N'?64*ctx.B.j+12-l.rect.z0:l.rect.z1-(64*ctx.B.j+52);
  const depth=Math.min(1.24,.82-paved*.2);
  const cafe=['bistro','cafe','bake'].includes(l.type);
  function chair(x,z,dir){
   const b=d;
   b.box(walnut,x,.63,z,.425,.052,.445);
   for(const edge of [-1,1]){
    const q=x+dir*.193,h=z+edge*.168;
    b.bar(ink,[q,.17,h],[q,1.062,h],.019);
    b.bar(ink,[x-dir*.191,.161,h],[x-dir*.156,.637,h],.019);
   }
   for(let j=0;j<3;j++)b.box(walnut,x+dir*.185,.856+j*.092,z,.04,.065,.416);
   margin(ctx.B,M,x,z,.45,.47,1.07)
  }
  if(cafe){
   for(const dir of [-1,1]){
    const u=dir*run;
    const at=lpt(M,u,-depth);
    StreetFurniture.furnish(RetailFixtures,'cafe-table',at.x,.165,at.z,SIDEANG[l.front],{variant:l.colors%3});
    for(const e of [-1,1])chair(u+e*.734,depth,e);
    d.shade(u,.173,depth,2.237,1.03)
   }
  }else if(l.type==='home'||l.type==='lodge'){
   for(const dir of [-1,1]){
    const x=dir*2.07;
    plant(d,x,.155,.598,seed*54+dir,true);
    margin(ctx.B,M,x,.593,.61,.616,1.07)
   }
   const u=-run;
   const extra=l.type==='home'?.22:0;
   a.box(0x665346,u,.227,.343+extra,1.48,.15,.67);
   d.box(0xb69c74,u,.317,.347+extra,1.58,.035,.725);
   // This is a low window bench, away from the level front door.
   margin(ctx.B,M,u,.341+extra,1.58,.72,.335);
   for(let n=0;n<4;n++)plant(d,u+(n-1.5)*.354,.334,.396+extra,seed*8+n)
  }else{
   // Exterior window cabinet and menu easel, supported by two A frames.
   const idx=l.seed%5,dir=l.colors%2===0?1:-1;
   const u=dir*(2.16+.562*idx);
   if(l.type==='office'||l.type==='camera'||l.type==='radio'||l.type==='lighting'){
    a.box(rail,u,1.06,.274,.671,1.828,.36,'metal');
    a.box(0x40515b,u,1.248,.471,.56,1.1,.069,'metal');
    d.box(0x28475a,u,1.285,.516,.48,.89,.031,'opal');
    for(let j=0;j<8;j++)d.box(j===2?0xbda368:ivory,u,1.533-.063*j,.534,.32+.068*Math.sin(j*1.3),.014,.007,'opal');
    d.signboard(sign(l.name,l.line,l.swatch),u,1.827,.512,.54,.14);
    margin(ctx.B,M,u,.278,.73,.493,1.98);
   }else if(idx===0||l.type==='prints'){
    // Upright pavement rack with individual print pockets.
    a.box(walnut,u,.964,.32,.951,1.407,.117);
    for(let k=0;k<3;k++)for(let j=0;j<2;j++)Portico.art(d,M,u+(j-.5)*.419,.53+k*.418,.429,.312,.347,(k+4*j+idx+1)%8);
    for(let k of [-1,1])a.box(rail,u+.409*k,.781,.381,.068,1.28,.18,'metal');
    d.shade(u,.17,.313,1.28,.784);margin(ctx.B,M,u,.363,1.02,.457,1.681)
   }else{
   a.box(base,u,.831,.681,.775,1.122,.065,'wood',[.124,0,0]);
   a.box(walnut,u,.801,.536,.758,1.122,.056,'wood',[-.159,0,0]);
   for(const f of [-1,1])d.box(0x906a42,u+f*.36,.768,.683,.059,1.224,.086,'wood',[.124,0,0]);
   d.signboard(sign(l.name,l.line,l.swatch),u,1.204,.788,.688,.231);
   for(let i=0;i<8;i++)d.box(top,u,.496+.068*i,.69+i*.009,.216+.139*Math.sin(i)**2,.016,.013);
   margin(ctx.B,M,u,.626,.804,.436,1.405);
   }
   if(l.type==='pantry'||idx===2){
    const t=-u;
    a.box(0x89633f,t,.427,.431,1.291,.548,.62);
    d.box(walnut,t,.711,.447,1.29,.066,.624);
    for(let j=-2;j<3;j++){
     const h=.226+Math.sin(j)*.047;
     d.add(rod,'ceramic',[0x85734e,0x44583a,0x996525][(j+2)%3],t+j*.209,.744+h/2,.40,.072,h,.072);
     d.add(rod,'metal',brass,t+j*.209,.753+h,.40,.074,.017,.074)
    }
    margin(ctx.B,M,t,.431,1.291,.64,1.12)
   }else if(idx!==1){
    plant(d,-u,.16,.554,seed,true);
    margin(ctx.B,M,-u,.554,.55,.55,1.08)
   }
  }
 }
 function parcel(ctx,l){
  const B=ctx.B,R=l.rect,front=l.front;
  const tower=l.type==='office'&&l.levels>4;
  const mat=MAT.fac[l.material];
  l.fh=tower?3.82:l.type==='lodge'?3.51:3.283;
  l.bay=tower?2.22:l.type==='home'?2.68:3.015;
  l.height=4.4+l.fh*l.levels;
  const top=l.height;
  const tint=l.material.startsWith('brick')?0xfff6e2:
   [0xd6bd99,0xddcbb6,0xbfcdc1,0xcac8bf,0xe9cbac,0xdcdad0][l.seed%6];
  const tier={rect:R,kind:tower?'tower':l.type==='home'?'old':'mid',mat,h:top,seed:srnd(),fh:l.fh,bay:l.bay,
   style:tower?2:l.seed%2?1:0,tint,floors:l.levels};
  const shell=createStoreys(B,R,.15,4.4,[tier]);
  facadeBox(mat,R.x0,R.x1,4.4,top,R.z0,R.z1,{...tier,top,block:B,gH:4.4});
  buildAccessibleShell(B,R,{structure:shell,wall:tier.brick?tier.finish:MAT.trim,height:4.4,
   ceiling:4.4,selected:l.addresses,kind:'shop',rooms:false,ceilingOpenings:shell.core?[shell.core.opening]:[]});
  for(const side of l.addresses){
   entrance(ctx,l,side,side===l.front);
   if(side===l.front||side===l.addresses[1])gallery(ctx,l,side)
  }
  terrace(ctx,l);room(ctx,l,shell);
  globalThis.Portico?.dress?.(ctx,l);
  roofDressing(R,top,tier.kind,shell.core?.opening);
  if(l.type==='lodge'||l.type==='radio'){
   // Metal sun terrace, slatted pergola and a vented rooftop stair house.
   const {matrix:M,width}=lotFace(R,front),a=frame(ctx.mass,M),d=frame(ctx.fine,M);
   const w=Math.min(7.67,width-.93),u=width*.34-w*.55;
   for(const edge of [-1,1]){
    for(const z of [-.588,-3.42])a.box(rail,u+edge*w*.5,top+1.436,z,.083,2.87,.083,'metal');
    a.box(rail,u,top+2.825,-2.012+1.419*edge,w+.299,.151,.105,'metal');
   }
   for(let i=0;i<=16;i++)d.box(walnut,u+(i/16-.5)*w,top+2.934,-2,.1,.136,3.58);
   margin(B,M,u,-2,w+.16,3.58,top+3.04,top+2.74);
   weatherCeilings.push({...lrect(M,u-w/2,u+w/2,.29,3.73),h:top+3})
  }
 }
 function block(B){
  const address=lots(B);
  if(!address.length)return false;
  const ctx=layer(B);
  plaza(ctx,B,address);
  for(const l of address)parcel(ctx,l);
  ctx.finish();return true;
 }
 function finish(){
  globalThis.VerveCommons?.build?.();
  globalThis.UrbanWorks?.build?.()
 }
 function tick(dt,p){
  if(!materials)return;
  const pos=p.car?.pos||p.pos;
  for(const d of draws){
   const dist=d.box.distanceToPoint(pos);
   d.root.visible=dist<151;
   d.fine.visible=dist<d.reach+(d.fine.visible?4:0);
  }
  materials.opal.emissiveIntensity=.24+weather.lamps*1.46;
  for(const item of updates)item();
  globalThis.VerveCommons?.tick?.(dt,p);
  globalThis.UrbanWorks?.tick?.(dt,p)
 }
 const places=()=>list.concat(globalThis.VerveCommons?.places?.()||[],globalThis.UrbanWorks?.places?.()||[]);
 const stock=(ctx,name)=>batch(ctx.fine.node,materials,name,3);
 return {block,lots,places,finish,tick,layer,frame,margin,plant,canopy,sign,plans,stock};
})();
