// Saw-cut Verve curb stones. Each segment gets its own top and 13 mm
// arris. Their shared joints stay bonded to the concrete bed.
globalThis.VerveEdges=(()=>{
 function run(tile,point,start,finish,side,mat){
  const bank=VerveWorksPlan.curbs.find(c=>c.faceX===point(start,0)[0]);
  const origin=point(start,0)[2]-start;
  const cuts=[start,...bank.joints.map(z=>z-origin).filter(z=>z>start&&z<finish),finish];
  const height=bank.walkTop;
  const seats=[];
  for(let j=1;j<cuts.length;j++){
   const a=cuts[j-1],b=cuts[j];
   const bevel=.013;
   const near=point(a,0,height-bevel),far=point(b,0,height-bevel);
   const top=[point(a,bevel),point(b,bevel),point(b,.165),point(a,.165)];
   const corners=[near,far,top[1],top[0]];
   terrainFace(tile,mat,corners);
   terrainFace(tile,mat,top);
   const verts=[...near,...far,...point(b,0,0),...point(a,0,0)];
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute([0,.137,b-a,.137,b-a,0,0,0],2));
   g.setIndex(side===1?[0,2,1,0,3,2]:[0,1,2,0,2,3]);
   g.computeVertexNormals();addGeo(mat,g,false);
   seats.push({z0:a+origin,z1:b+origin,faceX:bank.faceX,kg:(b-a)*(.165*height-bevel**2/2)*VerveWorksPlan.materials.concrete.kgM3});
  }
  tile.curb=seats;
  return seats;
 }
 return {run};
})();
