// Bureau réutilisé d'Office 3D ; activité fournie par les vrais tableaux Hermès.
(()=>{
 const section=document.createElement('main');section.id='office';section.className='page wide office-page';
 section.innerHTML='<div class="office-head"><div><p class="eyebrow">TON ÉQUIPE EN DIRECT</p><h1>Dans le bureau.</h1><p>Un regard sur les agents, leurs missions et ce qui attend ton avis.</p></div><div class="office-counts" id="office-counts">Connexion au VPS…</div></div><div class="office-grid"><div><div class="office-scene" id="office-scene"><canvas id="office-canvas" aria-label="Bureau isométrique des agents Hermès"></canvas><div id="office-bubbles"></div><div class="office-tools"><button id="office-minus" aria-label="Dézoomer">−</button><button id="office-reset">Vue d’ensemble</button><button id="office-plus" aria-label="Zoomer">＋</button></div><div class="office-stamp" id="office-stamp"></div></div><div class="office-legend"><span><i class="working"></i>Travaille</span><span><i class="human"></i>Attend ton avis</span><span><i class="recent"></i>Activité récente</span><span><i class="rest"></i>Au repos</span><small>Glisser pour déplacer · molette pour zoomer</small></div><div class="office-roster" id="office-roster"></div></div><aside class="office-detail" id="office-detail"><p class="eyebrow">CHOISIS UN AGENT</p><h2>Qui fait quoi ?</h2><p>Clique sur un bureau, une bulle ou un nom pour voir la mission, le modèle et les sous-agents observés.</p></aside></div><p class="hint">Les tâches « en cours » viennent des cartes Hermès. Une activité récente de session est signalée séparément ; elle ne prouve pas qu’un agent travaille encore. Les pensées internes ne sont pas affichées.</p>';
 document.querySelector('#connections').after(section);
 const nav=document.querySelector('nav'),button=document.createElement('button');button.textContent='Le bureau';button.dataset.page='office';nav.insertBefore(button,nav.children[1]);button.onclick=()=>{page('office');load()};
 const E=window.BDDOfficeEngine,layer=document.querySelector('#office-bubbles');
 let canvas=document.querySelector('#office-canvas'),world=null,ctx=null;
 try{if(window.BDDWorld)world=window.BDDWorld.create(canvas)}catch(error){const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;console.warn('Bureau 3D indisponible : vue isométrique de secours.',error.message)}
 if(!world)ctx=canvas.getContext('2d');
 const roomLayer=document.createElement('div');roomLayer.className='office-rooms';document.querySelector('#office-scene').append(roomLayer);
 if(world){section.classList.add('world-office');canvas.setAttribute('aria-label','Bureau 3D des agents Hermès');document.querySelector('#office-scene').append(document.querySelector('#office-counts'));document.querySelector('.office-legend small').textContent='Glisser : tourner · Maj + glisser : déplacer · molette : zoomer'}
 let payload=null,entries=[],focus=null,view={zoom:1,panX:0,panY:0},frame=null,bubbleNodes=[],drag=null,moved=false,fetching=false,lastFrame=0;
 const status=s=>({working:'En cours',needs_you:'Attend ton avis',recent:'Activité récente',blocked:'Bloqué',queued:'Mission prête',idle:'Disponible',offline:'Au repos'})[s]||s;
 function choose(id){focus=id;section.classList.toggle('detail-open',!!id);renderDetail();renderRoster();renderBubbles()}
 function renderDetail(){
  const entry=entries.find(x=>x.profile===focus);if(!entry)return;
  const policy=(state?.models||[]).find(x=>x.agent===entry.profile),live=entry.tasks.find(x=>x.status==='running');
  document.querySelector('#office-detail').innerHTML=`<p class="eyebrow">${esc(entry.profile)}</p><h2>${esc(entry.display_name)}</h2><span class="office-status ${esc(entry.status)}">${esc(status(entry.status))}</span><p class="office-current">${esc(entry.bubble)}</p>${entry.project?`<p class="hint">Projet · ${esc(entry.project)}</p>`:''}${live?.model||policy?`<div class="office-model">${esc(live?.model||policy?.model)}<small>${esc(live?.provider||policy?.provider)}</small></div>`:''}${entry.human_wait?`<button class="primary" id="office-go-gate">Ouvrir la validation</button>`:''}<h3>Missions</h3>${entry.tasks.map(t=>`<div class="office-task"><b>${esc(t.title)} · ${esc(statusName(t.status))}</b><p>${esc(t.summary)}</p>${t.blocker?`<p class="waiting">${esc(t.blocker)}</p>`:''}${t.started_at?`<small>Début · ${new Date(t.started_at*1000).toLocaleString('fr-FR',{timeZone:'Europe/Paris'})}</small>`:''}<small>${esc(t.project)}</small></div>`).join('')||'<p class="hint">Aucune carte en cours ou en attente.</p>'}<h3>Sous-agents observés · ${entry.children.length}</h3>${entry.children.map(c=>`<div class="office-task"><b>${esc(c.label)}</b><small>${esc(c.model||'Modèle non renseigné')} · ${esc(c.state)}</small></div>`).join('')||'<p class="hint">Aucun sous-agent actif identifié pour ce profil.</p>'}<p class="hint">${entry.queued} mission(s) prête(s)${entry.blocked?' · mission bloquée':''} · informations en lecture seule</p>`;
  const gate=document.querySelector('#office-go-gate');if(gate)gate.onclick=()=>{selected=state.runs.find(x=>x.id===entry.human_wait.run);if(!selected)return toast('Recharge le suivi du projet.');step=({scope:3,design:2,delivery:5})[entry.human_wait.gate];render();page('studio')};
  if(world){const close=document.createElement('button');close.className='office-close';close.setAttribute('aria-label','Fermer le détail de l’agent');close.textContent='×';close.onclick=()=>choose(null);document.querySelector('#office-detail').prepend(close)}
 }
 function renderRoster(){document.querySelector('#office-roster').innerHTML=entries.map(e=>`<button class="agent-chip ${e.profile===focus?'selected':''}" data-agent="${esc(e.profile)}"><i class="${esc(e.status)}"></i>${esc(e.display_name)}<small>${esc(status(e.status))}</small></button>`).join('');document.querySelectorAll('[data-agent]').forEach(b=>b.onclick=()=>choose(b.dataset.agent))}
 function renderBubbles(){
  layer.replaceChildren();bubbleNodes=[];
  entries.forEach((entry,index)=>{
   if(!world&&!entry.busy&&!entry.blocked&&!entry.needs_you&&!entry.recent&&entry.profile!==focus)return;
   const bubble=document.createElement('button');bubble.className='agent-bubble '+entry.status+(entry.profile===focus?' selected':'');bubble.title=entry.display_name+' · '+entry.bubble+(entry.project?' · '+entry.project:'');bubble.setAttribute('aria-label',bubble.title);
   const name=document.createElement('strong');name.textContent=entry.display_name;const job=document.createElement('span');job.textContent=entry.bubble;const project=document.createElement('small');project.textContent=entry.project||status(entry.status);
   if(world)name.textContent=({'coordination-ecole':'Coordination','developpement-produit':'Développement','preparation-oral':'Présentations','recherche-solutions':'Recherche solutions'})[entry.profile]||entry.display_name;
   if(world&&!entry.busy&&!entry.blocked&&!entry.needs_you&&entry.profile!==focus){bubble.classList.add('compact');job.textContent=status(entry.status);project.hidden=true}
   bubble.append(name,job,project);bubble.onclick=()=>choose(entry.profile);layer.append(bubble);bubbleNodes.push({entry,index,node:bubble});
  });
 }
 async function load(){
  if(document.hidden||!section.classList.contains('active')||fetching)return;fetching=true;
  try{
   const r=await fetch('/api/office');if(!r.ok)throw Error('État des agents indisponible');payload=await r.json();entries=payload.entries;if(world)world.update(entries);
   document.querySelector('#office-counts').innerHTML=`<b>${entries.length}</b> agents <span>/</span> <b class="good">${payload.active}</b> au travail <span>/</span> <b class="waiting">${payload.needs_you}</b> attendent ton avis${payload.blocked?` <span>/</span> <b class="waiting">${payload.blocked}</b> bloqué(s)`:''}${payload.queued?` <span>/</span> <b>${payload.queued}</b> prête(s)`:''}`;
   document.querySelector('#office-stamp').textContent='Mis à jour à '+new Date(payload.at*1000).toLocaleTimeString('fr-FR')+' · toutes les 3 s';
   renderBubbles();renderRoster();if(focus)renderDetail();
  }catch(error){document.querySelector('#office-stamp').textContent='Connexion interrompue · l’état affiché peut être ancien';document.querySelector('#office-counts').textContent=error.message}
  finally{fetching=false}
 }
 function animate(now){
  requestAnimationFrame(animate);if(document.hidden||!section.classList.contains('active')||now-lastFrame<40)return;lastFrame=now;
  if(world){
   world.render(now/1000,focus);const rect=canvas.getBoundingClientRect();
   bubbleNodes.forEach(({entry,node})=>{const p=world.anchor(entry.profile);if(!p)return;node.style.left=p.x+'px';node.style.top=(p.y-7)+'px';node.hidden=!p.visible||p.x<0||p.x>rect.width||p.y<0||p.y>rect.height});
   const labels=world.labels();if(roomLayer.children.length!==labels.length){roomLayer.replaceChildren();labels.forEach(r=>{const label=document.createElement('div');label.className='office-room-label';roomLayer.append(label)})}
   labels.forEach((r,i)=>{const label=roomLayer.children[i];label.textContent=r.name+(r.count?' · '+r.count:'');label.style.left=r.x+'px';label.style.top=r.y+'px';label.hidden=!r.visible});return;
  }
  const rect=canvas.getBoundingClientRect(),dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1));if(!rect.width)return;
  const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  // A paused agent keeps a visible avatar at its desk, while its status remains "needs_you".
  const visual=entries.map(e=>({...e,stay_at_desk:true,busy:e.busy,online:e.online||e.needs_you||e.recent}));
  frame=E.drawFrame(canvas,ctx,visual,now/1000,entries.findIndex(e=>e.profile===focus),view);
  const lounged=visual.map((e,i)=>({e,i})).filter(x=>x.e.online&&!x.e.busy);
  bubbleNodes.forEach(({entry,index,node})=>{
   let pos;if(visual[index].stay_at_desk||visual[index].busy||!visual[index].online){const s=E.deskLayout(E.deskSlot(index,frame.layout.cols));pos=E.iso(s.cx,s.cy,s.headCz+s.headR,frame.scale)}
   else{const idx=lounged.findIndex(x=>x.i===index),slot=E.loungeSlot(idx,lounged.length,frame.layout.lounge),pose=E.loungePose(slot,entry.profile,now/1000);pos=E.iso(slot.x,slot.y,pose.head[2]+pose.headR,frame.scale)}
   const x=frame.ox+pos[0],y=frame.oy+pos[1]-25;node.style.left=x+'px';node.style.top=y+'px';node.hidden=x<0||x>rect.width||y<0||y>rect.height;
  });
 }
 canvas.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,panX:view.panX,panY:view.panY};moved=false;if(!world)canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(moved&&!world)view={...view,panX:drag.panX+dx,panY:drag.panY+dy}};
 canvas.onpointerup=e=>{drag=null;if(moved)return;const r=canvas.getBoundingClientRect();if(world){choose(world.pick(e.clientX-r.left,e.clientY-r.top));return}const i=E.hitTestDesks(entries,frame,e.clientX-r.left,e.clientY-r.top);if(i>=0)choose(entries[i].profile)};
 canvas.onpointercancel=()=>drag=null;
 function zoom(factor,x,y){if(world)return world.zoom(factor);const r=canvas.getBoundingClientRect();view=E.zoomAbout(r.width,r.height,E.sceneLayout(entries.length),view,view.zoom*factor,x??r.width/2,y??r.height/2)}
 if(!world)canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoom(Math.pow(1.0015,-e.deltaY),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 document.querySelector('#office-reset').onclick=()=>{if(world)world.reset();else view={zoom:1,panX:0,panY:0}};document.querySelector('#office-plus').onclick=()=>zoom(1.2);document.querySelector('#office-minus').onclick=()=>zoom(1/1.2);
 setInterval(load,3000);document.addEventListener('visibilitychange',load);requestAnimationFrame(animate);
 if(['bureau','office'].includes(new URLSearchParams(location.search).get('vue'))){page('office');load()}
})();
