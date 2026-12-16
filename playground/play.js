let session
function play(version){
 if(session)return
 current=version
 const host=document.createElement('div')
 host.id='gameHost'
 host.innerHTML=`<iframe title="Commonstreet game" allow="fullscreen"></iframe>
 <button id="gameMenu" aria-label="Pause game" hidden><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1.4"/><rect x="9.5" y="2" width="3.5" height="12" rx="1.4"/></svg><span>Menu</span></button>
 <div id="gameLoad">${art}<h2>${esc(version.name)}</h2><progress aria-label="Loading city" max="100" value="1"></progress><small role="status">Opening Commonstreet…</small>${version===base?'':'<small>Playing the current city. Demo edits are saved as notes.</small>'}<button class="plain" id="cancelPlay">Cancel</button></div>`
 const frame=host.querySelector('iframe'),load=host.querySelector('#gameLoad'),menu=host.querySelector('#gameMenu')
 const sessionRef=session={host,frame,version,returnFocus:document.activeElement}
 const failure=message=>{
  load.querySelector('small').textContent=message
  load.querySelector('progress').hidden=true
  load.querySelector('#cancelPlay').textContent='Back'
 }
 host.querySelector('#cancelPlay').onclick=leave
 menu.onclick=openMenu
 frame.onload=()=>{
  if(session!==sessionRef)return
  const doc=frame.contentDocument
  const start=doc?.getElementById('play')
  if(!start||start.disabled)return failure('The city could not load. Go back and try again.')
  const hud=doc.getElementById('ui'),bar=doc.getElementById('lbar')
  const sync=()=>{
   if(session!==sessionRef)return
   if(!hud.hidden){
    sessionRef.observer.disconnect()
    load.hidden=true;menu.hidden=false
    sessionRef.ready=true
    frame.contentWindow.focus()
    doc.getElementById('c').focus()
    return
   }
   load.querySelector('progress').value=Number(bar.getAttribute('aria-valuenow'))||2
   const text=doc.getElementById('load').textContent
   if(start.textContent.includes('RETRY'))return failure(text)
   load.querySelector('small').textContent=text||'Loading the city…'
  }
  sessionRef.observer=new MutationObserver(sync)
  for(const el of [bar,hud,start,doc.getElementById('load')])sessionRef.observer.observe(el,{attributes:true,childList:true,subtree:true,characterData:true})
  doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.repeat&&!doc.querySelector('dialog[open]')&&!e.defaultPrevented){e.preventDefault();openMenu()}
  })
  start.click()
  sync()
 }
 frame.src='/game.html?sound=0'
 document.body.classList.add('inGame')
 document.body.append(host)
}
function leave(){
 if(!session)return
 const old=session;session=null
 old.observer?.disconnect()
 old.host.remove()
 document.body.classList.remove('inGame')
 d.close()
 old.returnFocus?.focus()
}
function openMenu(){
 if(!session?.ready||d.open)return
 session.frame.dataset.paused='true'
 session.frame.contentDocument.exitPointerLock?.()
 modal(session.version.name,b('Resume','d.close()','play','black')+b('Map & settings','mapSettings()','lab')+b('Change it','leave();edit(current)','edit')+b('Exit','leave()','back','plain'))
 d.addEventListener('close',()=>{
  if(!session)return
  delete session.frame.dataset.paused
  session.frame.contentWindow.focus()
  session.frame.contentDocument.getElementById('c').focus()
 },{once:true})
}
window.addEventListener('keydown',e=>{
 if(session&&!d.open&&e.key==='Escape'&&!e.repeat){e.preventDefault();session.ready?openMenu():leave()}
})

function mapSettings(){
 const doc=session.frame.contentDocument
 d.close()
 requestAnimationFrame(()=>doc.getElementById('mapOpen').click())
}
