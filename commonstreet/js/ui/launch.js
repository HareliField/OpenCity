/* The ordinary start page opens with no world, roster, sound or clock.
 * Agent mode prepares the game before enabling its existing Play command. */
globalThis.CommonstreetLaunch=(()=>{
 function bind({button,progress,status,settings,dialogs,preload,build,enter,retry}){
  let phase='menu';
  for(const control of dialogs)control.addEventListener('click',()=>{
   const panel=document.getElementById(control.dataset.dialog);
   if(panel&&!panel.open)panel.showModal();
  });
  function label(text){
   button.firstElementChild.textContent=text;
  }
  function start(){
   if(phase!=='ready')return;
   phase='play';button.disabled=true;
   enter();
  }
  async function prepare(playImmediately){
   if(phase!=='menu')return;
   phase='loading';progress.hidden=false;
   button.disabled=true;settings.disabled=true;label('LOADING');
   try{
    await build();
    phase='ready';button.disabled=false;settings.disabled=false;label('PLAY');
    if(playImmediately)start();
   }catch(error){
    console.error(error);phase='failed';
    status.textContent='Could not start the city. '+error.message;
    button.disabled=false;settings.disabled=false;label('RETRY');
   }
  }
  button.addEventListener('click',()=>{
   if(phase==='menu')prepare(true);
   else if(phase==='failed')retry();
   else start();
  });
  if(preload)prepare(false);
  else{button.disabled=false;progress.hidden=true;}
  return {get phase(){return phase;}};
 }
 return {bind};
})();
