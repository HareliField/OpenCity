// Paired east-facing ridges. The old north/south rights of way at 896
// and 960 are reserved below the fill for the existing service graph.
globalThis.Bluffs=(()=>{
 if(!globalThis.Peninsula)return null;
 const PI=Math.PI,sides=[-1,1],rows=[160,224];
 const crossing=(axis,line,part)=>axis==='ns'&&(line===14||line===15)&&(part===2||part===3);
 const entrance=(x,z)=>rows.some(c=>Math.abs(c-z)<7&&Math.min(Math.abs(x-839),Math.abs(x-1017))<4);
 function reserve(b){
  if(!crossing('ns',14,b.j)||b.i<13||b.i>15)return false;
  b.bluff=true;return true;
 }
 // A long convex summit with eased grades at both curb cuts. Use the same
 // piecewise-linear samples for paving, lot cuts, planting and kerb parking.
 const samples=rows.map((z,k)=>Array.from({length:91},(_,i)=>{
  const x=838+i*2,u=(i-1)/88,t=PI*u;
  const h=i===0||i===90?.034:.178+(k?9.85:12.4)*Math.sin(t)**2*(1+.25*Math.cos(t));
  return [x,h,z+(k?6.4*Math.sin(2*t)*Math.sin(t)**2:0)];
 }));
 function point(k,x,d=0,r=0){
  const n=Math.max(0,Math.min(88,Math.floor((x-838)/2))),a=samples[k][n],b=samples[k][n+1],f=(x-a[0])/2;
  return [x,a[1]+(b[1]-a[1])*f+r,a[2]+(b[2]-a[2])*f+d];
 }
 function bearing(k,x){return Math.atan2(2,point(k,x+1)[2]-point(k,x-1)[2]);}
 const stops=[[0,936,'Pacific Steps'],[0,1002,'Vista Stairs'],[1,951,'Marisol Terrace'],[1,931,'Laurel Bend']].map(([k,x,name],i)=>({
  x,z:point(k,x)[2],name,yaw:bearing(k,x)-(i===1?PI:0)
 }));
 Peninsula.destinations.push(...stops);
 function draw(g){
  g.strokeStyle='#766f65';g.lineWidth=10;
  for(const line of samples){
   g.beginPath();for(const [x,,z] of line)g.lineTo(x,z);g.stroke();
  }
 }
 const box=(m,x,y,z,w,h,d)=>plainBox(m,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,{uvm:2.8});
 function obstacle(x,z,w,d,h,y0=0){STATIC.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,y0});}
 function rod(m,a,b,r,n=6){
  const v=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
  const geo=new THREE.CylinderGeometry(r,r,v.length(),n);
  geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize())));
  geo.translate(...a.map((q,i)=>(q+b[i])/2));addGeo(m,geo,true);
 }
 function lotFloor(tile,m,x0,x1,z0,z1,y){
  terrainFace(tile,m,[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]]);
 }
 let ochre,glass,ivory,rose,leaf,olive,flowers,light,mark;
 function street(k){
  for(let i=0;i<90;i+=10){
   const tile=newTerrain(false);
   for(let j=i;j<i+10;j++){
    const x=838+j*2;
    function band(m,d,e,y=0,h=y,solid=true){
     terrainFace(tile,m,[point(k,x,d,y),point(k,x+2,d,y),point(k,x+2,e,h),point(k,x,e,h)],solid);
    }
    band(MAT.asphalt,-5.22,5.22);
    if(!k&&[7,25,26,49,72,78].includes(j)){
     const d=j%3===0?-4.8:1.13;
     terrainFace(tile,PAVING.repair,[point(k,x,d,.007),point(k,x+1.96,d+.06,.007),
      point(k,x+1.96,d+2.32,.007),point(k,x+.1,d+2.17,.007)],false);
    }
    for(const s of sides){
     band(PAVING.gutter,s*5.22,s*5.55);
     band(!k&&(j<5||j>83)?PAVING.redCurb:MAT.curb,s*5.55,s*5.65,0,.144);
     band(MAT.curb,s*5.65,s*5.85,.144);
     band(PAVING.panel,s*5.85,s*7.85,.144);
     if(!k&&j>2&&j<87)band(mark,s*.073,s*(j%9===0?.155:.194),.009,.009,false);
     if(j>0&&j<89){
      const a=point(k,x,s*7.85,.144),b=point(k,x+2,s*7.85,.144);
      rod(MAT.column,point(k,x,s*5.85,.144),a,.011,4);
      // Retain the verges above the old flat lots. Tops are one plane
      // per station, even where the street turns across the survey grid.
      const edge=rows[k]+s*20;
      terrainFace(tile,MAT.grass,[a,b,[x+2,b[1],edge],[x,a[1],edge]]);
      const cap=Math.max(a[1],b[1])+.52;
      box(MAT.column,x+1,.1,edge,2,cap-.1,.42);
      box(MAT.trim,x+1,cap,edge,2,.11,.51);
      obstacle(x+1,edge,2,.42,cap+.11);
     }
    }
   }
   finishTerrain(tile);
  }
  for(const [x,s] of (k?[[874,1],[940,-1],[973,1],[998,-1]]:[[855,-1],[884,1],[906,-1],[924,1],[953,-1],[978,1],[993,-1]])){
   PARKED.push({x,z:point(k,x,s*4.29)[2],h:bearing(k,x)+(s<0?PI:0)});
  }
 }
 function poles(){
  let prior;
  for(let i=0;i<7;i++){
   const [x,y,z]=point(0,850+i*26,6.04,.144);
   cyl(MAT.wood,x,y,z,.115,.196,10.4,11);obstacle(x,z,.33,.33,y+10.4);
   box(MAT.planks,x,y+9.74,z,.16,.17,2.7);
   for(const s of sides)rod(MAT.metal,[x,y+8.95,z],[x,y+9.76,z+s*.9],.026);
   if(i%2){
    cyl(MAT.metal,x,y+7.57,z+.47,.318,.318,1.06,15);
    for(const r of [7.6,8.58])cyl(MAT.darkMetal,x,y+r,z+.47,.348,.348,.05,16);
    rod(MAT.darkMetal,[x,y+7.8,z],[x,y+8.35,z-1.9],.047);
    box(MAT.darkMetal,x,y+8.26,z-2,.46,.14,.71);
    box(light,x,y+8.225,z-2,.34,.041,.59);
   }
   for(const d of [-1.14,-.32,.38,1.14,0]){
    const H=d?10.13:7.22;
    if(d)for(let n=0;n<3;n++)cyl(MAT.whiteMetal,x,y+9.91+n*.08,z+d,.068,.086,.072,7);
    if(prior){
     let a=[prior[0],prior[1]+H,z+d];
     for(let j=1;j<=8;j++){
      const t=j/8,b=[x-26*(1-t),prior[1]+(y-prior[1])*t+H-(d?2.9:4.1)*t*(1-t),z+d];
      rod(MAT.darkMetal,a,b,d?.016:.034,4);a=b;
     }
    }
   }
   prior=[x,y];
  }
 }
 // Flowering bougainvillea and upright agaves. Fold each blade about
 // its midrib, curling the outside leaves back towards the soil.
 function planting(x,y,z,size,bloom){
  if(bloom){
   for(let j=0;j<11;j++){
    const g=new THREE.DodecahedronGeometry(size*(j<5?.51:.26));
    g.scale(.92,j<5?1.36:.78,.84);g.rotateZ(j*2);
    g.translate(x+Math.sin(j*2.4)*size*.52,y+(j<5?.49:.98)*size,z+Math.cos(j*2.4)*size*.52);
    addGeo(j<5?leaf:j%3?flowers:rose,g);
   }
   return;
  }
  const pos=[],uv=[],idx=[];
  for(let j=0;j<21;j++){
   const t=j/21,a=2.4*j,c=Math.cos(a),s=Math.sin(a),start=pos.length/3;
   for(let n=0;n<=4;n++){
    const f=n/4,r=f*(.16+.86*t)*size,h=f*(1.24-.29*t-.69*f*t)*size;
    for(const b of [-1,0,1]){
     const w=b*size*Math.sin((f*.87+.13)*PI)*.116;
     pos.push(x+c*r+w*s,y+h+Math.abs(w)*.48,z+s*r-w*c);uv.push(b*.5+.5,f);
    }
    if(n)for(let m=0;m<2;m++){
     const i=start+n*3+m;idx.push(i-3,i-2,i,i,i-2,i+1);
    }
   }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();addGeo(olive,g);
 }
 function place(kind,x,y,z,s,fixed=false){
  if(kind==='bin'){
   PROPSPOTS.push({type:'bin',x,y,z,ry:s>0?PI:0});return;
  }
  if(kind==='bluff-lantern'){
   box(MAT.darkMetal,x,y,z,.25,.05,.25);
   box(light,x,y+.05,z,.17,.24,.17);
   box(MAT.darkMetal,x,y+.29,z,.23,.04,.23);
  }else{
   box(MAT.wood,x,y,z,.092,1.12,.092);
   box(ochre,x,y+1.12,z,.31,.26,.445);
   box(MAT.darkMetal,x,y+1.22,z-s*.229,.245,.04,.023);
   obstacle(x,z,.3,.44,y+1.38,y);
  }
 }
 function roof(x,y,z,w,d,rise){
  const W=w/2+.48,D=d/2+.55,t=W-Math.min(W*.8,D*.88);
  const a=[x-W,y,z-D],b=[x+W,y,z-D],c=[x+W,y,z+D],e=[x-W,y,z+D],p=[x-t,y+rise,z],q=[x+t,y+rise,z];
  for(const pts of [[a,p,q,b],[b,q,c],[c,q,p,e],[e,p,a]]){
   const g=new THREE.BufferGeometry(),u=new THREE.Vector3().fromArray(pts[pts.length-1]).sub(new THREE.Vector3().fromArray(pts[0])).normalize();
   g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(pts.flatMap(v=>[(u.x*v[0]+u.z*v[2])/2.1,(v[1]-y)*1.48]),2));
   g.setIndex(pts.length===3?[0,1,2]:[0,1,2,0,2,3]);g.computeVertexNormals();addGeo(MAT.roofClay,g);
  }
  for(const [u,v] of [[a,p],[b,q],[c,q],[e,p],[p,q]])rod(ochre,u,v,.098,8);
  box(MAT.wood,x,y-.18,z,W*2,.18,D*2);
 }
 // A shaded arcade on the older stucco villas. Cut real openings
 // through the spandrel so the glazing can be seen from the sidewalk.
 function arcade(x,y,z,s,span,m){
  const r=(span-.42)/6,shape=new THREE.Shape();
  shape.moveTo(-r,0);shape.absarc(0,0,r,PI,0,true);
  shape.lineTo(r,r+.21);shape.lineTo(-r,r+.21);shape.closePath();
  for(const j of [-1,0,1]){
   const g=new THREE.ExtrudeGeometry(shape,{depth:.33,bevelEnabled:false,curveSegments:10});
   g.translate(x+j*(2*r+.21),y+2.81-r,z-.165);addGeo(m,g);
  }
  for(const j of [-1.5,-.5,.5,1.5]){
   const X=x+j*(2*r+.21);
   box(m,X,y,z,.21,3.02,.33);
   box(MAT.trim,X,y+2.74-r,z,.31,.11,.42);
   obstacle(X,z,.21,.33,y+3.02,y);
  }
 }
 // Reinforced lower storeys face the original street at grade.
 function foundation(x,y,z,s,w,n){
  if(y<2.97)return;
  const panel=n%2?MAT.wood:MAT.column;
  const south=(m,u,h,d,W,H,D)=>box(m,x+u,h,z+s*d,W,H,D);
  for(const a of sides){
   south(MAT.stone,a*4.78,.15,.12,.64,y-.15,.34);
   south(MAT.column,a*2.43,.15,.12,.32,2.56,.32);
  }
  south(MAT.darkMetal,0,.15,.04,4.64,2.48,.085);
  for(let j=0;j<9;j++)south(panel,0,.18+.27*j,.1,4.45,.244,.08);
  for(const a of [-1.57,-.525,.525,1.57])south(glass,a,2.095,.15,.91,.203,.047);
  south(MAT.trim,0,2.61,.26,w,.21,.61);
  for(let h=3.18;h+1.96<y;h+=2.88){
   for(const u of [-3.23,0,3.23]){
    south(MAT.wood,u,h,.052,2.28,1.73,.117);
    south(glass,u,h+.087,.131,2.09,1.55,.055);
    south(MAT.trim,u,h-.08,.128,2.49,.119,.36);
    south(MAT.wood,u,h,.17,.063,1.73,.068);
   }
   south(MAT.column,0,h+1.89,.196,w,.12,.4);
  }
 }
 function home(k,x,s,n){
  const variant=n+(s<0?3:0),modern=k&&variant%3!==1,wide=modern?12.65:10+variant%3;
  const [_,base,walk]=point(k,x,s*7.86,.144),steps=8+variant%4,rise=steps*.173;
  const y=base+rise,edge=rows[k]+s*20,landing=walk+s*steps*.306;
  const front=landing+s*(1.74+Math.min(.95*(variant%3),Math.max(0,Math.abs(landing-edge)-4.3))),rear=edge+s*1.8,depth=Math.abs(rear-front),mid=(front+rear)/2;
  const tile=newTerrain(true);
  const wall=modern?ivory:[MAT.trim,ochre,MAT.column,ivory][variant%4],frame=modern?MAT.darkMetal:variant%2?MAT.whiteMetal:MAT.wood;
  const levels=modern||variant%3?2:1,H=levels*3.22;
  // Support course, stone cheek walls and two individual handrails.
  const stepWidth=modern?2.56:1.79;
  for(let i=0;i<steps;i++){
   const h=base+.173*(i+1),z=walk+s*i*.306;
   lotFloor(tile,MAT.trim,x-stepWidth/2,x+stepWidth/2,z,z+s*.306,h);
   box(MAT.column,x,base-.24,z+s*.153,stepWidth,.23+(i+1)*.173,.306);
  }
  for(const side of sides){
   const X=x+side*(stepWidth*.5+.045);
   rod(frame,[X,base+.99,walk],[X,y+.99,landing],.038);
   for(let i=0;i<=steps;i+=2)rod(frame,[X,base+i*.173-.09,walk+s*i*.306],[X,base+i*.173+.99,walk+s*i*.306],.024);
   const A=x+side*stepWidth/2,B=x+side*7.48;
   const cut=Math.max(landing*s,point(k,B,7.92*s)[2]*s)*s;
   const Z=(cut+rear)/2,D=Math.abs(cut-rear),m=(A+B)/2,w=Math.abs(A-B);
   lotFloor(tile,MAT.grass,A,B,cut,rear,y);
   box(MAT.stone,m,0,Z,w,y-.018,D);
   box(MAT.trim,m,y-.19,cut,w,.21,.24);
   obstacle(m,Z,w,D,y);
   // A low garden wall with a cap and mixed shrubs.
   for(let j=0;j<3;j++){
    const u=A+(B-A)*(j+.5)/3;
    box(j%2?MAT.column:MAT.stone,u,y,cut,w/3-.018,.44,.36);
    box(MAT.trim,u,y+.44,cut,w/3-.009,.084,.42);
    if(!k&&j===2)planting(u,y+.46,cut,.55+.08*j,j===2||variant%3===1);
   }
   obstacle(m,cut,w,.36,y+.51);
   if(k){
    const gateX=m,gateZ=cut-s*.2;
    for(const j of sides){
     const px=gateX+j*(w*.5-.28);
     box(MAT.stone,px,y-.18,cut,.54,1.94,.58);
     box(MAT.trim,px,y+1.76,cut,.61,.114,.65);
     obstacle(px,cut,.54,.58,y+1.88);
     if(j===-side)place('bluff-lantern',px,y+1.874,cut,s,true);
    }
    for(let j=0;j<11;j++)box(modern?MAT.wood:MAT.darkMetal,gateX,y+.51+j*.093,gateZ,w-1,.069,.085);
    for(const u of [-.19,.19])box(MAT.darkMetal,gateX+w*u,y+.48,gateZ+s*.078,.073,1.04,.08);
    obstacle(gateX,gateZ,w-1,.085,y+1.52);
   }
   // The sheltered side of each stone wall carries a mixed hedge.
   // Staggered crowns avoid a straight clipped silhouette down the street.
   if(k||variant%2===0){
    for(let j=0;j<10;j++){
     const u=A+(B-A)*(.11+j*.087),size=.53+Math.cos(j*7+variant)*.108;
     const g=new THREE.IcosahedronGeometry(1,0);
     g.rotateX(j*3.18);g.rotateY(u);
     g.scale(size,.73+.14*Math.sin(j*2+variant),.51);
     g.translate(u,y+(k?1.54:.64)+.12*Math.sin(j*.79),cut+.48*s);
     addGeo(j%4?leaf:olive,g);
    }
   }
   if(k){
    for(let j=0;j<3;j++){
     const u=A+(B-A)*(.38+.19*j),[,ground,roadEdge]=point(k,u,s*8.38,.144);
     if(s*(cut-roadEdge)>.76)planting(u,ground,roadEdge,.47+.08*j,(j+variant)%3===0);
    }
   }
   const tx=x+side*6.72,[,ty,tz]=point(k,tx,s*8.38,.144);
   if(side===1||k){
    (k&&variant%3===2&&side===1?TREES:PALMS).push([tx,tz,.74+.12*(variant%4),null,ty]);
    obstacle(tx,tz,.34,.34,ty+4,ty);
   }else if(variant%2===1)place('bin',tx,ty,tz,s);
   const fx=x+side*2.03,[,fy,fz]=point(k,fx,s*8.33,.144);
   if(side===-1&&k)place('bluff-post',fx,fy,fz,s,true);
   else planting(fx,fy,fz,.73,(variant+side)%3===0);
  }
  lotFloor(tile,MAT.trim,x-stepWidth/2,x+stepWidth/2,landing,rear,y);
  box(MAT.column,x,0,(landing+rear)/2,stepWidth,y-.015,Math.abs(rear-landing));
  finishTerrain(tile);
  box(wall,x,y,mid,wide,H,depth);
  obstacle(x,mid,wide,depth,y+H);
  foundation(x,y,rear,s,wide,variant);
  if(!modern&&variant%3===1)arcade(x,y,front-s*1.37,s,wide*.64,wall);
  // Recessed joinery, projecting sills, porch posts, French balconies.
  for(let floor=0;floor<levels;floor++){
   const Y=y+floor*3.22;
   for(const side of sides){
    const Z=side===s?front:rear;
    for(let j=-1;j<=1;j++){
     const door=j===0&&!floor&&side===s,U=x+j*wide*.318;
     const width=door?1.32:wide*(modern?.303:variant%2?.188:.214),h=door?2.42:modern?2.59:1.79;
     const top=Y+2.69,bottom=door?Y:top-h;
     box(frame,U,bottom,Z-side*.055,width+.16,h+.104,.16);
     box(door?MAT.planks:glass,U,bottom+.05,Z-side*.146,width,h-.08,.052);
     if(door){
      for(const v of [.26,1.19])box(MAT.wood,U,Y+v,Z-side*.19,.98,.8,.06);
      rod(MAT.metal,[U+.49,Y+.9,Z-side*.24],[U+.49,Y+1.28,Z-side*.24],.044);
     }else{
      box(frame,U,bottom,Z-side*.191,.056,h,.047);
      if(!modern)box(frame,U,top-.51,Z-side*.191,width,.048,.048);
      box(MAT.trim,U,bottom-.084,Z-side*.165,width+.25,.097,.32);
     }
    }
   }
   for(const a of sides){
    const sideX=x+a*wide*.5;
    for(const f of [.25,.73]){
     box(frame,sideX,Y+.78,front+s*depth*f,.18,1.85,depth*.28);
     box(glass,sideX+a*.1,Y+.86,front+s*depth*f,.056,1.7,depth*.25);
    }
   }
   if(floor||!k){
    const width=modern?wide:wide*.64,pz=front-s*1.38;
    box(MAT.trim,x,Y-.12,front-s*.76,width,.174,1.52);
    for(const j of sides){
     const X=x+j*(width*.5-.16);
     if(!floor&&variant%3!==1){
      box(frame,X,Y,pz,.154,3.2,.154);box(MAT.column,X,Y,pz,.37,.78,.37);
      obstacle(X,pz,.37,.37,Y+3.2,Y);
     }
    }
    if(floor){
     rod(frame,[x-width/2,Y+1,pz],[x+width/2,Y+1,pz],.041);
     for(let j=0;j<=20;j++)box(frame,x+width*(j/20-.5),Y,pz,.032,1,.032);
     if(!modern)planting(x-1.8,Y+.44,pz,.69,true);
    }
   }
  }
  // Rainwater leader with two offsets below the eave and a shoe
  // discharging into the planted margin.
  const drainX=x+wide*.5-.22,runZ=front-s*.17;
  rod(frame,[drainX,y+.16,runZ],[drainX,y+H-.47,runZ],.049);
  rod(frame,[drainX,y+H-.47,runZ],[drainX,y+H-.1,runZ-s*.31],.049);
  rod(frame,[drainX,y+.16,runZ],[drainX,y+.08,runZ-s*.23],.049);
  for(let h=.6;h<H;h+=2.53)box(MAT.darkMetal,drainX,y+h,runZ,.12,.052,.134);
  if(modern){
   box(MAT.trim,x,y+H,mid,wide+.96,.32,depth+.95);
   box(MAT.roof,x,y+H+.32,mid,wide+.56,.08,depth+.58);
   box(MAT.stone,x+3.8,y,front-s*.4,1.25,H+.75,1.2);
   for(let j=0;j<9;j++)box(MAT.planks,x-4.96+j*.173,y,front-s*.35,.09,H,.46);
  }else{
   roof(x,y+H,mid,wide,depth,1.44);
   box(wall,x+wide*.28,y+H-.2,mid,.71,2.05,.79);
   box(MAT.column,x+wide*.28,y+H+1.85,mid,.92,.23,.98);
   box(MAT.wood,x,y+3.04,front-s*.84,wide*.68,.155,1.9);
   for(let j=-6;j<=6;j++)box(frame,x+j*.49,y+2.94,front-s*.97,.078,.13,2.03);
  }
 }
 function ironwork(k){
  for(const x of [863,917,981]){
   const [u,y,z]=point(k,x,-1.23,.016);
   const angle=Math.atan2(point(k,x+1)[1]-point(k,x-1)[1],2);
   const cover=new THREE.CircleGeometry(.39,32);
   cover.rotateX(-PI/2);cover.rotateZ(angle);cover.translate(u,y,z);addGeo(PAVING.cover,cover,false);

   for(let j=-4;j<=4;j++){
    const [a,b,c]=point(k,x+j*.073,5.38,.015);
    box(MAT.darkMetal,a,b,c,.045,.01,.28);
   }
   for(const side of sides)rod(MAT.darkMetal,point(k,x-.36,5.38+side*.14,.016),point(k,x+.36,5.38+side*.14,.016),.022);
  }
 }
 function build(){
  const mat=(color,roughness=.72,extra={})=>new THREE.MeshStandardMaterial({color:lin(color),roughness,...extra});
  ochre=pbr('stucco',1.35,{color:0xe6b78e,ns:.48});
  ivory=pbr('plaster',1.5,{color:0xfff1db,ns:.34});
  glass=mat(0x45606a,.117,{metalness:.52,envMapIntensity:1.54});
  rose=mat(0xffd7ce);leaf=mat(0x42632c);olive=mat(0x6c8e5a,.8,{side:THREE.DoubleSide});
  flowers=mat(0xce2961);light=mat(0xffebc8);mark=mat(0xe5ae48);
  for(const k of [0,1]){
   street(k);ironwork(k);
   for(const s of sides)for(let n=0;n<10;n++)home(k,857+n*15.6+s*.55,s,n);
  }
  poles();
  for(const x of [845,1009])PROPSPOTS.push({type:'hydrant',x,z:153.75,ry:0});
 }
 return {build,reserve,crossing,entrance,draw,point,stops};
})();
