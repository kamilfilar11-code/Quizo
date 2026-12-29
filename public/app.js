const socket = io();
const $ = id => document.getElementById(id);
let role = null, roomState = null, answered = false, drawing = false, last = null, currentKey = "";
let canvas = null, ctx = null;
const speak = text => { try { if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang="pl-PL"; u.rate=1; speechSynthesis.speak(u); } } catch(e){} };

$("hostBtn").onclick = () => socket.emit("createRoom", {}, res => {
  if (res.ok) { role="host"; $("home").classList.add("hidden"); $("game").classList.remove("hidden"); }
});
$("joinBtn").onclick = () => {
  const code=$("code").value.trim().toUpperCase(), name=$("name").value.trim();
  if (!code || !name) return alert("Wpisz kod pokoju i pseudonim.");
  socket.emit("joinRoom",{code,name},res=>{
    if(!res.ok) alert(res.error);
    else { role="player"; $("home").classList.add("hidden"); $("game").classList.remove("hidden"); }
  });
};
$("code").addEventListener("input", e => e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""));
socket.on("connect",()=>{$("status").innerHTML="<i></i> Połączono";});
socket.on("disconnect",()=>{$("status").innerHTML="<i class='offline'></i> Ponowne łączenie…";});
socket.on("state",s=>{
  const previous=roomState; roomState=s;
  const key=`${s.phase}-${s.roundIndex}-${s.questionIndex}-${role}`;
  if (key!==currentKey) { currentKey=key; answered=!!s.answered; renderContent(s); }
  else if (role==="player" && s.answered) answered=true;
  updateChrome(s);
  updateDrawingGallery(s);
  if ((!previous || previous.phase!==s.phase) && s.phase==="score") speak("Koniec konkurencji. Czas na wyniki.");
  if ((!previous || previous.phase!=="finished") && s.phase==="finished") speak("Mamy zwycięzcę Wielkiego Teleturnieju!");
});
socket.on("answerResult",r=>{
  answered=true;
  const mapInfo = Number.isFinite(r.distanceKm) ? ` Odległość od celu: ${r.distanceKm.toFixed(1)} km.` : "";
  showNotice(r.message || (r.correct?`Dobrze! +${r.points} pkt`:`Tym razem nie. +${r.points} pkt`) + mapInfo,r.correct);
  if (canvas) canvas.classList.add("locked");
});
function updateChrome(s){
  const roundTitle=s.round?.title||"Lobby";
  const progress=s.phase==="question" && s.round?.count ? ` · ${s.questionIndex+1}/${s.round.count}` : "";
  $("roundName").textContent=roundTitle+progress;
  $("timer").textContent=s.phase==="question"?`00:${String(s.timeLeft).padStart(2,"0")}`:"";
  $("message").textContent=s.phase==="lobby"?"Czekamy na uczestników":s.phase==="score"?"WYNIKI KONKURENCJI":s.phase==="finished"?"🏆 WIELKI ZWYCIĘZCA":s.message||"";
  $("roomCode").textContent=role==="host"?`KOD DOŁĄCZENIA  ${s.code}`:"";
  $("playerCount").textContent=`${s.players.length}`;
  $("players").innerHTML=s.players.map(p=>`<div class="player-chip"><span class="player-dot"></span><b>${escapeHtml(p.name)}</b><strong>${p.score}</strong><small>pkt</small></div>`).join("");
}
function renderContent(s){
  const c=$("content"),h=$("hostControls"); c.innerHTML=""; h.innerHTML="";
  if(s.phase==="lobby"){
    c.innerHTML=`<div class="lobby-state"><div class="big-icon">✦</div><h2>Pokój gotowy!</h2><p>Wejdź na tej stronie na telefonie i wpisz kod widoczny na telewizorze.</p><div class="join-code">${s.code}</div><div class="subtle">${s.players.length} uczestników czeka na start</div></div>`;
    if(role==="host"){const b=button("ROZPOCZNIJ TELETURNIEJ","btn-primary");b.disabled=!s.players.length;b.onclick=()=>socket.emit("startGame");h.append(b);}
  } else if(s.phase==="question" && s.question){
    const q=s.question;
    if(role==="host" && q.type!=="draw"){
      c.innerHTML=`<div class="tv-prompt"><div class="eyebrow compact">PYTANIE DLA GRACZY</div><h2>${escapeHtml(q.text)}</h2><p>Odpowiedzi wpisują uczestnicy na swoich telefonach.</p><div class="waiting-pulse">OCZEKIWANIE NA ODPOWIEDZI <span>● ● ●</span></div></div>`;
    } else if(q.type==="choice"){
      c.innerHTML=`<div class="question-label">TWOJE ZADANIE</div><h2>${escapeHtml(q.text)}</h2><div class="answers">${q.answers.map((a,i)=>`<button class="answer-btn" data-i="${i}"><span>${"ABCD"[i]}</span>${escapeHtml(a)}</button>`).join("")}</div><div class="subtle">Wybierz jedną odpowiedź. Na wysłanie masz ograniczony czas.</div>`;
      c.querySelectorAll(".answer-btn").forEach(b=>b.onclick=()=>submit(Number(b.dataset.i)));
      if(s.answered) showNotice("Odpowiedź wysłana. Czekaj na kolejne pytanie.",true);
    } else if(q.type==="text"){
      c.innerHTML=`<div class="question-label">ZAGADKA DO ROZWIĄZANIA</div><h2>${escapeHtml(q.text)}</h2><div class="text-answer"><input id="freeAnswer" type="text" maxlength="80" placeholder="Wpisz swoją odpowiedź…" autocomplete="off"><button id="sendText" class="btn btn-primary">ZATWIERDŹ ODPOWIEDŹ</button></div><div class="subtle">Twoja odpowiedź jest prywatna — nie wyświetlamy jej na telewizorze.</div>`;
      const input=$("freeAnswer"), send=$("sendText");
      send.onclick=()=>{const v=input.value.trim();if(!v)return showNotice("Najpierw wpisz odpowiedź.",false);submit(v);};
      input.addEventListener("keydown",e=>{if(e.key==="Enter")send.click();});
      if(s.answered){input.disabled=true;send.disabled=true;showNotice("Odpowiedź wysłana. Czekaj na wynik.",true);}
      else input.focus({preventScroll:true});
    } else if(q.type==="map"){
      c.innerHTML=`<div class="question-label">ZNAJDŹ MIEJSCE NA MAPIE POLSKI</div><h2>${escapeHtml(q.text)}</h2><div id="realMap" class="real-map" role="application" aria-label="Mapa Polski do wskazania lokalizacji"></div><div class="subtle">Dotknij mapy, aby wskazać punkt. Mapa działa bez zewnętrznych serwerów i nie pokazuje nazw miejscowości.</div>`;
      renderOfflineMap($("realMap"));
      const controls=document.createElement("button");
      controls.id="confirmMap";controls.className="btn btn-primary map-confirm";controls.textContent="ZATWIERDŹ PUNKT";controls.disabled=true;
      controls.onclick=()=>{if(window.pendingMapPoint)submit(window.pendingMapPoint);};
      c.append(controls);
      if(s.answered){controls.disabled=true;showNotice("Miejsce wysłane. Czekaj na wynik.",true);}
    } else if(q.type==="draw"){
      if(role==="host"){
        c.innerHTML=`<div class="drawing-tv"><div class="big-icon">✎</div><h2>Galeria na żywo</h2><p>Prace uczestników pojawiają się tutaj w trakcie rysowania.</p><div class="waiting-pulse">GŁOSOWANIE PUBLICZNOŚCI <span>● ● ●</span></div></div><div id="liveDrawingGallery" class="drawing-gallery live-drawing-gallery"><div class="gallery-empty">Czekamy na pierwsze rysunki…</div></div>`;
      } else {
        c.innerHTML=`<div class="question-label">TWOJE HASŁO DO NARYSOWANIA</div><h2>${escapeHtml(q.text)}</h2>
          <div class="drawing-toolbar">
            <div class="tool-group"><span>KOLOR</span><button class="color-dot selected" data-color="#17213d" style="--dot:#17213d" aria-label="Granatowy"></button><button class="color-dot" data-color="#e74c3c" style="--dot:#e74c3c" aria-label="Czerwony"></button><button class="color-dot" data-color="#f39c12" style="--dot:#f39c12" aria-label="Pomarańczowy"></button><button class="color-dot" data-color="#f1c40f" style="--dot:#f1c40f" aria-label="Żółty"></button><button class="color-dot" data-color="#27ae60" style="--dot:#27ae60" aria-label="Zielony"></button><button class="color-dot" data-color="#2980b9" style="--dot:#2980b9" aria-label="Niebieski"></button><button class="color-dot" data-color="#8e44ad" style="--dot:#8e44ad" aria-label="Fioletowy"></button><button class="color-dot" data-color="#111111" style="--dot:#111111" aria-label="Czarny"></button></div>
            <div class="tool-group"><label for="brushSize">GRUBOŚĆ</label><input id="brushSize" type="range" min="2" max="28" value="8"></div>
            <div class="tool-group"><button id="eraserPad" class="tool-btn">GUMKA</button><button id="undoPad" class="tool-btn">COFNIJ</button></div>
          </div>
          <div class="canvas-wrap"><canvas id="pad" width="900" height="520"></canvas></div>
          <div class="draw-tools"><button id="clearPad" class="btn btn-ghost">WYCZYŚĆ</button><button id="saveDrawing" class="btn btn-primary">ZAPISZ RYSUNEK</button></div>
          <div class="subtle">Możesz zmieniać kolory i grubość linii, używać gumki oraz cofać ostatnie ruchy.</div>
          <div class="gallery-title">PRACE POZOSTAŁYCH UCZESTNIKÓW <span>GŁOSUJ NA NAJCIEKAWSZĄ</span></div><div id="liveDrawingGallery" class="drawing-gallery live-drawing-gallery"><div class="gallery-empty">Gdy pojawią się rysunki, zobaczysz je tutaj.</div></div>`;
        setupPad();
        if(q.submitted){answered=true;showNotice("Rysunek zapisany! Poczekaj na koniec rundy.",true);lockPad();}
      }
    }
  } else if(s.phase==="score"){
    const sorted=[...s.players].sort((a,b)=>b.score-a.score);
    const anecdote=getIntermissionAnecdote(s.roundIndex);
    c.innerHTML=`<div class="results-head"><div class="eyebrow compact">PODSUMOWANIE</div><h2>Świetna robota!</h2><p>Aktualna klasyfikacja uczestników</p></div><div class="scoreboard">${sorted.map((p,i)=>`<div class="score-row"><span class="rank">${i+1}</span><b>${escapeHtml(p.name)}</b><strong>${p.score} <small>pkt</small></strong></div>`).join("")}</div><aside class="intermission-anecdote"><div class="anecdote-kicker">✦ CHWILA ODDECHU · ANEGDOTA TELETURNIEJOWA</div><h3>${anecdote.title}</h3><p>${anecdote.text}</p><div class="anecdote-signoff">Pamiętaj: to tylko anegdota. Ale brzmi podejrzanie znajomo. 😉</div></aside>${s.drawings?.length?`<div class="gallery-title">GALERIA RYSUNKÓW <span>ODKRYTE PO RUNDZIE</span></div><div class="drawing-gallery">${s.drawings.map(d=>`<figure><img src="${d.data}" alt="Rysunek uczestnika ${escapeHtml(d.name)}"><figcaption>${escapeHtml(d.name)} <small>• zadanie ${d.questionIndex+1}</small></figcaption></figure>`).join("")}</div>`:""}<div class="subtle next-hint">Następna konkurencja rozpocznie się automatycznie za chwilę.</div>`;
  } else if(s.phase==="finished"){
    const sorted=[...s.players].sort((a,b)=>b.score-a.score), winner=sorted[0];
    c.innerHTML=`<div class="winner-panel"><div class="trophy">🏆</div><div class="eyebrow compact">MISTRZ WIELKIEGO TELETURNIEJU</div><h2>${escapeHtml(winner?.name||"Zwycięzca")}!</h2><p>Gratulacje! To był finał pełen emocji.</p></div><div class="scoreboard">${sorted.map((p,i)=>`<div class="score-row"><span class="rank">${i+1}</span><b>${escapeHtml(p.name)}</b><strong>${p.score} <small>pkt</small></strong></div>`).join("")}</div>`;
  }
}


function getIntermissionAnecdote(roundIndex){
  const stories=[
    {title:"Wielki plan, mały szczegół",text:"Pewien uczestnik był tak pewny odpowiedzi, że zdążył już świętować, zanim przeczytał ostatnie trzy słowa pytania. Od tamtej pory jego drużyna wprowadziła zasadę: najpierw czytamy, potem triumfujemy."},
    {title:"Artysta przez duże A",text:"Ktoś narysował tak tajemniczy obrazek, że drużyna odgadła: wieloryb, czajnik, a na końcu… mapę pogody. Autor upierał się, że to kot. Kot do dziś nie zabiera głosu w tej sprawie."},
    {title:"Mózg na przerwie",text:"Podczas quizu zawodnik znał odpowiedź, ale mózg wysłał mu komunikat: „chwilowo niedostępne, spróbuj po przekąsce”. Po jednym ciastku wiedza wróciła. Niestety czas już minął."},
    {title:"Muzyczna pomyłka",text:"Uczestnik rozpoznał melodię bezbłędnie, po czym podał tytuł piosenki, wykonawcę i rok… ale z zupełnie innego utworu. Jury doceniło pewność siebie. Punktów nie przyznało."},
    {title:"Nawigacja intuicyjna",text:"W rundzie mapowej ktoś wskazał miejsce z miną zawodowego kartografa. Gdy zapytano, skąd ta pewność, odpowiedział: „mam dobrą intuicję i kiedyś przejeżdżałem obok”. Geografia westchnęła."},
    {title:"Finałowa strategia",text:"Przed finałem zawodnik oznajmił, że ma żelazną strategię: nie panikować, nie zgadywać i ufać intuicji. Po pierwszym pytaniu dodał do planu punkt czwarty: jednak trochę panikować."}
  ];
  return stories[((Number(roundIndex)||0)%stories.length+stories.length)%stories.length];
}

function renderOfflineMap(container){
  if(!container)return;
  // Stylized outline of Poland in geographic coordinates (no labels or external tiles).
  const W=760,H=470,minLon=13.8,maxLon=24.3,minLat=48.8,maxLat=55.0;
  const project=(lon,lat)=>[(lon-minLon)/(maxLon-minLon)*W,(maxLat-lat)/(maxLat-minLat)*H];
  const border=[[14.1,53.9],[14.5,53.2],[14.3,52.5],[14.8,51.9],[14.6,51.2],[15.1,50.7],[15.0,50.1],[15.8,50.0],[16.4,50.3],[17.1,50.2],[17.7,49.6],[18.6,49.4],[19.4,49.0],[20.2,49.1],[20.9,49.4],[21.7,49.3],[22.4,49.5],[23.0,50.0],[23.7,50.2],[23.8,50.9],[23.5,51.5],[23.7,52.2],[23.4,52.8],[23.6,53.4],[23.2,53.8],[23.4,54.3],[22.6,54.5],[21.8,54.4],[21.0,54.8],[20.2,54.6],[19.3,54.8],[18.4,54.6],[17.6,54.7],[16.8,54.5],[16.0,54.6],[15.2,54.3],[14.6,54.2]];
  const path=border.map((p,i)=>{const [x,y]=project(...p);return `${i?"L":"M"}${x.toFixed(1)},${y.toFixed(1)}`}).join(" ")+" Z";
  container.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" class="offline-map-svg">
    <defs>
      <linearGradient id="mapOcean" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#092b4d"/><stop offset="1" stop-color="#152a4a"/></linearGradient>
      <linearGradient id="mapLand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#23566c"/><stop offset="1" stop-color="#193b5a"/></linearGradient>
      <pattern id="mapGrid" width="76" height="58.75" patternUnits="userSpaceOnUse"><path d="M76 0H0V58.75" fill="none" stroke="#9bdce5" stroke-opacity=".16" stroke-width="1"/></pattern>
      <filter id="mapGlow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect width="${W}" height="${H}" rx="16" fill="url(#mapOcean)"/>
    <rect width="${W}" height="${H}" fill="url(#mapGrid)"/>
    <path d="${path}" fill="url(#mapLand)" stroke="#f2c96f" stroke-width="5" stroke-linejoin="round" filter="url(#mapGlow)"/>
    <path d="${path}" fill="url(#mapGrid)" stroke="#ffe2a0" stroke-opacity=".5" stroke-width="1.5"/>
    <path d="M80 105 Q170 145 240 125 T390 150 T560 110 M95 290 Q220 245 300 290 T520 280 T700 330" fill="none" stroke="#80d9e7" stroke-opacity=".25" stroke-width="3"/>
    <text x="380" y="445" text-anchor="middle" fill="#c3d7ed" fill-opacity=".72" font-size="13" letter-spacing="4">POLSKA • MAPA BEZ PODPISÓW</text>
    <circle id="mapPinHalo" cx="-30" cy="-30" r="15" fill="#ffd36b" fill-opacity=".22"/>
    <circle id="mapPin" cx="-30" cy="-30" r="7" fill="#ffe08a" stroke="#fff" stroke-width="3"/>
    <rect width="${W}" height="${H}" fill="transparent" style="cursor:crosshair"/>
  </svg>`;
  const svg=container.querySelector("svg");
  svg.addEventListener("pointerdown",e=>{
    if(answered)return;
    const rect=svg.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width*W, y=(e.clientY-rect.top)/rect.height*H;
    const lon=minLon+(x/W)*(maxLon-minLon), lat=maxLat-(y/H)*(maxLat-minLat);
    const pin=svg.querySelector("#mapPin"), halo=svg.querySelector("#mapPinHalo");
    pin.setAttribute("cx",x);pin.setAttribute("cy",y);halo.setAttribute("cx",x);halo.setAttribute("cy",y);
    window.pendingMapPoint={lat,lon};
    const btn=$("confirmMap");if(btn)btn.disabled=false;
  });
}

function updateDrawingGallery(s){
  const gallery=$("liveDrawingGallery");
  if(!gallery || !s || s.round?.id!=="draw")return;
  const drawings=(s.drawings||[]).filter(d=>d.questionIndex===s.questionIndex);
  if(!drawings.length){gallery.innerHTML='<div class="gallery-empty">Czekamy na pierwsze rysunki…</div>';return;}
  gallery.innerHTML=drawings.map(d=>{
    const mine=role==="player" && d.playerId===socket.id;
    const voted=!!s.myDrawingVote;
    const canVote=role==="player" && !mine && !voted && s.phase==="question";
    return `<figure class="live-drawing-card"><img src="${d.data}" alt="Rysunek uczestnika ${escapeHtml(d.name)}"><figcaption><b>${escapeHtml(d.name)}</b><small>Głosy: ${Number(d.votes)||0}</small>${canVote?`<button class="vote-drawing-btn" data-player="${escapeHtml(d.playerId)}">GŁOSUJ</button>`:mine?'<small>To Twoja praca</small>':s.myDrawingVote===d.playerId?'<small class="voted-label">Twój głos ✓</small>':''}</figcaption></figure>`;
  }).join("");
  gallery.querySelectorAll(".vote-drawing-btn").forEach(btn=>btn.onclick=()=>{
    btn.disabled=true;
    socket.emit("voteDrawing",{playerId:btn.dataset.player},res=>{
      if(!res?.ok){btn.disabled=false;showNotice(res?.error||"Nie udało się oddać głosu.",false);}
      else showNotice("Głos oddany! Dzięki za udział.",true);
    });
  });
}

function submit(value){if(answered)return;answered=true;socket.emit("answer",{value});}
function button(label,cls){const b=document.createElement("button");b.className=`btn ${cls}`;b.textContent=label;return b;}
function showNotice(text,good){const c=$("content");let n=c.querySelector(".feedback");if(!n){n=document.createElement("div");n.className="feedback";c.append(n);}n.className=`feedback ${good?"good":"bad"}`;n.textContent=text;}
function setupPad(){
  canvas=$("pad");if(!canvas)return;
  ctx=canvas.getContext("2d");ctx.lineWidth=8;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#17213d";
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  let color="#17213d",size=8,eraser=false,history=[];
  const snapshot=()=>{try{history.push(ctx.getImageData(0,0,canvas.width,canvas.height));if(history.length>25)history.shift();}catch(e){}};
  snapshot();
  const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];};
  canvas.onpointerdown=e=>{if(answered)return;snapshot();drawing=true;last=point(e);canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...last);};
  canvas.onpointermove=e=>{if(!drawing||answered)return;const p=point(e);ctx.lineWidth=size;ctx.strokeStyle=eraser?"#ffffff":color;ctx.lineTo(...p);ctx.stroke();last=p;};
  canvas.onpointerup=()=>{drawing=false;ctx.closePath();};
  canvas.onpointercancel=()=>{drawing=false;};
  $("clearPad").onclick=()=>{if(answered)return;snapshot();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);};
  $("undoPad").onclick=()=>{if(answered||history.length<2)return;history.pop();ctx.putImageData(history[history.length-1],0,0);};
  $("brushSize").oninput=e=>{size=Number(e.target.value)||8;};
  $("eraserPad").onclick=()=>{eraser=!eraser;$("eraserPad").classList.toggle("active",eraser);};
  document.querySelectorAll(".color-dot").forEach(b=>b.onclick=()=>{color=b.dataset.color;eraser=false;$("eraserPad").classList.remove("active");document.querySelectorAll(".color-dot").forEach(x=>x.classList.toggle("selected",x===b));});
  $("saveDrawing").onclick=()=>{
    if(answered)return;
    const data=canvas.toDataURL("image/png");
    $("saveDrawing").disabled=true;
    socket.emit("submitDrawing",{data},res=>{
      if(!res?.ok){$("saveDrawing").disabled=false;showNotice(res?.error||"Nie udało się zapisać rysunku.",false);}
    });
  };
}
function lockPad(){if(canvas)canvas.classList.add("locked");const b=$("saveDrawing");if(b)b.disabled=true;const clear=$("clearPad");if(clear)clear.disabled=true;}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
