let session
function play(version){
 if(session)return
 current=version
 const host=document.createElement('div')
 host.id='gameHost'
 host.innerHTML=`<iframe title="Commonstreet game" allow="fullscreen"></iframe>
 <nav id="gameNav" aria-label="Game navigation">
  <button id="gameBack" aria-label="Back to site">${icon('back')}<span>Back to site</span></button>
  <button id="gameMenu" aria-label="Pause game" hidden><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1.4"/><rect x="9.5" y="2" width="3.5" height="12" rx="1.4"/></svg></button>
 </nav>
 <div id="gameLoad">${art.replaceAll('palm','loadingPalm')}<progress aria-label="Loading game" max="100" value="1"></progress><div role="status">Loading…</div></div>`
 const frame=host.querySelector('iframe'),load=host.querySelector('#gameLoad'),menu=host.querySelector('#gameMenu')
 const sessionRef=session={host,frame,version,returnFocus:document.activeElement}
 const status=load.querySelector('[role=status]')
 const failure=message=>{
  if(session!==sessionRef||sessionRef.ready||sessionRef.failed)return
  sessionRef.failed=true
  clearTimeout(sessionRef.timer)
  sessionRef.observer?.disconnect()
  frame.remove()
  load.querySelector('progress').hidden=true
  status.textContent=message
 }
 // A failed iframe, stalled dependency or lost graphics context must
 // release the game before a second attempt starts.
 const watch=()=>{
  clearTimeout(sessionRef.timer)
  sessionRef.timer=setTimeout(()=>{
   if(document.hidden)return watch()
   failure('Loading stopped. Go back and press Play to try again.')
  },60000)
 }
 watch()
 host.querySelector('#gameBack').onclick=leave
 menu.onclick=openMenu
 frame.onload=()=>{
  if(session!==sessionRef||sessionRef.failed)return
  const doc=frame.contentDocument
  const start=doc?.getElementById('play')
  if(!start||start.disabled)return failure('The city could not load. Go back and try again.')
  const hud=doc.getElementById('ui'),bar=doc.getElementById('lbar')
  const sync=()=>{
   if(session!==sessionRef||sessionRef.failed)return
   if(!hud.hidden){
    clearTimeout(sessionRef.timer)
    sessionRef.observer.disconnect()
    load.hidden=true;menu.hidden=false
    sessionRef.ready=true
    frame.contentWindow.focus()
    doc.getElementById('c').focus()
    return
   }
   if(start.textContent.includes('RETRY'))return failure(doc.getElementById('load').textContent)
   watch()
   const percent=Number(bar.getAttribute('aria-valuenow'))||0
   load.querySelector('progress').value=percent
   const step=doc.getElementById('load').textContent.trim().replace(/\s*\d+%$/, '')
   status.textContent=(step||'Loading…')+' '+percent+'%'
  }
  sessionRef.observer=new MutationObserver(sync)
  for(const el of [bar,hud,start,doc.getElementById('load')])sessionRef.observer.observe(el,{attributes:true,childList:true,subtree:true,characterData:true})
  doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.repeat&&!doc.querySelector('dialog[open]')&&!e.defaultPrevented){e.preventDefault();openMenu()}
  })
  start.click()
  sync()
 }
 frame.src='../index.html?game=1&sound=0'
 document.body.classList.add('inGame')
 document.body.append(host)
}
function leave(){
 if(!session)return
 const old=session;session=null
 clearTimeout(old.timer)
 old.observer?.disconnect()
 old.frame.contentDocument?.exitPointerLock?.()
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
