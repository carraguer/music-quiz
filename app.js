/* Music Quiz – Spotify PKCE PWA. Client-side only; no Client Secret. */
const APP_VERSION='1.16.1';
console.info('MUSIC QUIZ app version',APP_VERSION);
const $=id=>document.getElementById(id);
const CFG={clientId:localStorage.getItem('mq_client_id')||'',redirectUri:location.origin+location.pathname,scopes:['streaming','playlist-read-private','playlist-read-collaborative','user-read-playback-state','user-modify-playback-state']};
const SAVE_KEY='musicQuizSavedGameV1';let timelineData={},timelineTarget=10,timelineChoice=0,timelineCandidates=[],timelineWon=null,timelineActivePlayers=[],timelineTiebreak=false;
let token=null,tokenExpiry=0,player=null,deviceId=null,playerReadyPromise=null,playerReadyResolve=null,playerReadyReject=null,deviceTransferPromise=null,playlists=[],tracks=[],deck=[],current=null,mode='turns',sourceMode='offline',spotifySubmode='playlist',players=[],turn=0,round=0,scoreRows={},timerId=null,seconds=30,clipDuration=15,clipMode='highlight',playing=false,revealed=false,settings={},groupEntries=[],demoMode=true,gameStage='song',roundHistory=[],stageStack=[],clipElapsed=0,clipStartedAt=0,turnScoreState=null;
const showToast=m=>{const t=$('toast');if(!t){console.warn('Music Quiz toast:',m);return}t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200)};
function view(id){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));const target=$(id);if(!target)throw new Error('No se encuentra la pantalla: '+id);target.classList.add('active');window.scrollTo(0,0)}
function saveGame(){
 if(!current||!deck.length&&gameStage==='song'&&round===0)return;
 const data={version:1,players,mode,sourceMode,spotifySubmode,demoMode,settings,deck,current,round,turn,scoreRows,roundHistory,gameStage,stageStack,groupEntries,turnScoreState,timelineData,timelineTarget,timelineChoice,timelineWon,timelineActivePlayers,timelineTiebreak,clipDuration,clipMode,clipElapsed,seconds,revealed,inputs:{artist:$('guessArtist')?.value||'',title:$('guessTitle')?.value||'',year:$('guessYear')?.value||''},savedAt:Date.now()};
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));}catch(e){console.warn('No se pudo guardar la partida',e)}
}
function savedGame(){try{return JSON.parse(localStorage.getItem(SAVE_KEY)||'null')}catch{return null}}
function updateContinueButton(){const exists=!!savedGame();$('continueGameBtn').disabled=!exists;$('continueHint').textContent=exists?'Hay una partida guardada disponible.':'Todavía no hay ninguna partida guardada.'}
async function resumeSavedGame(){
 const d=savedGame();if(!d?.current)return showToast('No hay una partida guardada.');
 players=d.players||[];mode=d.mode||'turns';sourceMode=d.sourceMode||'offline';spotifySubmode=d.spotifySubmode||'playlist';demoMode=!!d.demoMode;settings=d.settings||getSettings();deck=d.deck||[];current=d.current;round=d.round||1;turn=d.turn||0;scoreRows=d.scoreRows||{};roundHistory=d.roundHistory||[];gameStage=d.gameStage||'song';stageStack=d.stageStack||[];groupEntries=d.groupEntries||[];turnScoreState=d.turnScoreState||null;timelineData=d.timelineData||{};timelineTarget=d.timelineTarget||10;timelineChoice=d.timelineChoice||0;timelineWon=d.timelineWon||null;timelineActivePlayers=d.timelineActivePlayers||players;timelineTiebreak=!!d.timelineTiebreak;$('timelineTarget').value=timelineTarget;clipDuration=d.clipDuration||15;clipMode=d.clipMode||'highlight';clipElapsed=d.clipElapsed||0;seconds=d.seconds??clipDuration;revealed=!!d.revealed;
 $('clipDuration').value=String(clipDuration);$('clipMode').value=clipMode;
 $('guessArtist').value=d.inputs?.artist||'';$('guessTitle').value=d.inputs?.title||'';$('guessYear').value=d.inputs?.year||'';
 $('roundLabel').textContent='CANCIÓN '+String(round).padStart(2,'0');$('modeLabel').textContent=(mode==='timeline'?'LÍNEA DEL TIEMPO':mode==='turns'?'POR TURNOS':'MODO GRUPAL')+(demoMode?' · SIN SPOTIFY':' · SPOTIFY');
 $('playerTurn').textContent=current.title;$('playerArtist').textContent=current.artist;$('playerTurn').classList.toggle('hidden',!demoMode);$('playerArtist').classList.toggle('hidden',!demoMode);
 $('hiddenYear').textContent=demoMode?(revealed?current.year||'Año no disponible':'????'):'';
 $('roundHistoryRows').innerHTML=roundHistory.map(h=>`<div class="history-line"><span>Ronda ${h.round} · ${esc(h.title)}</span><span>${h.summary}</span></div>`).join('');
 renderLeaderboard();setAnswerDetails();
 if(gameStage==='turn-form'){
  if(mode==='timeline'){$('guessYearField')?.classList.add('hidden');$('timelineWheel')?.classList.remove('hidden');timelineRenderWheel();}
  $('guessArtist').closest('label')?.classList.toggle('hidden',demoMode);$('guessTitle').closest('label')?.classList.toggle('hidden',demoMode);
  ['guessArtist','guessTitle','guessYear'].forEach(id=>{$(id).disabled=!!revealed});
  $('validateTurnBtn').textContent=revealed?'Ver solución':'Validar respuesta';
 }
 if(gameStage==='results'&&mode==='turns'&&turnScoreState)renderTurnResults();
 if(gameStage==='group-form'&&groupEntries.length){$('groupEvaluationRows').innerHTML=players.map((p,i)=>`<div class="participant-score-card"><b>${esc(p)}</b><p>${esc(groupEntries[i]?.year||'')}</p></div>`).join('');}
 view('gameView');showStage(gameStage,true);
 if(!demoMode){
  playing=false;stopTimer();updatePlaybackButtons('ready');
  $('playState').textContent='Partida recuperada · reconectando con Spotify…';
  $('toAnswerBtn').disabled=false;$('revealBtn').disabled=false;
  try{
   await ensureSpotifyPlayerReady();
   $('playState').textContent='Spotify listo · pulsa reproducir para escuchar';
   $('spotifyState').textContent='Reproductor listo';
  }catch(e){
   $('playState').textContent='Spotify no está listo. Pulsa «Spotify conectado» para reintentar.';
   $('spotifyState').textContent='Requiere reconexión';
   showToast('Partida recuperada, pero no se ha podido iniciar Spotify: '+e.message);
  }
 }else {$('playState').textContent='Partida recuperada';$('toAnswerBtn').disabled=false;$('revealBtn').disabled=false;}
 saveGame();
}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function b64url(buf){return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function sha256(s){return b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))}
async function connect(){if(!CFG.clientId){const id=prompt('Introduce el Client ID de tu aplicación de Spotify (Developer Dashboard):');if(!id)return;CFG.clientId=id.trim();localStorage.setItem('mq_client_id',CFG.clientId)}const verifier=b64url(crypto.getRandomValues(new Uint8Array(64)));sessionStorage.setItem('mq_verifier',verifier);const challenge=await sha256(verifier);const state=b64url(crypto.getRandomValues(new Uint8Array(16)));sessionStorage.setItem('mq_state',state);const p=new URLSearchParams({client_id:CFG.clientId,response_type:'code',redirect_uri:CFG.redirectUri,code_challenge_method:'S256',code_challenge:challenge,state,scope:CFG.scopes.join(' ')});location.href='https://accounts.spotify.com/authorize?'+p}
async function exchangeCode(){const q=new URLSearchParams(location.search),code=q.get('code'),state=q.get('state');if(!code)return;if(state!==sessionStorage.getItem('mq_state'))throw Error('La verificación de Spotify no coincide.');const body=new URLSearchParams({client_id:CFG.clientId,grant_type:'authorization_code',code,redirect_uri:CFG.redirectUri,code_verifier:sessionStorage.getItem('mq_verifier')});const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});const d=await r.json();if(!r.ok)throw Error(d.error_description||'No se pudo completar el acceso a Spotify.');saveToken(d);history.replaceState({},'',location.pathname)}
function saveToken(d){token=d.access_token;tokenExpiry=Date.now()+d.expires_in*1000;localStorage.setItem('mq_token',token);localStorage.setItem('mq_expiry',String(tokenExpiry));if(d.refresh_token)localStorage.setItem('mq_refresh',d.refresh_token)}
async function refreshToken(){const rt=localStorage.getItem('mq_refresh')||sessionStorage.getItem('mq_refresh');if(!rt)throw Error('La sesión de Spotify ha caducado. Vuelve a conectar.');const body=new URLSearchParams({client_id:CFG.clientId,grant_type:'refresh_token',refresh_token:rt});const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});const d=await r.json();if(!r.ok)throw Error(d.error_description||'No se pudo renovar la sesión.');saveToken(d)}
async function api(path,opts={}){if(!token||Date.now()>tokenExpiry-30000)await refreshToken();const r=await fetch('https://api.spotify.com/v1'+path,{...opts,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(opts.headers||{})}});if(r.status===204)return null;const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error?.message||`Spotify API: ${r.status}`);return d}
async function loadPlaylists(){const sel=$('playlistSelect');sel.innerHTML='<option value="">Cargando playlists…</option>';let all=[],url='/me/playlists?limit=50';while(url){const d=await api(url);all.push(...(d.items||[]));url=d.next?d.next.replace('https://api.spotify.com/v1',''):null}playlists=all;sel.innerHTML='<option value="">Selecciona una playlist…</option>'+all.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} (${p.items?.total??p.tracks?.total??'?'})</option>`).join('')}
function playlistId(s){const m=s.match(/playlist\/([a-zA-Z0-9]+)/);return m?.[1]||s.trim()}
async function loadPlaylist(id){if(!id)throw Error('Selecciona una playlist o pega un enlace válido.');$('playlistInfo').textContent='Cargando canciones…';let all=[],next=`/playlists/${encodeURIComponent(id)}/items?limit=50`;while(next){const d=await api(next);for(const row of d.items||[]){const t=row.item||row.track;if(t&&t.type==='track'&&t.uri&&!t.is_local)all.push(t)}next=d.next?d.next.replace('https://api.spotify.com/v1',''):null}if(!all.length)throw Error('No se han encontrado canciones reproducibles en esa playlist.');tracks=all.map(t=>({uri:t.uri,id:t.id,title:t.name,artist:(t.artists||[]).map(a=>a.name).join(', '),year:Number((t.album?.release_date||'').slice(0,4))||null,duration_ms:t.duration_ms||0,album:t.album?.name,image:t.album?.images?.[0]?.url||'',url:t.external_urls?.spotify||''}));$('playlistInfo').textContent=`${tracks.length} canciones cargadas.`;$('startBtn').disabled=false;showToast(`Playlist cargada: ${tracks.length} canciones`)}
function initPlayer(){
 if(!window.Spotify)return null;
 if(player&&deviceId)return playerReadyPromise||Promise.resolve(player);
 if(player&&!deviceId){try{player.disconnect()}catch(e){}player=null;playerReadyPromise=null;}
 if(playerReadyPromise)return playerReadyPromise;
 playerReadyPromise=new Promise((resolve,reject)=>{playerReadyResolve=resolve;playerReadyReject=reject;});
 player=new Spotify.Player({name:'Music Quiz',getOAuthToken:async cb=>{
  try{if(!token||Date.now()>tokenExpiry-60000)await refreshToken();cb(token)}catch(e){console.error('No se pudo renovar token para Spotify SDK:',e);playerReadyReject?.(e)}
 },volume:.8});
 player.addListener('ready',({device_id})=>{
  deviceId=device_id;
  $('spotifyState').textContent='Reproductor listo';
  $('spotifyState')?.classList.add('ok');
  console.info('[MUSIC QUIZ '+APP_VERSION+'] Spotify Web Playback SDK listo',deviceId);
  playerReadyResolve?.(player);
 });
 player.addListener('not_ready',({device_id})=>{
  if(device_id===deviceId)deviceId=null;
  $('spotifyState').textContent='Reproductor desconectado';
  console.warn('Spotify device not_ready',device_id);
 });
 player.addListener('initialization_error',e=>{console.error('Spotify initialization_error',e);playerReadyReject?.(e);showToast('Error al iniciar el reproductor: '+e.message)});
 player.addListener('authentication_error',e=>{console.error('Spotify authentication_error',e);playerReadyReject?.(e);showToast('Error de autenticación del reproductor: '+e.message)});
 player.addListener('account_error',e=>{console.error('Spotify account_error',e);playerReadyReject?.(e);showToast('La cuenta no permite reproducir desde MUSIC QUIZ: '+e.message)});
 player.addListener('autoplay_failed',()=>showToast('El navegador ha bloqueado el audio. Pulsa de nuevo Reproducir.'));
 player.connect().then(ok=>{if(!ok){const e=new Error('Spotify no ha podido conectar el reproductor.');playerReadyReject?.(e)}}).catch(e=>{console.error(e);playerReadyReject?.(e)});
 return playerReadyPromise;
}
async function ensureSpotifyPlayerReady(){
 if(!token||Date.now()>tokenExpiry-30000)await refreshToken();
 if(!window.Spotify){
  await new Promise((resolve,reject)=>{
   const existing=document.querySelector('script[data-mq-spotify-sdk]');
   const script=existing||document.createElement('script');
   const timer=setTimeout(()=>reject(new Error('Spotify está tardando demasiado en iniciar. Recarga la aplicación y vuelve a intentarlo.')),15000);
   const done=()=>{clearTimeout(timer);resolve()};
   script.addEventListener('load',done,{once:true});script.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('No se pudo cargar el reproductor de Spotify.'))},{once:true});
   if(!existing){script.src='https://sdk.scdn.co/spotify-player.js';script.dataset.mqSpotifySdk='1';document.body.appendChild(script)}
   if(window.Spotify)done();
  });
 }
 if(!window.Spotify)throw new Error('El reproductor de Spotify no está disponible.');
 if(!player||!deviceId)initPlayer();
 if(deviceId)return player;
 const ready=playerReadyPromise||initPlayer();
 if(!ready)throw new Error('No se pudo iniciar el reproductor de Spotify.');
 await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('El reproductor de Spotify todavía no responde. Espera unos segundos y vuelve a intentarlo.')),20000))]);
 if(!deviceId)throw new Error('Spotify no ha asignado un dispositivo de reproducción.');
 return player;
}
async function ensureSpotifyDevice(){
 if(!player||!deviceId)throw new Error('El reproductor web aún no está listo. Espera unos segundos y vuelve a intentarlo.');
 if(deviceTransferPromise)return deviceTransferPromise;
 deviceTransferPromise=(async()=>{
  // Transferir solo tras el gesto del usuario y esperar la respuesta antes de pedir reproducción.
  await api('/me/player',{method:'PUT',body:JSON.stringify({device_ids:[deviceId],play:false})});
  let found=false;
  for(let i=0;i<4;i++){
   await new Promise(resolve=>setTimeout(resolve,500));
   const d=await api('/me/player/devices');
   found=(d.devices||[]).some(x=>x.id===deviceId&&!x.is_restricted);
   if(found)break;
  }
  if(!found)throw new Error('Spotify no encuentra el dispositivo Music Quiz. Comprueba que el reproductor esté listo y vuelve a pulsar Reproducir.');
 })();
 try{return await deviceTransferPromise}finally{deviceTransferPromise=null}
}
window.onSpotifyWebPlaybackSDKReady=()=>{if(token)initPlayer()};
function getSettings(){return{artist:Number($('artistPts').value)||0,title:Number($('titlePts').value)||0,year:Number($('yearPts').value)||0,first:Number($('yearFirst').value)||0,next:Number($('yearNext').value)||0,bonus:Number($('bonusPts').value)||0}}

function setSourceMode(source){
 if(source==='offline'&&mode==='timeline')setMode('turns');
 sourceMode=source;
 const offline=source==='offline';
 $('sourceOfflineBtn')?.classList.toggle('selected',offline);
 $('sourceSpotifyBtn')?.classList.toggle('selected',!offline);
 $('spotifySourcePanel')?.classList.toggle('hidden',offline);
 $('connectBtn')?.classList.toggle('hidden',offline);
 $('spotifyState')?.classList.toggle('hidden',offline);
 $('artistPts').disabled=offline;$('artistPts').closest('label')?.classList.toggle('hidden',offline);
 $('titlePts').disabled=offline;$('titlePts').closest('label')?.classList.toggle('hidden',offline);
 $('bonusPts').disabled=offline;$('bonusPts').closest('label')?.classList.toggle('hidden',offline);
 $('answerFormHint').textContent=offline?'Introduce únicamente el año de publicación antes de revelar.':'Introduce artista, título y año antes de revelar.';
 $('groupEvaluationHint').textContent=offline?'Introduce únicamente el año que ha respondido cada persona. Es obligatorio para todos.':'Marca los aciertos de artista y título e introduce el año de cada persona.';
 $('sourceDescription').textContent=offline
  ?'Sin Spotify: catálogo local, sin audio; se adivina únicamente el año.'
  :'Con Spotify: puedes usar tu playlist o buscar canciones por filtros. Se reproducen 30 segundos y se adivinan artista, título y año.';
 const hitLabel=document.querySelector('input[name="demoRelevance"][value="hits"]')?.parentElement;
 if(hitLabel)hitLabel.lastChild.textContent=offline?' Grandes éxitos':' Grandes éxitos (popularidad ≥65)';
 $('sourceFineprint').textContent=offline
  ?'Sin Spotify no se reproduce audio. Artista y título se muestran como pista; solo se puntúa el año.'
  :'La reproducción requiere Spotify Premium, autorización y un navegador compatible. La búsqueda por filtros usa los criterios disponibles en Spotify y metadatos complementarios.';
 $('offlineStartBtn')?.classList.toggle('hidden',!offline||mode==='timeline');$('timelineConfig')?.classList.toggle('hidden',mode!=='timeline');
 $('startBtn')?.classList.toggle('hidden',offline||spotifySubmode!=='playlist');
 $('spotifyFilterStartBtn')?.classList.toggle('hidden',offline||spotifySubmode!=='filters');
 $('demoFilters')?.classList.toggle('hidden',!offline&&spotifySubmode!=='filters');
 $('spotifyPlaylistPanel')?.classList.toggle('hidden',offline||spotifySubmode!=='playlist');
 $('spotifyFiltersInfo')?.classList.toggle('hidden',offline||spotifySubmode!=='filters');
 updateDemoFilterSummary();
}
function setSpotifySubmode(submode){
 spotifySubmode=submode;
 $('spotifyPlaylistModeBtn')?.classList.toggle('selected',submode==='playlist');
 $('spotifyFiltersModeBtn')?.classList.toggle('selected',submode==='filters');
 setSourceMode('spotify');
}

function setMode(m){if(m==='timeline'&&sourceMode!=='spotify'){setSpotifySubmode('playlist');}mode=m;document.querySelectorAll('.mode-card[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));$('timelineConfig')?.classList.toggle('hidden',m!=='timeline');if($('startBtn'))$('startBtn').innerHTML=m==='timeline'?'Empezar Línea del tiempo <span>→</span>':'Empezar partida con Spotify <span>→</span>';$('modeDescription').textContent=m==='timeline'?'Cada jugador construye su propia cronología. Acierta dónde encaja cada canción para alcanzar el objetivo.':m==='turns'?(sourceMode==='offline'?'Cada canción corresponde a una persona. Solo debe introducir el año.':'Cada canción corresponde a una persona. Debe introducir artista, título y año.'):(sourceMode==='offline'?'Todos responden el año y se evalúa individualmente.':'Todos responden artista, título y año y se evalúa individualmente.');}

function renderPlayers(){$('playersList').innerHTML=players.map((p,i)=>`<span class="chip">${esc(p)} <button type="button" data-remove="${i}" aria-label="Eliminar">×</button></span>`).join('');$('playersList').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{players.splice(+b.dataset.remove,1);renderPlayers()});$('participantCount').textContent=`${players.length} participante${players.length===1?'':'s'}`}
function addPlayer(){const n=$('playerName').value.trim();if(!n)return showToast('Escribe un nombre.');if(players.some(p=>p.toLocaleLowerCase()===n.toLocaleLowerCase()))return showToast('Ese participante ya está añadido.');players.push(n);$('playerName').value='';renderPlayers()}
function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function prepareGame(sourceTracks,isDemo){if(players.length<2)return showToast('Añade al menos dos participantes.');if(mode==='timeline'&&isDemo)return showToast('Línea del tiempo requiere una playlist de Spotify.');demoMode=isDemo;sourceMode=isDemo?'offline':'spotify';settings=getSettings();deck=shuffle(sourceTracks);round=0;turn=0;roundHistory=[];scoreRows={};timelineTarget=Math.max(1,Math.min(100,Number($('timelineTarget').value)||10));timelineData={};timelineWon=null;timelineActivePlayers=[...players];timelineTiebreak=false;players.forEach(p=>{scoreRows[p]={total:0,artist:0,title:0,year:0,bonus:0};if(mode==='timeline'){const ys=shuffle(Array.from({length:31},(_,i)=>1980+i)).slice(0,2).sort((a,b)=>a-b);timelineData[p]={years:ys,correct:0,artist:0,title:0,roundHits:0,roundPoints:0};}});$('modeLabel').textContent=(mode==='timeline'?'LÍNEA DEL TIEMPO':mode==='turns'?'POR TURNOS':'MODO GRUPAL')+(demoMode?' · SIN SPOTIFY':' · SPOTIFY');view('gameView');nextTrack()}
function startGame(){if(sourceMode!=='spotify'||spotifySubmode!=='playlist')return showToast('Selecciona Con Spotify → Mi playlist.');if(!tracks.length)return showToast('Carga primero una playlist.');if(mode==='timeline'){const missing=tracks.filter(t=>!Number.isInteger(Number(t.year))||!t.year).length;if(missing)showToast(`${missing} canciones sin año de publicación no podrán incluirse en Línea del tiempo.`);const usable=tracks.filter(t=>Number.isInteger(Number(t.year))&&!!t.year);if(usable.length<players.length)return showToast('Se necesitan suficientes canciones con año de publicación para todos los participantes.');prepareGame(usable,false);return}prepareGame(tracks,false)}
const DEMO_GENRES=['Pop','Rock','Pop rock','Rock alternativo','Indie','Disco / Funk','Soul / R&B','Hip hop / Rap','Electrónica','Reggae / Ska','Punk / Metal','Jazz / Blues','Flamenco','Música latina','Cantautor','Folk / Country','Clásica / Bandas sonoras'];
const DEMO_DECADES=['1950','1960','1970','1980','1990','2000','2010','2020'];
const DEMO_REGIONS=['España','EEUU','Gran Bretaña','Italia','Europa','Latinoamérica','Internacional'];
const DEMO_LANGUAGES=['Español','Inglés','Otros'];
// Catálogo de metadatos de demostración. No contiene audio ni enlaces de reproducción.
const DEMO_CATALOG=[
{title:'Jailhouse Rock',artist:'Elvis Presley',year:1957,genres:['Rock','Rock and roll'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Johnny B. Goode',artist:'Chuck Berry',year:1958,genres:['Rock','Rock and roll'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Nel blu dipinto di blu (Volare)',artist:'Domenico Modugno',year:1958,genres:['Pop'],regions:['Italia','Europa','Internacional'],language:'Otros',hit:true},
{title:'Come Fly with Me',artist:'Frank Sinatra',year:1958,genres:['Jazz / Blues','Pop'],regions:['EEUU'],language:'Inglés',hit:true},
{title:'At Last',artist:'Etta James',year:1960,genres:['Soul / R&B','Jazz / Blues'],regions:['EEUU'],language:'Inglés',hit:true},
{title:'Il cielo in una stanza',artist:'Mina',year:1960,genres:['Pop'],regions:['Italia','Europa'],language:'Otros',hit:true},
{title:'(I Can’t Get No) Satisfaction',artist:'The Rolling Stones',year:1965,genres:['Rock'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Like a Rolling Stone',artist:'Bob Dylan',year:1965,genres:['Rock','Folk / Country'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'The Sound of Silence',artist:'Simon & Garfunkel',year:1965,genres:['Folk / Country','Pop'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Un sorbito de champán',artist:'Los Brincos',year:1966,genres:['Pop rock'],regions:['España','Europa'],language:'Español',hit:true},
{title:'Respect',artist:'Aretha Franklin',year:1967,genres:['Soul / R&B'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Mi gran noche',artist:'Raphael',year:1967,genres:['Pop','Cantautor'],regions:['España','Europa'],language:'Español',hit:true},
{title:'Hey Jude',artist:'The Beatles',year:1968,genres:['Pop rock','Rock'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Bohemian Rhapsody',artist:'Queen',year:1975,genres:['Rock','Rock alternativo'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Dancing Queen',artist:'ABBA',year:1976,genres:['Pop','Disco / Funk'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'Dreams',artist:'Fleetwood Mac',year:1977,genres:['Rock','Pop rock'],regions:['Gran Bretaña','EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Stayin’ Alive',artist:'Bee Gees',year:1977,genres:['Disco / Funk','Pop'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Three Little Birds',artist:'Bob Marley & The Wailers',year:1977,genres:['Reggae / Ska'],regions:['Internacional'],language:'Inglés',hit:true},
{title:'I Will Survive',artist:'Gloria Gaynor',year:1978,genres:['Disco / Funk','Soul / R&B'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Le Freak',artist:'Chic',year:1978,genres:['Disco / Funk','Soul / R&B'],regions:['EEUU'],language:'Inglés',hit:true},
{title:'Vivir así es morir de amor',artist:'Camilo Sesto',year:1978,genres:['Pop','Cantautor'],regions:['España','Europa'],language:'Español',hit:true},
{title:'Another Brick in the Wall (Part 2)',artist:'Pink Floyd',year:1979,genres:['Rock','Rock alternativo'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Billie Jean',artist:'Michael Jackson',year:1982,genres:['Pop','Disco / Funk','Soul / R&B'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Africa',artist:'Toto',year:1982,genres:['Pop rock','Rock'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Sweet Dreams (Are Made of This)',artist:'Eurythmics',year:1983,genres:['Pop','Electrónica'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Devuélveme a mi chica',artist:'Hombres G',year:1985,genres:['Pop rock'],regions:['España','Europa'],language:'Español',hit:true},
{title:'Take On Me',artist:'a-ha',year:1985,genres:['Pop','Electrónica'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'Hijo de la luna',artist:'Mecano',year:1986,genres:['Pop','Pop rock'],regions:['España','Europa','Internacional'],language:'Español',hit:true},
{title:'The Final Countdown',artist:'Europe',year:1986,genres:['Rock','Pop rock'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'Persiana americana',artist:'Soda Stereo',year:1986,genres:['Rock','Rock alternativo'],regions:['Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'With or Without You',artist:'U2',year:1987,genres:['Rock','Pop rock'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'Like a Prayer',artist:'Madonna',year:1989,genres:['Pop','Dance'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Smells Like Teen Spirit',artist:'Nirvana',year:1991,genres:['Rock alternativo','Punk / Metal'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Macarena',artist:'Los del Río',year:1993,genres:['Pop','Música latina'],regions:['España','Europa','Internacional'],language:'Español',hit:true},
{title:'Estoy aquí',artist:'Shakira',year:1995,genres:['Pop','Música latina'],regions:['Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'Wonderwall',artist:'Oasis',year:1995,genres:['Rock','Britpop'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Wannabe',artist:'Spice Girls',year:1996,genres:['Pop'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'...Baby One More Time',artist:'Britney Spears',year:1998,genres:['Pop'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'One More Time',artist:'Daft Punk',year:2000,genres:['Electrónica','Disco / Funk'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'In the End',artist:'Linkin Park',year:2000,genres:['Rock alternativo','Punk / Metal'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Clocks',artist:'Coldplay',year:2002,genres:['Rock alternativo','Pop rock'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Sin ti no soy nada',artist:'Amaral',year:2002,genres:['Pop rock','Cantautor'],regions:['España','Europa'],language:'Español',hit:true},
{title:'A Dios le pido',artist:'Juanes',year:2002,genres:['Pop rock','Música latina'],regions:['Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'Crazy in Love',artist:'Beyoncé feat. Jay-Z',year:2003,genres:['Pop','Soul / R&B','Hip hop / Rap'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Take Me Out',artist:'Franz Ferdinand',year:2004,genres:['Indie','Rock alternativo'],regions:['Gran Bretaña','Europa'],language:'Inglés',hit:true},
{title:'Hips Don’t Lie',artist:'Shakira feat. Wyclef Jean',year:2006,genres:['Pop','Música latina'],regions:['Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'Rehab',artist:'Amy Winehouse',year:2006,genres:['Soul / R&B','Jazz / Blues'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Umbrella',artist:'Rihanna feat. Jay-Z',year:2007,genres:['Pop','Soul / R&B','Hip hop / Rap'],regions:['Internacional'],language:'Inglés',hit:true},
{title:'Rolling in the Deep',artist:'Adele',year:2010,genres:['Pop','Soul / R&B'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'Somebody That I Used to Know',artist:'Gotye feat. Kimbra',year:2011,genres:['Indie','Pop'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'Get Lucky',artist:'Daft Punk feat. Pharrell Williams',year:2013,genres:['Disco / Funk','Electrónica','Pop'],regions:['Europa','Internacional'],language:'Inglés',hit:true},
{title:'Uptown Funk',artist:'Mark Ronson feat. Bruno Mars',year:2014,genres:['Pop','Disco / Funk','Soul / R&B'],regions:['Gran Bretaña','EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Shake It Off',artist:'Taylor Swift',year:2014,genres:['Pop'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Despacito',artist:'Luis Fonsi feat. Daddy Yankee',year:2017,genres:['Música latina','Pop'],regions:['Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'Malamente',artist:'Rosalía',year:2018,genres:['Flamenco','Pop','Música latina'],regions:['España','Europa','Internacional'],language:'Español',hit:true},
{title:'bad guy',artist:'Billie Eilish',year:2019,genres:['Pop','Electrónica'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Flowers',artist:'Miley Cyrus',year:2023,genres:['Pop'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Tití Me Preguntó',artist:'Bad Bunny',year:2022,genres:['Música latina','Reggae / Ska'],regions:['Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'As It Was',artist:'Harry Styles',year:2022,genres:['Pop'],regions:['Gran Bretaña','Europa','Internacional'],language:'Inglés',hit:true},
{title:'BZRP Music Sessions #52',artist:'Bizarrap & Quevedo',year:2022,genres:['Música latina','Electrónica'],regions:['Latinoamérica','España','Internacional'],language:'Español',hit:true},
{title:'Espresso',artist:'Sabrina Carpenter',year:2024,genres:['Pop'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
// Cortes menos obvios para que «Cualquiera» no se limite a grandes éxitos.
{title:'Roads',artist:'Portishead',year:1994,genres:['Indie','Electrónica'],regions:['Gran Bretaña','Europa'],language:'Inglés',hit:false},
{title:'Copenhague',artist:'Vetusta Morla',year:2008,genres:['Indie','Rock alternativo'],regions:['España','Europa'],language:'Español',hit:false},
{title:'La vereda de la puerta de atrás',artist:'Extremoduro',year:2002,genres:['Rock','Rock alternativo'],regions:['España','Europa'],language:'Español',hit:false},
{title:'La ingrata',artist:'Café Tacvba',year:1994,genres:['Rock alternativo','Música latina'],regions:['Latinoamérica'],language:'Español',hit:false},
{title:'Teardrop',artist:'Massive Attack',year:1998,genres:['Electrónica','Trip hop'],regions:['Gran Bretaña','Europa'],language:'Inglés',hit:false},
{title:'La femme d’argent',artist:'Air',year:1998,genres:['Electrónica','Indie'],regions:['Europa'],language:'Otros',hit:false},
{title:'Pájaros de barro',artist:'Manolo García',year:1998,genres:['Cantautor','Pop rock'],regions:['España','Europa'],language:'Español',hit:false},
{title:'Eres',artist:'Café Tacvba',year:2003,genres:['Pop rock','Música latina'],regions:['Latinoamérica'],language:'Español',hit:false},
{title:'Dog Days Are Over',artist:'Florence + The Machine',year:2008,genres:['Indie','Pop rock'],regions:['Gran Bretaña','Europa'],language:'Inglés',hit:false},
{title:'Midnight City',artist:'M83',year:2011,genres:['Indie','Electrónica'],regions:['Europa'],language:'Inglés',hit:false},
{title:'A quién le importa',artist:'Alaska y Dinarama',year:1986,genres:['Pop','Pop rock'],regions:['España','Europa'],language:'Español',hit:true},
{title:'Mediterráneo',artist:'Joan Manuel Serrat',year:1971,genres:['Cantautor','Folk / Country'],regions:['España','Europa'],language:'Español',hit:true},
{title:'La Bamba',artist:'Ritchie Valens',year:1958,genres:['Rock','Música latina'],regions:['EEUU','Latinoamérica','Internacional'],language:'Español',hit:true},
{title:'L’estate sta finendo',artist:'Righeira',year:1985,genres:['Pop','Electrónica'],regions:['Italia','Europa'],language:'Otros',hit:true},
{title:'Alors on danse',artist:'Stromae',year:2009,genres:['Electrónica','Pop'],regions:['Europa','Internacional'],language:'Otros',hit:true},
{title:'99 Luftballons',artist:'Nena',year:1983,genres:['Pop rock','New wave'],regions:['Europa','Internacional'],language:'Otros',hit:true},
{title:'Chariots of Fire',artist:'Vangelis',year:1981,genres:['Clásica / Bandas sonoras'],regions:['Europa','Internacional'],language:'Otros',hit:true},
{title:'Hedwig’s Theme',artist:'John Williams',year:2001,genres:['Clásica / Bandas sonoras'],regions:['EEUU','Internacional'],language:'Otros',hit:true},
{title:'Gabriel’s Oboe',artist:'Ennio Morricone',year:1986,genres:['Clásica / Bandas sonoras'],regions:['Italia','Europa'],language:'Otros',hit:false},
{title:'Lose Yourself',artist:'Eminem',year:2002,genres:['Hip hop / Rap'],regions:['EEUU','Internacional'],language:'Inglés',hit:true},
{title:'Killing in the Name',artist:'Rage Against the Machine',year:1992,genres:['Punk / Metal','Rock alternativo'],regions:['EEUU'],language:'Inglés',hit:true},
{title:'No Woman, No Cry',artist:'Bob Marley & The Wailers',year:1974,genres:['Reggae / Ska'],regions:['Internacional'],language:'Inglés',hit:true}
];
function renderDemoFilters(){
 const groups=[['genreFilters',DEMO_GENRES,'genres'],['decadeFilters',DEMO_DECADES,'decades'],['regionFilters',DEMO_REGIONS,'regions'],['languageFilters',DEMO_LANGUAGES,'languages']];
 groups.forEach(([id,opts])=>{$(id).innerHTML=opts.map(v=>`<label class="filter-chip"><input type="checkbox" value="${esc(v)}"><span>${esc(v)}</span></label>`).join('');$(id).querySelectorAll('input').forEach(x=>x.addEventListener('change',updateDemoFilterSummary))});
 document.querySelectorAll('input[name="demoRelevance"]').forEach(x=>x.addEventListener('change',updateDemoFilterSummary));updateDemoFilterSummary();
}
function selectedFilters(id){return [...$(id).querySelectorAll('input:checked')].map(x=>x.value)}

// Persistent local catalogue. The bundled chart-derived seed is imported on first run.
const LOCAL_CATALOG_DB='music-quiz-catalogue';
const LOCAL_CATALOG_STORE='songs';
const CATALOG_API_ENDPOINT='';
let seedCatalogPromise=null;
function openLocalCatalog(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(LOCAL_CATALOG_DB,1);
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(LOCAL_CATALOG_STORE))db.createObjectStore(LOCAL_CATALOG_STORE,{keyPath:'id'})};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function localCatalogAll(){
 const db=await openLocalCatalog();
 return new Promise((resolve,reject)=>{const tx=db.transaction(LOCAL_CATALOG_STORE,'readonly'),req=tx.objectStore(LOCAL_CATALOG_STORE).getAll();req.onsuccess=()=>{
  const unique=new Map();
  (req.result||[]).forEach(item=>{
   const key=norm(item.artist)+'|'+norm(item.title);
   const previous=unique.get(key);
   if(!previous||String(item.id).startsWith('song-'))unique.set(key,item);
  });
  resolve([...unique.values()]);
 };req.onerror=()=>reject(req.error)});
}
async function mergeLocalCatalog(items){
 if(!items?.length)return 0;
 const db=await openLocalCatalog();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(LOCAL_CATALOG_STORE,'readwrite'),store=tx.objectStore(LOCAL_CATALOG_STORE);let added=0;
  items.forEach(item=>{
   if(!item?.id||!item.title||!item.artist||!Number(item.year))return;
   const req=store.get(item.id);
   req.onsuccess=()=>{if(!req.result){store.put(item);added++}};
  });
  tx.oncomplete=()=>resolve(added);tx.onerror=()=>reject(tx.error);
 });
}
async function ensureSeedCatalog(){
 if(!seedCatalogPromise)seedCatalogPromise=(async()=>{
  const response=await fetch('./catalog-seed.json',{cache:'no-store'});
  if(!response.ok)throw new Error('No se pudo cargar el catálogo ampliado.');
  const payload=await response.json();
  const candidates=Array.isArray(payload.songs)?payload.songs:[];
  const key=(a,t)=>norm(a)+'|'+norm(t);
  const known=new Map(DEMO_CATALOG.map(t=>[key(t.artist,t.title),t]));
  const enriched=candidates.map(t=>{
   const meta=known.get(key(t.artist,t.title));
   return meta?{...t,genres:meta.genres||[],regions:meta.regions||[],language:meta.language||null,hit:true}:t;
  });
  // Remove only the obsolete bundled demo rows from earlier releases; preserve user-added records.
  const db=await openLocalCatalog();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(LOCAL_CATALOG_STORE,'readwrite'),store=tx.objectStore(LOCAL_CATALOG_STORE),req=store.openCursor();
   req.onsuccess=()=>{const cursor=req.result;if(!cursor)return;if(String(cursor.key).startsWith('seed-'))cursor.delete();cursor.continue()};
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
  });
  await mergeLocalCatalog(enriched);
 })();
 await seedCatalogPromise;
 return localCatalogAll();
}
function requiredSongCount(){
 const group=Math.max(1,Number($('groupMinSongs')?.value)||30);
 const perPlayer=Math.max(1,Number($('songsPerPlayer')?.value)||10);
 return mode==='group'?group:players.length*perPlayer;
}
async function requestCatalogExpansion(filters,needed,existing){
 if(!navigator.onLine)return [];
 if(!CATALOG_API_ENDPOINT)return [];
 try{
  const response=await fetch(CATALOG_API_ENDPOINT+'/catalog/expand',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filters,needed,excludeIds:existing.map(x=>x.id)})});
  if(!response.ok)throw new Error(`Catalog service ${response.status}`);
  const payload=await response.json();
  const valid=(payload.songs||[]).filter(s=>s.id&&s.title&&s.artist&&Number(s.year));
  await mergeLocalCatalog(valid);
  return valid;
 }catch(e){console.warn('Catalogue expansion unavailable',e);return []}
}
async function exportLocalCatalog(){
 const data=await localCatalogAll();
 const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),songs:data},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='music-quiz-catalogue.json';a.click();URL.revokeObjectURL(url);
}
function filterLocalCatalog(list){
 const genres=selectedFilters('genreFilters'),decades=selectedFilters('decadeFilters'),regions=selectedFilters('regionFilters'),languages=selectedFilters('languageFilters');
 const hits=document.querySelector('input[name="demoRelevance"]:checked')?.value==='hits';
 return list.filter(t=>
  (!genres.length||(t.genres||[]).some(g=>genres.includes(g)))&&
  (!decades.length||decades.includes(String(Math.floor(Number(t.year)/10)*10)))&&
  (!regions.length||(t.regions||[]).some(r=>regions.includes(r)))&&
  (!languages.length||languages.includes(t.language))&&
  (!hits||t.hit===true)
 );
}
let summaryRequest=0;
async function updateDemoFilterSummary(){
 const request=++summaryRequest;
 const summary=$('demoFilterSummary');
 if(!summary)return;
 if(sourceMode!=='offline'){
  summary.textContent='Los filtros se aplicarán a una búsqueda en Spotify. Género y década se consultan en Spotify; procedencia e idioma requieren metadatos disponibles.';
  return;
 }
 summary.textContent='Cargando catálogo local…';
 try{
  const all=await ensureSeedCatalog();
  if(request!==summaryRequest)return;
  const list=filterLocalCatalog(all);
  const extraFilters=selectedFilters('genreFilters').length+selectedFilters('regionFilters').length+selectedFilters('languageFilters').length;
  summary.textContent=`${list.length.toLocaleString('es-ES')} canciones disponibles de ${all.length.toLocaleString('es-ES')} en el catálogo local con estos filtros. Se elegirán al azar y sin repetir.`+
   (extraFilters?' Los filtros de género, procedencia e idioma solo incluyen canciones con esos metadatos disponibles.':'');
 }catch(e){summary.textContent='No se pudo cargar el catálogo local: '+e.message;console.error(e)}
}
const SPOTIFY_GENRE_MAP={
 'Pop':'pop','Rock':'rock','Pop rock':'pop-rock','Rock alternativo':'alternative',
 'Indie':'indie','Disco / Funk':'disco','Soul / R&B':'soul','Hip hop / Rap':'hip-hop',
 'Electrónica':'electronic','Reggae / Ska':'reggae','Punk / Metal':'metal',
 'Jazz / Blues':'jazz','Flamenco':'flamenco','Música latina':'latin',
 'Cantautor':'singer-songwriter','Folk / Country':'folk','Clásica / Bandas sonoras':'classical'
};
function localArtistMetadata(){
 const map={};
 DEMO_CATALOG.forEach(t=>{const key=norm(t.artist);if(!map[key])map[key]={regions:t.regions,language:t.language}});
 return map;
}
async function searchSpotifyByFilters(){
 if(!token)throw Error('Conecta primero tu cuenta de Spotify.');
 const genres=selectedFilters('genreFilters'),decades=selectedFilters('decadeFilters'),regions=selectedFilters('regionFilters'),languages=selectedFilters('languageFilters');
 const relevance=document.querySelector('input[name="demoRelevance"]:checked')?.value||'hits';
 const genreTerms=genres.length?genres.map(g=>SPOTIFY_GENRE_MAP[g]).filter(Boolean):[null];
 const decadeTerms=decades.length?decades:[null];
 const jobs=[];
 for(const genre of genreTerms)for(const decade of decadeTerms){
   const yearRange=decade?`${decade}-${Number(decade)+9}`:'1950-2029';
   const q=[genre?`genre:${genre}`:'',`year:${yearRange}`].filter(Boolean).join(' ');
   jobs.push(q);
 }
 if(!jobs.length)jobs.push('year:1950-2029');
 const limited=jobs.slice(0,24);
 if(jobs.length>limited.length)showToast('Hay muchos filtros seleccionados: se consultará una muestra de combinaciones.');
 $('demoFilterSummary').textContent=`Buscando en Spotify (${limited.length} consultas)…`;
 const results=new Map();
 for(let i=0;i<limited.length;i+=3){
   const batch=limited.slice(i,i+3);
   const found=await Promise.all(batch.map(async q=>{
     const url='/search?'+new URLSearchParams({q,type:'track',limit:'10',market:'ES'});
     return api(url);
   }));
   found.forEach(data=>(data.tracks?.items||[]).forEach(t=>{
     if(!t?.uri||t.is_local)return;
     const year=Number((t.album?.release_date||'').slice(0,4));
     if(!year||year<1950||year>2029)return;
     results.set(t.id||t.uri,t);
   }));
 }
 const metadata=localArtistMetadata();
 let found=[...results.values()].map(t=>{
   const artist=(t.artists||[]).map(a=>a.name).join(', ');
   const meta=metadata[norm((t.artists||[])[0]?.name||'')]||null;
   return {id:t.id,uri:t.uri,title:t.name,artist,year:Number((t.album?.release_date||'').slice(0,4))||null,duration_ms:t.duration_ms||0,
     album:t.album?.name,image:t.album?.images?.[0]?.url||'',url:t.external_urls?.spotify||'',
     popularity:Number(t.popularity)||0,regions:meta?.regions||[],language:meta?.language||null};
 });
 if(regions.length)found=found.filter(t=>t.regions.some(r=>regions.includes(r)));
 if(languages.length)found=found.filter(t=>t.language&&languages.includes(t.language));
 if(relevance==='hits')found=found.filter(t=>t.popularity>=65);
 found=shuffle(found);
 $('demoFilterSummary').textContent=`${found.length} canciones encontradas en Spotify tras aplicar los filtros.`;
 if(regions.length||languages.length)$('demoFilterSummary').textContent+=` Procedencia e idioma solo se pueden verificar para artistas con metadatos complementarios (${found.length} resultados).`;
 return found;
}

async function startOfflineGame(){
 if(players.length<2)return showToast('Añade al menos dos participantes.');
 const btn=$('offlineStartBtn');btn.disabled=true;btn.textContent='Comprobando catálogo…';
 try{
  const all=await ensureSeedCatalog();
  const matches=filterLocalCatalog(all);
  const required=requiredSongCount();
  let finalMatches=matches;
  if(finalMatches.length<required&&navigator.onLine){
   $('demoFilterSummary').textContent=`Hay ${matches.length} canciones locales; se intentará ampliar hasta ${required}…`;
   const extra=await requestCatalogExpansion({genres,decades,regions,languages,relevance:hits?'hits':'any'},required-matches.length,all);
   const merged=await localCatalogAll();
   finalMatches=merged.filter(t=>(!genres.length||(t.genres||[]).some(g=>genres.includes(g)))&&(!decades.length||decades.includes(String(Math.floor(Number(t.year)/10)*10)))&&(!regions.length||(t.regions||[]).some(r=>regions.includes(r)))&&(!languages.length||languages.includes(t.language))&&(!hits||t.hit));
  }
  if(finalMatches.length<required){
   const reason=CATALOG_API_ENDPOINT?'No se ha podido completar el repertorio requerido.':'El catálogo local aún no alcanza el mínimo y el servicio de ampliación externa todavía no está configurado.';
   $('demoFilterSummary').textContent=`${finalMatches.length} canciones coincidentes; se necesitan ${required}.`;
   return showToast(`${reason} Amplía los filtros o configura el servicio de catálogo.`);
  }
  const normalized=shuffle(finalMatches).slice(0,required).map(t=>({...t,uri:null,image:t.image||'',url:t.url||''}));
  prepareGame(normalized,true);
 }catch(e){console.error('[MUSIC QUIZ '+APP_VERSION+'] Error al iniciar partida sin Spotify:',e);showToast('No se pudo iniciar la partida: '+e.message)}
 finally{btn.disabled=false;btn.innerHTML='Empezar partida sin Spotify <span>→</span>'}
}
async function startSpotifyFilterGame(){
 if(players.length<2)return showToast('Añade al menos dos participantes.');
 try{
  $('spotifyFilterStartBtn').disabled=true;$('spotifyFilterStartBtn').textContent='Buscando canciones…';
  const results=await searchSpotifyByFilters();
  if(!results.length)throw Error('No se encontraron canciones con esos filtros. Prueba a ampliar géneros o décadas, o selecciona «Cualquiera».');
  if(!deviceId)showToast('Canciones encontradas. Si la reproducción no arranca, activa el reproductor Spotify y vuelve a intentarlo.');
  tracks=results;prepareGame(results,false);
 }catch(e){showToast(e.message)}
 finally{$('spotifyFilterStartBtn').disabled=false;$('spotifyFilterStartBtn').innerHTML='Buscar canciones y empezar <span>→</span>'}
}
function stopTimer(){if(timerId){clearInterval(timerId);timerId=null}}
function showStage(name,fromBack=false){
 if(!fromBack&&gameStage!==name)stageStack.push(gameStage);
 gameStage=name;
 ['songPanel','revealBtn','toAnswerBtn','answerForm','answerCard','groupEvaluation','roundResults','leaderboardPanel','validateTurnBtn','confirmGroupBtn','rankingBtn','nextBtn'].forEach(id=>$(id)?.classList.add('hidden'));
 if(name==='song'){$('songPanel')?.classList.remove('hidden');$('revealBtn')?.classList.toggle('hidden',mode==='turns'||mode==='timeline');$('toAnswerBtn')?.classList.toggle('hidden',mode!=='turns'&&mode!=='timeline');}
 if(name==='reveal'){$('answerCard')?.classList.remove('hidden');$('toAnswerBtn')?.classList.remove('hidden');}
 if(name==='turn-form'){$('answerForm')?.classList.remove('hidden');$('validateTurnBtn')?.classList.toggle('hidden',mode==='timeline');}
 if(name==='group-form'){$('groupEvaluation')?.classList.remove('hidden');$('confirmGroupBtn')?.classList.remove('hidden');}
 if(name==='results'){$('roundResults')?.classList.remove('hidden');$('rankingBtn')?.classList.remove('hidden');if(mode==='timeline')renderTimelineResults();}
 if(name==='ranking'){$('leaderboardPanel')?.classList.remove('hidden');$('nextBtn')?.classList.remove('hidden');}
 $('stageBackBtn')?.classList.toggle('hidden',stageStack.length===0);
 saveGame();
}
function backStage(){
 if(!stageStack.length)return;
 const prev=stageStack.pop();
 if(prev==='turn-form'&&(mode==='turns'||mode==='timeline')&&revealed){
  // La respuesta ya quedó cerrada: permitir consultar, pero no editarla ni cambiar la posición.
  ['guessArtist','guessTitle','guessYear'].forEach(id=>{$(id).disabled=true});
  $('validateTurnBtn').textContent='Ver resultados del turno';
 }
 showStage(prev,true);
 if(mode==='timeline'&&revealed){const b=$('timelineValidateCenter');if(b)b.disabled=true;}
 $('stageBackBtn')?.classList.toggle('hidden',stageStack.length===0);
}
function setAnswerDetails(){
 $('resultSongMeta').textContent=`${current.title} · ${current.artist} · ${current.year||'Año no disponible'}`;
 $('answerTitle').textContent=current.title;$('answerArtist').textContent=current.artist;$('answerYear').value=current.year||'';
 $('answerCover').style.backgroundImage=current.image?`url("${current.image}")`:'';$('answerCover').textContent=current.image?'':'♫';
}
function searchOriginalYear(){
 if(!current)return;
 const query=`\"${current.title}\" ${current.artist} año de lanzamiento original primera publicación single original release date`;
 const url='https://www.google.com/search?q='+encodeURIComponent(query);
 window.open(url,'_blank','noopener,noreferrer');
}
function getClipStartMs(track){
 const total=Math.max(0,Number(track?.duration_ms)||0), maxStart=Math.max(0,total-clipDuration*1000);
 if(clipMode==='start')return 0;
 if(clipMode==='highlight'&&Number.isFinite(Number(track?.highlightStartMs))&&Number(track.highlightStartMs)>=0&&Number(track.highlightStartMs)<=maxStart)return Math.floor(Number(track.highlightStartMs));
 // No verified highlight timestamp: use a random playable position instead of pretending it is the chorus.
 return maxStart>0?Math.floor(Math.random()*(maxStart+1)):0;
}
function configureClip(){
 clipMode=$('clipMode')?.value||'highlight';clipDuration=Math.max(5,Math.min(60,Number($('clipDuration')?.value)||15));
}
async function nextTrack(){
 stopTimer();if(!deck.length){finish();return}
 current=deck.pop();round++;configureClip();seconds=0;playing=false;revealed=false;groupEntries=[];clipElapsed=0;turnScoreState=null;
 $('roundLabel').textContent='CANCIÓN '+String(round).padStart(2,'0');$('timer').textContent=demoMode?'—':`00:${String(clipDuration).padStart(2,'0')}`;$('progressBar').style.width='0%';
 $('playState').textContent=demoMode?'Sin audio: artista y título son pistas. Adivina el año.':'Preparada para reproducir';
 $('playBtn')?.classList.toggle('hidden',demoMode);$('timer')?.classList.toggle('hidden',demoMode);document.querySelector('.progress')?.classList.toggle('hidden',demoMode);document.querySelector('.vinyl')?.classList.toggle('hidden',demoMode);
 $('playBtn').disabled=false;$('playBtn').textContent=`▶ Reproducir ${clipDuration} segundos`;updatePlaybackButtons('ready');$('revealBtn').disabled=false;$('revealBtn').textContent='Revelar respuesta';$('toAnswerBtn').disabled=false;
 $('guessArtist').value='';$('guessTitle').value='';$('guessYear').value='';['guessArtist','guessTitle','guessYear'].forEach(id=>{$(id).disabled=false});$('validateTurnBtn').textContent='Validar respuesta';$('roundResultsRows').innerHTML='';$('roundHistoryRows').innerHTML=roundHistory.map(h=>`<div class="history-line"><span>Ronda ${h.round} · ${esc(h.title)}</span><span>${h.summary}</span></div>`).join('');
 const tPlayers=mode==='timeline'&&timelineActivePlayers.length?timelineActivePlayers:players;const participant=(mode==='turns'||mode==='timeline')?tPlayers[turn%tPlayers.length]:'Todos los participantes';$('currentParticipant').textContent=(mode==='turns'||mode==='timeline')?'Juega: '+participant:'Todos los participantes';
 $('playerTurn').textContent=current.title;$('playerArtist').textContent=current.artist;$('playerTurn').classList.toggle('hidden',!demoMode);$('playerArtist').classList.toggle('hidden',!demoMode);
 $('hiddenYear').textContent='????';$('hiddenYear').classList.toggle('hidden',!demoMode);
 $('playerHint')?.classList.add('hidden');$('answerFormTitle').textContent=mode==='turns'?'Tu respuesta':'Respuestas del grupo';
 $('answerFormHint').textContent=demoMode?'Introduce únicamente el año de publicación.':'Introduce artista, título y año.';
 $('guessArtist').closest('label')?.classList.toggle('hidden',demoMode);$('guessTitle').closest('label')?.classList.toggle('hidden',demoMode);
 if($('leaderboardRows'))$('leaderboardRows').innerHTML=leaderboardHTML();stageStack=[];gameStage='song';showStage('song',true);
 if(mode==='turns'||mode==='timeline'){
  $('revealBtn').classList.add('hidden');
  $('toAnswerBtn').classList.remove('hidden');
  $('toAnswerBtn').disabled=false;
  $('toAnswerBtn').textContent='Introducir respuesta';
 }else{
  $('revealBtn').classList.remove('hidden');
  $('toAnswerBtn').classList.add('hidden');
 }
 document.querySelector('.vinyl')?.classList.remove('playing');
}
function updatePlaybackButtons(state){
 $('playBtn').classList.toggle('hidden',state!=='ready');
 $('playbackControls')?.classList.toggle('hidden',state==='ready');
 $('pauseBtn')?.classList.toggle('hidden',state!=='playing');
 $('resumeBtn')?.classList.toggle('hidden',state!=='paused');
}
function startClipClock(){
 clipStartedAt=Date.now();playing=true;updatePlaybackButtons('playing');
 timerId=setInterval(async()=>{
  const elapsed=clipElapsed+Math.floor((Date.now()-clipStartedAt)/1000);
  seconds=Math.max(0,clipDuration-elapsed);$('timer').textContent=`00:${String(seconds).padStart(2,'0')}`;
  $('progressBar').style.width=(Math.min(clipDuration,elapsed)/clipDuration*100)+'%';
  if(seconds<=0){stopTimer();clipElapsed=clipDuration;await pausePlayback();$('playState').textContent='Fragmento terminado · respuesta oculta';$('revealBtn').disabled=false;$('toAnswerBtn').disabled=false;document.querySelector('.vinyl')?.classList.remove('playing');updatePlaybackButtons('ready');}
 },200);
}
async function play30(){
 if(demoMode){clipElapsed=0;seconds=clipDuration;$('playState').textContent='Simulando escucha… (sin audio)';document.querySelector('.vinyl')?.classList.add('playing');startClipClock();return}
 try{await ensureSpotifyPlayerReady();await player.activateElement();await ensureSpotifyDevice();await api('/me/player/play?device_id='+encodeURIComponent(deviceId),{method:'PUT',body:JSON.stringify({uris:[current.uri],position_ms:getClipStartMs(current)})});clipElapsed=0;seconds=clipDuration;$('playState').textContent='Reproduciendo…';document.querySelector('.vinyl')?.classList.add('playing');startClipClock()}catch(e){showToast(e.message)}
}
async function pauseClip(){
 if(!playing)return;
 clipElapsed=Math.min(clipDuration,clipElapsed+Math.floor((Date.now()-clipStartedAt)/1000));stopTimer();await pausePlayback();playing=false;
 $('playState').textContent='Reproducción pausada';$('revealBtn').disabled=false;$('toAnswerBtn').disabled=false;document.querySelector('.vinyl')?.classList.remove('playing');updatePlaybackButtons('paused');
}
async function resumeClip(){
 if(playing||seconds<=0)return;
 try{if(!demoMode){await ensureSpotifyPlayerReady();await player.resume()}$('playState').textContent=demoMode?'Simulando escucha… (sin audio)':'Reproduciendo…';document.querySelector('.vinyl')?.classList.add('playing');startClipClock()}catch(e){showToast(e.message)}
}
async function restartClip(){
 stopTimer();await pausePlayback();clipElapsed=0;seconds=clipDuration;$('timer').textContent=`00:${String(clipDuration).padStart(2,'0')}`;$('progressBar').style.width='0%';$('revealBtn').disabled=true;$('toAnswerBtn').disabled=true;
 if(demoMode){$('playState').textContent='Preparada para reproducir';updatePlaybackButtons('ready');return}
 try{await player.seek(getClipStartMs(current));$('playState').textContent='Fragmento reiniciado';updatePlaybackButtons('paused')}catch(e){showToast('No se pudo reiniciar el fragmento. Pulsa reproducir.');updatePlaybackButtons('ready')}
}
async function pausePlayback(){try{if(player)await player.pause();else await api('/me/player/pause',{method:'PUT'})}catch(e){console.warn(e)}playing=false}
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function yearScore(guess){const n=Number(guess);if(!Number.isInteger(n)||!current.year)return 0;const d=Math.abs(n-current.year);if(d===0)return settings.year;if(d===1)return settings.year-settings.first;return settings.year-settings.first-(d-1)*settings.next}
async function reveal(){
 if(playing)await pauseClip();
 if(mode==='turns')return showToast('Introduce y valida primero tu respuesta.');
 if(revealed)return;revealed=true;setAnswerDetails();$('hiddenYear').textContent=current.year||'Año no disponible';showStage('reveal');
 $('toAnswerBtn').textContent='Introducir respuestas';
}
function timelinePlayer(){const list=timelineActivePlayers.length?timelineActivePlayers:players;return list[turn%list.length]}
function timelineIntervals(player){const ys=[...(timelineData[player]?.years||[])].sort((a,b)=>a-b);const out=[];out.push({label:`Antes de ${ys[0]}`,lo:null,hi:ys[0]});for(let i=0;i<ys.length-1;i++)out.push({label:`${ys[i]} — ${ys[i+1]}`,lo:ys[i],hi:ys[i+1]});out.push({label:`Después de ${ys[ys.length-1]}`,lo:ys[ys.length-1],hi:null});return out}
function timelineRenderWheel(){
 const p=timelinePlayer();
 const ys=[...(timelineData[p]?.years||[])].sort((x,y)=>x-y);
 timelineCandidates=timelineIntervals(p);
 timelineChoice=Math.max(0,Math.min(timelineCandidates.length-1,timelineChoice));
 const gap=timelineChoice;
 let above=[],below=[];
 const item=(year,boundary=false)=>({year,boundary});
 if(gap===0){
   // Before the oldest year: descending years above the button,
   // with the oldest year immediately above VALIDAR.
   above=ys.slice(0,3).reverse().map((year,j)=>item(year,j===ys.slice(0,3).length-1));
 }else if(gap===ys.length){
   // After the newest year: descending years below the button,
   // with the newest year immediately below VALIDAR.
   below=ys.slice(-3).reverse().map((year,j)=>item(year,j===0));
 }else{
   const older=ys[gap-1], newer=ys[gap];
   // Newer years above: descending order, selected upper boundary last.
   above=ys.filter(y=>y>=newer).sort((x,y)=>y-x).slice(0,3)
     .map(year=>item(year,year===newer));
   // Older years below: descending order, selected lower boundary first.
   below=ys.filter(y=>y<=older).sort((x,y)=>y-x).slice(0,3)
     .map(year=>item(year,year===older));
 }
 const fillAbove=arr=>arr.length>=3?arr:Array.from({length:3-arr.length},()=>({blank:true})).concat(arr);
 const fillBelow=arr=>arr.length>=3?arr:arr.concat(Array.from({length:3-arr.length},()=>({blank:true})));
 above=fillAbove(above); below=fillBelow(below);
 const row=x=>x.blank
   ? '<div class="timeline-wheel-item timeline-wheel-blank">···</div>'
   : `<div class="timeline-wheel-item${x.boundary?' timeline-wheel-boundary':''}">${x.year}</div>`;
 $('timelineWheelList').innerHTML=`<div class="timeline-wheel-side timeline-wheel-above">${above.map(row).join('')}</div><button type="button" id="timelineValidateCenter" class="timeline-center-btn">VALIDAR</button><div class="timeline-wheel-side timeline-wheel-below">${below.map(row).join('')}</div>`;
 let sy=null;
 $('timelineWheelList').ontouchstart=e=>{sy=e.touches[0].clientY};
 $('timelineWheelList').ontouchend=e=>{if(sy===null)return;const dy=e.changedTouches[0].clientY-sy;if(Math.abs(dy)>18)timelineStep(dy<0?1:-1);sy=null};
 $('timelineWheelList').onwheel=e=>{e.preventDefault();timelineStep(e.deltaY>0?1:-1)};
 $('timelineSelected').textContent=`Cronología: ${ys.join(' · ')}`;
 $('timelineValidateCenter').onclick=validateTurn;
}
function timelineStep(delta){
 const max=Math.max(0,timelineCandidates.length-1);
 const next=Math.max(0,Math.min(max,timelineChoice+delta));
 if(next===timelineChoice)return;
 timelineChoice=next;
 timelineRenderWheel();
 saveGame();
}
function timelineIsCorrect(year,interval){return Number.isInteger(Number(year))&&!!year&&((interval.lo===null&&year<=interval.hi)||(interval.hi===null&&year>=interval.lo)||(year>=interval.lo&&year<=interval.hi))}
function beginAnswerForm(){
 if(mode==='turns'||mode==='timeline'){
  $('answerFormTitle').textContent='Tu respuesta';$('answerFormHint').textContent=mode==='timeline'?'':'Introduce artista, título y año.';$('answerFormHint')?.classList.toggle('hidden',mode==='timeline');
  $('guessYearField')?.classList.toggle('hidden',mode==='timeline');$('timelineWheel')?.classList.toggle('hidden',mode!=='timeline');
  if(mode==='timeline'){const p=timelinePlayer();$('currentParticipant').textContent='Juega: '+p;timelineChoice=0;timelineRenderWheel();}
  if(!revealed){['guessArtist','guessTitle','guessYear'].forEach(id=>{$(id).disabled=false});$('validateTurnBtn').textContent='Validar respuesta';}
  $('guessArtist').closest('label')?.classList.toggle('hidden',demoMode);$('guessTitle').closest('label')?.classList.toggle('hidden',demoMode);showStage('turn-form');
 }else renderGroupEvaluation();
}
function timelineRecalculate(){const p=timelinePlayer(),d=timelineData[p],r=d?.last;if(!r)return;if(r.inserted){const i=d.years.indexOf(r.insertedYear);if(i>=0)d.years.splice(i,1);d.correct=Math.max(0,d.correct-1);d.roundHits=Math.max(0,d.roundHits-1);r.inserted=false;}r.year=Number(current.year);r.correct=timelineIsCorrect(r.year,{lo:r.lo,hi:r.hi});if(r.correct){d.correct++;d.roundHits++;if(!d.years.includes(r.year)){r.insertedYear=r.year;d.years.push(r.year);d.years.sort((a,b)=>a-b);r.inserted=true;}}saveGame()}
function validateTurn(){
 if(mode==='timeline'){
  const p=timelinePlayer(),choice=timelineCandidates[timelineChoice],correct=timelineIsCorrect(current.year,choice);
  revealed=true;timelineData[p].last={choice:choice.label,lo:choice.lo,hi:choice.hi,correct:false,year:current.year,artistGuess:$('guessArtist').value,titleGuess:$('guessTitle').value,inserted:false};
  const a=norm($('guessArtist').value)===norm(current.artist),t=norm($('guessTitle').value)===norm(current.title);
  timelineData[p].last.artist=a;timelineData[p].last.title=t;
  if(a){timelineData[p].artist+=settings.artist;timelineData[p].roundPoints+=settings.artist;}if(t){timelineData[p].title+=settings.title;timelineData[p].roundPoints+=settings.title;}
  timelineRecalculate();setAnswerDetails();showStage('reveal');$('toAnswerBtn').textContent='Ver resultados del turno';saveGame();return;
 }
 if(revealed){
  // La respuesta ya fue revelada: volver a mostrar la solución sin permitir editar.
  setAnswerDetails();
  showStage('reveal');
  $('toAnswerBtn').textContent='Ver resultados del turno';
  return;
 }
 if(!String($('guessYear').value).trim())return showToast('Debes introducir el año.');
 revealed=true;
 ['guessArtist','guessTitle','guessYear'].forEach(id=>{$(id).disabled=true});
 setAnswerDetails();
 showStage('reveal');
 $('toAnswerBtn').textContent='Ver resultados del turno';
 $('validateTurnBtn').textContent='Ver resultados del turno';
}
function scoreTurn(){
 if(mode==='timeline'){renderTimelineResults();return}
 const p=players[turn%players.length],offline=demoMode,yp=yearScore($('guessYear').value);
 const a=!offline&&norm($('guessArtist').value)===norm(current.artist),t=!offline&&norm($('guessTitle').value)===norm(current.title),yExact=Number($('guessYear').value)===current.year&&!!current.year;
 const pa=a?settings.artist:0,pt=t?settings.title:0,bonus=!offline&&a&&t&&yExact?settings.bonus:0,total=pa+pt+yp+bonus;
 turnScoreState={p,offline,artistAccepted:a,titleAccepted:t,yp,pa,pt,bonus,total,yearGuess:$('guessYear').value,artistGuess:$('guessArtist').value,titleGuess:$('guessTitle').value,applied:false};
 renderTurnResults();
}
function renderTimelineResults(){
 const p=timelinePlayer(),d=timelineData[p],r=d.last;if(!r)return;
 const s=scoreRows[p];
 const artistPoints=r.artist?settings.artist:0,titlePoints=r.title?settings.title:0;
 s.artist=d.artist;s.title=d.title;s.year=d.correct;s.total=d.correct;
 $('resultSongMeta').textContent=`${current.title} · ${current.artist} · ${current.year}`;
 $('roundResultsRows').innerHTML=`
 <div class="answer-result-line timeline-manual-row"><span>Artista</span><span>${esc(r.artistGuess||'—')} <small>(real: ${esc(current.artist)})</small></span><label class="manual-accept"><input type="checkbox" id="timelineAcceptArtist" ${r.artist?'checked':''}> Aceptar</label><b>+${artistPoints}</b></div>
 <div class="answer-result-line timeline-manual-row"><span>Título</span><span>${esc(r.titleGuess||'—')} <small>(real: ${esc(current.title)})</small></span><label class="manual-accept"><input type="checkbox" id="timelineAcceptTitle" ${r.title?'checked':''}> Aceptar</label><b>+${titlePoints}</b></div>
 <div class="answer-result-line"><span>Posición cronológica</span><b>${r.correct?'ACIERTO':'FALLO'}</b></div>
 <div class="answer-result-line"><span>Años acertados</span><b>${d.correct}/${timelineTarget}</b></div>
 <div class="answer-result-line"><span>Tu cronología</span><b>${d.years.join(' · ')}</b></div>
 <div class="answer-result-line total"><strong>Puntos de desempate</strong><strong>${(d.artist+d.title).toFixed(1)}</strong></div>`;
 $('roundResultsRows').querySelectorAll('input[type=checkbox]').forEach(el=>el.addEventListener('change',()=>{
   const key=el.id==='timelineAcceptArtist'?'artist':'title';
   const old=r[key]?settings[key]:0;
   r[key]=el.checked;
   const next=r[key]?settings[key]:0;
   d[key]=Math.max(0,(d[key]||0)-old+next);
   d.roundPoints=Math.max(0,(d.roundPoints||0)-old+next);
   scoreRows[p][key]=d[key];
   renderTimelineResults();
 }));
 renderLeaderboard();
 if(!r.applied){roundHistory.push({round,title:current.title,summary:`${esc(p)} · ${r.correct?'Acierto':'Fallo'} · ${d.correct}/${timelineTarget}`});r.applied=true;}
 saveGame();
}
function timelineCheckWinner(){
 if(timelineTiebreak){const list=timelineActivePlayers;const maxHits=Math.max(...list.map(p=>timelineData[p].roundHits||0));const byHits=list.filter(p=>(timelineData[p].roundHits||0)===maxHits);if(maxHits>0&&byHits.length===1){timelineWon=byHits[0];finishTimeline();return true;}const maxPts=Math.max(...list.map(p=>timelineData[p].roundPoints||0));const byPts=list.filter(p=>(timelineData[p].roundPoints||0)===maxPts);if(byPts.length===1){timelineWon=byPts[0];finishTimeline();return true;}list.forEach(p=>{timelineData[p].roundHits=0;timelineData[p].roundPoints=0});return false;}
 const reached=players.filter(p=>(timelineData[p]?.correct||0)>=timelineTarget);if(!reached.length)return false;if(reached.length===1){timelineWon=reached[0];finishTimeline();return true;}const best=Math.max(...reached.map(p=>timelineData[p].artist+timelineData[p].title));const tied=reached.filter(p=>timelineData[p].artist+timelineData[p].title===best);if(tied.length===1){timelineWon=tied[0];finishTimeline();return true;}timelineActivePlayers=tied;timelineTiebreak=true;tied.forEach(p=>{timelineData[p].roundHits=0;timelineData[p].roundPoints=0});turn=0;showToast('Desempate: continúan únicamente '+tied.join(' y '));return false;
}
function finishTimeline(){localStorage.removeItem(SAVE_KEY);updateContinueButton();view('finishView');$('finalRows').innerHTML=(timelineWon?`<h2>Ganador: ${esc(timelineWon)}</h2>`:'<h2>Playlist agotada · sin ganador</h2>')+players.map(p=>`<div class="leader-row"><span>${esc(p)}</span><b>${timelineData[p].correct} años acertados · ${(timelineData[p].artist+timelineData[p].title).toFixed(1)} puntos de desempate</b></div>`).join('')}
function renderTurnResults(){
 const r=turnScoreState;if(!r)return;
 const artistRow=r.offline?'':`<div class="answer-result-line"><span>Artista</span><span>${esc(r.artistGuess||'—')} <small>(real: ${esc(current.artist)})</small></span><label class="manual-accept"><input type="checkbox" id="acceptArtist" ${r.artistAccepted?'checked':''}> Aceptar</label><b>+${r.artistAccepted?settings.artist:0}</b></div>`;
 const titleRow=r.offline?'':`<div class="answer-result-line"><span>Título</span><span>${esc(r.titleGuess||'—')} <small>(real: ${esc(current.title)})</small></span><label class="manual-accept"><input type="checkbox" id="acceptTitle" ${r.titleAccepted?'checked':''}> Aceptar</label><b>+${r.titleAccepted?settings.title:0}</b></div>`;
 const newBonus=!r.offline&&r.artistAccepted&&r.titleAccepted&&Number(r.yearGuess)===current.year&&!!current.year?settings.bonus:0;
 const newTotal=(r.offline?0:(r.artistAccepted?settings.artist:0)+(r.titleAccepted?settings.title:0)+newBonus)+r.yp;
 $('roundResultsRows').innerHTML=`${artistRow}${titleRow}<div class="answer-result-line"><span>Año</span><span>${esc(r.yearGuess)} <small>(real: ${esc(current.year||'No disponible')})</small></span><b>${r.yp>=0?'+':''}${r.yp}</b></div><div class="answer-result-line total"><strong>Total de la ronda</strong><strong>${newTotal>=0?'+':''}${newTotal} puntos</strong></div>`;
 r.total=newTotal;r.pa=r.artistAccepted?settings.artist:0;r.pt=r.titleAccepted?settings.title:0;r.bonus=newBonus;
 $('roundResultsRows').querySelectorAll('input[type=checkbox]').forEach(el=>el.addEventListener('change',()=>{
   const old=r.total; if(el.id==='acceptArtist')r.artistAccepted=el.checked;else r.titleAccepted=el.checked;
   const val=(r.offline?0:(r.artistAccepted?settings.artist:0)+(r.titleAccepted?settings.title:0)+(r.artistAccepted&&r.titleAccepted&&Number(r.yearGuess)===current.year&&!!current.year?settings.bonus:0))+r.yp;
   const nextPa=r.artistAccepted?settings.artist:0,nextPt=r.titleAccepted?settings.title:0,nextBonus=!r.offline&&r.artistAccepted&&r.titleAccepted&&Number(r.yearGuess)===current.year&&!!current.year?settings.bonus:0;
   const s=scoreRows[r.p];s.artist+=nextPa-r.pa;s.title+=nextPt-r.pt;s.bonus+=nextBonus-r.bonus;s.total+=val-r.total;
   r.total=val;r.pa=nextPa;r.pt=nextPt;r.bonus=nextBonus;
   renderTurnResults();
 }));
 if(!r.applied){const s=scoreRows[r.p];s.artist+=r.pa;s.title+=r.pt;s.year+=r.yp;s.bonus+=r.bonus;s.total+=r.total;r.applied=true;roundHistory.push({round,title:current.title,summary:`${esc(r.p)}: ${r.total>=0?'+':''}${r.total}`});}
 else { /* edits are reflected in cumulative totals below */ }
 renderLeaderboard();saveGame();
}
function renderGroupEvaluation(){
 groupEntries=players.map(()=>({artist:false,title:false,year:''}));
 $('groupEvaluationRows').innerHTML=players.map((p,i)=>`<div class="participant-score-card" data-participant="${i}"><div class="participant-score-head"><b>${esc(p)}</b></div><label class="checkline ${demoMode?'hidden':''}"><input type="checkbox" data-kind="artist" data-index="${i}"> Ha acertado el artista (+${settings.artist})</label><label class="checkline ${demoMode?'hidden':''}"><input type="checkbox" data-kind="title" data-index="${i}"> Ha acertado el título (+${settings.title})</label><label class="year-entry">Año que ha respondido (obligatorio)<input class="input" type="number" inputmode="numeric" placeholder="Ej. 1998" data-kind="year" data-index="${i}"></label></div>`).join('');
 $('groupEvaluationRows').querySelectorAll('input').forEach(el=>el.addEventListener('input',()=>{updateGroupPreview();saveGame()}));$('confirmGroupBtn').disabled=true;showStage('group-form');updateGroupPreview();
}
function updateGroupPreview(){let complete=true;players.forEach((p,i)=>{const a=$('groupEvaluationRows').querySelector(`[data-kind="artist"][data-index="${i}"]`)?.checked||false,t=$('groupEvaluationRows').querySelector(`[data-kind="title"][data-index="${i}"]`)?.checked||false,y=$('groupEvaluationRows').querySelector(`[data-kind="year"][data-index="${i}"]`)?.value||'';groupEntries[i]={artist:a,title:t,year:y};if(!String(y).trim())complete=false});$('confirmGroupBtn').disabled=!complete;$('groupValidation').textContent=complete?'Todas las respuestas están introducidas. Ya puedes validar.':'Debes introducir el año de todos los participantes para continuar.'}
function calcGroupEntry(e){const a=!demoMode&&e.artist,t=!demoMode&&e.title,y=Number(e.year),yp=yearScore(y),exact=y===current.year&&!!current.year;return(demoMode?0:(a?settings.artist:0)+(t?settings.title:0)+(a&&t&&exact?settings.bonus:0))+yp}
function confirmGroup(){
 if(groupEntries.some(e=>!String(e.year).trim()))return showToast('Introduce el año de todos los participantes.');
 const results=[];players.forEach((p,i)=>{const e=groupEntries[i],a=!demoMode&&e.artist,t=!demoMode&&e.title,y=Number(e.year),yp=yearScore(y),bonus=!demoMode&&a&&t&&y===current.year&&!!current.year?settings.bonus:0,pa=a?settings.artist:0,pt=t?settings.title:0,total=pa+pt+yp+bonus,s=scoreRows[p];s.artist+=pa;s.title+=pt;s.year+=yp;s.bonus+=bonus;s.total+=total;const parts=[...(demoMode?[]:[['Artista',pa],['Título',pt]]),['Año',yp],...(demoMode?[]:[['Bonus',bonus]])];results.push({p,total,breakdown:parts.map(([k,v])=>`${k}: ${v>=0?'+':''}${v}`).join(' · ')});});
 $('roundResultsRows').innerHTML=results.map(r=>`<button class="result-total" data-breakdown="${esc(r.breakdown)}"><span>${esc(r.p)}</span><strong>${r.total>=0?'+':''}${r.total} puntos</strong><small>Pulsa para ver desglose</small></button>`).join('');roundHistory.push({round,title:current.title,summary:results.map(r=>`${esc(r.p)} ${r.total>=0?'+':''}${r.total}`).join(' · ')});renderLeaderboard();showStage('results');saveGame();
}
function leaderboardHTML(){
 return Object.entries(scoreRows).sort((a,b)=>mode==='timeline'
  ? (b[1].year-a[1].year)||((b[1].artist+b[1].title)-(a[1].artist+a[1].title))
  : b[1].total-a[1].total)
  .map(([name,s],i)=>`<div class="leader-row"><span class="rank">${i+1}</span><span>${esc(name)}</span><span class="leader-score">${mode==='timeline'?`${s.year} años · ${(s.artist+s.title).toFixed(1)} pts desempate`:`${s.total} pts`}</span></div>`).join('');
}
function renderLeaderboard(){if($('leaderboardRows'))$('leaderboardRows').innerHTML=leaderboardHTML()}
function finish(){if(mode==='timeline'){finishTimeline();return}localStorage.removeItem(SAVE_KEY);updateContinueButton();view('finishView');const sorted=Object.entries(scoreRows).sort((a,b)=>b[1].total-a[1].total);$('finalRows').innerHTML=sorted.map(([n,s],i)=>`<div class="leader-row"><span class="rank">${i+1}</span><span>${esc(n)}</span><b>${s.total} pts</b></div>`).join('')}
renderDemoFilters();
$('sourceOfflineBtn').onclick=()=>setSourceMode('offline');$('sourceSpotifyBtn').onclick=()=>setSourceMode('spotify');$('spotifyPlaylistModeBtn').onclick=()=>setSpotifySubmode('playlist');$('spotifyFiltersModeBtn').onclick=()=>setSpotifySubmode('filters');$('offlineStartBtn').onclick=startOfflineGame;$('spotifyFilterStartBtn').onclick=startSpotifyFilterGame;$('exportCatalogBtn').onclick=()=>exportLocalCatalog().catch(e=>showToast(e.message));
$('clipMode')?.addEventListener('change',configureClip);$('clipDuration')?.addEventListener('change',configureClip);$('connectBtn').onclick=async()=>{
 try{
  if(token||localStorage.getItem('mq_refresh')||sessionStorage.getItem('mq_refresh')){
   $('spotifyState').textContent='Reconectando…';
   await ensureSpotifyPlayerReady();
   await loadPlaylists();
   $('spotifyState').textContent='Reproductor listo';
   showToast('Spotify conectado y reproductor listo.');
  }else await connect();
 }catch(e){console.error('Error al reconectar Spotify:',e);showToast('No se pudo reconectar Spotify: '+e.message)}
};$('addPlayerBtn').onclick=addPlayer;$('playerName').addEventListener('keydown',e=>{if(e.key==='Enter')addPlayer()});document.querySelectorAll('.mode-card[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$('playlistSelect').onchange=()=>{const p=playlists.find(p=>p.id===$('playlistSelect').value);if(p)$('playlistUrl').value='https://open.spotify.com/playlist/'+p.id};$('loadPlaylistBtn').onclick=async()=>{try{const id=playlistId($('playlistUrl').value||$('playlistSelect').value);await loadPlaylist(id)}catch(e){showToast(e.message);$('playlistInfo').textContent=e.message}};$('startBtn').onclick=startGame;$('playBtn').onclick=play30;$('pauseBtn').onclick=pauseClip;$('resumeBtn').onclick=resumeClip;$('restartBtn').onclick=restartClip;$('stageBackBtn').onclick=backStage;$('searchOriginalYearBtn').onclick=searchOriginalYear;$('answerYear').addEventListener('change',()=>{const v=Number($('answerYear').value);if(!Number.isInteger(v)||v<1800||v>2100){$('answerYear').value=current?.year||'';return showToast('Introduce un año válido entre 1800 y 2100.')}current.year=v;$('hiddenYear').textContent=String(v);if(mode==='timeline'&&timelineData[timelinePlayer()]?.last){timelineRecalculate();if(gameStage==='results')renderTimelineResults()}saveGame();});$('revealBtn').onclick=reveal;$('toAnswerBtn').onclick=()=>{if((mode==='turns'||mode==='timeline')&&gameStage==='reveal'){scoreTurn();showStage('results');}else beginAnswerForm()};$('validateTurnBtn').onclick=validateTurn;
['guessArtist','guessTitle','guessYear'].forEach(id=>$(id)?.addEventListener('input',saveGame));$('confirmGroupBtn').onclick=confirmGroup;$('rankingBtn').onclick=()=>showStage('ranking');$('nextBtn').onclick=async()=>{if(mode==='timeline'){turn++;const n=timelineActivePlayers.length||players.length;if((turn%n===0||deck.length===0)&&timelineCheckWinner())return;}else turn++;await nextTrack()};$('roundResultsRows').addEventListener('click',e=>{const b=e.target.closest('[data-breakdown]');if(b)showToast(b.dataset.breakdown)});$('backBtn').onclick=()=>{stopTimer();pausePlayback();saveGame();view('homeView');updateContinueButton()};$('newGameBtn').onclick=()=>{view('homeView');updateContinueButton()};
$('newGameHomeBtn').onclick=()=>view('setupView');
$('continueGameBtn').onclick=resumeSavedGame;
(async()=>{try{
 const q=new URLSearchParams(location.search);
 if(q.has('error'))throw Error('Spotify no ha autorizado la conexión.');
 if(q.has('code'))await exchangeCode();
 // Persistir autorización entre cierres completos del navegador/PWA.
 token=localStorage.getItem('mq_token')||sessionStorage.getItem('mq_token')||token;
 tokenExpiry=Number(localStorage.getItem('mq_expiry')||sessionStorage.getItem('mq_expiry'))||tokenExpiry;
 const storedRefresh=localStorage.getItem('mq_refresh')||sessionStorage.getItem('mq_refresh');
 if(token&&Date.now()>=tokenExpiry-30000&&storedRefresh)await refreshToken();
 if(token&&Date.now()<tokenExpiry){
  $('spotifyState').textContent='Conectando…';$('connectBtn').textContent='Spotify conectado';
  if(!window.Spotify){
   const s=document.createElement('script');s.src='https://sdk.scdn.co/spotify-player.js';
   s.onerror=()=>{$('spotifyState').textContent='No se pudo cargar Spotify';showToast('No se pudo cargar el reproductor de Spotify. Comprueba la conexión y recarga la aplicación.')};
   document.body.appendChild(s);
  }else initPlayer();
  await loadPlaylists().catch(e=>{console.warn('No se pudieron cargar las playlists al restaurar Spotify:',e);});
  $('spotifyState').textContent='Cuenta autorizada · iniciando reproductor';
  $('spotifyState')?.classList.add('ok');
 }else if(storedRefresh){
  $('spotifyState').textContent='Renovando conexión con Spotify…';
  await refreshToken();
  const s=document.createElement('script');s.src='https://sdk.scdn.co/spotify-player.js';s.dataset.mqSpotifySdk='1';document.body.appendChild(s);
  await loadPlaylists().catch(e=>console.warn(e));
 }else{
  $('spotifyState').textContent='Conecta Spotify para reproducir';
 }
 }catch(e){console.error('No se pudo restaurar Spotify:',e);$('spotifyState').textContent='Spotify necesita reconexión';showToast('No se pudo restaurar la conexión con Spotify: '+e.message)}})();
setSourceMode('offline');updateContinueButton();window.addEventListener('pagehide',saveGame);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveGame()});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
