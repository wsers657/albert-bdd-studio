// Private Office Planner, replacing the former visual scene while retaining live data.
(()=>{
 const section=document.createElement('main');section.id='office';section.className='page wide office-page';
 section.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0"><h1 style="font-size:20px;margin:0">Bureau Hermès</h1><span id="planner-status" role="status">Chargement du bureau privé…</span></div><iframe id="hermes-office-frame" title="Bureau Hermès — aménagement et agents en direct" sandbox="allow-scripts allow-downloads allow-modals" style="width:100%;height:calc(100vh - 135px);min-height:600px;border:0;border-radius:20px;background:#a9cfcc"></iframe>';
 document.querySelector('#connections').after(section);
 const nav=document.querySelector('nav'),button=document.createElement('button');button.textContent='Le bureau';button.dataset.page='office';nav.insertBefore(button,nav.children[1]);
 const iframe=section.querySelector('iframe'),status=section.querySelector('#planner-status'),channel=crypto.randomUUID();
 let opened=false,fetching=false,ready=false;
 const reply=(type,data={})=>iframe.contentWindow?.postMessage({channel,type,...data},'*');
 async function update(){
  if(document.hidden||!ready||!section.classList.contains('active')||fetching)return;fetching=true;
  try{const response=await fetch('/api/office/layout',{headers:window.BDDClient.headers()});if(!response.ok)throw Error('Connexion au VPS indisponible');const payload=await response.json();reply('state',{payload});status.textContent=payload.activity.entries.length+' agents · '+payload.activity.active+' au travail · sauvegarde VPS';}
  catch(e){status.textContent=e.message;reply('connection-error')}
  finally{fetching=false}
 }
 button.onclick=async()=>{
  page('office');if(opened){update();return}opened=true;
  try{const response=await fetch('/api/office/document',{headers:window.BDDClient.headers()});if(!response.ok)throw Error('Bureau privé indisponible');const doc=await response.json();iframe.srcdoc=doc.html.replaceAll('__HERMES_OFFICE_CHANNEL__',channel)}
  catch(e){opened=false;status.textContent=e.message}
 };
 addEventListener('message',async event=>{
  const m=event.data;if(event.source!==iframe.contentWindow||event.origin!=='null'||!m||m.channel!==channel)return;
  if(m.type==='ready'){ready=true;update()}
  else if(m.type==='save-layout'){
   try{const result=await post('/api/office/layout',{revision:m.revision,pack:m.pack});reply('saved',{requestId:m.requestId,result});status.textContent='Bureau enregistré sur le VPS'}
   catch(e){reply('saved',{requestId:m.requestId,error:e.message});status.textContent=e.message}
  }else if(m.type==='open-chat'){
   // Studio messages retain the established route to the chief; native Hermes
   // opens the selected specialist directly through its own host API.
   if(m.profile==='chef-bdd'&&typeof window.BDDChat?.open==='function')window.BDDChat.open();
   else toast('Dans Hermès, ouvre le profil « '+String(m.profile||'').slice(0,80)+' ». Les profils sont disponibles sur le VPS.');
  }
 });
 setInterval(update,3000);
 if(new URLSearchParams(location.search).get('vue')==='bureau')button.click();
})();
