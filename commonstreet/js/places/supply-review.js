/* Market Flats and Tidewater. Local +Z faces the shopper. Dimensions in m.
 * Original project boards: market-counter, market-receiving and retail-counters.
 * Fitted displays illustrate the existing orders. None is a second inventory. */
globalThis.SupplyReview=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
    new URLSearchParams(url.search).get('supply')!=='review')return null;
 const T=THREE,white=0xffffff,cream=0xf4e9cc,green=0x537668,brass=0xc09a5d,
  iron=0x333731,sides=[-1,1],blank=[977,468,30,30],grain=[4,4,502,50],paper=[518,284,216,188];
 const {batch,plane,random}=ShopGeometry.create({width:1024,height:512,blank,stone:blank});
 // Nothing sees the back of the studs embedded in the edge strip. Use a
 // hexagonal head and spend the saved triangles on the circular scale rim.
 const stud=new T.CylinderGeometry(.82,1,1,6);
 stud.setIndex(Array.from(stud.index.array.slice(0,54)));
 let light,marketRoot;

 function materials(room,cost){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d'),rand=random(726);
  g.fillStyle='#fff';g.fillRect(0,0,1024,512);
  g.fillStyle='#e5c6a1';g.fillRect(0,0,512,254);
  for(let i=0;i<2400;i++){
   g.fillStyle=i%3?'#67453219':'#fff2ca2a';
   g.fillRect(rand()*508,rand()*253,rand()**3*90,.4+rand()*2);
  }
  // Peel has its own corner of the atlas. Leave white gutters around
  // the wrap and keep the flecks off the compressed polar rings.
  const fleck=random(627);
  for(let i=0;i<3400;i++){
   const citrus=i>=1650,x=8+fleck()*238,y=citrus?421+fleck()*82:276+fleck()*121;
   g.fillStyle=citrus?'#a5512136':i%23?'#a45e2b33':'#71332194';
   g.beginPath();g.arc(x,y,.3+fleck()*(citrus?.51:i%23?.64:1.42),0,Math.PI*2);g.fill();
  }
  // Short irregular streaks from the apple's stem hollow.
  for(let i=0;i<110;i++){
   const x=8+fleck()*238,n=3+fleck()**2*37;
   g.fillStyle=i%4?'#a54a2024':'#86462149';
   for(let j=0;j<n;j++)g.fillRect(x+Math.sin(j*.13+i)*1.4,265+j,.6+fleck()*3,1);
  }
  // Alternating over/under strands around the front shelf basket.
  g.fillStyle='#65432d';g.fillRect(256,260,256,252);
  for(let j=0;j<21;j++)for(let i=0;i<32;i++){
   g.fillStyle=(i+j)%2?'#ae7847':'#d39962';
   g.fillRect(256+i*8,260+j*12,8,10);
   g.fillStyle='#f1c79875';g.fillRect(256+i*8,260+j*12,7,3);
  }
  // Kraft fleck, rubbed edges, folding line.
  for(let i=0;i<2000;i++){
   g.fillStyle='#75432232';g.fillRect(518+rand()*213,285+rand()*184,rand()*3,.4+rand());
  }
  g.fillStyle='#80522e40';g.fillRect(540,282,2,194);g.fillRect(518,428,216,3);
  g.fillStyle='#fff2d2';g.fillRect(518,4,500,244);
  g.strokeStyle='#315144';g.lineWidth=5;g.strokeRect(528,15,480,222);
  g.textAlign='center';g.fillStyle='#305043';g.font='bold 48px Georgia, serif';
  g.fillText('FRESH FRUIT',768,76,452);
  // The lower 50 px are reserved for the clamp and the inset border.
  g.fillStyle='#8d3821';g.font='bold 113px Georgia, serif';g.fillText('$'+cost,768,175,413);
  // Dial shares the atlas but never a label with either payment point.
  g.save();g.translate(864,366);
  g.fillStyle='#fff2ce';g.fillRect(-107,-107,214,214);
  for(let i=0;i<80;i++){
   const angle=i*Math.PI/40;
   g.save();g.rotate(angle);
   g.fillStyle='#372f23';g.fillRect(-.73,-101,1.46,i%5===0?14:7);
   g.restore();
   if(i%10===0){
    g.fillStyle='#382d1c';g.font='bold 21px Georgia, serif';
    g.fillText(String(i/10),71*Math.sin(angle),7-71*Math.cos(angle));
   }
  }
  g.font='16px Georgia, serif';g.fillText('kg',0,45);
  g.restore();
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const make=(name,roughness,metalness)=>{
   const m=new T.MeshStandardMaterial({map,vertexColors:true,roughness,metalness});
   // ShopGeometry batches the fruit with the wood. Keep the waxy peel
   // and pitted citrus distinct without another draw or texture fetch.
   if(!metalness)m.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',
     '#include <roughnessmap_fragment>\nif(vUv.x<.25 && vUv.y<.5)roughnessFactor = vUv.y > .195 ? .39 : .53;');
   };
   m.name=name;return roomLightMaterial(m,room);
  };
  return {wood:make('Timber and paper',.74,0),metal:make('Enamel and hardware',.42,.32)};
 }

 // Timber frame on four stiles. Both faces are recessed, with a shorter
 // shelf behind for the folded bags. Keep the open bays out of the solids.
 function frame(a,w,h,d,field,solid,small){
  const end=w/2-.089,side=d/2-.086,span=w-.298;
  for(const s of sides){
   for(const t of sides){
    a.box(field,end*s,(h-.054)/2,side*t,.12,h-.054,.12,grain);
    solid(end*s,(h-.054)/2,side*t,.12,h-.054,.12);
    a.line(brass,[end*s,h-.14,t*(side+.058)],[end*s,h-.14,t*(side+.065)],.009);
   }
   a.box(field,end*s,(h-.054)/2,0,.067,h-.054,d-.292,grain);
   solid(end*s,(h-.054)/2,0,.067,h-.054,d-.292);
   a.box(field,0,h-.12,s*side,span,.132,.08,grain);
   a.metal(brass,0,h-.032,s*(d/2-.003),w-.008,.043,.009);
   for(let j=0;j<6;j++){
    const x=w*(j-2.5)*.184;
    a.add(stud,'metal',0xcdab6d,x,h-.033,s*(d/2+.0025),.006,.003,.006,blank,[s*Math.PI/2,0,0]);
   }
   if(!small)a.box(field,s*(end-.195),h-.213,-side,.065,.386,.065,grain,[0,0,s*.785]);
  }
  a.box(0xe1b786,0,h-.027,0,w,.054,d,grain);
  solid(0,h-.027,0,w,.054,d);
  const n=Math.round(span/.134);
  for(let i=0;i<n;i++)a.box(field,(i+.5-n/2)*span/n,(h-.054)/2,0,
   span/n-.002,h-.054,.068,[5,5+(i*23)%15,492,35]);
  solid(0,(h-.054)/2,0,span,h-.054,.068);
  for(const s of sides){
   const top=small?.501:s>0?.315:.49;
   const sz=d*.5-.105,v=s*(.034+sz/2);
   a.box(0xd9a67a,0,top-.021,v,span,.042,sz,grain);
   solid(0,top-.021,v,span,.042,sz);
   for(const t of sides)a.box(field,t*(span/2-.035),top-.063,v,.07,.042,sz,grain);
   if(small){
    a.box(field,0,.221,s*side,span,.442,.063,grain);
    solid(0,.221,s*side,span,.442,.063);
    a.line(iron,[-.201,.369,s*(side+.068)],[.201,.369,s*(side+.068)],.01);
    for(const u of [-.201,.201])a.line(iron,[u,.369,s*(side+.03)],[u,.369,s*(side+.069)],.014);
   }
   if(s<0||small){
    for(const t of sides){
     const x=small?t*.15:.504+t*.162;
     stack(a,solid,x,top,v,t<0?8:6);
    }
   }else{
    const basket=new T.LatheGeometry([[0,0],[.80,0],[.99,.158],[1,.17],[.933,.17],[.747,.013],[0,.013]]
     .map(([r,y])=>new T.Vector2(r,y)),20);
    a.add(basket,'wood',white,-.661,top,v,.235,1,.12,[260,264,248,236]);
    solid(-.661,top+.085,v,.47,.17,.24);
    // Slatted receiving box opposite the woven basket.
    const x=.661;
    a.box(0x906544,x,top+.012,v,.477,.024,.239,grain);
    for(const t of sides){
     a.box(0x946343,x+t*.228,top+.106,v,.021,.164,.239,grain);
     for(let i=0;i<3;i++)a.box(i===2?0xbd9467:0xac7954,x,top+.05+.055*i,v+t*.109,.434,.052,.021,grain);
    }
    solid(x,top+.094,v,.477,.188,.239);
   }
  }
 }
 function stack(a,solid,x,y,z,n){
  for(let i=0;i<n;i++){
   const u=x+.007*Math.cos(i*4);
   a.box(i%2?0xc79567:0xdfb789,u,y+.008+i*.016,z,.248,.016,.233,paper,[0,.032*Math.sin(i*7),0]);
  }
  solid(x,y+n*.008,z,.264,n*.016,.242);
 }
 function packet(a,solid,x){
  a.box(0xd3a26f,x,1.121,-.042,.192,.282,.124,paper);
  for(const s of sides)a.box(0xdeae7d,x,1.297,-.042+s*.03,.192,.097,.006,paper,[s*.666,0,0]);
  a.box(0xc69164,x,1.354,-.042,.196,.046,.025,paper);
  solid(x,1.179,-.042,.196,.398,.124);
 }

 // A bolted scale at rest. This is the flat-price sale, with no weighed
 // inventory. Keep the pan empty and the dial at its unloaded stop.
 function scale(a,solid){
  const x=-.864,steel=0xb1b1a1,red=0x9d3020;
  for(const s of sides)for(const t of sides)
   a.line(iron,[x+s*.119,.98,t*.105],[x+s*.119,1.007,t*.105],.019);
  a.metal(cream,x,1.022,0,.311,.036,.281);
  // Taper the pressed shell under the rolled rim. Each bit of the dial
  // is mounted in the same tilted plane, clear even at the four kg mark.
  const body=new T.BoxGeometry(),p=body.attributes.position;
  for(let i=0;i<p.count;i++){
   const top=p.getY(i)>0;
   p.setX(i,p.getX(i)*(top?.178:.28));
   p.setZ(i,p.getZ(i)*(top?.174:.27));
  }
  body.scale(1,.24,1);body.computeVertexNormals();
  a.add(body,'metal',cream,x,1.16,0);
  const tilt=.197,co=Math.cos(tilt),si=Math.sin(tilt);
  const mount=[Math.PI/2-tilt,0,0];
  a.turn('metal',brass,x,1.16,.141,[[0,-.04],[.104,-.04],[.112,-.031],
   [.112,.002],[.108,.005],[.104,.004],[.104,0]],32,mount);
  a.add(new T.CircleGeometry(.105,32),'wood',white,x,1.16,.141,1,1,1,[757,259,214,214],[-tilt,0,0]);
  // A short red hand ends just before the numeral ring at rest.
  a.metal(red,x,1.16+.016*co+.002*si,.141-.016*si+.002*co,.003,.074,.002,[-tilt,0,0]);
  a.add(new T.CylinderGeometry(.006,.008,.005,14),'metal',brass,x,1.16+.003*si,.141+.003*co,1,1,1,blank,mount);
  a.line(steel,[x,1.276,0],[x,1.312,0],.034);
  a.turn('metal',steel,x,1.309,0,[[.025,0],[.082,.012],[.168,.061],[.17,.067],[.161,.067],[.077,.02],[0,.02]],30);
  a.turn('metal',0xe3e1d4,x,1.309,0,[[.168,.061],[.171,.063],[.17,.067]],30);
  solid(x,1.178,0,.34,.396,.34);
 }

 // Fixed samples, grouped by variety. Offsets from the tray centre
 // and radii in mm. The slats carry the entire display in one layer.
 const harvest=[
  [-490,110,55],[-368,129,53],[-430,-2,59],[-302,22,56],[-490,-106,49],[-365,-107,56],
  [-229,-71,53],[-101,-105,60],[-174,55,60],[-55,106,57],[22,-67,53],[98,27,52],
  [216,115,60],[217,-14,49],[305,-118,55],[348,7,55],[465,-45,59],[425,98,48]
 ];
 const appleProfile=[[0,.73],[.142,.85],[.39,.965],[.69,.845],[.921,.549],
  [1,.14],[.934,-.308],[.739,-.696],[.418,-.936],[0,-1]];
 const citrusProfile=[[0,.945],[.381,.92],[.703,.71],[.924,.388],[1,0],
  [.924,-.388],[.708,-.706],[.38,-.923],[0,-1]];
 function orchardFruit(a,rand,i,x,z,r,grainContext){
  const apple=i<12,red=i>=6&&apple,n=apple?19:16,profile=apple?appleProfile:citrusProfile;
  const last=profile.length-1,g=new T.SphereGeometry(1,n,last),colors=[];
  const {position,normal,uv}=g.attributes;
  const phase=rand()*6.28,height=r*((apple?.86:.91)+rand()*.118);
  const tilt=new T.Quaternion().setFromEuler(new T.Euler(rand()*.94-.47,rand()*6.28,0,'YXZ'));
  const base=new T.Color(apple?(red?0xb63926:0xbac257):0xf38b19).convertSRGBToLinear();
  const blush=new T.Color(apple?(red?0xf8c470:0xeca05b):0xffbf41).convertSRGBToLinear();
  const c=new T.Color(),ripeness=rand()*.24;
  for(let k=0;k<position.count;k++){
   const row=Math.floor(k/(n+1)),angle=2*Math.PI*(k%(n+1))/n,dx=-Math.cos(angle),dz=Math.sin(angle);
   const [w,y]=profile[row],flute=(apple?.017:.006)*Math.cos(5*angle+phase);
   const radius=r*w*(1+flute+.023*dz*dx);
   position.setXYZ(k,dx*radius,r*(y+(row===2?flute:0)),dz*radius);
   // Perpendicular to the meridian, shared at the seam and poles.
   if(row===0||row===last)normal.setXYZ(k,0,row===0?1:-1,0);
   else{
    const radial=profile[row-1][1]-profile[row+1][1],up=profile[row+1][0]-profile[row-1][0];
    const inv=1/Math.hypot(radial,up);
    normal.setXYZ(k,dx*radial*inv,up*inv,dz*radial*inv);
   }
   uv.setXY(k,k%(n+1)/n,1-row/last);
   const patch=w*(.21*Math.cos(angle+phase)+.09*Math.sin(7*angle+y*4));
   const flush=(red?.43*Math.max(0,y)**4:apple?.08:.24)+ripeness+patch;
   c.copy(base).lerp(blush,Math.max(0,Math.min(.85,flush)));
   c.multiplyScalar(row===0?(apple?.16:.38):.78+.22*Math.min(1,1+y));
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  // Tilt first, then seat the actual lowest point on the boards.
  g.scale(1,height/r,1);
  g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(tilt));g.computeBoundingBox();
  const seat=1.018-g.boundingBox.min.y;
  a.add(g,'wood',white,x,seat,z,1,1,1,apple?[5,264,244,144]:[5,417,244,91]);
  // Fixed fruit shades the slats right where its tilted peel touches.
  // Paint the attenuation into only the slat part of the shared atlas.
  let low=0;
  for(let k=1;k<position.count;k++)if(position.getY(k)<position.getY(low))low=k;
  const cx=255+(x-.557+position.getX(low))*448,cy=156+(z+position.getZ(low))*448;
  const shadow=grainContext.createRadialGradient(cx,cy,0,cx,cy,r*620);
  shadow.addColorStop(0,'rgba(31,15,7,.85)');
  shadow.addColorStop(.48,'rgba(49,23,8,.53)');
  shadow.addColorStop(1,'rgba(52,20,8,0)');
  grainContext.fillStyle=shadow;
  grainContext.fillRect(1,59,509,194);
  if(!apple||i%4===1)return;
  // A broken tip just above the shoulders. Each cutting bends slightly
  // from its seat in the same local frame as the hollow.
  const length=.011+rand()*.011,stem=new T.CylinderGeometry(.0011,.0019,length,5,2);
  const p=stem.attributes.position;
  for(let k=0;k<p.count;k++){
   const t=.5+p.getY(k)/length;
   p.setX(k,p.getX(k)+t*t*.005);
  }
  stem.translate(0,height*profile[0][1]+length*.5-.001,0);stem.computeVertexNormals();
  a.add(stem,'wood',0x927141,x,seat,z,1,1,1,blank,tilt);
 }

 function samples(a,solid,grainContext){
  const x=.557,oak=0xb78855;
  // Two runners bear the slats. A single layer of fitted fruit rests on them.
  for(const s of sides){
   a.box(oak,x+s*.458,.99,0,.061,.02,.434,grain);
   a.box(oak,x+s*.569,1.036,0,.022,.102,.41,grain);
   a.box(oak,x,1.036,s*.216,1.16,.102,.022,grain);
   for(const dx of [-.566,.566])a.line(iron,[x+dx,1.057,s*.226],[x+dx,1.057,s*.23],.006);
  }
  for(let i=-3;i<=3;i++)a.box(i%3?oak:0xd19f6b,x,1.009,i*.059,1.116,.018,.055,
   [255-.558*448,156+(i*.059-.0275)*448,1.116*448,.055*448]);
  const rand=random(872);
  harvest.forEach(([dx,dz,r],i)=>orchardFruit(a,rand,i,x+dx/1000,dz/1000,r/1000,grainContext));
  // Clip springs over the front lip, with the card angled up at eye height.
  const u=x-.516;
  a.metal(brass,u,1.089,.217,.067,.017,.038);
  a.metal(brass,u,1.122,.223,.02,.056,.025);
  a.box(cream,u,1.200,.207,.263,.141,.006,blank,[-.265,0,0]);
  a.add(plane,'wood',white,u,1.201,.211,.260,.138,1,[519,5,498,242],[-.265,0,0]);
  a.line(iron,[u,1.14,.224],[u,1.14,.243],.010);
  solid(x,1.067,0,1.16,.174,.454);
  solid(u,1.20,.213,.263,.15,.06);
 }

 function market(block,y,room,cost){
  const root=marketRoot=new T.Group(),m=materials(room,cost);
  root.name='Market Flats packing stations';scene.add(root);
  globalThis.MarketFloor?.(root,block,y,room);
  for(const x of [342.8,369,347.2,357]){
   const small=x===347.2||x===357,fruit=x===342.8,z=small?364.77:361.25;
   const name=small?'Bag station':fruit?'Fruit counter':'Bakery packing counter';
   const a=batch(root,m,name,54);a.node.position.set(x,y,z);
   function solid(u,h,v,w,t,d){
    block.bld.push({x0:x+u-w/2,x1:x+u+w/2,z0:z+v-d/2,z1:z+v+d/2,y0:y+h-t/2,h:y+h+t/2});
   }
   frame(a,small?.98:2.55,small?.87:.98,small?.86:.78,x===369?0x985a47:green,solid,small);
   if(fruit){
    scale(a,solid);packet(a,solid,-.418);samples(a,solid,m.wood.map.image.getContext('2d'));
   }else if(!small){
    packet(a,solid,-.931);stack(a,solid,.837,.98,0,5);
   }
   a.finish();
  }
 }
 function pendant(x,z){
  if(z===366.4&&x===344)return [342.63,361.67];
  if(z===366.4&&x===367.5)return [364,361.69];
  return [x,z];
 }
 function diffuser(room){
  return light??=roomLightMaterial(CITY_WORKS.m.lamp,room);
 }
 function update(w,pos){
  if(!marketRoot)return;
  marketRoot.visible=(pos.x-355)**2+(pos.z-362)**2<65**2;
  if(light)light.emissiveIntensity=w.grid&&cityPowerAt(w.market.x0,w.market.z0)?1.1:0;
 }
 return {market,pendant,diffuser,update};
})();
