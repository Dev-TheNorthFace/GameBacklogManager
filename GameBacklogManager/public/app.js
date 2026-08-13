const $ = id => document.getElementById(id);
const state = { games: [], meta: { statuses: [], platforms: [], genres: [] }, stats: null, quick: { favorite: '', wishlist: '' } };
const els = Object.fromEntries(['gamesGrid','stats','emptyState','resultCount','searchInput','platformFilter','statusFilter','genreFilter','sortFilter','gameDialog','gameForm','dialogTitle','gameId','title','platform','status','genre','developer','releaseYear','hoursPlayed','completionPercent','trophiesEarned','trophiesTotal','rating','priority','favorite','wishlist','tags','notes','coverUrl','startedAt','completedAt','formError','completionRate','completionBar','statusBreakdown','platformChart','platformSuggestions','genreSuggestions','confirmDialog','confirmTitle','confirmText','toast'].map(id=>[id,$(id)]));

async function api(url, options={}) {
  const res = await fetch(url, { headers: {'Content-Type':'application/json'}, ...options });
  if (res.status === 204) return null;
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || 'Une erreur est survenue.');
  return data;
}
const esc = v => String(v ?? '').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const fmt = n => new Intl.NumberFormat('fr-CA',{maximumFractionDigits:1}).format(Number(n)||0);
function toast(msg){ els.toast.textContent=msg; els.toast.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>els.toast.classList.remove('show'),2200); }
function tagsArray(value=''){ return String(value).split(',').map(s=>s.trim()).filter(Boolean).slice(0,5); }
function statusIcon(s){ return ({'Backlog':'◷','En cours':'▶','Terminé':'✓','100 %':'◆','En pause':'Ⅱ','Abandonné':'×'})[s] || '•'; }

function renderStats(s){
  els.stats.innerHTML = [
    ['🎮','Jeux',s.total,'collection'],['✓','Terminés',s.completed,`${s.completion}% du total`],['⏱','Heures',fmt(s.hours),'temps joué'],['🏆','Trophées',`${s.trophies_earned}/${s.trophies_total}`,'progression'],['★','Note moyenne',s.avg_rating?`${Number(s.avg_rating).toFixed(1)}/10`:'—',`${s.favorites} favoris`]
  ].map(x=>`<article class="stat"><div class="stat-top"><span>${x[1]}</span><span class="stat-icon">${x[0]}</span></div><strong>${x[2]}</strong><small>${x[3]}</small></article>`).join('');
  els.completionRate.textContent=`${s.completion}%`;
  els.completionBar.style.width=`${s.completion}%`;
  els.statusBreakdown.innerHTML=s.byStatus.map(r=>`<span class="status-chip">${statusIcon(r.status)} ${esc(r.status)} · ${r.count}</span>`).join('') || '<span class="status-chip">Aucune donnée</span>';
  const max=Math.max(1,...s.byPlatform.map(r=>r.count));
  els.platformChart.innerHTML=s.byPlatform.map(r=>`<div class="bar-row"><span class="bar-name" title="${esc(r.platform)}">${esc(r.platform)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round(r.count/max*100)}%"></div></div><strong>${r.count}</strong></div>`).join('') || '<span class="subtitle">Aucune plateforme</span>';
}

function card(game){
  const trophy=game.trophies_total?`${game.trophies_earned}/${game.trophies_total}`:'—';
  const rating=game.rating==null?'—':`${Number(game.rating).toFixed(1)}/10`;
  const cover=game.cover_url?`<img src="${esc(game.cover_url)}" alt="${esc(game.title)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'cover-placeholder',textContent:'🎮'}))">`:'<div class="cover-placeholder">🎮</div>';
  const subtitle=[game.developer,game.release_year,game.genre].filter(Boolean).map(esc).join(' · ') || 'Aucune information supplémentaire';
  return `<article class="game-card" data-id="${game.id}">
    <div class="cover">${cover}<div class="quick-actions"><button data-toggle="favorite" class="${game.favorite?'on':''}" title="Favori">★</button><button data-toggle="wishlist" class="${game.wishlist?'on':''}" title="Wishlist">♡</button></div></div>
    <div class="game-body">
      <div class="title-row"><h3>${esc(game.title)}</h3><span class="badge">${statusIcon(game.status)} ${esc(game.status)}</span></div>
      <p class="subline">${subtitle}</p>
      <div class="progress-line"><div class="mini-progress"><span style="width:${game.completion_percent}%"></span></div><small>${game.completion_percent}%</small></div>
      <div class="game-meta"><span>🕹 ${esc(game.platform)}</span><span>⏱ ${fmt(game.hours_played)} h</span><span>🏆 ${trophy}</span><span>⭐ ${rating}</span></div>
      <div class="tags">${tagsArray(game.tags).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
      <div class="card-actions"><button data-edit>Modifier</button><button data-delete class="delete" title="Supprimer">🗑</button></div>
    </div>
  </article>`;
}

function buildParams(){
  const p=new URLSearchParams();
  [['search',els.searchInput.value.trim()],['platform',els.platformFilter.value],['status',els.statusFilter.value],['genre',els.genreFilter.value],['sort',els.sortFilter.value],['favorite',state.quick.favorite],['wishlist',state.quick.wishlist]].forEach(([k,v])=>v&&p.set(k,v));
  return p;
}
async function loadGames(){ state.games=await api(`/api/games?${buildParams()}`); els.gamesGrid.innerHTML=state.games.map(card).join(''); els.emptyState.classList.toggle('hidden',state.games.length>0); els.resultCount.textContent=`${state.games.length} jeu${state.games.length!==1?'x':''}`; }
async function loadMeta(){ state.meta=await api('/api/games/meta'); fillSelect(els.platformFilter,state.meta.platforms,'Toutes les plateformes'); fillSelect(els.genreFilter,state.meta.genres,'Tous les genres'); fillSelect(els.statusFilter,state.meta.statuses,'Tous les statuts'); els.status.innerHTML=state.meta.statuses.map(s=>`<option>${esc(s)}</option>`).join(''); els.platformSuggestions.innerHTML=state.meta.platforms.map(s=>`<option value="${esc(s)}">`).join(''); els.genreSuggestions.innerHTML=state.meta.genres.map(s=>`<option value="${esc(s)}">`).join(''); }
function fillSelect(el,values,label){ const selected=el.value; el.innerHTML=`<option value="">${label}</option>`+values.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join(''); if(values.includes(selected)) el.value=selected; }
async function loadStats(){ state.stats=await api('/api/games/stats'); renderStats(state.stats); }
async function refresh(){ await Promise.all([loadGames(),loadStats(),loadMeta()]); }

function resetForm(){ els.gameForm.reset(); els.gameId.value=''; els.status.value='Backlog'; els.priority.value='3'; els.hoursPlayed.value='0'; els.completionPercent.value='0'; els.trophiesEarned.value='0'; els.trophiesTotal.value='0'; els.formError.classList.add('hidden'); }
function openCreate(){ resetForm(); els.dialogTitle.textContent='Ajouter un jeu'; els.gameDialog.showModal(); }
function openEdit(game){ resetForm(); els.gameId.value=game.id; for(const [el,key] of [[els.title,'title'],[els.platform,'platform'],[els.status,'status'],[els.genre,'genre'],[els.developer,'developer'],[els.releaseYear,'release_year'],[els.hoursPlayed,'hours_played'],[els.completionPercent,'completion_percent'],[els.trophiesEarned,'trophies_earned'],[els.trophiesTotal,'trophies_total'],[els.rating,'rating'],[els.priority,'priority'],[els.tags,'tags'],[els.notes,'notes'],[els.coverUrl,'cover_url'],[els.startedAt,'started_at'],[els.completedAt,'completed_at']]) el.value=game[key]??''; els.favorite.checked=!!game.favorite; els.wishlist.checked=!!game.wishlist; els.dialogTitle.textContent='Modifier le jeu'; els.gameDialog.showModal(); }
function payload(){ return {title:els.title.value,platform:els.platform.value,status:els.status.value,genre:els.genre.value,developer:els.developer.value,release_year:els.releaseYear.value,hours_played:els.hoursPlayed.value,completion_percent:els.completionPercent.value,trophies_earned:els.trophiesEarned.value,trophies_total:els.trophiesTotal.value,rating:els.rating.value,priority:els.priority.value,favorite:els.favorite.checked,wishlist:els.wishlist.checked,tags:els.tags.value,notes:els.notes.value,cover_url:els.coverUrl.value,started_at:els.startedAt.value,completed_at:els.completedAt.value}; }
function confirmBox(title,text){ return new Promise(resolve=>{ els.confirmTitle.textContent=title; els.confirmText.textContent=text; els.confirmDialog.showModal(); const done=v=>{els.confirmDialog.close();$('confirmOk').onclick=null;$('confirmCancel').onclick=null;resolve(v)}; $('confirmOk').onclick=()=>done(true); $('confirmCancel').onclick=()=>done(false); }); }

$('addGameBtn').onclick=openCreate; $('closeDialog').onclick=()=>els.gameDialog.close(); $('cancelBtn').onclick=()=>els.gameDialog.close();
els.gameForm.addEventListener('submit',async e=>{e.preventDefault();els.formError.classList.add('hidden');try{const id=els.gameId.value;await api(id?`/api/games/${id}`:'/api/games',{method:id?'PUT':'POST',body:JSON.stringify(payload())});els.gameDialog.close();await refresh();toast(id?'Jeu mis à jour':'Jeu ajouté');}catch(err){els.formError.textContent=err.message;els.formError.classList.remove('hidden')}});
let st; els.searchInput.oninput=()=>{clearTimeout(st);st=setTimeout(loadGames,180)}; [els.platformFilter,els.statusFilter,els.genreFilter,els.sortFilter].forEach(el=>el.onchange=loadGames);
$('clearFilters').onclick=()=>{els.searchInput.value='';els.platformFilter.value='';els.statusFilter.value='';els.genreFilter.value='';els.sortFilter.value='updated_desc';state.quick={favorite:'',wishlist:''};document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));document.querySelector('[data-view="library"]').classList.add('active');loadGames()};

document.querySelectorAll('[data-filter-status]').forEach(btn=>btn.onclick=()=>{state.quick={favorite:'',wishlist:''};els.statusFilter.value=btn.dataset.filterStatus;document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadGames()});
document.querySelector('[data-view="library"]').onclick=()=>{$('clearFilters').click()};
document.querySelector('[data-filter-favorite]').onclick=function(){els.statusFilter.value='';state.quick={favorite:'1',wishlist:''};document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');loadGames()};
document.querySelector('[data-filter-wishlist]').onclick=function(){els.statusFilter.value='';state.quick={favorite:'',wishlist:'1'};document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');loadGames()};

els.gamesGrid.onclick=async e=>{const cardEl=e.target.closest('.game-card');if(!cardEl)return;const game=state.games.find(g=>g.id===Number(cardEl.dataset.id));if(!game)return;if(e.target.closest('[data-edit]'))return openEdit(game);if(e.target.closest('[data-delete]')){if(await confirmBox('Supprimer le jeu',`Supprimer « ${game.title} » définitivement ?`)){await api(`/api/games/${game.id}`,{method:'DELETE'});await refresh();toast('Jeu supprimé')}return;}const toggle=e.target.closest('[data-toggle]');if(toggle){await api(`/api/games/${game.id}/toggle`,{method:'PATCH',body:JSON.stringify({field:toggle.dataset.toggle})});await refresh();toast(toggle.dataset.toggle==='favorite'?'Favori mis à jour':'Wishlist mise à jour')}};

$('gridView').onclick=()=>{els.gamesGrid.classList.remove('list');$('gridView').classList.add('active');$('listView').classList.remove('active');localStorage.view='grid'};
$('listView').onclick=()=>{els.gamesGrid.classList.add('list');$('listView').classList.add('active');$('gridView').classList.remove('active');localStorage.view='list'};
if(localStorage.view==='list')$('listView').click();
$('themeBtn').onclick=()=>{document.documentElement.classList.toggle('light');localStorage.theme=document.documentElement.classList.contains('light')?'light':'dark'};if(localStorage.theme==='light')document.documentElement.classList.add('light');

$('backupBtn').onclick=async()=>{const res=await fetch('/api/games/export');const blob=await res.blob();const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`gamevault-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href);toast('Sauvegarde exportée')};
$('importBtn').onclick=()=>$('importFile').click(); $('importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());const result=await api('/api/games/import',{method:'POST',body:JSON.stringify(data)});await refresh();toast(`${result.imported} jeu(x) importé(s)`);}catch(err){toast(`Import impossible : ${err.message}`)}e.target.value=''};

refresh().catch(err=>{console.error(err);els.emptyState.classList.remove('hidden');els.emptyState.querySelector('h3').textContent='Impossible de charger GameVault';els.emptyState.querySelector('p').textContent=err.message});