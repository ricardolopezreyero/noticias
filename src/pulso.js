// RLR · Ricardo López Reyero · Noticias CapitalTorreon · 19-dic-2026
// El aviso de las páginas (va al pie de cada una): una vista, el tiempo al salir, y compartir
export const PULSO_JS = `(function(){try{if(navigator.webdriver)return;var hoy=new Date(Date.now()-216e5).toISOString().slice(0,10),u=0,s=0;try{if(localStorage.getItem('pulso_dia')!==hoy){localStorage.setItem('pulso_dia',hoy);u=1}if(!sessionStorage.getItem('pulso_s')){sessionStorage.setItem('pulso_s','1');s=1}}catch(e){}
var m=location.pathname.split('/')[1]||'inicio',p={noticia:'noticia',temas:location.pathname.split('/')[2]?'tema':'temas',medios:location.pathname.split('/')[2]?'medio':'medios',reporteros:location.pathname.split('/')[2]?'reportero':'reporteros',papers:location.pathname.split('/')[2]?'paper':'papers',capital:'capital',buscar:'buscar',monitor:'monitor',notificaciones:'notificaciones',inicio:'inicio'}[m]||'otra',r='';try{r=document.referrer?new URL(document.referrer).hostname:''}catch(e){}
var manda=function(o){var b=JSON.stringify(o);if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/pulso',new Blob([b],{type:'application/json'}))))fetch('/api/pulso',{method:'POST',body:b,headers:{'content-type':'application/json'},keepalive:true}).catch(function(){})};
window.__pulso=function(e,k){manda({e:e,k:k})};
manda({e:'v',p:p,r:r,s:s,u:u,ref:/[?&]ref=/.test(location.search)?1:0});
var t0=Date.now(),vis=0,ult=document.visibilityState==='visible'?Date.now():0;document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){if(ult)vis+=Date.now()-ult;ult=0;if(vis>=1000)manda({e:'t',ms:vis});vis=0}else ult=Date.now()});
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.s-comp,.s-comp-autor,.s-copiar'))manda({e:'c',k:'toque'})},true)}catch(e){}})();`;

