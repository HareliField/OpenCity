/* Verve Wash House only. The same fixture owns water, power and cycle
 * progress when its high-detail artwork leaves the streaming radius. */
globalThis.WashTrial=(()=>{
 // This script loads before core.js creates qp.
 const query=typeof location!=='undefined'&&new URLSearchParams(location.search);
 if(!query||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||
    query.get('district')!=='verve'||query.get('laundry')!=='trial')return null;
 const T=THREE,pi=Math.PI,{smoothstep,clamp}=T.MathUtils;
 // The pickup and set-down clips each cover nearly a metre in under
 // half a second. Give the entire body time to accept and lower the load.
 function transfer(action,name){
  const rate=name==='PickUp'?.52:name==='SetDown'?.42:1;
  if(rate!==1)action.setEffectiveTimeScale(rate);
  return rate;
 }
 // Washer dimensions before modelInstance scales the cabinet. The solid
 // door recess ends at .410, the inside of the port starts at .447.
 // Keep the stamped face in front of the recess. Compress its relief in
 // depth only, leaving three separate folds in the 24 mm behind the glass.
 const {sqrt,min,max}=Math;
 const radius=.223,spacing=.041,h=1/120,halfWidths=[.065,.058,.052];
 function laundry(index){
  // Each piece is a folded strip. Five welded sections in the drum plane
  // carry the denser visible pleats. Separate depth bands avoid crossings
  // between pieces. This is a reduced model, not a full garment solve.
  const strips=[];
  for(let i=0;i<3;i++){
   const nodes=[];
   for(let j=0;j<5;j++){
    const angle=(i-1)*.82+(j-2)*.25+.12*Math.sin(index*5+i);
    nodes.push({x:.158*Math.sin(angle),y:-.158*Math.cos(angle),vx:0,vy:0});
   }
   strips.push(nodes);
  }
  return strips;
 }
 function constrain(a,b,length,weight){
  const x=b.x-a.x,y=b.y-a.y,d=sqrt(x*x+y*y);
  if(d<1e-7)return;
  const k=.5*weight*(1-length/d);
  a.x+=x*k;a.y+=y*k;b.x-=x*k;b.y-=y*k;
 }
 function tumble(s,phase,omega){
  // Lifter ends in blender-city-assets.py are at r=.204, offset .12 rad.
  // Use their rounded ends for contact, letting the folds slip off at
  // low speed. At spin speed wall friction carries the load around.
  const paddles=s.paddles;
  for(let i=0;i<3;i++){
   const angle=phase+.12+i*2*pi/3;
   paddles[2*i]=.204*Math.cos(angle);paddles[2*i+1]=.204*Math.sin(angle);
  }
  for(let i=0;i<3;i++){
   const strip=s.strips[i],r=width(s,i);
   for(const p of strip){
    p.x0=p.x;p.y0=p.y;
    const water=clamp((s.level-p.y+r)/(2*r),0,1)*s.fill;
    const drag=1-h*(.65+water*3);
    p.x+=h*p.vx*drag;p.y+=h*(p.vy*drag-h*9.81*(1-.46*water));
   }
  }
  // Soft volume between pieces keeps three damp towels from collapsing
  // onto one point as water leaves them. They can still slide past.
  for(let i=0;i<2;i++)for(let j=i+1;j<3;j++){
   const gap=.62*(width(s,i)+width(s,j));
   for(const a of s.strips[i])for(const b of s.strips[j]){
    const x=a.x-b.x,y=a.y-b.y;
    if(x*x+y*y<gap*gap)constrain(a,b,gap,.14);
   }
  }
  for(let i=0;i<3;i++){
   const strip=s.strips[i],r=width(s,i),wall=radius-r;
   for(let pass=0;pass<5;pass++){
    // A soft bending constraint between alternate sections resists
    // doubling back. Nearest neighbours transmit tension.
    constrain(strip[0],strip[4],spacing*3.74,.24);
    for(let j=0;j<3;j++)constrain(strip[j],strip[j+2],spacing*1.94,.4);
    for(let j=0;j<4;j++)constrain(strip[j],strip[j+1],spacing,1);
    for(const p of strip){
     for(let k=0;k<6;k+=2){
      const x=p.x-paddles[k],y=p.y-paddles[k+1],d2=x*x+y*y;
      const contact=.014+r*(.82-i*.09);
      if(d2<contact*contact){
       const shift=contact/sqrt(max(1e-12,d2))-1;
       p.x+=x*shift;p.y+=y*shift;
      }
     }
     const d2=p.x*p.x+p.y*p.y;
     if(d2>wall*wall){
      const scale=wall/sqrt(d2);
      p.x*=scale;p.y*=scale;
     }
    }
   }
   for(const p of strip){
    p.vx=(p.x-p.x0)/h;p.vy=(p.y-p.y0)/h;
    if(p.x*p.x+p.y*p.y>=(wall-.001)**2){
     const slip=(p.x*p.vy-p.y*p.vx)/(wall*wall)-omega;
     p.vx+=.18*slip*p.y;p.vy-=.18*slip*p.x;
    }
   }
  }
 }
 function width(s,i){
  return halfWidths[i]*(1-s.compression);
 }
 // One shared terry weave. Bind two narrow bands into the short ends
 // and give the loops finer relief than the rolled cotton underneath.
 let weave,users=0;
 function terry(){
  if(++users>1)return weave;
  const pixels=new Uint8Array(128*64*4);
  let seed=17;
  for(let y=0;y<64;y++)for(let x=0;x<128;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const end=min(x,127-x),k=(y*128+x)*4;
   const bound=end===20||end===25||end===30;
   const hem=end===21||end===22||end===26||end===27||end===31;
   const pile=seed/4294967296-.5,thread=(x+y%2)%2;
   const tone=bound?56+24*thread:hem?251:173+132*pile+28*thread;
   pixels[k]=pixels[k+1]=pixels[k+2]=tone;pixels[k+3]=255;
  }
  weave=new T.DataTexture(pixels,128,64,T.RGBAFormat);
  weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true;
  weave.minFilter=T.LinearMipmapLinearFilter;weave.magFilter=T.LinearFilter;
  weave.needsUpdate=true;return weave;
 }
 function cotton(state){
  const dyes=[[0x35738b,0xf4edda,0xd8934e],[0x88402c,0xc4ac81,0x223458],
              [0x729892,0x9d8047,0xe1d3b9]][state.index%3];
  // Loft closed rolls over the solver nodes. Spend sixteen segments
  // on the visible side, four on the shadowed return. Round each end
  // inside its contact sphere, including the pole that closes the hem.
  const cloth=new T.BufferGeometry(),indices=[],colours=[],uv=[],folds=[];
  const rings=17,sides=20,per=rings*sides+2;
  for(let i=0;i<3;i++){
   const dye=new T.Color(dyes[i]).convertSRGBToLinear();
   const base=i*per;
   for(let a=-1;a<=rings;a++){
    const u=(a+1)/(rings+1),pole=a<0||a===rings;
    const end=clamp(a-2,0,12),phi=(a-2-end)*pi/6;
    const dir=Math.sin(phi),span=Math.cos(phi);
    for(let b=0;b<(pole?1:sides);b++){
     const theta=pi*(b<=16?b/16:b/4-3),v=-Math.cos(theta);
     // Each towel has a different fold pattern fixed to its material
     // coordinates. Depth and occlusion turn together over the lip.
     const face=Math.sin(theta),pleat=.5+.5*Math.sin(14*u+5*v+i*3);
     let seam,relief,shade,tuck;
     if(i===0){
      // Brick. A short folded-back corner with two unequal hems.
      seam=u+.052*v+.024*Math.cos(5*v+u*4);
      const hem=Math.exp(-620*(seam-.245)**2);
      const under=Math.exp(-490*(seam-.306)**2);
      const fold=Math.exp(-22*(v-.23-.37*Math.sin(9*u))**2);
      const lap=Math.exp(-34*(v+.49+.19*Math.cos(12*u))**2);
      relief=.74+.19*hem-.79*under-.58*fold-.39*lap;
      shade=(1+.23*hem-.82*under)*(1-.73*fold)*(1-.53*lap);
      tuck=.11+.32*(.5+.5*Math.sin(10*u+2*Math.sign(v)))*smoothstep(u,.1,.34);
     }else if(i===1){
      // Sand. A hollow oval just inside the curled opening. The lower
      // edge folds under the opening, leaving the upper lip proud.
      seam=u+.051*v;
      const throat=sqrt(((u-.211+.036*v)/.141)**2+((v+.12)/.63)**2);
      const opening=1-smoothstep(throat,.45,1);
      const roll=Math.exp(-9*(throat-1.1)**2);
      const crease=Math.exp(-18*(v+.31*Math.sin(11*u+1))**2)*smoothstep(u,.31,.58);
      relief=.65+.3*roll-.97*opening-.76*crease;
      shade=(1-.95*opening+.15*roll)*(1-.74*crease);
      tuck=.045+.41*Math.exp(-55*(u-.52-.12*Math.sign(v))**2);
     }else{
      // Indigo. A broad diagonal flap with a turned selvage, riding
      // above the doubled material on its lower side.
      seam=u-.084*v+.026*Math.sin(5*v+u*4);
      const line=v-.43+.98*u+.13*Math.sin(8*u);
      const fold=Math.exp(-38*(line+.12)**2);
      const lip=Math.exp(-25*(line-.15)**2);
      const end=Math.exp(-510*(seam-.714)**2);
      relief=.57+.36*lip-.76*fold-.54*end+.12*Math.sin(9*u+4*v);
      shade=(1-.86*fold+.22*lip)*(1-.72*end);
      tuck=.06+.43*smoothstep((u-.47)*Math.sign(v),-.12,.17);
     }
     const crown=b<=16?clamp(relief+.105*pleat,-.5,.99):.81;
     const depth=span*face*crown;
     shade*=(.13+.87*sqrt(max(0,span*face)))*(.85+.15*pleat);
     colours.push(dye.r*shade,dye.g*shade,dye.b*shade);
     uv.push(clamp(seam,.01,.99),v+.09*Math.sin(7*u+i));
     folds.push({rim:v*span,offset:v*span*(1-tuck),along:dir*(i===1?.92:.77),
      z:.424+.008*i+.00355*depth});
     if(pole)continue;
     const k=base+1+a*sides+b,next=k-b+(b+1)%sides;
     if(a===0)indices.push(base,k,next);
     if(a===rings-1)indices.push(k,base+per-1,next);
     else indices.push(k,k+sides,next,next,k+sides,next+sides);
    }
   }
  }
  const p=new T.BufferAttribute(new Float32Array(folds.length*3),3).setUsage(T.DynamicDrawUsage);
  const rgb=new T.Float32BufferAttribute(colours,3).setUsage(T.DynamicDrawUsage);
  cloth.setAttribute('position',p);cloth.setAttribute('color',rgb);
  cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cloth.setIndex(indices);
  cloth.boundingSphere=new T.Sphere(new T.Vector3(0,0,.432),.225);
  const tx=new Float32Array(5),ty=new Float32Array(5);
  function update(){
   let k=0;
   for(let i=0;i<3;i++){
    const strip=state.strips[i],r=width(state,i);
    const chordX=strip[4].x-strip[0].x,chordY=strip[4].y-strip[0].y;
    const fair=.36/sqrt(chordX*chordX+chordY*chordY);
    for(let j=0;j<5;j++){
     const next=strip[min(j+1,4)],prev=strip[max(0,j-1)];
     const x=next.x-prev.x,y=next.y-prev.y,d=1/sqrt(x*x+y*y);
     // Fair the local tangent so that the inner lip of a tight bend
     // cannot double back across its neighbour as the paddle releases.
     tx[j]=x*d+chordX*fair;ty[j]=y*d+chordY*fair;
    }
    for(let a=-1;a<=rings;a++){
     const t=clamp((a-2)/3,0,4),j=min(3,Math.floor(t)),l=strip[j],n=strip[j+1];
     const x=l.x+(n.x-l.x)*(t-j),y=l.y+(n.y-l.y)*(t-j);
     const dx=tx[j]+(tx[j+1]-tx[j])*(t-j),dy=ty[j]+(ty[j+1]-ty[j])*(t-j);
     const m=r/sqrt(dx*dx+dy*dy);
     // A supporting edge reaches the same wall as its physical node.
     // Unloaded sides can tuck in. Nearby rolls shade the one behind.
     const support=clamp((x*x+y*y-(radius-r-.024)**2)*142,0,1);
     for(let b=0;b<(a<0||a===rings?1:sides);b++){
      const f=folds[k],v=f.offset;
      const outer=clamp((y*dx-x*dy)*Math.sign(v)*13,0,1);
      const edge=v+support*outer*(f.rim-v);
      const px=x+(dx*f.along-dy*edge)*m,py=y+(dy*f.along+dx*edge)*m;
      p.setXYZ(k,px,py,f.z);
      let shade=1-.65*smoothstep(px*px+py*py,.18**2,radius**2);
      for(let h=i+1;h<3;h++){
       const near=state.strips[h],w=width(state,h);
       let gap=1;
       for(let q=0;q<5;q++){
        const nx=near[q].x-px,ny=near[q].y-py;
        const d2=nx*nx+ny*ny;
        if(d2<gap)gap=d2;
       }
       shade*=.22+.78*smoothstep(gap,(w*.66)**2,(w+.018)**2);
      }
      rgb.setXYZ(k,colours[3*k]*shade,colours[3*k+1]*shade,colours[3*k+2]*shade);
      k++;
     }
    }
   }
   rgb.needsUpdate=p.needsUpdate=true;
   cloth.computeVertexNormals();
   // Restore the slope of the towel before its depth was compressed
   // into the 8 mm channel. Normals follow the deformed local surface.
   const normals=cloth.attributes.normal;
   for(let j=0;j<normals.count;j++){
    const x=normals.getX(j),y=normals.getY(j),z=normals.getZ(j)*.14;
    const m=1/max(1e-7,sqrt(x*x+y*y+z*z));
    normals.setXYZ(j,m*x,m*y,m*z);
   }
  }
  return {cloth,update};
 }
 // The stepped recess and each roll cast short contact shadows on
 // the stamped steel. Trace the two hems and the poles of the same
 // deformed mesh, with a fading band underneath the actual edge.
 function contacts(fabric){
  const g=new T.BufferGeometry(),p=fabric.attributes.position;
  const segments=40,positions=[],tint=[],indices=[],links=[];
  function vertex(x,y,opacity){
   positions.push(x,y,0);tint.push(.009,.013,.018,opacity);
  }
  function join(k,next){
   indices.push(k,next,k+1,k+1,next,next+1);
  }
  for(let i=0;i<segments;i++){
   const a=2*pi*i/segments,x=Math.cos(a),y=Math.sin(a);
   vertex(x*.18,y*.18,0);vertex(x*.214,y*.214,.31);vertex(x*radius,y*radius,.84);
   join(i*3,((i+1)%segments)*3);join(i*3+1,((i+1)%segments)*3+1);
  }
  const rim=positions.length/3;
  for(let i=0;i<3;i++){
   const start=positions.length/3,base=i*p.count/3;
   const roll=[base];
   for(let a=0;a<17;a+=2)roll.push(base+1+20*a);
   roll.push(base+p.count/3-1);
   for(let a=16;a>=0;a-=2)roll.push(base+17+20*a);
   for(let a=0;a<roll.length;a++){
    const next=roll[(a+1)%roll.length];
    links.push({prev:roll[(a+roll.length-1)%roll.length],k:roll[a],next});
    vertex(0,0,.86);vertex(0,0,0);
    join(start+2*a,start+2*((a+1)%roll.length));
   }
  }
  const verts=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',verts);g.setAttribute('color',new T.Float32BufferAttribute(tint,4));
  g.setIndex(indices);
  g.boundingSphere=new T.Sphere(new T.Vector3(),radius);
  function update(){
   let j=rim;
   for(const link of links){
    const x=p.getX(link.k),y=p.getY(link.k);
    const dx=p.getX(link.next)-p.getX(link.prev),dy=p.getY(link.next)-p.getY(link.prev);
    const norm=1/max(.0001,sqrt(dx*dx+dy*dy));
    const a=x+dy*norm*.017,b=y-dx*norm*.017-.005;
    const scale=radius/sqrt(max(radius*radius,a*a+b*b));
    verts.setXY(j++,x-dy*norm*.006,y+dx*norm*.006);
    verts.setXY(j++,a*scale,b*scale);
   }
   verts.needsUpdate=true;
  }
  return {g,update};
 }
 function shell(drum,state){
  const frame=drum.parent,oldZ=drum.position.z,oldScale=drum.scale.z,restX=frame.position.x;
  drum.position.z=.4128;drum.scale.z=.30;
  const inset=new T.Group();
  inset.name='Wash House | Behind glass';
  inset.position.set(0,drum.position.y,0);
  frame.add(inset);
  function part(name,geometry,material,z){
   const mesh=new T.Mesh(geometry,material);
   mesh.name=name;mesh.position.z=z;
   inset.add(mesh);return mesh;
  }
  const fabric=cotton(state);
  const nap=terry();
  const load=part('Folded cotton',fabric.cloth,new T.MeshStandardMaterial({
   vertexColors:true,roughness:.9,map:nap,bumpMap:nap,bumpScale:.00033
  }),0);
  // Shallow clear bath and a narrow brighter return at the surface.
  // Sample that very edge for the drifting foam rafts below.
  const slices=32,verts=new T.BufferAttribute(new Float32Array((slices+1)*9),3);
  const panel=new T.BufferGeometry(),indices=[],tint=[];
  for(let i=0;i<=slices;i++){
   tint.push(.075,.105,.109,.125,.19,.2,.37,.47,.42);
   if(i===slices)break;
   for(let k=3*i;k<=3*i+1;k++)indices.push(k,k+3,k+1,k+1,k+3,k+4);
  }
  panel.setAttribute('position',verts);
  panel.setAttribute('color',new T.Float32BufferAttribute(tint,3));panel.setIndex(indices);
  const water=part('Wash liquor',panel,new T.MeshStandardMaterial({
   vertexColors:true,roughness:.46,transparent:true,depthWrite:false
  }),.444);
  water.renderOrder=-2;
  panel.boundingSphere=new T.Sphere(new T.Vector3(),radius+.001);
  // Two pentagonal rings and shared poles per bead. No UV seams are
  // needed, so these use twelve vertices instead of twenty-four.
  const beadPoints=[],beadIndices=[],rafts=[];
  for(let i=0;i<38;i++){
   const r=.0018+.0041*Math.sin(i*3.97)**2;
   const base=beadPoints.length/3;
   beadPoints.push(0,.82*r,0,0,-.82*r,0);
   for(let n=0;n<5;n++){
    const angle=n*2*pi/5,x=.866*r*Math.cos(angle),z=.092*r*Math.sin(angle);
    beadPoints.push(x,.41*r,z,x,-.41*r,z);
    const v=base+2+n*2,w=base+2+((n+1)%5)*2;
    beadIndices.push(base,w,v, v,w,w+1, w+1,v+1,v, base+1,v+1,w+1);
   }
   rafts.push({u:.77*Math.sin(Math.floor(i/6)*2.4+.5)+(i%6-2.5)*.031,
    phase:Math.floor(i/6)*1.52,rise:.0021*Math.sin(i*2.3)});
  }
  const beads=new T.BufferGeometry();
  const bubbles=new T.Float32BufferAttribute(beadPoints,3).setUsage(T.DynamicDrawUsage);
  beads.setAttribute('position',bubbles);beads.setIndex(beadIndices);beads.computeVertexNormals();
  const foam=part('Suds',beads,new T.MeshStandardMaterial({
   color:0xebeede,roughness:.36,transparent:true,depthWrite:false
  }),.445);
  foam.renderOrder=-1;
  foam.geometry.boundingSphere=new T.Sphere(new T.Vector3(),radius+.001);
  const offsets=bubbles.array.slice();
  const contactLine=new Float32Array(slices+1);
  function bath(level){
   const span=sqrt(max(0,radius*radius-level*level));
   const rock=state.tumble,agitation=state.spray,phase=state.turn;
   water.material.opacity=.17*smoothstep(state.fill,0,.16);
   foam.material.opacity=(.28+.31*agitation)*smoothstep(state.fill,.015,.21);
   const tilt=.128*rock,c=Math.cos(tilt),sn=Math.sin(tilt);
   for(let i=0;i<=slices;i++){
    const u=2*i/slices-1,x=span*u,y=sqrt(max(0,radius*radius-x*x));
    const ripple=Math.sin(7*u+phase*2)+.45*Math.sin(16*u-phase*3);
    // Displace the bath where a cloth enters it, concentrating
    // shorter broken patches of foam around those same contacts.
    const px=c*x-sn*level,py=sn*x+c*level;
    let weight=0;
    for(let n=0;n<3;n++){
     const strip=state.strips[n],r=width(state,n);
     for(let j=0;j<5;j++){
      const dx=strip[j].x-px,dy=strip[j].y-py;
      weight=max(weight,1-smoothstep(dx*dx+dy*dy,(r*.45)**2,(r+.022)**2));
     }
    }
    contactLine[i]=weight;
    const chop=.0045*agitation*Math.sin(32*u+phase*1.7);
    const rise=.003*u**8+(.017*rock*ripple+weight*(.005+chop))*(1-u*u);
    const height=clamp(level+rise,-y,y);
    const lip=.002+.002*agitation*(1+.72*Math.sin(21*u+phase));
    verts.setXYZ(3*i,x,-y,0);
    verts.setXYZ(3*i+1,x,max(-y,height-lip),.00018);
    verts.setXYZ(3*i+2,x,height,.00032+.00017*ripple);
   }
   verts.needsUpdate=true;panel.computeVertexNormals();
   water.rotation.z=foam.rotation.z=tilt;
   let k=0;
   for(const raft of rafts){
    const u=raft.u+.07*agitation*Math.sin(raft.phase+phase*.6);
    const at=slices*(1+u)*.5,j=3*Math.floor(at)+2;
    const y=verts.getY(j)+(verts.getY(j+3)-verts.getY(j))*(at%1);
    // Collapse each raft as its waterline meets the seal. Include the
    // highest crest and outer bubble in the clearance.
    const n=Math.floor(at),weight=contactLine[n]+(contactLine[n+1]-contactLine[n])*(at%1);
    const x=span*u,scale=(.53+.47*weight)*clamp((radius-sqrt(x*x+y*y))/.0081,0,1);
    for(let i=0;i<12;i++,k++){
     bubbles.setXYZ(k,x+scale*offsets[3*k],y+scale*(raft.rise+offsets[3*k+1]),scale*offsets[3*k+2]);
    }
   }
   bubbles.needsUpdate=true;
  }
  const drops=[];
  for(let i=0;i<12;i++){
   const r=.001+.0016*Math.sin(37*i)**2;
   const g=new T.SphereGeometry(r,5,3),a=i*2.4,d=.054+.15*Math.abs(Math.sin(i*3.29));
   // A few drops have already run down the inner glass.
   const streak=i%5===1;
   g.scale(streak?.55:1,streak?4.7:1.35,.19);g.translate(d*Math.cos(a),d*Math.sin(a),0);drops.push(g);
  }
  const spray=part('Condensation',mergeGeos(drops,['position','normal']),new T.MeshStandardMaterial({
   color:0x99b9ba,roughness:.16,transparent:true,depthWrite:false
  }),.446);
  spray.renderOrder=-1;
  for(const g of drops)g.dispose();
  const contact=contacts(fabric.cloth);
  const wetSeal=part('Damp seal',contact.g,new T.MeshBasicMaterial({
   vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false
  }),.4203);
  wetSeal.renderOrder=-3;
  let previous=-1,shape=-1;
  function draw(){
   if(previous===state.version)return;
   previous=state.version;
   frame.position.x=restX+state.wobble;
   inset.visible=state.loaded||state.fill>0;
   if(!inset.visible)return;
   load.visible=state.loaded;
   if(load.visible){
    if(shape!==state.shape){fabric.update();contact.update();shape=state.shape;}
    load.material.color.setScalar(.79-.35*state.wet);
    load.material.roughness=.93-.12*state.wet;
   }
   const level=state.level;
   water.visible=state.fill>.001;
   foam.visible=water.visible&&state.fill>.015;
   wetSeal.visible=state.loaded;wetSeal.material.opacity=.82+.18*state.wet;
   spray.visible=state.spray>.01;spray.material.opacity=state.spray*.48;
   if(water.visible)bath(level);
  }
  draw();
  return {draw,dispose(){
   if(!--users){weave.dispose();weave=null;}
   frame.remove(inset);frame.position.x=restX;drum.position.z=oldZ;drum.scale.z=oldScale;
   inset.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }};
 }
 function load(machine,index){
  // Some neighbours have left dry loads or damp collections. No cycle,
  // water use or charging occurs until the ordinary control is pressed.
  const done=index%4===2;
  const s={index,loaded:index%4===1||done,finished:done,fill:0,wet:done?.86:0,
   spin:0,tumble:0,turn:machine.phase,wobble:0,level:-radius,spray:0,version:0,
   compression:done?.13*.86:0,shape:0,
   strips:laundry(index),paddles:new Float64Array(6)};
  let art,last=machine.phase,remaining=machine.remaining,rest=2,carry=0,drive=0,completing=false;
  // Let neighbouring loads take their natural resting shape on entry.
  if(s.loaded)for(let i=0;i<80;i++)tumble(s,last,0);
  return {state:s,
   // The shared fixture still owns elapsed time and discharge. A wet
   // load cannot accelerate straight into extraction against a full bath.
   driveRate(rate,dt){
    completing=machine.remaining<=dt;
    if(machine.remaining===32)return 0;
    const goal=rate>4?(3.7+12.8*(1-smoothstep(machine.water,0,5)))*
     smoothstep(machine.remaining,0,1.35):rate;
    return drive+clamp(goal-drive,-21*dt,21*dt);
   },
   bind(drum){art=shell(drum,s);},
   unbind(){art?.dispose();art=null;},
   draw(){art?.draw();},
   advance(dt){
    const turn=machine.phase-last;
    last=machine.phase;
    if(!(dt>0))return;
    drive=turn/dt;
    if(!machine.remaining&&!remaining&&!machine.water&&!s.wet&&!s.spray&&rest>=2)return;
    if(machine.remaining>0){
     if(!s.loaded)rest=0;
     s.loaded=true;s.finished=false;
    }
    if(remaining>0&&!machine.remaining&&completing)s.finished=true;
    completing=false;
    remaining=machine.remaining;
    s.fill=clamp(machine.water/12,0,1);
    // Approximate a 305 mm deep cylindrical tub before the port's
    // depth compression. A 134 mm segment holds 12 L at this radius.
    s.level=radius*(.6*Math.pow(s.fill,2/3)-1);
    const wet=s.wet;
    s.wet=s.fill>0?min(1,s.wet+dt*1.4):max(0,s.wet-dt*.005);
    const spin=smoothstep(Math.abs(turn)/dt,6,15);
    s.spin+=(spin-s.spin)*(1-Math.exp(-dt*6));
    s.turn=machine.phase;
    const splash=turn&&s.fill>.1?min(1,s.fill*1.8):0;
    s.spray=splash?min(splash,s.spray+dt*1.4):max(0,s.spray-dt*.075);
    const tilt=turn?Math.sin(machine.phase*3)*.45+.42*Math.sign(turn):0;
    s.tumble+=(tilt-s.tumble)*(1-Math.exp(-dt*7));
    s.wobble=.0019*s.spin*Math.sin(machine.phase);
    if(turn||s.spin>.001||s.wet>wet)rest=0;
    if(s.loaded&&rest<2){
     s.compression=.13*s.wet+.18*s.spin;
     s.shape++;
     // The fixture owns elapsed time even when culled. Subdivide contact
     // at 120 Hz, including a stalled frame. Bound work on long suspends.
     const omega=turn/dt;
     carry=min(.5,carry+dt);
     while(carry>=h-1e-10){
      carry-=h;
      tumble(s,s.turn-carry*omega,omega);
     }
     if(!turn)rest+=dt;
    }
    s.version++;
    if(!turn&&Math.abs(s.tumble)<.001&&s.spin<.001)s.spin=s.tumble=s.wobble=0;
   }};
 }
 function furnish(room){
  const {M,u0,u1,depth,block}=room;
  const inv=M.clone().invert();
  let number=0;
  for(const m of CITY_MACHINES.washers){
   const at=new T.Vector3(m.x,m.y,m.z).applyMatrix4(inv);
   if(at.x>u0&&at.x<u1&&Math.abs(at.z+depth-.74)<.01)m.laundry=load(m,number++);
  }
  // Opposite the spare basket on the other counter, outside Ida's
  // home-to-machine lane. One static colour batch for the folding bay.
  const geos=[];
  function put(g,x,y,z,colour){
   const c=new T.Color(colour).convertSRGBToLinear(),count=g.attributes.position.count;
   const rgb=new T.BufferAttribute(new Float32Array(count*3),3);
   for(let i=0;i<count;i++)rgb.setXYZ(i,c.r,c.g,c.b);
   g.setAttribute('color',rgb);g.translate(x,y,z);geos.push(g);
  }
  const x=u1-2.1,y=.172+.93-.025,z=-3.40;
  // A striped towel curls back onto itself halfway along the counter.
  for(let j=0;j<5;j++){
   const g=new T.PlaneGeometry(.56,.078,44,5),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const t=p.getX(i)+.28,v=p.getY(i);
    const a=clamp((t-.332)/.017,0,pi);
    const u=Math.min(t,.332)+.017*Math.sin(a)-Math.max(0,t-.332-.017*pi);
    p.setXYZ(i,u,.006+.017*(1-Math.cos(a))+.003*Math.sin(u*45+v*4+j*.312),v);
   }
   g.computeVertexNormals();
   put(g,x-.22,y,z+(j-2)*.078,j===1?0x285d73:0xe3dcc1);
  }
  const sock=new T.SphereGeometry(1,16,10).scale(.054,.014,.127);
  put(sock,x+.38,y+.013,z,0xc16a4a);
  put(new T.SphereGeometry(1,12,8).scale(.07,.013,.042),x+.34,y+.012,z+.085,0xc16a4a);
  const cx=u1-.63,cz=-3.4;
  const steel=0x838f92;
  for(const i of [-1,1])for(const j of [-1,1]){
   put(new T.CylinderGeometry(.054,.054,.031,12).rotateZ(pi/2),cx+i*.225,.228,cz+j*.272,0x373739);
   put(new T.CylinderGeometry(.012,.012,.66,8),cx+i*.225,.581,cz+j*.272,steel);
  }
  for(let i=0;i<5;i++){
   const h=.377+.13*i;
   for(const side of [-1,1]){
    put(new T.BoxGeometry(.458,.014,.014),cx,h,cz+side*.272,steel);
    put(new T.BoxGeometry(.014,.014,.55),cx+side*.225,h,cz,steel);
   }
  }
  put(new T.BoxGeometry(.45,.025,.547),cx,.365,cz,steel);
  for(let i=0;i<4;i++)put(new T.SphereGeometry(1,16,9).scale(.186,.088,.216),
   cx+.026*Math.sin(i*2),.453+i*.102,cz+.022*Math.cos(i),[0x4e6978,0xc0ad86,0x994d33,0xdcd5c1][i]);
  addRoomCollider(block,M,cx-.249,cx+.249,-cz-.29,-cz+.29,.92,.174);
  const bx=u1-.62,bz=-2.79;
  put(new T.CylinderGeometry(.139,.115,.35,20,1,true),bx,.349,bz,0x52707a);
  put(new T.TorusGeometry(.139,.008,5,20).rotateX(pi/2),bx,.524,bz,steel);
  put(new T.CylinderGeometry(.13,.13,.04,20),bx,.421,bz,0x625c58);
  addRoomCollider(block,M,bx-.15,bx+.15,-bz-.15,-bz+.15,.532,.174);
  const batch=new T.Mesh(mergeGeos(geos),new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide}));
  for(const g of geos)g.dispose();
  batch.name='Folding station | Half-fold, sock, sorting cart and lint bin';
  batch.applyMatrix4(M);
  const p=lpt(M,x,3.4);
  shadeFixture(batch,p.x,.174,p.z);batch.receiveShadow=true;
  scene.add(batch);
 }
 return {transfer,furnish};
})();
