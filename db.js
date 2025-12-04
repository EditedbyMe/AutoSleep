// db.js – Manejo local de usuarios, sueño, descansos, logs, notas

let _users = JSON.parse(localStorage.getItem("users") || "[]");
let _logs  = JSON.parse(localStorage.getItem("logs")  || "[]");
let _sleep = JSON.parse(localStorage.getItem("sleep") || "[]");
let _breaks= JSON.parse(localStorage.getItem("breaks")|| "[]");

// Funciones guardar/cargar usuarios, sueño, descansos, logs
function saveUsers()    { localStorage.setItem("users", JSON.stringify(_users)); }
function saveLogs()     { localStorage.setItem("logs", JSON.stringify(_logs)); }
function saveSleep()    { localStorage.setItem("sleep", JSON.stringify(_sleep)); }
function saveBreaks()   { localStorage.setItem("breaks", JSON.stringify(_breaks)); }

function logAction(user, action, desc) {
  const time = (new Date()).toISOString();
  _logs.push({ user, time, action, desc });
  saveLogs();
}

// User System
function findUser(username) { return _users.find(u => u.username === username); }
function validateLogin(username, password) {
  const u = findUser(username);
  return u && u.password === password;
}
function registerUser(username, password) {
  if(findUser(username)) return false;
  const user = {
    username, password,
    profile: { nombre: "", edad: "", color: "#2196f3", idioma: "es" },
    racha: {}, stats: {}, settings: { dark: false, sound: true, idioma: "es" }
  };
  _users.push(user); saveUsers();
  logAction(username, "Registro", "Nuevo usuario registrado");
  return true;
}
function updateUser(username, profile, settings) {
  const u = findUser(username);
  if(u) {
    if(profile) u.profile = profile;
    if(settings) u.settings = settings;
    saveUsers();
    logAction(username, "Perfil/Ajustes", "Actualización de perfil/ajustes");
  }
}
// Sleep
function addSleep(username, fechaDormir, fechaDespertar, calidad, nota) {
  if(new Date(fechaDespertar) <= new Date(fechaDormir)) return { err:"Hora de despertar debe ser mayor" };
  const duracion = (new Date(fechaDespertar) - new Date(fechaDormir))/1000/60;
  if(duracion < 1) return { err:"Duración mínima 1 minuto" };
  if(duracion > 24*60) return { err:"Duración máxima 24h" };
  if(_sleep.some(r => r.username === username && r.fechaDormir.slice(0,10) === fechaDormir.slice(0,10)))
    return { err:"Solo se permite un registro por día" };
  if(_sleep.some(r => r.username === username && ((fechaDormir <= r.fechaDespertar && fechaDormir >= r.fechaDormir) || (fechaDespertar <= r.fechaDespertar && fechaDespertar >= r.fechaDormir))))
    return { err:"Registro superpuesto con otro existente" };
  _sleep.push({ username, fechaDormir, fechaDespertar, calidad, nota, duracion });
  saveSleep();
  logAction(username, "Registro Sueño", `Dormir: ${fechaDormir}, Despertar: ${fechaDespertar}, Calidad: ${calidad}, Nota: ${nota}, Duración: ${Math.round(duracion)} min`);
  return true;
}
function getUserSleep(username) {
  return _sleep.filter(s => s.username === username).sort((a,b) => b.fechaDormir.localeCompare(a.fechaDormir));
}
function addBreak(username, inicio, fin, tipo){
  if(new Date(fin)<=new Date(inicio)) return { err:"Fin debe ser mayor a inicio" };
  _breaks.push({ username, inicio, fin, tipo });
  saveBreaks();
  logAction(username, "Descanso", `Inicio: ${inicio}, Fin: ${fin}, Tipo: ${tipo}`);
  return true;
}
function getUserBreaks(username) {
  return _breaks.filter(b => b.username === username).sort((a,b) => b.inicio.localeCompare(a.inicio));
}
function getLogs(username) {
  if(username) return _logs.filter(l => l.user === username); return [..._logs];
}
function resetStats(username){
  _sleep=_sleep.filter(s=>s.username!==username);
  _breaks=_breaks.filter(b=>b.username!==username);
  saveSleep(); saveBreaks();
  logAction(username, "Reset Stats", "Estadísticas Reiniciadas");
}
function getAllUsers() { return [..._users]; }
function resetAll(){
  _sleep=[]; _breaks=[]; _users=[]; _logs=[];
  saveUsers(); saveSleep(); saveBreaks(); saveLogs();
}
function exportLogsCSV(username){
  let logs = (username)?getLogs(username):_logs;
  let keys=["user","time","action","desc"];
  let csv = keys.join(",")+"\n";
  logs.forEach(l=>{
    csv+=`${l.user},${l.time},${l.action},${l.desc.replace(/"/g,'""')}\n`;
  });
  return csv;
}