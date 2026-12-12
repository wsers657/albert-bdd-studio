// Commandes de suivi reliées aux cartes Hermès et à leur arrêt natif.
const originalActivity = renderActivity;
const originalTeams=renderTeams;
renderTeams=function(){
 originalTeams();
 document.querySelectorAll('#team-grid .team-card').forEach((el,i)=>{
  const team=state.teams[i],policy=(state.models||[]).find(x=>x.agent===team.lead);
  if(policy){const p=document.createElement('p');p.className='hint';p.textContent=policy.model+' · '+policy.provider;el.querySelector('.leader').append(p)}
 });
 const root=(state.models||[]).find(x=>x.agent==='chef-bdd');
 if(root){const n=document.querySelector('#team .root-node p');if(n)n.textContent='Coordination et arbitrages · '+root.model+' via '+root.provider}
};
renderActivity=function(){
 originalActivity();
 document.querySelectorAll('#activity-list .project').forEach((el,i)=>{
  const run=state.runs[i];if(!run)return;
  const stop=el.querySelector('[data-close]');
  if(stop){stop.textContent='Arrêter le BDD';stop.onclick=async()=>{
   if(!confirm('Arrêter les agents de ce BDD et ses prochaines vérifications ? Les fichiers produits sont conservés.'))return;
   stop.disabled=true;stop.textContent='Arrêt en cours…';
   try{await post('/api/close',{id:run.id});await refresh();toast('BDD arrêté. Ses cartes et ses travailleurs ont été archivés.')}catch(e){toast(e.message);stop.disabled=false;stop.textContent='Réessayer l’arrêt'}
  }}
  if(run.closed)return;
  const talk=document.createElement('button');talk.className='primary';talk.textContent='Parler au chef';talk.style.marginTop='16px';talk.onclick=()=>window.BDDChat.open(run.id);el.append(talk);
 });
};
