(()=>{
 const pane=document.createElement('aside');pane.id='chef-chat';pane.className='chef-chat';pane.hidden=true;
 pane.innerHTML='<div class="chat-head"><div><small>HERMÈS · VPS</small><h2>Chef BDD</h2></div><button class="ghost" id="chat-close" aria-label="Fermer la conversation">×</button></div><label for="chat-project">BDD concerné</label><select id="chat-project"></select><div id="chat-messages" class="chat-messages" aria-live="polite"></div><form id="chat-compose"><label for="chat-kind">Type de message</label><select id="chat-kind"><option value="work">Consigne ou correction</option><option value="question">Question</option><option value="validation">Commentaire sur une validation</option></select><label for="chat-text">Ton message</label><textarea id="chat-text" maxlength="20000" placeholder="Ajoute une consigne, pose une question ou demande une modification…" required></textarea><p class="hint">Le chef reçoit ton message et répartit les tâches. Les validations d’étapes restent dans le studio.</p><button class="primary" type="submit">Envoyer au chef</button><span id="chat-send-status" role="status"></span></form>';
 document.body.append(pane);const button=document.createElement('button');button.className='chat-toggle primary';button.textContent='Parler au chef';button.onclick=()=>open();document.body.append(button);
 const list=pane.querySelector('#chat-messages'),projects=pane.querySelector('#chat-project'),form=pane.querySelector('form');let current='',sent=false,fingerprint='';
 const draftKey=id=>'bdd-chat-draft-'+id;
 function retain(){if(current)sessionStorage.setItem(draftKey(current),pane.querySelector('#chat-text').value)}
 function select(id){retain();current=id;projects.value=id;pane.querySelector('#chat-text').value=sessionStorage.getItem(draftKey(id))||'';fingerprint='';draw()}
 function draw(){
  if(!state)return;
  const rows=state.runs||[];const options=rows.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}${r.closed?' · clôturé':''}</option>`).join('');
  if(projects.innerHTML!==options)projects.innerHTML=options;
  if(!rows.some(r=>r.id===current)){current=selected?.id||rows[0]?.id||'';fingerprint=''}projects.value=current;
  const run=rows.find(r=>r.id===current);form.querySelector('button').disabled=sent||!run||run.closed||!state.human_device?.authorized;
  const value=JSON.stringify(run?.messages||[])+Boolean(run?.closed);if(value===fingerprint)return;fingerprint=value;
  const nearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<80;
  list.innerHTML=!run?'<p class="hint">Crée ou ouvre un BDD dans le studio pour parler au chef dans le contexte de ce projet.</p>':!(run.messages||[]).length?'<p class="hint">Les messages de ce BDD et les réponses du chef apparaîtront ici.</p>':run.messages.map(m=>`<article class="chat-message user"><b>Toi · ${esc(m.kind==='question'?'question':m.kind==='validation'?'commentaire':'consigne')}</b><p>${esc(m.text)}</p></article><article class="chat-message assistant"><b>Chef BDD · ${esc(statusName(m.status==='queued'?'scheduled':m.status))}</b><p>${esc(m.reply||m.error||'Message enregistré. Le chef le traitera dans son cycle de travail.')}</p>${m.task_id?`<small>Mission ${esc(m.task_id)}</small>`:''}</article>`).join('');
  if(nearBottom)list.scrollTop=list.scrollHeight;
 }
 function open(id){pane.hidden=false;document.body.classList.add('chat-open');if(id)select(id);else if(selected?.id)select(selected.id);draw();pane.querySelector('#chat-text').focus()}
 window.BDDChat={open,refresh:draw};pane.querySelector('#chat-close').onclick=()=>{retain();pane.hidden=true;document.body.classList.remove('chat-open')};projects.onchange=()=>select(projects.value);pane.querySelector('#chat-text').oninput=retain;
 form.onsubmit=async e=>{e.preventDefault();const text=pane.querySelector('#chat-text').value.trim();if(!current||!text||sent)return;sent=true;draw();const status=pane.querySelector('#chat-send-status');status.textContent='Envoi…';
  try{await post('/api/message',{id:current,text,kind:pane.querySelector('#chat-kind').value});pane.querySelector('#chat-text').value='';sessionStorage.removeItem(draftKey(current));status.textContent='Message enregistré sur le VPS.';await refresh();fingerprint='';draw()}catch(error){status.textContent=error.message}finally{sent=false;draw()}
 };
 const originalRefresh=refresh;refresh=async function(){await originalRefresh();draw()};setInterval(draw,4000);
 document.addEventListener('click',e=>{const target=e.target.closest('[data-chat-project]');if(target)open(target.dataset.chatProject)});
})();
