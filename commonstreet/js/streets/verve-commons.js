/* Street work below the seven original Verve shopfronts. Units in metres.
 * Keep the sidewalk, doors, fire access and delivery cut-through in service.
 * No temporary objects are installed on the road itself. */
globalThis.VerveCommons=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,F=CompactFronts,H=Math.PI/2,pi=Math.PI;
 const {random,grid,rod,plane}=ShopGeometry.create({width:1,height:1,blank:[0,0,1,1],stone:[0,0,1,1]});
 const patina=0x284b46,oak=0xa2714a,ash=0xc79d6c,rail=0x2e3436,bronze=0xb18e55,white=0xede3ce,
       red=0x93412f,navy=0x203c4f,ink=0x182127,sage=0x697960;
 const chrome=0xacb09c;
 let pairs=27;
 const live=[['West','E',3],['East','W',4]];
 function point(i,z,offset){return [i===3?244+offset:268-offset,z]}
 function street(i,z){
  const b=blocks[i*N+5],m=new T.Matrix4().makeRotationY(i===3?H:-H);
  m.setPosition(i===3?244:268,0,z);return {m,b}
 }
 function table(ctx,M,x,z,variant){
  const d=F.frame(ctx.fine,M),a=F.frame(ctx.mass,M),p=lpt(M,x,-z);
  // Shallow two-seat terrace. The slatted chairs face one another.
  const yaw=Math.atan2(M.elements[8],M.elements[10]);
  StreetFurniture.furnish(RetailFixtures,'cafe-table',p.x,.159,p.z,yaw+pi*variant,{variant:variant%3});
  d.shade(x,.173,z,2.36,.971);
  for(const sign of [-1,1]){
   const u=x+.74*sign;
   for(const side of [-1,1]){
    for(const edge of [-1,1]){
     d.bar(rail,[u+.218*side,.15,z+.192*edge],[u-.153*side,.63,z+.167*edge],.019);
    }
    a.bar(rail,[u+.158*sign,.586,z+.172*side],[u+.231*sign,1.02,z+.169*side],.018)
   }
   for(let j=-2;j<=2;j++)d.box(oak,u+.084*j,.621,z,.071,.026,.448);
   for(let j=0;j<3;j++)a.box(j===1?ash:oak,u+sign*(.187+.017*j),.847+j*.073,z,.048,.055,.419);
   F.margin(ctx.B,M,u,z,.458,.452,1.058);
  }
 }
 function windowbox(ctx,M,u,y,z,w,key){
  const a=F.frame(ctx.mass,M),d=F.frame(ctx.fine,M),r=random(key);
  a.box(0x876a53,u,y-.129,z,w,.294,.303,'ceramic');
  a.box(0xac8561,u,y+.016,z,w+.096,.066,.342,'ceramic');
  a.box(0x514635,u,y+.048,z,w-.026,.021,.27,'ceramic');
  for(const e of [-1,1]){
   d.box(rail,u+e*w*.331,y-.095,z+.167,.04,.356,.036,'metal');
   d.box(rail,u+e*w*.331,y-.291,z-.05,.052,.043,.46,'metal');
   d.bar(rail,[u+e*w*.331,y-.592,.019],[u+e*w*.331,y-.29,z+.109],.019)
  }
  Portico.vines(d,u,y+.092,z+.171,r,.834,w);
  const colors=[0xc65541,0xc87f85,0xeee8da,0x9985b0];
  for(let i=0;i<21;i++){
   const x=u+(r()-.5)*w*.981,h=.073+r()*.19;
   const p=new T.Vector3(x,y+.044,z+.117*r()-.061);
   d.add(foliage,'leaves',i%2?0x536638:0x739248,x,p.y+h*.3,p.z,.086+r()*.071,h*.59,.11);
   if(i%2===0)d.add(foliage,'leaves',colors[key%4],x,p.y+h*.87,p.z,.062,.064,.062)
  }
 }
 const poly=(r,l=0)=>{const g=new T.IcosahedronGeometry(r,l);g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));return g};
 const foliage=poly(1);
 function upper(ctx,i){
  const ranges=i===3?[[330.5,340.9,18.5],[340.9,349.05,18.5],[351.8,361.1,15],[361.1,373.5,15]]:
   [[330.5,344.5,18.4],[344.5,355.1,18.4],[355.1,373.4,22.2]];
  let k=0;
  for(const [first,last,top]of ranges){
   const center=(first+last)*.5,w=last-first;
   const {m:M,b}=street(i,center),d=F.frame(ctx.fine,M),a=F.frame(ctx.mass,M);
   const n=Math.round(w/2.73),pitch=w/n,h=(top-4.1)/Math.round((top-4.1)/3.43);
   for(let j=0;j<2;j++){
    const y=4.1+(.37+j)*h;
    for(let m=0;m<n;m++){
     if((m+2*j+5)%5===2||(m+i+k+j*2)%3!==1)continue;
     const u=-w*.5+(m+.5)*pitch;
     windowbox(ctx,M,u,y-.062,.232,1.59,(m+j+k+i)*31+106);
     F.margin(b,M,u,.233,1.626,.354,y+.194,y-.357)
    }
   }
   // Curved electrical and drain lines drop onto saddles, ending above
   // the pedestrian clearance. Vary the bends between adjacent addresses.
   const u=-w/2+.264,side=i===3?1:-1;
   if(k%2===0){
    d.bar(0x716556,[u,4.838,.12],[u,top-.46,.12],.041);
    d.bar(0x545655,[u,5.254,.158],[u+side*.31,4.86,.158],.021);
    d.box(0x77776a,u+side*.31,4.731,.159,.218,.332,.173,'metal');
    for(let m=0;m<7;m++)d.box(0x353631,u+side*.31,4.639+.028*m,.25,.157,.012,.018,'metal');
    for(let m=1;m<6;m++)d.box(rail,u,4.61+m*1.63,.121,.123,.038,.115,'metal');
   }
   k++
  }
 }
 const colors=[0x246253,0x983c34,0xbe8338,0x233a4c,0x647a89,0xa27765,0xd0aa77,0xeeddbb];
 function paper(ctx,z){
  const {m:M,b}=street(3,z),d=F.frame(ctx.fine,M),a=F.frame(ctx.mass,M);
  // Wooden rolling return cart. The wheels and pull handle are visible
  // outside the counter, with angled pockets and separate book spines.
  const x=0,c=.594;
  for(const sign of [-1,1]){
   for(const edge of [-1,1]){
    d.add(rod,'metal',ink,.617*sign,.213,c+.173*edge,.062,.037,.062,undefined,[0,0,H]);
    d.bar(rail,[.617*sign,.225,c+.173*edge],[.617*sign,.328,c+.173*edge],.02)
   }
   a.box(oak,.704*sign,.653,c,.045,.722,.547);
   a.bar(rail,[.708*sign,.974,c-.179],[.708*sign,1.232,c-.179],.025)
  }
  a.bar(rail,[-.708,1.232,c-.179],[.708,1.232,c-.179],.027);
  const r=random(88231),batch=F.stock(ctx,'Secondhand cart · two books per sale'),books=F.frame(batch,M);
  for(let j=0;j<2;j++){
   const y=.306+j*.384;
   a.box(ash,0,y,c,1.422,.043,.535);
   d.box(walnut,0,y+.055,c+.252,1.385,.083,.044);
   for(let k=0;k<27;k++){
    const h=.187+r()*.105,u=(k-13)*.048,v=c+.118;
    const tint=colors[Math.floor(r()*colors.length)];
    books.box(tint,u,y+.019+h*.5,v,.044,h,.192);
    books.box(white,u,y+.035+h*.5,v+.098,.031,.077,.008);
    books.box(0x464445,u,y+.052+h*.5,v+.102,.019,.042,.005);
    books.box(white,u,y+.021+h,v,.027,.006,.164)
   }
  }
  d.box(navy,0,1.081,c-.164,1.068,.268,.062);
  d.signboard(F.sign('Paper & Pine','USED BOOKS   /   2 FOR $5',[navy,white,bronze]),0,1.081,c-.129,1.036,.231);
  F.margin(b,M,0,c,1.479,.584,1.261);d.shade(0,.17,c,1.972,.858);
  const stop=lpt(M,0,-1.553);
  const stack=batch.finish().children[0].geometry,size=stack.index.count/27;
  worksPanel(stop.x,.15,stop.z,()=>pairs?'BUY TWO BOOKS · $5':'SOLD OUT',()=>{
   if(pairs>0&&payAtCounter(stop.x,stop.z,'Secondhand cart','Two used books',5,0)){
    pairs--;stack.setDrawRange(0,pairs*size)
   }
  },.79)
 }
 const walnut=0x704935;
 function produce(ctx,at){
  const {m:M,b}=street(4,at),a=F.frame(ctx.mass,M),d=F.frame(ctx.fine,M),r=random(48434);
  const z=.617;
  for(const sign of [-1,1]){
   for(const edge of [-1,1])a.box(oak,sign*.774,.508,z+edge*.241,.049,.689,.045);
   a.box(ash,0,.736,z+sign*.228,1.616,.211,.033)
  }
  a.box(walnut,0,.712,z,1.612,.046,.519);
  a.box(walnut,0,.243,z,1.567,.051,.523);
  for(let i=-1;i<=1;i++){
   const u=i*.513;
   d.box(ash,u,.345,z,.468,.149,.406);
   const c=[0xa63520,0x8d9c50,0xe28022][i+1];
   for(let j=0;j<3;j++)d.box(oak,u-.239+j*.248,.805,z,.016,.156,.462);
   for(let k=0;k<14;k++){
    const h=.051+r()*.015,t=Math.min(1,(k%4)/3);
    const px=u+.117*(k%4-1.5)+.012*(r()-.5),pz=z+.12*(Math.floor(k/4)-1.5);
    d.add(apple,'ceramic',c,px,.733+h,pz,h,h*(i===0?1.27:1),h);
    d.box(0x564733,px,.739+2*h,pz,.007,.027,.006);
    if(k%3)d.box(0x576936,px+.015,.745+2*h,pz,.035,.004,.014,'leaves',[t,k,.13])
   }
   d.box(ink,u,.746,z+.253,.255,.122,.028);
   d.signboard(F.sign(['APPLES','PEARS','CITRUS'][i+1],'',[patina,white,bronze]),u,.757,z+.273,.231,.082)
  }
  d.shade(0,.17,z,2.071,.871);F.margin(b,M,0,z,1.639,.548,.92)
 }
 const apple=new T.SphereGeometry(1,8,6);
 function planter(ctx,i,z,seed){
  const {m:M,b}=street(i,z),d=F.frame(ctx.fine,M),a=F.frame(ctx.mass,M);
  for(const [x,z1,k] of [[-.23,.486,1],[.203,.689,0]]){
   F.plant(d,x,.158,z1,seed+3*k,!!k);
   F.margin(b,M,x,z1,k?.532:.331,k?.53:.32,k?1.406:.72);
   d.shade(x,.172,z1,k?.803:.623,k?.738:.55)
  }
 }
 function build(){
  if(!F)return;
  for(const [name,side,i]of live){
   const B=blocks[i*N+5];if(!B||B.omitted)continue;
   const ctx=F.layer(B);upper(ctx,i);
   if(i===3){
    paper(ctx,342.12);
    planter(ctx,3,338.71,447);planter(ctx,3,359.96,981);planter(ctx,3,371.82,148);
   }else{
    produce(ctx,342.26);
    const {m:M}=street(4,364.3);
    for(const [u,v]of [[-5.014,1],[4.65,0]])table(ctx,M,u,.736,v);
    planter(ctx,4,348.108,81);planter(ctx,4,357.56,55);planter(ctx,4,371.16,4)
   }
   ctx.finish()
  }
 }
 return {build,booksLeft:()=>pairs};
})();
