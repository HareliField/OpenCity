/* Cartographic proposal in world metres. This model is for drawing only.
 * Existing addresses are fixed. The outer ridges and coves are future sites. */
globalThis.PeninsulaPlan=(()=>{
 const verve={x:256,north:320,south:384,west:226.5,east:285.5};
 const coast=[[68,-460],[88,-314],[32,-232],[-113,-190],[-192,-79],[-218,118],
  [-283,264],[-241,397],[-170,479],[-125,593],[-181,692],[-204,876],[-127,1045],
  [0,1084],[118,1084],[118,1252],[642,1252],[642,1071],[823,1071],[868,1181],
  [1037,1181],[1037,880],[1080,880],[1090,809],[1083,601],[1088,411],[1086,82],
  [1114,-90],[1079,-177],[996,-213],[888,-166],[781,-196],[680,-302],[674,-460]];
 const districts=[
  ['Old Town',105,105,'#e5c392'],['Downtown',323,237,'#db9768'],['West Hill',54,580,'#aed2b5'],
  ['Midtown',622,468,'#dbcdbc'],['Market Flats',398,303,'#e3b885'],['Ferry gardens',834,141,'#add1b2'],
  ['Marina',735,672,'#c3d7ca'],['Foundry Lofts',194,844,'#ded3be'],['Freight terminal',381,1147,'#a7b0ac'],
  ['South Shore',867,956,'#aed3cb']
 ];
 const links=[
  ['North pass',[[333,-440],[315,-292],[366,-156],[384,0],[384,192],[320,256],[320,576]]],
  ['Civic diagonal',[[-143,-38],[0,0],[192,128],[320,192],[512,320],[640,448],[768,512],[1024,512]]],
  ['West ridge',[[-93,-96],[-130,70],[-86,161],[-169,266],[-136,354],[-56,420],[-80,512],[-48,611],[-116,797],[-78,974],[128,1024]]],
  ['Hill terraces',[[-136,354],[-102,320],[-116,293],[-79,275],[-92,241],[-55,232],[-49,192],[0,192]]],
  ['Shore route',[[730,-164],[855,-91],[958,-116],[1030,-80],[1024,64],[1024,576],[1024,877],[1024,1024],[960,1160]]],
  ['Park connector',[[0,512],[193,512],[320,448],[447,448],[576,521],[704,576],[896,640],[1024,640]]],
  ['Dock approach',[[384,1024],[384,896],[320,832],[256,741],[256,576],[256,384],[256,320],[256,256]]]
 ];
 const narrative=[
  'Older brick shop lots border downtown. Apartments rise over the businesses and the service lanes carry deliveries.',
  'The ridge road bends with the slope and the coast route follows two inlets. Straight avenues serve the core and the working port.',
  'The shop block is inland. Studio Boulevard connects west to older housing and east to the market. Foundry Street leads toward the taller center.'
 ];
 return {verve,coast,districts,links,narrative};
})();
