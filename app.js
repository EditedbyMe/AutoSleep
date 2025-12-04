let currentUser = null;
let currentPage = "home";

function showPortal(msg) {
  switchPage('portal');
  document.getElementById("portal-msg").textContent = msg || "";
}
function showRegister() {
  switchPage('register');
  document.getElementById("register-msg").textContent = "";
}
function switchPage(page) {
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById(page).classList.add('active');
  if(page==='app-main') { switchInner('home'); }
}
function switchInner(page) {
  currentPage=page;
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  let bnav=document.querySelector('.nav-btn[data-page="'+page+'"]');
  if(bnav) bnav.classList.add('active');
  document.querySelectorAll('.spage').forEach(s=>s.classList.remove('active'));
  document.getElementById(page).classList.add('active');
  if(page==="home")    renderHome();
  if(page==="sleep")   renderSleep();
  if(page==="breaks")  renderBreaks();
  if(page==="streaks") renderStreaks();
  if(page==="stats")   renderStats();
  if(page==="logs")    renderLogs();
  if(page==="settings")renderSettings();
}
function handleLogin(ev) {
  ev.preventDefault();
  let u = document.getElementById("login-user").value.trim();
  let p = document.getElementById("login-pass").value;
  if(validateLogin(u,p)) {
    currentUser = u;
    document.getElementById("user-greet").textContent = "Bienvenido/a: " + u;
    switchPage('app-main');
    switchInner('home');
    applySettings();
    logAction(u,"Login","Sesión iniciada");
    if(!localStorage.getItem("tour-"+u)) {
      setTimeout(()=>{startTour();},620);
      localStorage.setItem("tour-"+u,"1");
    }
  } else showPortal("Usuario o contraseña inválidos");
}
function handleRegister(ev) {
  ev.preventDefault();
  let u = document.getElementById("register-user").value.trim();
  let p = document.getElementById("register-pass").value;
  if(u && p && registerUser(u,p)) {
    showPortal("¡Listo! Inicia sesión.");
  } else {
    document.getElementById("register-msg").textContent = "Usuario existente o campos vacíos.";
  }
}
document.getElementById("login-form").onsubmit = handleLogin;
document.getElementById("register-form").onsubmit = handleRegister;
document.getElementById("goto-register").onclick = showRegister;
document.getElementById("goto-login").onclick = ()=>showPortal();
document.getElementById("logout").onclick = ()=>{
  logAction(currentUser,"Logout","Cierre de sesión");
  currentUser=null;
  showPortal("");
};
document.querySelectorAll('.nav-btn').forEach(btn=>{
  btn.onclick=()=>switchInner(btn.dataset.page);
});

// ------ SUPER-STREAKS --------
function getStreaks() {
  let sleep = getUserSleep(currentUser), breaks = getUserBreaks(currentUser);
  let streak8h = 0, streakSleepTime = 0, streakNoMala = 0, 
      bestDiary = 0, currentDiary = 0, appDays = 0, siestaStreak = 0, 
      firstRegEarly = 0, breaksStreak = 0;
  let best8h = 0, bestSleepTime = 0, bestNoMala = 0, bestSiesta = 0, bestBreaks = 0;
  let diary = 0, lastDay = null;
  for(let i=0;i<sleep.length;i++){
    let d = sleep[i];
    if(i===0 || (new Date(d.fechaDormir).getDate() === new Date(lastDay).getDate()-1)) { diary++; }
    else { if(diary>bestDiary) bestDiary=diary; diary=1; }
    lastDay = d.fechaDormir;
    if(d.duracion/60>=8){ streak8h++; if(streak8h>best8h) best8h=streak8h;}
    else streak8h=0;
    if(d.calidad!=='mala'){ streakNoMala++; if(streakNoMala>bestNoMala) bestNoMala=streakNoMala; }
    else streakNoMala=0;
    let h = new Date(d.fechaDormir).getHours();
    if(h>=22&&h<=23.5){ streakSleepTime++; if(streakSleepTime>bestSleepTime) bestSleepTime=streakSleepTime;}
    else streakSleepTime=0;
    if(i===0 && new Date(d.fechaDormir).getHours()<=23) firstRegEarly++;
  }
  if(diary>bestDiary) bestDiary=diary;
  for(let i=0;i<breaks.length;i++){
    if(breaks[i].tipo==="corto"){ siestaStreak++; if(siestaStreak>bestSiesta) bestSiesta=siestaStreak; }
    else siestaStreak=0;
  }
  let usedDays = {};
  [...sleep,...breaks].forEach(r=>{
    let day = r.fechaDormir ? r.fechaDormir.slice(0,10) : (r.inicio? r.inicio.slice(0,10) : null);
    if(day) usedDays[day]=true;
  });
  appDays = Object.keys(usedDays).length;
  let today = new Date();
  for(let i=0;i<7;i++){
    let d = new Date(today); d.setDate(today.getDate()-i);
    let dStr = d.toISOString().slice(0,10);
    if(breaks.find(b=>b.inicio.slice(0,10)===dStr)) breaksStreak++;
    else break;
  }
  if(breaksStreak>bestBreaks) bestBreaks = breaksStreak;
  return {
    mejores: {
      consecutivos8h: best8h, dormirEnHorario: bestSleepTime,
      seguidosSinMala: bestNoMala, diario: bestDiary,
      siestas: bestSiesta, diasUso: appDays, primeRegTemprano: firstRegEarly, breaks: bestBreaks
    },
    actuales: {
      consecutivos8h: streak8h, dormirEnHorario: streakSleepTime,
      seguidosSinMala: streakNoMala, diario: diary,
      siestas: siestaStreak, diasUso: appDays, primeRegTemprano: firstRegEarly, breaks: breaksStreak
    }
  }
}

function renderHome() {
  const sleep = getUserSleep(currentUser), streaks = getStreaks();
  let thisMonth = sleep.filter(r=>r.fechaDormir.slice(0,7)===(new Date()).toISOString().slice(0,7));
  let lastMonthDate = new Date(); lastMonthDate.setMonth(lastMonthDate.getMonth()-1);
  let lastMonthStr = lastMonthDate.toISOString().slice(0,7);
  let lastMonth = sleep.filter(r=>r.fechaDormir.slice(0,7)===lastMonthStr);
  function avg(arr){ return arr.length?arr.reduce((a,b)=>a+b.duracion,0)/arr.length/60:0;}
  let avgThis = avg(thisMonth), avgLast = avg(lastMonth);
  let dif = (avgThis-avgLast).toFixed(2);
  let spark = dif>0.1? "subiendo 🔼": (dif<-0.1? "bajando 🔽":"estable 🟢");
  let advice = "";
  if(avgThis<7) advice = "¡Intenta acostarte más temprano, podrías mejorar tu energía!";
  else if(streaks.actuales.dormirEnHorario<2) advice = "Dormir antes de las 23:00 mejora la calidad del sueño.";
  else advice = "🟢 ¡Sigue así! Tu sueño es saludable esta semana.";
  document.getElementById("home").innerHTML = `
    <div class="card" style="margin-top:2.2em;">
      <h2>¡Hola, ${currentUser || ''}!</h2>
      <div style="font-size:1.12em;margin:.7em 0">${new Date().toLocaleDateString('es-ES',{weekday:"long",month:"short",day:"numeric"})}</div>
      <div class="status">Progreso mensual: ${spark} (${dif}h/mes)</div>
      <hr>
      <div style="margin:.95em 0;font-size:1.06em;">Dormiste este mes: <b>${avgThis.toFixed(2)}h/día</b><br> Mes anterior: <b>${avgLast.toFixed(2)}h/día</b></div>
      <div style="margin:1.1em 0;" class="medal">¡Racha diaria: ${streaks.actuales.diario} días!</div>
      <button class="btn btn-main" onclick="startTour(true)">Ver guía rápida 🌟</button>
    </div>
    <div class="card" style="background:#f3faff;color:#2e538d"><b>Consejo:</b> ${advice}</div>
  `;
}

function renderSleep() {
  let s = getUserSleep(currentUser);
  let today = new Date();
  let d = today.toISOString().slice(0,10);
  document.getElementById("sleep").innerHTML=`
  <div class="card">
    <h2>Registrar sueño</h2>
    <form id="sleep-form">
      <label>Día:</label>
      <input type="date" id="sleep-date" required value="${d}">
      <label>¿Desde?</label>
      <input type="time" id="sleep-inicio" required value="22:00">
      <label>¿Hasta?</label>
      <input type="time" id="sleep-fin" required value="07:00">
      <label>Calidad:</label>
      <select id="sleep-calidad">
        <option value="buena">😃 Buena</option>
        <option value="regular">😐 Regular</option>
        <option value="mala">😴 Mala</option>
      </select>
      <label>Nota personal (opcional):</label>
      <input type="text" id="sleep-note" maxlength="100" placeholder="Ej. estrés, viaje, dolor, etc.">
      <button type="submit" class="btn btn-main" style="margin-top:.6em">Guardar</button>
    </form>
    <div class="msg" id="sleep-msg"></div>
  </div>
  <div class="card" style="margin-top:1.7em;">
    <h3>Historial reciente</h3>
    <ul>
    ${
      s.slice(0,7).map(r=>{
        let h1 = r.fechaDormir.split("T")[1].slice(0,5), h2 = r.fechaDespertar.split("T")[1].slice(0,5);
        return `<li>
          ${r.fechaDormir.slice(0,10)} 
          <b>${h1}➔${h2}</b> <span style="color:#4381fa">${(r.duracion/60).toFixed(2)}h</span> (${r.calidad})
          ${r.duracion/60<5?'<span class=warn>⚠️ Sueño bajo</span>':''}
          ${r.duracion/60>10?'<span class=warn>⚠️ Muy largo</span>':''}
          ${r.nota?'<span class=warn>Nota: '+r.nota+'</span>':''}
        </li>`
      }).join('')
    }
    </ul>
  </div>
  `;
  document.getElementById("sleep-form").onsubmit = function(ev){
    ev.preventDefault();
    let fecha = document.getElementById("sleep-date").value;
    let h1 = document.getElementById("sleep-inicio").value;
    let h2 = document.getElementById("sleep-fin").value;
    let calidad = document.getElementById("sleep-calidad").value;
    let nota = document.getElementById("sleep-note").value.trim();
    if(!fecha||!h1||!h2) return;
    let dormir = fecha+"T"+h1;
    let despertar = fecha+"T"+h2;
    if(h2<h1) {
      let dp = new Date(fecha+"T"+h2+":00");
      dp.setDate(dp.getDate()+1);
      despertar = dp.toISOString().slice(0,10)+"T"+h2;
    }
    let res = addSleep(currentUser, dormir, despertar, calidad, nota);
    if(res===true){
      renderSleep();
      showNotification("¡Registro de sueño guardado!");
      checkMedals();
    } else {
      document.getElementById("sleep-msg").textContent=res.err;
    }
  };
}

function renderBreaks() {
  let b = getUserBreaks(currentUser);
  document.getElementById("breaks").innerHTML=`
    <div class="card"><h2>Registrar descanso</h2>
      <form id="break-form">
        <label>Inicio:</label>
        <input type="datetime-local" id="break-inicio" required>
        <label>Fin:</label>
        <input type="datetime-local" id="break-fin" required>
        <label>Tipo:</label>
        <select id="break-tipo">
          <option value="micro">Micro</option>
          <option value="corto">Corto</option>
          <option value="largo">Largo</option>
        </select>
        <button class="btn btn-main" type="submit">Guardar</button>
      </form>
      <div class="msg" id="break-msg"></div>
    </div>
    <div class="card"><h3>Historial</h3><ul>
    ${b.slice(0,10).map(r=>
      `<li>${r.inicio.replace("T"," ")} ➔ ${r.fin.slice(11,16)} <b>${r.tipo}</b></li>`
    ).join('')}</ul></div>
  `;
  document.getElementById("break-form").onsubmit=function(ev){
    ev.preventDefault();
    let ini = document.getElementById("break-inicio").value;
    let fin = document.getElementById("break-fin").value;
    let tipo = document.getElementById("break-tipo").value;
    let r = addBreak(currentUser, ini, fin, tipo);
    if(r===true){
      renderBreaks();
      showNotification("Descanso guardado");
    } else {
      document.getElementById("break-msg").textContent = r.err;
    }
  };
}

function renderStreaks(){
  const streaks = getStreaks();
  document.getElementById("streaks").innerHTML=`
    <div class="card">
      <h2>🔥 SuperRachas y Medallas</h2>
      <ul style="margin-top:1.2em;">
        <li><b>${streaks.actuales.consecutivos8h}</b> días seguidos durmiendo 8h+ ${streaks.actuales.consecutivos8h>=7?'<span class=medal>🥇</span>':''}</li>
        <li><b>${streaks.actuales.dormirEnHorario}</b> noches durmiendo entre 22:00-23:30 ${streaks.actuales.dormirEnHorario>=7?'<span class=medal>⏰</span>':''}</li>
        <li><b>${streaks.actuales.diario}</b> días seguidos registrando sueño ${streaks.actuales.diario>=7?'<span class=medal>📅</span>':''}</li>
        <li><b>${streaks.actuales.seguidosSinMala}</b> días sin registrar sueño “mala”</li>
        <li><b>${streaks.actuales.siestas}</b> descansos “corto” seguidos ${streaks.actuales.siestas>=7?'<span class=medal>☀️</span>':''}</li>
        <li><b>${streaks.actuales.breaks}</b> días seguidos haciendo descansos</li>
        <li><b>${streaks.actuales.diasUso}</b> días usando la app</li>
        <li><b>${streaks.actuales.primeRegTemprano}</b> registros antes de las 00:00</li>
      </ul>
      <hr>
      <b>Mejores marcas:</b>
      <ul>
        <li>Racha 8h: <b>${streaks.mejores.consecutivos8h}</b></li>
        <li>Racha sueño en horario: <b>${streaks.mejores.dormirEnHorario}</b></li>
        <li>Racha sin “mala”: <b>${streaks.mejores.seguidosSinMala}</b></li>
        <li>Registro diario: <b>${streaks.mejores.diario}</b></li>
        <li>Racha siestas: <b>${streaks.mejores.siestas}</b></li>
        <li>Descansos días seguidos: <b>${streaks.mejores.breaks}</b></li>
        <li>Días usando la app: <b>${streaks.mejores.diasUso}</b></li>
      </ul>
      <div style="margin-top:.9em;">
        ${streaks.actuales.consecutivos8h>=30?'<span class="medal">Superrutinario 30x8h</span>':''}
        ${streaks.actuales.diario>=100?'<span class="medal">Master habit 100+</span>':''}
      </div>
    </div>
  `;
}

function renderStats(){
  let s = getUserSleep(currentUser);
  let labels=[],data=[];
  for(let i=6;i>=0;i--){
    let d=new Date(); d.setDate(d.getDate()-i);
    let label=d.toISOString().slice(5,10);
    labels.push(label);
    let reg = s.find(r=>r.fechaDormir.slice(0,10)===d.toISOString().slice(0,10));
    data.push(reg?Math.round(reg.duracion/60):0);
  }
  let prom = data.reduce((a,b)=>a+b,0)/data.length;
  document.getElementById("stats").innerHTML=`
    <div class="card">
      <h2>Estadísticas</h2>
      <canvas id="statsChart" height="110"></canvas>
      <div>Promedio semanal: <b>${prom.toFixed(2)}h</b></div>
      <div>${prom<7?"Sueño insuficiente 😩":"Buen hábito 😃"} </div>
    </div>
    <div class="card" style="margin-top:.9em;">
      <h3>Calidad del sueño</h3>
      <ul>
        <li>Buen sueño: ${s.filter(r=>r.calidad=="buena").length}</li>
        <li>Regular: ${s.filter(r=>r.calidad=="regular").length}</li>
        <li>Mala: ${s.filter(r=>r.calidad=="mala").length}</li>
      </ul>
      <button class="btn btn-sm" onclick="renderMonthStats()">Ver mes</button>
    </div>
  `;
  renderChart("statsChart","Horas de sueño",data,labels);
}
window.renderMonthStats = function(){
  let s = getUserSleep(currentUser);
  let now = (new Date()).toISOString().slice(0,7);
  let ss = s.filter(r=>r.fechaDormir.slice(0,7)===now);
  let labels=ss.map(x=>x.fechaDormir.slice(8,10));
  let data=ss.map(x=>(x.duracion/60).toFixed(2));
  openModal('<h2>Estadística mensual</h2><canvas id="monthChart" height="170"></canvas>');
  setTimeout(()=>{ renderChart("monthChart","Horas",data,labels); },60);
}

function renderLogs(){
  let logs = getLogs(currentUser);
  document.getElementById("logs").innerHTML=`
    <div class="card">
      <h2>Logs</h2>
      <input type="text" id="filtro-log" placeholder="Buscar...">
      <button id="export-csv" class="btn btn-sm">Exportar CSV</button>
      <ul id="list-logs">
        ${logs.map(l=>`<li>[${l.time.slice(0,19)}] ${l.action}: ${l.desc}</li>`).join('')}
      </ul>
    </div>
  `;
  document.getElementById("filtro-log").oninput=function(ev){
    let val=ev.target.value.toLowerCase();
    let filtered = logs.filter(l=>JSON.stringify(l).toLowerCase().includes(val));
    document.getElementById("list-logs").innerHTML = filtered.map(l=>`<li>[${l.time.slice(0,19)}] ${l.action}: ${l.desc}</li>`).join('');
  };
  document.getElementById("export-csv").onclick=function(){
    let csv = exportLogsCSV(currentUser);
    let blob = new Blob([csv],{type:"text/csv"});
    let url = URL.createObjectURL(blob);
    let a = document.createElement("a");
    a.href=url; a.download="logs.csv";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}

function renderSettings(){
  let u = findUser(currentUser);
  let s = u.settings||{};
  document.getElementById("settings").innerHTML=`
    <div class="card">
      <h2>Configuración</h2>
      <label><input type="checkbox" id="set-dark" ${s.dark?"checked":""}> Modo oscuro</label><br>
      <label><input type="checkbox" id="set-sound" ${s.sound?"checked":""}> Sonido notificaciones</label><br>
      <label>Idioma:
        <select id="set-idioma">
          <option value="es" ${s.idioma==="es"?"selected":""}>Español</option>
          <option value="en" ${s.idioma==="en"?"selected":""}>English</option>
        </select>
      </label><br>
      <label>Recordatorio dormir: <input type="time" id="set-remind" value="${s.remindSleep||"22:00"}"></label>
      <button id="save-settings" class="btn btn-main" style="margin-top:.9em">Guardar</button>
      <button id="repeat-tour" class="btn btn-sm" style="margin-top:.9em;margin-left:.8em">Ver tour de bienvenida</button>
    </div>
  `;
  document.getElementById("save-settings").onclick=function(){
    s.dark = document.getElementById("set-dark").checked;
    s.sound = document.getElementById("set-sound").checked;
    s.idioma = document.getElementById("set-idioma").value;
    s.remindSleep = document.getElementById("set-remind").value;
    updateUser(currentUser, null, s);
    applySettings();
    showNotification("Ajustes guardados");
  };
  document.getElementById("repeat-tour").onclick=function(){
    startTour(true);
  };
}

// === NOTIFICACIONES y MODALS ===
function showNotification(msg){
  let el = document.getElementById("notification");
  el.textContent=msg; el.classList.add("show");
  playNotificationSound();
  setTimeout(()=>el.classList.remove("show"),2200);
}
function playNotificationSound(){
  let u = findUser(currentUser);
  let audio = document.getElementById("noti-audio");
  if(u && u.settings && u.settings.sound && audio && audio.src.indexOf("noti.mp3")!==-1) {
    audio.currentTime=0;
    audio.play().catch(()=>{});
  }
}
function openModal(html){
  let modal=document.getElementById("modal");
  modal.innerHTML=`<div class="modal-card">${html}<br><button class="btn btn-sm" id="close-modal">Cerrar</button></div>`;
  modal.classList.add("show");
  document.getElementById("close-modal").onclick = ()=> modal.classList.remove("show");
}

function applySettings(){
  if(currentUser){
    let u = findUser(currentUser);
    document.body.classList.toggle("dark",u.settings&&u.settings.dark);
  }
}

if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js');}
setInterval(()=>{
  if(currentUser){
    let u = findUser(currentUser);
    if(!u||!u.settings||!u.settings.remindSleep)return;
    let hnow = (new Date()).toTimeString().slice(0,5);
    if(hnow===u.settings.remindSleep) showNotification("¡Recuerda: hora de dormir!");
  }
},60*1000);

// --- TOUR
const tourSteps = [
  { element: ".brand-app",title: "Bienvenido a AutoSleep", text: "App para cuidar el sueño: privada y sencilla."},
  { element: ".nav-btn[data-page='home']",title: "Panel de Inicio",text: "Resumen y consejos diarios." },
  { element: ".nav-btn[data-page='sleep']",title: "Registro de Sueño",text: "Registra tus horas y calidad cada noche." },
  { element: ".nav-btn[data-page='breaks']",title: "Descansos",text: "Organiza tus descansos diarios para evitar fatiga." },
  { element: ".nav-btn[data-page='streaks']",title: "Rachas y logros",text: "Sigue tus progresos, gana medallas ¡y no pierdas tu racha!" },
  { element: ".nav-btn[data-page='stats']",title: "Estadísticas",text: "Consulta gráficas y análisis automáticos." },
  { element: ".nav-btn[data-page='logs']",title: "Histórico y logs",text: "Ve todo tu historial y exporta CSV :)" },
  { element: ".nav-btn[data-page='settings']",title: "Ajustes",text: "Modo oscuro, sonidos y tour de bienvenida (¡puedes repetirlo!)." }
];
let tourIdx = 0, tourOn = false;
function startTour(force=false){
  if(force) localStorage.removeItem("tour-"+currentUser);
  tourOn = true; tourIdx = 0; showTourStep();
}
function nextTourStep(){ tourIdx++; showTourStep(); }
function prevTourStep(){ if(tourIdx>0)tourIdx--; showTourStep(); }
function endTour(){ tourOn = false; document.getElementById("tour").style.display = "none"; removeTourHighlight();}
function showTourStep(){
  if(tourIdx>=tourSteps.length){ endTour(); return; }
  let t = tourSteps[tourIdx];
  let el = document.querySelector(t.element);
  const overlay = document.getElementById("tour");
  overlay.innerHTML = `
    <div class="tour-step">
      <h3>${t.title}</h3>
      <div style="margin:1em 0 1.2em 0">${t.text}</div>
      <div>
        ${tourIdx>0?'<button class="tour-btn" id="tour-prev">&larr;</button>':""}
        <button class="tour-btn" id="tour-next">${tourIdx===tourSteps.length-1?'Finalizar':'Siguiente &rarr;'}</button>
      </div>
      <div style="margin-top:1em;">${
        tourSteps.map((_,i)=>`<span class="tour-dot${i==tourIdx?' active':''}"></span>`).join("")
      }</div>
    </div>
  `;
  overlay.style.display = "flex";
  removeTourHighlight();
  if(el){
    let r = el.getBoundingClientRect();
    let x = window.scrollX + r.left, y = window.scrollY + r.top;
    let high = document.createElement("div");
    high.className="tour-highlight";
    high.style.top=y-6+"px";
    high.style.left=x-6+"px";
    high.style.width = r.width+12+"px";
    high.style.height= r.height+12+"px";
    high.style.position="absolute";
    high.style.pointerEvents="none";
    document.body.appendChild(high);
  }
  document.getElementById("tour-next").onclick = nextTourStep;
  let prevBtn = document.getElementById("tour-prev");
  if(prevBtn) prevBtn.onclick = prevTourStep;
}
function removeTourHighlight(){
  document.querySelectorAll(".tour-highlight").forEach(h=>h.remove());
}

showPortal();