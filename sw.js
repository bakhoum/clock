/* Flip clock offline copy. Same version number as index.html (see VERSION). */
var VERSION='2026.12.18.2';
var CACHE='flipclock-'+VERSION;
var FILES=['./','./index.html'];

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    /* cache:'reload' skips the browser's own HTTP cache, so we always store the newest file */
    return Promise.all(FILES.map(function(u){
      return fetch(u,{cache:'reload'}).then(function(r){if(!r.ok)throw new Error(u);return c.put(u,r);});
    }));
  }).then(function(){return self.skipWaiting();}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k.indexOf('flipclock-')===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

/* Network first (always the newest page when online), saved copy when offline or slow. */
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var u=new URL(req.url);
  if(u.origin!==self.location.origin)return;
  var net=fetch(req.url,{cache:'no-cache'}).then(function(r){
    if(r&&r.ok){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(req.mode==='navigate'?u.pathname:req,copy);});}
    return r;
  });
  var wait=new Promise(function(res){setTimeout(function(){res(null);},4000);});
  e.respondWith(
    Promise.race([net.catch(function(){return null;}),wait]).then(function(r){
      if(r)return r;
      return caches.match(req,{ignoreSearch:true}).then(function(m){
        return m||caches.match('./index.html').then(function(i){return i||net;});
      });
    })
  );
});
