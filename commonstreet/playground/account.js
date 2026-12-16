const welcome=$('#welcome'), access=$('#access'), address=$('#address')
const modes=[...document.querySelectorAll('[data-mode]')]
const systemDark=matchMedia('(prefers-color-scheme: dark)')
let mode='system'
function paint(){
 document.documentElement.classList.toggle('dark',mode==='dark'||mode==='system'&&systemDark.matches)
 modes.forEach(button=>button.setAttribute('aria-pressed',button.dataset.mode===mode))
}
systemDark.addEventListener('change',paint)
for(const button of modes)button.onclick=()=>{
 mode=button.dataset.mode
 paint()
 localStorage.setItem('street-theme',mode)
}
function openProfile(email){
 const name=email.split('@')[0]
 $('#initial').textContent=name[0].toUpperCase()
 $('#username').textContent=name
 $('#emailText').textContent=email
 welcome.hidden=true
 enterApp()
}
$('#switchEmail').onclick=()=>{
 localStorage.removeItem('street-email')
 location.reload()
}
access.onsubmit=async event=>{
 event.preventDefault()
 const email=address.value.trim()
 const button=access.querySelector('button')
 button.disabled=true
 $('#accessError').textContent=''
 try{
  if(['localhost','127.0.0.1'].includes(location.hostname)){
   const res=await fetch('/early-access',{method:'POST',body:email})
   if(res.status!==204 && ![404,405,501].includes(res.status))throw Error()
  }
  localStorage.setItem('street-email',email)
  openProfile(email)
 }catch{
  $('#accessError').textContent='Couldn’t save your email. Check your connection and browser storage, then try again.'
 }finally{button.disabled=false}
}
try{
 mode=localStorage.getItem('street-theme')||'system'
 paint()
 versions=JSON.parse(localStorage.getItem('street-demo')||'null')??structuredClone(seed)
 if(!Array.isArray(versions))throw Error()
 const email=localStorage.getItem('street-email')
 if(email)openProfile(email)
}catch{
 $('#accessError').textContent='Your browser saves are unavailable. Check site storage and reload.'
 access.querySelector('button').disabled=true
}
