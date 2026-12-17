/* Studio and Juniper corner apartments. Local +Z points out to the street.
 * Threshold studies, with the existing step-free approaches retained:
 * https://streeteasy.com/building/207-west-98th-street-new_york/3aa
 * https://www.apartments.com/1962-mcallister-st-san-francisco-ca/dhfer4h/
 * All profiles, cloth and hardware are built here in the block's two batches. */
globalThis.HomeEntrances=(()=>{
 if(!globalThis.CompactCity)return null;
 const pi=Math.PI,iron=0x293437,bronze=0xa67542,brass=0xd5ad6e,ivory=0xf1e5cd;
 const {grid,rod}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1]});
 const both=[-1,1];
 // Shallow hems and four gathered folds. Sharing this panel across all bays
 // keeps the privacy screens visible even when the fine ironwork streams out.
 const linen=grid(16,2,(u,v)=>[.5+(u-.5)*(1-.066*v),
  v+.006*(1-v)*Math.cos(8*pi*u),.026*Math.sin(8*pi*u+.55*v)]);
 const fan=new THREE.CircleGeometry(1,18,0,pi);
 const vault=grid(18,1,(u,v)=>[Math.cos(pi*u),Math.sin(pi*u),v]);
 const arch=grid(18,1,(u,v)=>[(1-.3*v)*Math.cos(pi*u),(1-.3*v)*Math.sin(pi*u),0]);

 // A narrow recess, enamel name plate, rotary call panel and a bank of
 // mail slots at hand height. Nothing is attached to the moving door leaf.
 function hardware(a,d,l,hero){
  const [paint]=l.swatch;
  a.box(paint,0,2.514,.104,1.34,.35,.151);
  if(hero){
   const plate=CompactFronts.sign(l.name,'',[0x343631,0xffe4ab,bronze]);
   a.box(bronze,0,2.514,.197,1.115,.265,.045,'metal');
   a.signboard(plate,0,2.514,.222,1.09,.242);
  }else{
   for(let k=-3;k<=3;k++)d.box(brass,k*.16,2.51,.192,.021,.252,.027,'metal');
  }
  const x=.935;
  a.box(iron,x,1.464,.288,.258,.451,.084,'metal');
  d.box(bronze,x,1.464,.334,.236,.426,.025,'metal');
  for(let k=0;k<5;k++)d.box(iron,x,1.618-.016*k,.347,.143,.007,.006,'metal');
  const disc=(c,u,y,z,r)=>d.add(rod,'metal',c,u,y,z,r,.009,r,undefined,[pi/2,0,0]);
  disc(iron,x,1.423,.354,.089);
  disc(brass,x,1.423,.36,.077);
  disc(0xf6cc85,x,1.423,.367,.032);
  for(let k=0;k<10;k++){
   const t=.43+k*.537;
   disc(iron,x+.054*Math.cos(t),1.423+.054*Math.sin(t),.367,.011)
  }
  d.box(ivory,x,1.292,.349,.125,.029,.01);
  if(!hero)return;
  a.box(iron,-1,1.365,.281,.584,.232*l.levels+.03,.082,'metal');
  for(const sign of both)for(let k=0;k<l.levels;k++){
   const u=-1+sign*.142,y=1.365+.232*(k-(l.levels-1)/2);
   d.box(k%2?0x956e49:bronze,u,y,.332,.276,.224,.023,'metal');
   d.box(iron,u,y+.057,.345,.224,.023,.009,'metal');
   d.box(brass,u,y+.074,.354,.233,.013,.026,'metal',[-.26,0,0]);
   d.box(ivory,u-.029,y-.041,.346,.115,.036,.009);
   disc(iron,u+.088,y-.041,.349,.018);
  }
 }

 function windows(a,d,l,side,s,limestone,brick,villa){
  // Match each operable pair in groundGlazing. The moving leaf and pull
  // travel between -.15 and -.012. Drapery hangs behind both tracks and
  // draws away from the pull. Trim and stone are entirely street-side.
  const jamb=1.035,span=s-.42-jamb,n=Math.max(1,Math.round(span/3.1));
  const pitch=span/n,[paint,,accent]=l.swatch;
  const hand=side==='S'||side==='W'?-1:1;
  const sill=villa?1.145:brick?1.021:.96;
  for(const dir of both){
   const centre=(s+1.422)*.5*dir;
   a.box(limestone,centre,(sill+.15)/2,.078,s-1.422,sill-.15,.143,'ceramic');
   a.box(brick?0x86715c:0xbeb3a1,centre,.245,.106,s-1.422,.19,.161,'ceramic');
   a.box(limestone,centre,3.89,.074,s-1.422,1.006,.132,'ceramic');
   a.box(limestone,dir*(s-.414),2.204,.099,.828,2.52,.185,'ceramic');
   for(let j=0;j<n;j++){
    const x=dir*(jamb+(j+.5)*pitch),w=pitch-.81;
    const seed=l.seed+j*17+dir+side.charCodeAt(0);
    if(j){
     const u=dir*(jamb+j*pitch);
     a.box(limestone,u,2.185,.084,.802,2.496,.158,'ceramic');
     if(brick)for(let k=0;k<5;k++)d.box(k%2?0xc0a789:0xcdb498,u,1.266+.467*k,.177,.8,.451,.045,'ceramic');
     else if(villa){
      for(const e of both){
       const p=u+.183*e;
       a.box(paint,p,2.237,.164,.322,2.131,.079);
       for(let k=0;k<12;k++)d.box(accent,p,1.298+.169*k,.207,.251,.113,.024,'wood',[-.28,0,0]);
      }
     }else{
      a.box(accent,u,2.183,.167,.218,2.462,.121);
      d.box(paint,u,2.183,.231,.09,2.303,.02)
     }
    }
    a.box(limestone,x,sill,.165,w+.312,.139,.285,'ceramic');
    a.box(limestone,x,3.472,.169,w+.27,.178,.277,'ceramic');
    const mid=(sill+3.39)*.5;
    for(const e of both)a.box(paint,x+e*w/2,mid,.092,.1,3.39-sill,.176);
    a.box(paint,x,2.826,.064,w,.088,.107);
    a.box(paint,x,3.34,.063,w,.099,.121);
    for(let k=-1;k<=1;k++)d.box(paint,x+k*w*.252,3.084,.06,.04,.444,.068);
    if(brick||villa){
     // Short iron guards anchored to the side casings at both ends.
     for(const y of [sill+.149,sill+.489])a.box(iron,x,y,.184,w,.04,.064,'metal');
     const bars=Math.ceil(w/.165);
     for(let k=1;k<bars;k++){
      const u=x+(k/bars-.5)*w;
      d.box(iron,u,sill+.319,.184,.019,.316,.023,'metal');
      if(k%2)d.box(brick?brass:iron,u,sill+.321,.186,.063,.063,.028,'metal',[0,0,pi/4])
     }
    }else{
     // Juniper's lowered Roman shades are set individually.
     const low=2.01+(seed%4)*.196;
     a.box(seed%3?0xc6b39b:0x997f75,x,(low+3.86)/2,-.186,w,3.86-low,.032,'fabric');
     for(let k=0;k<4;k++)d.box(0xe4d4bc,x,low+.05+k*.086,-.171,w,.051,.024,'fabric',[.27,0,0])
    }
    a.box(iron,x,3.864,-.217,w+.079,.064,.127,'metal');
    for(const e of both){
     const drop=e===hand?.16:brick||villa?.39+(seed%3)*.085:.25;
     const wide=w*drop;
     const tint=seed%3===1?0xc7b6a6:seed%3===2?0xded9c8:0xebe0cc;
     a.add(linen,'fabric',tint,x+(e<0?-w/2:w/2-wide),sill-.064,-.253,wide,3.921-sill,1)
    }
   }
  }
 }

 // A shallow vault under the plaster arch, with a fixed iron sunburst.
 function figTree(a,d,depth,stone){
  const y=2.691;
  a.add(fan,'ceramic',0x526566,0,y,.254,.808,.659,1);
  a.add(vault,'ceramic',stone,0,y,.25,.805,.658,depth-.25);
  a.add(vault,'ceramic',0xad6746,0,y,.125,1.15,.94,depth-.125);
  a.add(arch,'ceramic',0xad6746,0,y,depth,1.15,.94,1);
  for(let k=1;k<10;k++){
   const t=k*pi/10;
   d.bar(iron,[0,y,.27],[.806*Math.cos(t),y+.658*Math.sin(t),.27],.015);
   d.bar(stone,[.807*Math.cos(t),y+.658*Math.sin(t),depth+.01],[1.15*Math.cos(t),y+.94*Math.sin(t),depth+.01],.01,'ceramic')
  }
  a.box(stone,0,3.556,depth+.012,.187,.31,.122,'ceramic');
  for(const e of both){
   a.box(stone,e*.977,y-.092,depth/2,.433,.185,depth,'ceramic');
   a.box(stone,e*.977,2.355,depth/2,.242,.316,depth-.028,'ceramic',[-.31,0,0])
  }
 }

 // The Studio Boulevard canopy is suspended above the approach. No poles
 // interrupt the pavement or the walking route to the adjacent entrance.
 function court(a,d,paint,depth){
  const w=1.318,y=3.056;
  a.add(vault,'fabric',paint,0,y,.075,w,.373,depth-.075);
  a.add(fan,'fabric',paint,0,y,depth,w,.373,1);
  a.box(paint,0,y-.109,depth,2*w,.224,.057,'fabric');
  a.box(brass,0,y-.181,depth+.033,2*w,.024,.018,'metal');
  for(const e of both){
   const x=e*(w-.026);
   a.box(paint,x,y-.109,depth/2,.052,.224,depth,'fabric');
   a.box(brass,x+e*.03,y-.181,depth/2,.017,.024,depth,'metal');
   a.bar(iron,[x,4.036,.173],[x,y+.06,depth-.099],.026);
   a.box(iron,x,4.036,.195,.151,.253,.123,'metal');
   d.box(brass,x,y-.233,depth-.056,.078,.06,.078,'metal');
   d.bar(iron,[x,y-.204,.145],[x,y-.204,depth-.051],.025)
  }
 }

 function build(ctx,l,side,hero){
  const F=CompactFronts,{matrix:M,width}=lotFace(l.rect,side);
  const a=F.frame(ctx.mass,M),d=F.frame(ctx.fine,M),s=width/2;
  const brick=l.material==='brick_red',villa=l.material==='stucco';
  const stone=brick?0xcab194:villa?0xe3cda9:0xd6e2d8,[paint,,accent]=l.swatch;
  windows(a,d,l,side,s,stone,brick,villa);
  a.box(stone,0,3.53,.086,2.847,1.72,.158,'ceramic');
  a.box(brick?0x937457:accent,0,4.128,.149,width,.089,.274,'ceramic');
  a.box(stone,0,4.289,.143,width,.176,.315,'ceramic');
  for(const e of both){
   const x=e*1.043;
   a.box(stone,x,1.598,.131,.766,2.897,.24,'ceramic');
   a.box(paint,e*.658,1.245,.117,.076,2.19,.192);
   a.box(stone,x,.311,.162,.793,.318,.317,'ceramic');
   a.box(stone,x,2.99,.102,.779,.669,.192,'ceramic');
   for(const y of [.478,2.211])a.box(brick?0xb19879:accent,x,y,.231,.776,.061,.143,'ceramic');
   F.margin(ctx.B,M,e*(s+1.43)*.5,.094,s-1.43,.188,1.18);
   F.margin(ctx.B,M,x,.174,.764,.348,2.552);
  }
  hardware(a,d,l,hero);
  // Flush mosaic and recessed mat at the existing floor level.
  a.box(paint,0,.158,.485,1.263,.01,.956,'ceramic');
  d.box(ivory,0,.164,.484,1.187,.006,.88,'ceramic');
  d.box(0x82644a,0,.169,.485,1.078,.009,.749,'fabric');
  const cover=hero&&brick,depth=cover?1.887:hero?.803:.516;
  if(cover)court(a,d,paint,depth);
  else if(villa)figTree(a,d,depth,stone);
  else{
   // Juniper has a painted timber pediment and two fluted pilasters.
   // The brick building's side entrance has only a stone drip moulding.
   a.box(stone,0,2.774,depth/2,2.854,.189,depth,'ceramic');
   a.box(paint,0,2.887,depth/2,2.934,.068,depth+.095);
   for(const e of both){
    const x=e*1.343;
    a.box(brick?stone:ivory,x,1.615,.267,.155,2.301,.172,'ceramic');
    a.box(brick?stone:accent,x,2.588,depth/2,.24,.208,depth-.017,'ceramic');
    if(brick)continue;
    for(let k=-1;k<=1;k++)d.box(0xb0a794,x+.046*k,1.475,.353,.016,1.928,.019,'ceramic');
    a.box(ivory,e*.731,3.16,depth/2,1.598,.119,depth+.145,'ceramic',[0,0,-e*.318]);
    for(let k=0;k<6;k++)d.box(accent,e*(.105+k*.199),3.253-k*.066,depth-.031,.086,.102,.132)
   }
   if(!brick){
    a.add(grid(2,1,(u,v)=>[2.924*(u-.5),v*(.494-Math.abs(u-.5)*.978),0]),'wood',paint,0,2.912,depth-.099)
   }
  }
  const full=cover?2.636:villa?2.3:2.854;
  const y=cover?2.835:villa?2.69:2.681;
  F.margin(ctx.B,M,0,depth/2,full,depth,y+.22,y);
  weatherCeilings.push({...lrect(M,-full/2,full/2,-depth,0),h:y+.218});
 }
 return {build};
})();
