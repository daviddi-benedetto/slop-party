// ?boot=hold: only the picture, for looking at it. ?boot=fail: the unhappy one. ?boot=show: the whole way into the menu, also in the test browser (which normally skips it).
const q=new URLSearchParams(location.search).get('boot'),boot=self.__boot,melt=import('./js/ui/boot.js').catch(e=>(console.error('boot.js',e.message),null));
if(q==='hold'||q==='fail'){melt.then(m=>m?.jokes());if(q==='fail')boot.fail(Error('testing the bad news'));else boot(.4,'Waking the bear');self.__ready=1}
else{melt.then(m=>m?.jokes());import('./js/main.js').then(()=>{const t=setInterval(()=>{if(!self.__ready)return;clearInterval(t);
 if(!self.__info){boot.fail(self.__why||'the start stopped half way');return}   // main.js sets __info only when everything stands
 melt.then(m=>{if(m)m.leave(navigator.webdriver&&q!=='show');else{document.getElementById('boot').remove();delete document.documentElement.dataset.boot}})},30)}).catch(e=>{console.error('start',e.stack||e);boot.fail(e)})}
