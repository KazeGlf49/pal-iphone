self.addEventListener('push',e=>e.waitUntil((async()=>{
 const counts=e.data.json()
 if(counts.length!==4||!counts.every(Number.isSafeInteger))throw Error()
 await self.registration.showNotification('P.A.L.',{body:'Votre bilan est disponible.',tag:'pal'})
 await (await caches.open('pal-v1')).put(new URL('./last',self.registration.scope),new Response(JSON.stringify({time:Date.now(),counts})))
 for(const c of await clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage('refresh')
})()))
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
 const list=await clients.matchAll({type:'window',includeUncontrolled:true})
 const c=list.find(x=>x.url.startsWith(self.registration.scope))
 if(c){await c.focus();c.postMessage('refresh')}else await clients.openWindow(self.registration.scope)
 })())
})
