(()=>{
 const pane=document.createElement('aside');pane.id='chef-chat';pane.className='chef-chat';pane.hidden=true;
 pane.innerHTML='<div class="chat-head"><div><small>HERMÈS · VPS</small><h2>Chef BDD</h2></div><button class="ghost" id="chat-close" aria-label="Fermer la conversation">×</button></div><label for="chat-project">BDD concerné</label><select id="chat-project"></select><div id="chat-messages" class="chat-messages" aria-live="polite"></div><form id="chat-compose"><label for="chat-kind">Type de message</label><select id="chat-kind"><option value="work">Consigne ou correction</option><option value="question">Question</option><option value="validation">Commentaire sur une validation</option></select><label for="chat-text">Ton message</label><textarea id="chat-text" maxlength="20000" placeholder="Ajoute une consigne, pose une question ou demande une modification…" required></textarea><p class="hint">Le chef reçoit ton message et répartit les tâches. Les validations d’étapes restent dans le studio.</p><button class="primary" type="submit">Envoyer au chef</button><span id="chat-send-status" role="status"></span></form>';
 document.body.append(pane);const button=document.createElement('button');button.className='chat-toggle primary';button.textContent='Parler au chef';button.onclick=()=>open();document.body.append(button);
 const list=pane.querySelector('#chat-messages'),projects=pane.querySelector('#chat-project'),form=pane.querySelector('form');let current='',sent=false,fingerprint='';
 const editor=pane.querySelector('#chat-text'),kind=pane.querySelector('#chat-kind'),submit=form.querySelector('button'),status=pane.querySelector('#chat-send-status');
 const editBar=document.createElement('div');editBar.hidden=true;editBar.className='hint';
 editBar.innerHTML='Correction de la consigne refusée <button type="button" class="ghost">Annuler</button>';
 form.insertBefore(editBar,editor);
 const edits=new Map();
 const draftKey=id=>'bdd-chat-draft-'+id;
 function retain(){
  const edit=edits.get(current);
  if(edit)edit.text=editor.value;
  else if(current)sessionStorage.setItem(draftKey(current),editor.value);
 }
 function loadComposer(){
  const edit=edits.get(current);
  editor.value=edit?edit.text:(sessionStorage.getItem(draftKey(current))||'');
  editBar.hidden=!edit;kind.disabled=sent||!!edit;
  if(edit)kind.value='work';
  submit.textContent=edit?'Envoyer la correction':'Envoyer au chef';
  status.textContent='';
 }
 function select(id){
  if(sent)return;
  retain();current=id;projects.value=id;loadComposer();fingerprint='';draw()
 }
 editBar.querySelector('button').onclick=()=>{
  if(sent)return;
  const previous=edits.get(current)?.previous;
  edits.delete(current);loadComposer();if(previous)kind.value=previous;editor.focus()
 };
 list.addEventListener('click',e=>{
  const id=e.target.closest('[data-fix]')?.dataset.fix;
  if(!id||sent||!state?.human_device?.authorized)return;
  const m=state.runs.find(r=>r.id===current&&!r.closed)?.messages.find(x=>x.id===id);
  if(!m||m.kind!=='work'||m.cycle?.phase!=='refused')return;
  const editing=edits.get(current);
  if(editing&&editing.id!==id){status.textContent='Annule la correction en cours avant d’en ouvrir une autre.';return}
  retain();
  if(!editing)edits.set(current,{id,text:m.text,previous:kind.value});
  loadComposer();editor.focus()
 });
 function draw(){
  if(!state)return;
  const rows=state.runs||[];const options=rows.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}${r.closed?' · clôturé':''}</option>`).join('');
  if(projects.innerHTML!==options)projects.innerHTML=options;
  if(!rows.some(r=>r.id===current)){retain();current=rows.find(r=>r.id===selected?.id)?.id||rows[0]?.id||'';loadComposer();fingerprint=''}projects.value=current;
  const run=rows.find(r=>r.id===current);const before=run?.brief&&!run.brief.approved;submit.textContent=before?'Reprendre le cadrage':edits.has(current)?'Envoyer la correction':'Envoyer au chef';projects.disabled=sent;editor.disabled=sent;kind.disabled=sent||edits.has(current);submit.disabled=sent||!run||run.closed||!state.human_device?.authorized;
  const value=JSON.stringify(run?.messages||[])+Boolean(run?.closed)+Boolean(state.human_device?.authorized);if(value===fingerprint)return;fingerprint=value;
  const nearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<80;
  list.innerHTML=!run?'<p class="hint">Crée ou ouvre un BDD dans le studio pour parler au chef dans le contexte de ce projet.</p>':!(run.messages||[]).length?'<p class="hint">Les messages de ce BDD et les réponses du chef apparaîtront ici.</p>':run.messages.map(m=>`<article class="chat-message user"><b>Toi · ${esc(m.kind==='question'?'question':m.kind==='validation'?'commentaire':'consigne')}</b><p>${esc(m.text)}</p></article><article class="chat-message assistant"><b>Chef BDD · ${esc(statusName(m.status==='queued'?'scheduled':m.status))}</b><p>${esc(m.reply||m.error||'Message enregistré. Le chef le traitera dans son cycle de travail.')}</p>${m.task_id?`<small>Mission ${esc(m.task_id)}</small>`:''}${m.kind==='work'&&m.cycle?.phase==='refused'&&!run.closed&&state.human_device?.authorized?`<button type="button" class="ghost" data-fix="${esc(m.id)}">Corriger cette consigne</button>`:''}</article>`).join('');
  if(nearBottom)list.scrollTop=list.scrollHeight;
 }
 function open(id){pane.hidden=false;document.body.classList.add('chat-open');if(id)select(id);else if(selected?.id)select(selected.id);draw();pane.querySelector('#chat-text').focus()}
 window.BDDChat={open,refresh:draw};pane.querySelector('#chat-close').onclick=()=>{retain();pane.hidden=true;document.body.classList.remove('chat-open')};projects.onchange=()=>select(projects.value);pane.querySelector('#chat-text').oninput=retain;
 form.onsubmit=async e=>{
  e.preventDefault();
  const id=current,text=editor.value.trim(),edit=edits.get(id);
  if(!id||!text||sent||submit.disabled)return;
  const target=state.runs.find(r=>r.id===id);
   if(target?.brief&&!target.brief.approved){
     selected=target;step=0;render();page('studio');pane.querySelector('#chat-close').click();
     const entry=$('#idea-feedback');if(entry){entry.value=[entry.value,text].filter(Boolean).join('\n');entry.dispatchEvent(new Event('input'));entry.focus();sessionStorage.removeItem(draftKey(id));editor.value='';toast('Relis ta réponse puis envoie-la au chef.')}return
   }
   sent=true;draw();status.textContent='Envoi…';
  let accepted=false;
  try{
   await post('/api/message',{id,text,kind:edit?'work':kind.value,...(edit?{replaces:edit.id}:{})});
   accepted=true;
   if(edit)edits.delete(id);else sessionStorage.removeItem(draftKey(id));
   if(current===id){loadComposer();if(edit)kind.value=edit.previous}
   status.textContent=edit?'Correction enregistrée. Le chef reprend la consigne.':'Message enregistré sur le VPS.';
   await refresh();fingerprint='';draw()
  }catch(error){status.textContent=accepted?'Message reçu. Actualisation en attente.':error.message}
  finally{sent=false;draw()}
 };
 const originalRefresh=refresh;refresh=async function(){await originalRefresh();draw()};setInterval(draw,4000);
 document.addEventListener('click',e=>{const target=e.target.closest('[data-chat-project]');if(target)open(target.dataset.chatProject)});
})();
