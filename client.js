(()=>{
 const remote=Boolean(window.BDD_STUDIO_CONFIG?.apiBase),base=(window.BDD_STUDIO_CONFIG?.apiBase||'').replace(/\/$/,'');
 const storage=remote?sessionStorage:localStorage,keyName=remote?'albert-bdd-studio-access':'bdd-human-key';
 const hash=new URLSearchParams(location.hash.slice(1));
 if(hash.has('validation')){storage.setItem(keyName,hash.get('validation'));history.replaceState(null,'',location.pathname+location.search)}
 const headers=()=>({'X-BDD-Human-Key':storage.getItem(keyName)||''});
 const nativeFetch=window.fetch.bind(window);
 function dialog(){
  if(document.querySelector('#studio-access'))return;
  const d=document.createElement('dialog');d.id='studio-access';
  d.innerHTML='<form method="dialog"><h2>Connexion au studio</h2><p>Ouvre le studio depuis ton raccourci sécurisé. Sur un autre appareil, utilise ta clé personnelle de connexion.</p><label for="studio-access-key">Clé de connexion</label><input id="studio-access-key" type="password" autocomplete="off" required><p class="hint">La clé reste dans cet onglet. Elle ne figure pas dans le dépôt GitHub.</p><div class="panel-foot"><button class="primary">Se connecter</button></div></form>';
  document.body.append(d);d.showModal();
  d.querySelector('form').onsubmit=e=>{e.preventDefault();storage.setItem(keyName,d.querySelector('input').value.trim());d.close();d.remove();window.refresh?.().then(()=>window.render?.()).catch(()=>dialog())};
 }
 window.BDDClient={headers,base,remote,connect:dialog};
 window.fetch=async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url,location.href);
  if(remote&&url.origin===location.origin&&url.pathname.startsWith('/api/')){
   const h=new Headers(init.headers||{});for(const [k,v] of Object.entries(headers()))h.set(k,v);
   const response=await nativeFetch(base+url.pathname+url.search,{...init,headers:h,credentials:'omit',cache:'no-store'});
   if(response.status===401)dialog();return response;
  }
  return nativeFetch(input,init);
 };
 document.addEventListener('click',async e=>{
  const a=e.target.closest('a[href]');if(!remote||!a)return;const u=new URL(a.href,location.href);
  if(u.origin!==location.origin||!['/api/file','/api/handoff'].includes(u.pathname))return;
  e.preventDefault();try{
   const r=await fetch(u.pathname+u.search);if(!r.ok){const err=await r.json();throw Error(err.error||'Téléchargement indisponible')}
   const blob=await r.blob(),link=document.createElement('a');link.href=URL.createObjectURL(blob);
   link.download=u.pathname==='/api/handoff'?'Passation-Claude-PowerPoint.zip':(u.searchParams.get('path')?.split(/[\\/]/).pop()||'document');
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch(err){window.toast?.(err.message)}
 });
 document.addEventListener('DOMContentLoaded',()=>{
  if(remote&&!storage.getItem(keyName))dialog();
  const b=document.createElement('button');b.className='subtle';b.textContent='Connexion';b.onclick=dialog;document.querySelector('header').append(b);
 });
})();
