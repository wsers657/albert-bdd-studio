// Calendar is read on a planning action; ordinary status refreshes do not probe Google.
(()=>{
 let choices=null;
 const originalCapture=capture,originalRender=render,originalLaunch=launch;
 capture=function(){originalCapture();const el=$('#deadline-event');if(el){draft.deadline_event=el.value;draft.deadline_label=el.selectedOptions[0]?.textContent||'';save()}};
 launch=async function(){if(!draft.deadline_event)return toast('Choisis ton passage BDD dans le calendrier scolaire.');return originalLaunch()};
 const date=t=>new Date(t*1000).toLocaleString('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
 function timeline(run){
  const plan=run.planning;if(!plan)return '<p class="waiting">Passage Calendar à sélectionner pour répartir les étapes.</p>';
  return `<section class="receipt" aria-label="Planning du BDD"><h2>Le travail jusqu’à ton passage</h2><p>${esc(plan.calendar_event.title)} · ${esc(plan.calendar_event.start)}${plan.calendar_event.all_day?' · heure non précisée':''}</p><p>${plan.inclusive_days} jours calendaires · heure de Paris</p>${plan.phases.map(p=>`<div class="file-row"><time>${esc(date(p.not_before))}</time><span>${esc(p.label)}</span></div>`).join('')}<p class="hint">Débuts au plus tôt. Les dépendances et tes validations restent obligatoires ; les agents ne valident jamais à ta place. Le chef répartit ses lots sur les jours disponibles.</p></section>`;
 }
 function fill(el){
  if(!el?.isConnected)return;
  el.innerHTML='<option value="">Sélectionner mon passage BDD…</option>'+(choices?.events||[]).map(x=>`<option value="${esc(x.id)}">${esc(x.title)} · ${esc(x.start)}${x.all_day?' · heure non précisée':''}</option>`).join('');
  el.value=draft.deadline_event||'';
  const note=$('#deadline-status');if(note)note.textContent=choices?.events?.length?'Choisis ton passage, pas le début du module ni une autre équipe. Aucun lancement automatique depuis Calendar.':choices?.connected?'Aucun événement BDD dans les 31 prochains jours de ton agenda scolaire. Vérifie son intitulé et sa date dans Calendar.':choices?.state||'Lecture du calendrier…';
 }
 async function load(){
  const el=$('#deadline-event');if(!el)return;
  try{const response=await fetch('/api/planning/options',{headers:humanHeaders()});const data=await response.json();if(!response.ok)throw Error(data.error||'Calendar indisponible');choices=data;fill(el)}catch(e){if($('#deadline-status'))$('#deadline-status').textContent=e.message}
 }
 render=function(){
  originalRender();
  if(selected){$('#panel').insertAdjacentHTML('beforeend',timeline(selected));return}
  if(step!==0)return;
  if(field===3){
   $('#field-body').insertAdjacentHTML('beforeend','<label for="deadline-event">Mon passage BDD · calendrier scolaire</label><select id="deadline-event" required><option>Lecture du calendrier…</option></select><p id="deadline-status" class="hint">Lecture du calendrier…</p><button id="deadline-refresh" class="text-btn">Recharger les passages</button>');
   if(choices)fill($('#deadline-event'));else load();
   $('#deadline-event').onchange=()=>capture();$('#deadline-refresh').onclick=load;
   const next=$('#next').onclick;$('#next').onclick=async()=>{capture();if(!draft.deadline_event)return toast('Sélectionne ta date de passage dans Calendar.');return next()};
  }
  if(field===4)$('#field-body').insertAdjacentHTML('beforeend',`<p class="receipt">Passage Calendar : ${esc(draft.deadline_label||'À sélectionner')}<br>Travail réparti jusqu’à la soutenance, avec revue et préparation orale avant ton passage.</p>`);
 };
 const previousActivity=renderActivity;
 renderActivity=function(){previousActivity();document.querySelectorAll('#activity-list .project').forEach((el,i)=>{const run=state.runs[i];if(run)el.insertAdjacentHTML('beforeend',timeline(run))})};
})();
