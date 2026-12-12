// Real native history, scoped to the selected school case. No model calls on refresh.
(()=>{
 const original=renderActivity,expanded=new Set(),cache=new Map(),pending=new Set(),opened=new Set();
 const date=t=>t?new Date(t*1000).toLocaleString('fr-FR',{timeZone:'Europe/Paris'}):'—';
 const duration=n=>n==null?'—':Math.floor(n/60)+' min '+Math.floor(n%60)+' s';
 const task=t=>`<details data-report-detail="${esc(t.id)}" ${expanded.has(t.id)?'open':''}><summary><strong>${esc(t.assignee)} · ${esc(t.title)}</strong> — ${esc(statusName(t.status))} · ${t.issues.length} problème(s)</summary><p>Début : ${date(t.started_at)} · Fin : ${date(t.completed_at)} · ${duration(t.duration_seconds)}</p><p class="hint">Carte : ${esc(t.provider_override||t.provider)}/${esc(t.model_override||t.model)} · ${t.attempts.length} tentative(s)</p><p style="white-space:pre-wrap">${esc(t.summary||'Pas encore de synthèse enregistrée.')}</p>${t.issues.length?'<h4>Problèmes observés</h4>'+t.issues.map(i=>`<p class="waiting">${date(i.at)} · ${esc(i.kind)}<br>${esc(i.message)}</p>`).join(''):'<p class="hint">Aucun problème remonté dans les traces collectées.</p>'}${t.attempts.length?'<h4>Tentatives</h4>'+t.attempts.map(a=>`<p class="hint">#${a.id} · ${esc(a.profile)} · ${date(a.started_at)} → ${date(a.ended_at)} · ${esc(a.outcome||a.status)}<br>${esc(a.summary||'')}</p>`).join(''):''}</details>`;
 function draw(id){
  const el=document.querySelector('[data-report-body="'+id+'"]'),d=cache.get(id);if(!el)return;
  if(!d){el.textContent=pending.has(id)?'Lecture des événements Hermès…':'Rapport indisponible.';return}
  el.innerHTML=`<p class="hint">Horaires Europe/Paris · ${esc(d.coverage)}</p><h3>Historique par agent</h3>${d.tasks.map(task).join('')}<h3>Rapports arrêtés à chaque revue</h3>${d.reviews.length?d.reviews.map(r=>`<details data-report-detail="${esc(r.id)}" ${expanded.has(r.id)?'open':''}><summary>${esc(r.title)} · ${date(r.at)} · ${esc(r.outcome)}</summary>${fileLink({id},r.path,'Télécharger le rapport de cette revue')}${r.tasks.map(t=>task({...t,duration_seconds:t.started_at&&t.completed_at?t.completed_at-t.started_at:null})).join('')}</details>`).join(''):'<p>Aucune revue terminée. L’historique ci-dessus est déjà disponible.</p>'}`;
  el.querySelectorAll('[data-report-detail]').forEach(x=>x.ontoggle=()=>{if(x.open)expanded.add(x.dataset.reportDetail);else expanded.delete(x.dataset.reportDetail)});
 }
 async function load(id){
  if(pending.has(id))return;pending.add(id);draw(id);
  try{const response=await fetch('/api/reports?run='+encodeURIComponent(id));const data=await response.json();if(!response.ok)throw Error(data.error||'Rapport indisponible');cache.set(id,data);draw(id)}catch(e){const target=document.querySelector('[data-report-body="'+id+'"]');if(target)target.textContent=e.message}finally{pending.delete(id)}
 }
 renderActivity=function(){
  original();
  document.querySelectorAll('#activity-list [data-open]').forEach(button=>{
   const id=button.dataset.open,article=button.closest('article'),section=document.createElement('section');section.className='receipt';
   section.innerHTML=`<button class="ghost" data-show-report="${id}">Rapports de revue et historique des agents</button><div data-report-body="${id}" ${opened.has(id)?'':'hidden'}></div>`;article.append(section);
   section.querySelector('button').onclick=()=>{const body=section.querySelector('[data-report-body]');body.hidden=!body.hidden;if(body.hidden)opened.delete(id);else{opened.add(id);load(id)}};
   if(opened.has(id)){draw(id);load(id)}
  });
 };
 if(state)renderActivity();
})();

