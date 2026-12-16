const statusEl=document.querySelector('#statusBox'), enableBtn=document.querySelector('#enable'), copyBtn=document.querySelector('#copyKey')
async function render(){
 const response=await (await caches.open('pal-v1')).match('./last')
 if(!response)return
 const {time,counts}=await response.json()
 const panel=document.querySelector('#report')
 panel.innerHTML='<small></small><br><strong></strong> non lus<p></p>'
 panel.querySelector('small').textContent='Bilan reçu le '+new Date(time).toLocaleString('fr-FR')
 panel.querySelector('strong').textContent=counts.reduce((a,b)=>a+b,0)
 ;['Réponse possible','À vérifier','Listes ou publicités','Autres'].forEach((label,i)=>{
 const row=document.createElement('div'),num=document.createElement('b')
 row.textContent=label;num.textContent=counts[i];row.append(num);panel.append(row)})
}
let reg
async function start(){
 if(!(navigator.standalone||matchMedia('(display-mode: standalone)').matches))return
 if(!('PushManager' in window)||!('Notification' in window)){statusEl.textContent='Vérifiez la version iOS et les réglages de notification.';return}
 await navigator.serviceWorker.register('./sw.js')
 reg=await navigator.serviceWorker.ready
 navigator.serviceWorker.addEventListener('message',render)
 window.addEventListener('pageshow',render)
 document.addEventListener('visibilitychange',render)
 await render()
 if(await reg.pushManager.getSubscription() && localStorage.palSecret)paired()
 else{enableBtn.hidden=false;statusEl.textContent='Autorisez les alertes, puis associez le programme privé.'}
}
function paired(){
 enableBtn.hidden=true;copyBtn.hidden=false
 statusEl.textContent='Notifications autorisées. Le code est réservé au secret PAL_PUSH de votre dépôt privé.'
}
enableBtn.onclick=async()=>{
 try{
 if(await Notification.requestPermission()!=='granted'){statusEl.textContent='Autorisez P.A.L. dans Réglages → Notifications.';return}
 enableBtn.disabled=true
 const old=await reg.pushManager.getSubscription()
 if(old)await old.unsubscribe()
 const key=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 const pub=await crypto.subtle.exportKey('raw',key.publicKey)
 const priv=await crypto.subtle.exportKey('jwk',key.privateKey)
 const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pub})
 localStorage.palSecret=btoa(JSON.stringify({sub,priv:priv.d,pub:btoa(String.fromCharCode(...new Uint8Array(pub))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}))
 paired()
 }catch{enableBtn.disabled=false;statusEl.textContent='Échec de l’activation. Vérifiez la connexion et les autorisations puis réessayez.'}
}
copyBtn.onclick=async()=>{
 try{await navigator.clipboard.writeText(localStorage.palSecret);statusEl.textContent='Code copié. Collez-le uniquement dans PAL_PUSH.'}
 catch{statusEl.textContent='Copie impossible. Réessayez depuis l’icône P.A.L.'}
}
start().catch(()=>statusEl.textContent='Initialisation impossible. Vérifiez la connexion et rouvrez P.A.L.')
