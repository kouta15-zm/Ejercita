/* De a Poco · Ejercita — prototipo PWA sin login. Datos en este teléfono (localStorage). */
const KEY = "deapoco.v1";
const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];

let S = load();
function load() {
  try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch { return defaults(); }
}
function defaults() {
  return { nombre:"", parq:null, nivel:0, nivelDesde:new Date().toISOString(), sesiones:[], caminatas:[], pruebas:[],
           targets:{}, likes:{}, prefs:{voz:true, instr:"completa"}, ultimoRespaldo:null, offlineListo:false };
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

/* ---------- Utilidades de fecha ---------- */
const hoy0 = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const diasDesde = iso => Math.floor((hoy0() - new Date(new Date(iso).setHours(0,0,0,0))) / 864e5);
function lunes(d) { const x = new Date(d); x.setHours(0,0,0,0); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
function minSemana(offset = 0) {
  const ini = lunes(new Date()); ini.setDate(ini.getDate() - 7 * offset);
  const fin = new Date(ini); fin.setDate(fin.getDate() + 7);
  const en = iso => { const d = new Date(iso); return d >= ini && d < fin; };
  return Math.round(S.sesiones.filter(s => en(s.fecha)).reduce((a, s) => a + s.min, 0)
       + S.caminatas.filter(c => en(c.fecha)).reduce((a, c) => a + c.min, 0));
}
function sesionesSemana(offset = 0) {
  const ini = lunes(new Date()); ini.setDate(ini.getDate() - 7 * offset);
  const fin = new Date(ini); fin.setDate(fin.getDate() + 7);
  return S.sesiones.filter(s => { const d = new Date(s.fecha); return d >= ini && d < fin; }).length;
}
function racha() { // semanas seguidas con al menos 2 sesiones; la semana en curso no la corta
  let r = 0; if (sesionesSemana(0) >= 2) r++;
  for (let i = 1; i < 104; i++) { if (sesionesSemana(i) >= 2) r++; else break; }
  return r;
}
const fechaLarga = iso => { const d = new Date(iso); return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`; };

/* ---------- Voz ---------- */
let voz = null;
function elegirVoz() {
  const vs = speechSynthesis.getVoices();
  voz = vs.find(v => /es[-_]AR/i.test(v.lang)) || vs.find(v => /es[-_](419|MX|US|CL)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
}
if ("speechSynthesis" in window) { elegirVoz(); speechSynthesis.onvoiceschanged = elegirVoz; }
function di(t, cortar = true) {
  if (!S.prefs.voz || !("speechSynthesis" in window)) return;
  if (cortar) speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.lang = voz ? voz.lang : "es-AR"; if (voz) u.voice = voz; u.rate = 1.02;
  speechSynthesis.speak(u);
}
const NUM = ["cero","uno","dos","tres","cuatro","cinco","seis","siete","ocho","nueve","diez","once","doce","trece","catorce","quince"];

/* ---------- Navegación ---------- */
let tab = "hoy";
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => go(b.dataset.tab));
function go(t) {
  tab = t;
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  ({hoy:verHoy, biblioteca:verBiblio, progreso:verProgreso, ajustes:verAjustes})[t]();
  scrollTo(0, 0);
}

/* ---------- Cuestionario de salud ---------- */
function verParq() {
  app.innerHTML = `<h1>Antes de empezar</h1>
  <div class="card"><p>Siete preguntas cortas (tipo PAR-Q+). Sirven para cuidarte, no para frenarte.</p>
  ${PARQ.map((q, i) => `<label class="q"><span>${q}</span><input type="checkbox" id="pq${i}"></label>`).join("")}
  </div><button class="btn" id="pqok">Listo</button>`;
  $("#pqok").onclick = () => {
    const si = PARQ.filter((_, i) => $("#pq" + i).checked).length;
    S.parq = { fecha:new Date().toISOString(), alerta: si > 0 }; save(); go("hoy");
  };
}
const nivelActual = () => NIVELES[S.nivel];
function path() {
  return `<div class="path">${NIVELES.map(n => `<div class="${n.id <= S.nivel ? "on" : ""} ${n.id === S.nivel ? "now" : ""}"><i></i>${n.n}</div>`).join("")}</div>`;
}

/* ---------- Hoy ---------- */
function verHoy() {
  document.body.classList.remove("training");
  if (!S.parq) return verParq();
  const ses = SESIONES[S.nivel];
  const ult = S.sesiones[S.sesiones.length - 1];
  const dUlt = ult ? diasDesde(ult.fecha) : null;
  let aviso = "";
  if (S.parq.alerta) aviso += `<div class="card alert"><b>Consultá a tu médico</b><p>Marcaste al menos un punto del cuestionario. Antes de subir la intensidad, conviene que un médico te dé el visto bueno. Mientras, mantené el esfuerzo bien cómodo.</p></div>`;
  if (dUlt === 0) aviso += `<div class="card"><b>Sesión de hoy hecha ✅</b><p>Mañana toca descanso: caminá o hacé movilidad.</p></div>`;
  else if (dUlt === 1) aviso += `<div class="card"><b>Hoy toca descanso</b><p>Entrenaste ayer. La fuerza va con 48 h entre sesiones. Una caminata de 15 min suma igual.</p></div>`;
  else if (dUlt !== null && dUlt >= 4) aviso += `<div class="card"><b>Nunca dos veces seguidas</b><p>Hace ${dUlt} días que no entrenás. Hoy alcanza con la sesión mini de 10 min.</p></div>`;
  if (S.offlineListo) aviso += `<p class="offline">● Lista para usar sin internet</p>`;
  if (!S.ultimoRespaldo || diasDesde(S.ultimoRespaldo) > 30) aviso += `<div class="card"><b>Respaldo del mes</b><p>Tus datos viven solo en este teléfono. Exportá un respaldo desde Ajustes.</p></div>`;
  const pasos = [...ses.warm, ...ses.main, ...ses.cool];
  const minEst = Math.round(estimarSeg(ses) / 60);
  app.innerHTML = `<h1>Hola${S.nombre ? ", " + S.nombre : ""}</h1>${path()}${aviso}
  <div class="card"><h2>${ses.n}</h2><p>${minEst} min · ${ses.main.length} ejercicios · ${ses.series} series · ${fechaLarga(new Date())}</p>
  <ul class="list">${pasos.map((id, i) => {
    const e = EJERCICIOS[id], tag = i < ses.warm.length ? "Calentar" : i >= ses.warm.length + ses.main.length ? "Estirar" : (e.mode === "reps" ? `${meta(id)} rep` : `${e.t} s`);
    return `<li><span>${e.emo} ${e.n}</span><span>${tag}</span></li>`; }).join("")}</ul></div>
  <button class="btn" id="go">Empezar</button>
  <div class="row"><button class="btn sec small" id="mini">Sesión mini 10 min</button><button class="btn sec small" id="walk">+ Caminata</button></div>`;
  $("#go").onclick = () => entrenar(ses);
  $("#mini").onclick = () => entrenar(MINI);
  $("#walk").onclick = registrarCaminata;
}
function meta(id) { return S.targets[id] || EJERCICIOS[id].r; }
function estimarSeg(ses) {
  const d = id => EJERCICIOS[id].mode === "reps" ? meta(id) * 4 + 5 : EJERCICIOS[id].t + 5;
  return ses.warm.reduce((a, id) => a + d(id), 0) + ses.cool.reduce((a, id) => a + d(id), 0)
       + ses.series * ses.main.reduce((a, id) => a + d(id) + ses.rest, 0) + 10;
}
function registrarCaminata() {
  modal(`<h2>Registrar caminata</h2><p>¿Cuántos minutos?</p><div class="chips">${[10,15,20,30,45].map(m => `<button data-m="${m}">${m} min</button>`).join("")}</div>`,
    sh => sh.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
      S.caminatas.push({ fecha:new Date().toISOString(), min:+b.dataset.m }); save(); cerrarModal(); go(tab); }));
}

/* ---------- Motor de entrenamiento ---------- */
let T = null; // estado de la sesión en curso
let wake = null;
function armarPasos(ses) {
  const p = [];
  const add = (id, bloque, serie) => {
    p.push({ tipo:"prep", id, bloque, serie, seg: p.length ? 5 : 10 });
    p.push({ tipo:"work", id, bloque, serie });
  };
  ses.warm.forEach(id => add(id, "Calentamiento", 1));
  for (let s = 1; s <= ses.series; s++) ses.main.forEach((id, i) => {
    add(id, "Principal", s);
    const ultimo = s === ses.series && i === ses.main.length - 1;
    if (!ultimo) p.push({ tipo:"rest", seg: ses.rest, bloque:"Principal", serie:s });
  });
  ses.cool.forEach(id => add(id, "Vuelta a la calma", 1));
  return p;
}
async function entrenar(ses) {
  document.body.classList.add("training");
  T = { ses, pasos: armarPasos(ses), i: -1, inicio: Date.now(), pausa:false, hecho:[], dolor:null, cambios:{} };
  try { wake = await navigator.wakeLock?.request("screen"); } catch {}
  siguiente();
}
document.addEventListener("visibilitychange", async () => {
  if (T && document.visibilityState === "visible") { try { wake = await navigator.wakeLock?.request("screen"); } catch {} }
});
function exDe(paso) { const id = T.cambios[paso.id] || paso.id; return { id, ...EJERCICIOS[id] }; }
const workIdx = () => T.pasos.filter(p => p.tipo === "work" && p.bloque === "Principal");
function siguiente() {
  clearInterval(T.tick);
  T.i++;
  if (T.i >= T.pasos.length) return cierre();
  const p = T.pasos[T.i];
  T.t0 = Date.now(); T.acum = 0; T.dicho = {}; T.reps = 0;
  if (p.tipo === "work") { const e = exDe(p); p.dur = e.mode === "time" ? e.t : null; }
  pintar(); T.tick = setInterval(tick, 200);
  const e = p.tipo === "rest" ? null : exDe(p);
  if (p.tipo === "prep") di(`Prepárate: ${e.n}, ${e.mode === "reps" ? NUM[meta(e.id)] || meta(e.id) : e.t} ${e.mode === "reps" ? "repeticiones" : "segundos"}.`);
  if (p.tipo === "rest") { const n = proximoWork(); di(`Descansá, respirá hondo.${n ? " Sigue: " + exDe(n).n + "." : ""}`); }
  if (p.tipo === "work") di(S.prefs.instr === "completa" ? e.cue[0] : "¡Vamos!");
}
function proximoWork() { for (let j = T.i + 1; j < T.pasos.length; j++) if (T.pasos[j].tipo === "work") return T.pasos[j]; return null; }
function transcurrido() { return T.acum + (T.pausa ? 0 : (Date.now() - T.t0) / 1000); }
function tick() {
  if (T.pausa) return;
  const p = T.pasos[T.i], el = transcurrido();
  if (p.tipo === "prep" || p.tipo === "rest" || (p.tipo === "work" && p.dur)) {
    const total = p.seg || p.dur, rest = Math.max(0, Math.ceil(total - el));
    if (p.tipo === "prep" && rest <= 3 && rest > 0 && !T.dicho[rest]) { T.dicho[rest] = 1; di(rest === 3 ? "Tres, dos, uno… ¡vamos!" : "", false); }
    if (p.tipo === "work") {
      const e = exDe(p);
      if (rest === Math.floor(total / 2) && total >= 20 && !T.dicho.mitad) { T.dicho.mitad = 1; di("Vas por la mitad, muy bien."); }
      if (S.prefs.instr === "completa" && e.cue[1] && rest === Math.floor(total * 0.75) && !T.dicho.c2) { T.dicho.c2 = 1; di(e.cue[1]); }
      if (rest === 5 && !T.dicho.fin) { T.dicho.fin = 1; di("Cinco, cuatro, tres, dos, uno.", true); }
    }
    if (p.tipo === "rest" && rest === 5 && !T.dicho.fin) { T.dicho.fin = 1; di("Cinco segundos."); }
    actualizarAnillo(1 - (total - el) / total, rest);
    if (el >= total) { if (p.tipo === "work") registrarHecho(p, e => ({ seg: e.t })); siguiente(); }
  } else { // repeticiones: la voz marca bajar 2, subir 2
    const e = exDe(p), m = meta(e.id), ciclo = 4;
    const rep = Math.floor(el / ciclo), fase = (el % ciclo) < 2 ? "bajá" : "subí";
    if (rep !== T.reps && rep <= m) { T.reps = rep; if (rep > 0) di(NUM[rep] || String(rep), false); if (rep === Math.ceil(m / 2) && m >= 8) di("Vas por la mitad, muy bien.", false); }
    if (!T.dicho["f" + rep + fase] && rep < m) { T.dicho["f" + rep + fase] = 1; if (rep < 2) di(fase, false); }
    actualizarAnillo(Math.min(1, el / (m * ciclo)), Math.min(T.reps, m), fase);
    if (rep >= m && !T.dicho.listo) { T.dicho.listo = 1; di("Listo. Tocá el botón."); }
  }
}
function registrarHecho(p, f) {
  const e = exDe(p);
  T.hecho.push({ id:e.id, orig:p.id, serie:p.serie, bloque:p.bloque, meta: e.mode === "reps" ? meta(e.id) : e.t, ...f(e) });
}
function actualizarAnillo(frac, num, fase) {
  const fg = $(".fg"); if (fg) fg.style.strokeDashoffset = (1 - Math.max(0, Math.min(1, frac))) * 2 * Math.PI * 46;
  const b = $("#big"); if (b) b.innerHTML = num + (fase ? `<small> ${fase}</small>` : "");
}
function pintar() {
  const p = T.pasos[T.i];
  const color = { prep:"--prep", work:"--work", rest:"--rest" }[p.tipo];
  document.documentElement.style.setProperty("--phase", `var(${color})`);
  const works = workIdx(), n = T.ses.main.length;
  const enPrincipal = p.bloque === "Principal";
  const idxEj = enPrincipal && p.id ? T.ses.main.indexOf(p.id) + 1 : null;
  const top = enPrincipal ? `${idxEj ? `Ejercicio ${idxEj} de ${n} · ` : ""}Serie ${p.serie} de ${T.ses.series}` : p.bloque;
  const prox = proximoWork(), pe = prox ? exDe(prox) : null;
  const ring = inner => `<div class="ringwrap" id="ring"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="46" fill="none" stroke-width="5"/><circle class="fg" cx="50" cy="50" r="46" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="${2*Math.PI*46}" stroke-dashoffset="${2*Math.PI*46}"/></svg>${inner}</div>`;
  let body;
  if (p.tipo === "rest") {
    body = `<div class="name">Descanso</div><div class="big" id="big">${p.seg}</div>
    ${pe ? `<div class="restnext"><p>Sigue</p><div class="emo">${pe.emo}</div><h3>${pe.n}</h3><p>${pe.mode === "reps" ? meta(pe.id) + " repeticiones" : pe.t + " segundos"} · ${pe.cue[0]}</p></div>` : ""}
    <div class="row"><button class="btn sec small" id="mas">+20 s</button><button class="btn small" id="skip2">Seguir ya</button></div>`;
  } else {
    const e = exDe(p);
    const media = `<div class="media"><div class="emo">${e.emo}</div><small>video del ejercicio</small></div>`;
    body = `<div class="name">${e.n}</div><div class="cue">${p.tipo === "prep" ? "Prepárate" : (S.prefs.instr === "completa" ? e.cue[0] : "")}</div>
    ${ring(media)}<div class="big" id="big">${p.tipo === "prep" ? p.seg : e.mode === "reps" ? 0 : e.t}</div>
    ${p.tipo === "work" && e.mode === "reps" ? `<div class="row"><button class="btn sec small" id="menos">−1</button><button class="done-btn" id="listo">Listo</button><button class="btn sec small" id="masr">+1</button></div>` : ""}
    ${pe && p.tipo === "work" ? `<div class="next"><span class="emo">${pe.emo}</span><div><p>Sigue</p><b>${pe.n}</b></div></div>` : `<div style="margin-top:auto"></div>`}`;
  }
  app.innerHTML = `<div class="tr"><div class="top"><span class="phase">${{prep:"Prepárate",work:"Trabajo",rest:"Descanso"}[p.tipo]}</span><span>${top}</span><button class="btn sec small" style="width:auto;margin:0;padding:6px 12px" id="fin">Terminar</button></div>
  ${body}
  <div class="controls"><button id="pau"><span>⏸</span>Pausa</button><button id="sal"><span>⏭</span>Saltar</button><button id="facil"><span>🪶</span>Más fácil</button><button id="duele"><span>🩹</span>Me duele</button></div></div>`;
  $("#pau").onclick = pausar; $("#sal").onclick = saltar; $("#facil").onclick = masFacil; $("#duele").onclick = meDuele;
  $("#fin").onclick = () => confirmar("¿Terminar la sesión?", "Se guarda lo que hiciste hasta acá.", cierre);
  $("#ring") && ($("#ring").onclick = pausar);
  if ($("#listo")) {
    $("#listo").onclick = () => { registrarHecho(p, () => ({ reps: Math.max(T.reps, 0) })); siguiente(); };
    $("#menos").onclick = () => { T.reps = Math.max(0, T.reps - 1); T.acum -= 4; actualizarAnillo(0, T.reps); };
    $("#masr").onclick = () => { T.reps++; T.acum += 4; actualizarAnillo(0, T.reps); };
  }
  if ($("#mas")) { $("#mas").onclick = () => { p.seg += 20; }; $("#skip2").onclick = siguiente; }
  const e = p.tipo !== "rest" ? exDe(p) : null;
  $("#facil").disabled = !(e && e.easy); $("#facil").style.opacity = e && e.easy ? 1 : .4;
}
function pausar() {
  if (T.pausa) return;
  T.acum = transcurrido(); T.pausa = true; window.speechSynthesis?.cancel();
  const d = document.createElement("div"); d.className = "paused"; d.innerHTML = `⏸ Pausa<p>Tocá en cualquier parte para seguir</p>`;
  d.onclick = () => { T.pausa = false; T.t0 = Date.now(); d.remove(); di("Seguimos."); };
  document.body.appendChild(d);
}
function saltar() {
  const p = T.pasos[T.i];
  if (p.tipo === "work") registrarHecho(p, () => ({ saltado:true }));
  siguiente();
}
function masFacil() {
  const p = T.pasos[T.i]; if (p.tipo === "rest") return;
  const e = exDe(p); if (!e.easy) return;
  T.cambios[p.id] = e.easy; di(`Cambiamos a ${EJERCICIOS[e.easy].n}.`);
  if (p.tipo === "work") { T.t0 = Date.now(); T.acum = 0; T.reps = 0; T.dicho = {}; p.dur = EJERCICIOS[e.easy].mode === "time" ? EJERCICIOS[e.easy].t : null; }
  pintar();
}
function meDuele() {
  const p = T.pasos[T.i]; if (!T.pausa) { T.acum = transcurrido(); T.pausa = true; }
  di("Pará sin culpa. Contame qué sentís.");
  modal(`<h2>¿Qué sentís?</h2>
  <button class="btn sec" data-d="leve">Molestia leve o muscular</button>
  <button class="btn sec" data-d="articular">Dolor punzante o en una articulación</button>
  <button class="btn warn" data-d="urgente">Dolor de pecho, mareo o falta de aire inusual</button>
  <button class="btn sec small" data-d="nada">Nada, seguir</button>`, sh => sh.querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
    cerrarModal(); const d = b.dataset.d; T.pausa = false; T.t0 = Date.now();
    if (d === "nada") return;
    if (d === "urgente") { T.dolor = "urgente"; return urgente(); }
    if (d === "leve") {
      T.dolor = T.dolor || "leve";
      const e = p.tipo !== "rest" ? exDe(p) : null;
      if (e && e.easy) { masFacil(); } else { di("Bajá el ritmo y hacé menos repeticiones. Si sigue molestando, saltalo."); }
      return;
    }
    // articular: se detiene ese ejercicio por hoy
    T.dolor = "articular";
    const id = p.id || (proximoWork() || {}).id;
    if (p.tipo === "work") registrarHecho(p, () => ({ saltado:true, dolor:true }));
    T.pasos = T.pasos.filter((x, j) => j <= T.i || x.id !== id);
    T.pasos = T.pasos.filter((x, j, a) => !(x.tipo === "rest" && (j === a.length - 1 || a[j + 1]?.tipo === "rest")));
    di(`Dejamos ${EJERCICIOS[id]?.n || "ese ejercicio"} por hoy.`); siguiente();
  }), () => { T.pausa = false; T.t0 = Date.now(); });
}
function urgente() {
  clearInterval(T.tick); window.speechSynthesis?.cancel(); di("Terminamos la sesión. Sentate y pedí ayuda.");
  guardarSesion({ esfuerzo:null, dolor:"urgente" });
  document.documentElement.style.setProperty("--phase", "var(--warn)");
  app.innerHTML = `<div class="tr"><h1 class="no">Paramos acá</h1>
  <div class="card alert"><b>Sentate o acostate y no sigas entrenando.</b><p>Si el dolor de pecho, el mareo o la falta de aire son fuertes o no se pasan en pocos minutos, llamá al <b>131 (SAMU)</b> o andá a urgencias. No manejes.</p></div>
  <a class="btn warn" href="tel:131" style="text-align:center;text-decoration:none">Llamar al 131</a>
  <button class="btn sec" id="vol">Volver al inicio</button></div>`;
  $("#vol").onclick = salirEntreno;
}
function salirEntreno() { clearInterval(T?.tick); T = null; wake?.release?.(); wake = null; document.documentElement.style.setProperty("--phase", "var(--work)"); go("hoy"); }

/* ---------- Cierre ---------- */
function guardarSesion(extra) {
  const min = Math.max(1, Math.round((Date.now() - T.inicio) / 60000));
  const s = { fecha:new Date().toISOString(), nombre:T.ses.n, nivel:S.nivel, min, items:T.hecho, mini: T.ses === MINI, ...extra };
  S.sesiones.push(s); save(); return s;
}
function cierre() {
  clearInterval(T.tick);
  document.documentElement.style.setProperty("--phase", "var(--done)");
  const hechos = T.hecho.filter(h => !h.saltado).length;
  const min = Math.max(1, Math.round((Date.now() - T.inicio) / 60000));
  di("Sesión hecha. Un pasito más que la semana pasada.");
  let esf = null, dolor = T.dolor === "articular" ? "articular" : T.dolor === "leve" ? "leve" : null;
  app.innerHTML = `<div class="tr"><h1>Sesión hecha 🎉</h1>
  <div class="card"><b>${min} min · ${hechos} ejercicios completados</b><p>${T.ses.n}</p></div>
  <div class="card"><h2>¿Cómo te sentiste?</h2><p>1 muy fácil · 3 puedo hablar pero me cuesta un poco · 5 al límite</p>
  <div class="faces">${["😌","🙂","😐","😮‍💨","🥵"].map((f, i) => `<button data-e="${i+1}">${f}</button>`).join("")}</div></div>
  <div class="card"><h2>¿Algo dolió?</h2><div class="chips">
  ${[["no","No"],["leve","Molestia leve"],["articular","Articulación"]].map(([k, t]) => `<button data-p="${k}" class="${(dolor || "no") === k ? "sel" : ""}">${t}</button>`).join("")}</div></div>
  <div class="card"><h2>¿Te gustaron?</h2><div class="chips">${[...new Set(T.hecho.filter(h => h.bloque === "Principal").map(h => h.id))].map(id => `<button data-l="${id}" class="${S.likes[id] === 1 ? "sel" : ""}">${S.likes[id] === -1 ? "👎" : "👍"} ${EJERCICIOS[id].n}</button>`).join("")}</div><p>Tocá para alternar 👍 / 👎</p></div>
  <button class="btn" id="guardar">Guardar</button></div>`;
  if (!dolor) dolor = "no";
  app.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { esf = +b.dataset.e; app.querySelectorAll("[data-e]").forEach(x => x.classList.toggle("sel", x === b)); });
  app.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { dolor = b.dataset.p; app.querySelectorAll("[data-p]").forEach(x => x.classList.toggle("sel", x === b)); });
  app.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { const id = b.dataset.l; S.likes[id] = S.likes[id] === 1 ? -1 : 1; b.classList.toggle("sel", S.likes[id] === 1); b.textContent = `${S.likes[id] === 1 ? "👍" : "👎"} ${EJERCICIOS[id].n}`; });
  $("#guardar").onclick = () => { const s = guardarSesion({ esfuerzo:esf, dolor }); const msg = progresar(s); semaforo(s, msg); };
}
// Progresión con una sola kettlebell: reps → bajar lento → pausas → una pierna/brazo
function progresar(s) {
  const out = [];
  if (s.dolor === "articular" || (s.esfuerzo && s.esfuerzo >= 5)) return out;
  const porEj = {};
  s.items.filter(h => h.bloque === "Principal" && h.reps != null && !h.saltado).forEach(h => (porEj[h.id] ||= []).push(h));
  for (const [id, hs] of Object.entries(porEj)) {
    const m = meta(id);
    if (hs.length === s.items.filter(h => h.id === id && h.bloque === "Principal").length && hs.every(h => h.reps >= m + 1)) {
      if (m < 12) { S.targets[id] = Math.min(12, m + 2); out.push(`${EJERCICIOS[id].n}: subís a ${S.targets[id]} repeticiones.`); }
      else out.push(`${EJERCICIOS[id].n}: ya hacés 12. Próximo paso: bajá en 3 segundos, sumá una pausa abajo${EJERCICIOS[id].hard ? ` o probá ${EJERCICIOS[EJERCICIOS[id].hard].n}` : " o hacelo a una pierna o un brazo"}.`);
    }
  }
  save(); return out;
}
function semaforo(s, msg) {
  let color = "🟢", titulo = "Vas bien", txt = "Seguí con el plan.";
  if (s.dolor === "articular") { color = "🔴"; titulo = "Frenamos un poco"; txt = "Hubo dolor articular. La próxima, usá la versión más fácil de ese ejercicio. Si se repite, consultá a un profesional."; }
  else if (s.dolor === "leve" || (s.esfuerzo && s.esfuerzo >= 4)) { color = "🟡"; titulo = "Repetimos la semana"; txt = "Costó más de lo cómodo. Mantenemos las mismas repeticiones, sin culpa."; }
  else if (msg.length) { titulo = "¡Subís!"; txt = msg.join(" "); }
  app.innerHTML = `<div class="tr"><div class="card" style="text-align:center"><div style="font-size:64px">${color}</div><h2>${titulo}</h2><p>${txt}</p></div>
  <button class="btn" id="vol">Volver al inicio</button></div>`;
  $("#vol").onclick = salirEntreno;
}

/* ---------- Biblioteca ---------- */
let filtro = "Todo", busca = "";
function verBiblio() {
  const cats = ["Todo","Fuerza","Core","Resistencia","Flexibilidad"];
  const lista = Object.entries(EJERCICIOS).filter(([, e]) => (filtro === "Todo" || e.cat === filtro) && e.n.toLowerCase().includes(busca.toLowerCase()));
  app.innerHTML = `<h1>Biblioteca</h1><input type="search" id="bq" placeholder="Buscar ejercicio" value="${busca}">
  <div class="chips">${cats.map(c => `<button data-c="${c}" class="${c === filtro ? "sel" : ""}">${c}</button>`).join("")}</div>
  ${lista.map(([id, e]) => `<div class="card"><h2>${e.emo} ${e.n} ${S.likes[id] === 1 ? "👍" : S.likes[id] === -1 ? "👎" : ""}</h2>
  <span class="tag">${e.cat}</span><span class="tag">Nivel ${NIVELES[e.nivel].n}</span><span class="tag">${e.eq}</span><span class="tag">${e.mode === "reps" ? meta(id) + " rep" : e.t + " s"}</span>
  <p>${e.cue.join(" ")}</p>${e.err.length ? `<p><b>Ojo con:</b> ${e.err.join(", ")}</p>` : ""}
  ${e.easy ? `<p>Más fácil: ${EJERCICIOS[e.easy].n}</p>` : ""}${e.hard ? `<p>Más difícil: ${EJERCICIOS[e.hard].n}</p>` : ""}</div>`).join("")}`;
  $("#bq").oninput = ev => { busca = ev.target.value; const pos = ev.target.selectionStart; verBiblio(); const q = $("#bq"); q.focus(); q.setSelectionRange(pos, pos); };
  app.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { filtro = b.dataset.c; verBiblio(); });
}

/* ---------- Progreso ---------- */
function criterios() {
  const semanas = Math.max(1, Math.ceil((diasDesde(S.nivelDesde) + 1) / 7));
  const previstas = semanas * 3;
  const ses = S.sesiones.filter(s => s.nivel === S.nivel && !s.mini);
  const pct = ses.length / previstas;
  const conEsf = ses.filter(s => s.esfuerzo);
  const comodo = conEsf.length ? conEsf.reduce((a, s) => a + s.esfuerzo, 0) / conEsf.length <= 3.2 : false;
  const sinDolor = !S.sesiones.slice(-6).some(s => s.dolor === "articular" || s.dolor === "urgente");
  const minSem = [2, 6, 12, Infinity][S.nivel];
  return { semanas, previstas, hechas: ses.length, okPct: pct >= .8 && ses.length > 0, comodo, sinDolor, okTiempo: semanas >= minSem, minSem };
}
function verProgreso() {
  const sem = [3,2,1,0].map(o => minSemana(o)), max = Math.max(150, ...sem);
  const c = criterios(), sig = NIVELES[S.nivel + 1];
  const listo = sig && c.okPct && c.comodo && c.sinDolor && c.okTiempo;
  const pr = S.pruebas, p0 = pr[0], pu = pr[pr.length - 1];
  app.innerHTML = `<h1>Tu camino</h1>${path()}
  <div class="card"><h2>Esta semana: ${sem[3]} de 150 min</h2><div class="goal"><i style="width:${Math.min(100, sem[3] / 1.5)}%"></i></div>
  <div class="bars">${sem.map(m => `<div style="height:${Math.max(3, m / max * 100)}%"><span>${m}</span></div>`).join("")}</div><p>Últimas 4 semanas (fuerza + caminatas)</p></div>
  <div class="card"><h2>Racha: ${racha()} ${racha() === 1 ? "semana" : "semanas"}</h2><p>Cuenta semanas con 2 o más sesiones. Descansar no la corta.</p></div>
  ${sig ? `<div class="card"><h2>Para subir a ${sig.n}</h2>
  <p><span class="${c.okPct ? "ok" : "no"}">●</span> 80% de sesiones: ${c.hechas} de ${c.previstas}</p>
  <p><span class="${c.comodo ? "ok" : "no"}">●</span> Esfuerzo cómodo: ${c.comodo ? "sí" : "todavía no"}</p>
  <p><span class="${c.sinDolor ? "ok" : "no"}">●</span> Sin dolor articular: ${c.sinDolor ? "sí" : "no"}</p>
  <p><span class="${c.okTiempo ? "ok" : "no"}">●</span> Semanas en ${nivelActual().n}: ${c.semanas} de ${c.minSem}</p>
  ${listo ? `<button class="btn" id="subir">Subir a ${sig.n}</button>` : `<p>Si no llegás, repetís la semana sin culpa.</p>`}</div>` : `<div class="card"><h2>Nivel Sostener</h2><p>Llegaste a la última etapa. Ahora se trata de mantener 150 min semanales.</p></div>`}
  <div class="card"><h2>Prueba mensual</h2>
  ${p0 ? `<p>Sentadillas en 1 min: ${p0.sent}${pu !== p0 ? " → " + pu.sent : ""}</p><p>Plancha: ${p0.plancha} s${pu !== p0 ? " → " + pu.plancha + " s" : ""}</p><p>Alcance manos a pies: ${p0.alcance} cm${pu !== p0 ? " → " + pu.alcance + " cm" : ""}</p><p>Última: ${fechaLarga(pu.fecha)}</p>` : `<p>Todavía no la hiciste. Se repite cada 4 semanas.</p>`}
  <button class="btn sec small" id="prueba">Cargar prueba</button></div>
  <div class="card"><h2>Historial</h2><ul class="list">${S.sesiones.slice(-8).reverse().map(s => `<li><span>${fechaLarga(s.fecha)} · ${s.nombre}</span><span>${s.min} min ${s.esfuerzo ? ["😌","🙂","😐","😮‍💨","🥵"][s.esfuerzo - 1] : ""}</span></li>`).join("") || "<li><span>Sin sesiones todavía</span><span></span></li>"}</ul></div>
  <button class="btn sec" id="exp">Exportar respaldo</button>`;
  $("#subir") && ($("#subir").onclick = () => { S.nivel++; S.nivelDesde = new Date().toISOString(); save(); di(`Subiste a ${nivelActual().n}. Bien ganado.`); go("progreso"); });
  $("#prueba").onclick = cargarPrueba; $("#exp").onclick = exportar;
}
function cargarPrueba() {
  modal(`<h2>Prueba mensual</h2>
  <label class="q">Sentadillas en 1 min<input type="number" id="t1" inputmode="numeric" style="width:80px"></label>
  <label class="q">Plancha (segundos)<input type="number" id="t2" inputmode="numeric" style="width:80px"></label>
  <label class="q">Alcance manos a pies (cm, negativo si no llegás)<input type="number" id="t3" inputmode="numeric" style="width:80px"></label>
  <button class="btn" id="tok">Guardar</button>`, sh => $("#tok", sh).onclick = () => {
    S.pruebas.push({ fecha:new Date().toISOString(), sent:+$("#t1", sh).value || 0, plancha:+$("#t2", sh).value || 0, alcance:+$("#t3", sh).value || 0 });
    save(); cerrarModal(); go("progreso"); });
}

/* ---------- Ajustes ---------- */
function verAjustes() {
  app.innerHTML = `<h1>Ajustes</h1>
  <div class="card"><label class="q">Tu nombre (queda solo en este teléfono)<input type="text" id="anom" value="${S.nombre || ""}" style="width:140px;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--card2);color:var(--txt)"></label>
  <label class="q">Voz de la coach<input type="checkbox" id="av" ${S.prefs.voz ? "checked" : ""}></label>
  <label class="q">Instrucciones completas (si no, mínimas)<input type="checkbox" id="ai" ${S.prefs.instr === "completa" ? "checked" : ""}></label>
  <p>Voz en uso: ${voz ? voz.name + " (" + voz.lang + ")" : "la del sistema"}</p>
  <button class="btn sec small" id="prob">Probar voz</button></div>
  <div class="card"><h2>Nivel</h2><div class="chips">${NIVELES.map(n => `<button data-n="${n.id}" class="${n.id === S.nivel ? "sel" : ""}">${n.n}</button>`).join("")}</div><p>${nivelActual().desc}</p></div>
  <div class="card"><h2>Tus datos</h2><p>Quedan solo en este teléfono. ${S.ultimoRespaldo ? "Último respaldo: " + fechaLarga(S.ultimoRespaldo) : "Nunca exportaste un respaldo."}</p>
  <button class="btn sec small" id="exp">Exportar respaldo</button><button class="btn sec small" id="imp">Importar respaldo</button>
  <button class="btn sec small" id="pq">Repetir cuestionario de salud</button><button class="btn warn small" id="rst">Borrar todo</button></div>
  <p>De a Poco · prototipo. No reemplaza el consejo médico.</p>`;
  $("#anom").onchange = e => { S.nombre = e.target.value.trim().slice(0, 30); save(); };
  $("#av").onchange = e => { S.prefs.voz = e.target.checked; save(); };
  $("#ai").onchange = e => { S.prefs.instr = e.target.checked ? "completa" : "minima"; save(); };
  $("#prob").onclick = () => di("Prepárate: sentadilla goblet, diez repeticiones. Tres, dos, uno… ¡vamos!");
  app.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { S.nivel = +b.dataset.n; S.nivelDesde = new Date().toISOString(); save(); verAjustes(); });
  $("#exp").onclick = exportar; $("#imp").onclick = importar;
  $("#pq").onclick = () => { S.parq = null; save(); go("hoy"); };
  $("#rst").onclick = () => confirmar("¿Borrar todo?", "Se pierden tus sesiones y progreso de este teléfono.", () => { localStorage.removeItem(KEY); S = load(); go("hoy"); });
}
function exportar() {
  S.ultimoRespaldo = new Date().toISOString(); save();
  const blob = new Blob([JSON.stringify(S, null, 2)], { type:"application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `de-a-poco-respaldo-${new Date().toISOString().slice(0,10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); go(tab);
}
function importar() {
  const i = document.createElement("input"); i.type = "file"; i.accept = "application/json,.json";
  i.onchange = async () => { try { S = Object.assign(defaults(), JSON.parse(await i.files[0].text())); save(); go("hoy"); } catch { alert("Ese archivo no es un respaldo válido."); } };
  i.click();
}

/* ---------- Modales ---------- */
function modal(html, bind, alCerrar) {
  cerrarModal();
  const m = document.createElement("div"); m.className = "modal"; m.innerHTML = `<div class="sheet">${html}</div>`;
  m.onclick = e => { if (e.target === m) { cerrarModal(); alCerrar && alCerrar(); } };
  document.body.appendChild(m); bind && bind(m.firstChild);
}
function cerrarModal() { document.querySelectorAll(".modal").forEach(m => m.remove()); }
function confirmar(t, p, ok) {
  modal(`<h2>${t}</h2><p>${p}</p><div class="row"><button class="btn sec" id="cno">Cancelar</button><button class="btn" id="csi">Sí</button></div>`,
    sh => { $("#cno", sh).onclick = cerrarModal; $("#csi", sh).onclick = () => { cerrarModal(); ok(); }; });
}

/* ---------- Offline ---------- */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => {
    if (!S.offlineListo) { S.offlineListo = true; save(); if (tab === "hoy" && !T) verHoy(); }
  }).catch(() => {});
}
go("hoy");
