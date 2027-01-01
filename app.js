/* De a Poco · Ejercita — PWA sin login. Datos solo en este teléfono (localStorage). */
const KEY = "deapoco.v1";
const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const CARITAS = ["😌","🙂","😐","😮‍💨","🥵"];
const DIAS_NIVEL = [6, 12, 18, 24]; // sesiones del reto por nivel (3 por semana)

let S = load();
function load() {
  try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch { return defaults(); }
}
function defaults() {
  return { nombre:"", parq:null, nivel:0, nivelDesde:new Date().toISOString(), sesiones:[], caminatas:[], pruebas:[],
           targets:{}, likes:{}, comodines:{}, prefs:{voz:true, instr:"completa", vibrar:true}, ultimoRespaldo:null, offlineListo:false };
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

/* ---------- Fechas ---------- */
const hoy0 = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const diasDesde = iso => Math.floor((hoy0() - new Date(new Date(iso).setHours(0,0,0,0))) / 864e5);
function lunes(d) { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function rango(offset) { const ini = lunes(new Date()); ini.setDate(ini.getDate() - 7 * offset); const fin = new Date(ini); fin.setDate(fin.getDate() + 7); return [ini, fin]; }
const enRango = (iso, [a, b]) => { const d = new Date(iso); return d >= a && d < b; };
function minSemana(o = 0) { const r = rango(o);
  return Math.round(S.sesiones.filter(s => enRango(s.fecha, r)).reduce((a, s) => a + s.min, 0) + S.caminatas.filter(c => enRango(c.fecha, r)).reduce((a, c) => a + c.min, 0)); }
const sesionesSemana = (o = 0) => S.sesiones.filter(s => enRango(s.fecha, rango(o))).length;
const mesDe = d => `${d.getFullYear()}-${d.getMonth() + 1}`;
// Racha semanal con 2 comodines por mes: una semana floja no la corta si queda comodín.
function racha() {
  let r = sesionesSemana(0) >= 2 ? 1 : 0; const usados = {};
  const primera = S.sesiones[0] ? new Date(S.sesiones[0].fecha) : new Date();
  for (let i = 1; i < 104; i++) {
    const [ini] = rango(i); if (ini < lunes(primera)) break;
    if (sesionesSemana(i) >= 2) { r++; continue; }
    const m = mesDe(ini); usados[m] = (usados[m] || 0) + 1;
    if (usados[m] <= 2) { r++; continue; }
    break;
  }
  S.comodines = usados; return r;
}
const comodinesMes = () => { racha(); return Math.max(0, 2 - (S.comodines[mesDe(new Date())] || 0)); };
const fechaLarga = iso => { const d = new Date(iso); return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`; };

/* ---------- Voz: audios pregrabados (Piper, voz Daniela es-AR) con respaldo del navegador ---------- */
const NUMS = new Set([...Array(20).keys()].map(i => i + 1).concat([25,30,40,45,60]));
const num = n => NUMS.has(n) ? "n" + n : null;
let cola = [], sonando = null;
function habla(keys, cortar = true) {
  if (!S.prefs.voz) return;
  keys = keys.filter(Boolean);
  if (cortar) { cola = []; if (sonando) { sonando.pause(); sonando = null; } }
  cola.push(...keys); if (!sonando) siguienteClip();
}
function siguienteClip() {
  const k = cola.shift(); if (!k) { sonando = null; return; }
  const a = new Audio(`audio/${k}.mp3`); sonando = a;
  a.onended = a.onerror = () => { if (sonando === a) { sonando = null; siguienteClip(); } };
  a.play().catch(() => { if (sonando === a) { sonando = null; siguienteClip(); } });
}
function callar() { cola = []; if (sonando) { sonando.pause(); sonando = null; } }
const vibra = ms => { if (S.prefs.vibrar) navigator.vibrate?.(ms); };

/* ---------- Ilustraciones ---------- */
const cuadros = id => IMG[id] || [];
const thumb = id => cuadros(id)[0] || "img/coach.webp";
function figura(id, modo) { // modo: "estatica" | "anima" | "respira"
  const c = cuadros(id);
  if (!c.length) return `<div class="fig"><span class="emo">${EJERCICIOS[id].emo}</span></div>`;
  const anim = c.length === 1 ? "respira" : modo;
  return `<div class="fig ${anim}" id="fig">${c.map((src, i) => `<img src="${src}" alt="" class="f${i}" decoding="async">`).join("")}</div>`;
}
function precargar(ids) { ids.forEach(id => cuadros(id).forEach(src => { const i = new Image(); i.src = src; })); }

/* ---------- Navegación con transiciones ---------- */
let tab = "hoy";
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => { if (b.dataset.tab !== tab) vibra(8); go(b.dataset.tab); });
function transicion(fn) { if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(fn); else fn(); }
function go(t) {
  tab = t;
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  transicion(() => { ({hoy:verHoy, biblioteca:verBiblio, progreso:verProgreso, ajustes:verAjustes})[t](); scrollTo(0, 0); });
}
const escalonar = () => app.querySelectorAll(".card, .tile, .hero").forEach((el, i) => el.style.setProperty("--i", Math.min(i, 14)));

/* ---------- Cuestionario de salud ---------- */
function verParq() {
  app.innerHTML = `<div class="hero"><img src="img/coach.webp" alt=""><div><h1>Antes de empezar</h1><p>Siete preguntas cortas, tipo PAR-Q+. Sirven para cuidarte, no para frenarte.</p></div></div>
  <div class="card">${PARQ.map((q, i) => `<label class="q"><span>${q}</span><input type="checkbox" id="pq${i}"></label>`).join("")}</div>
  <button class="btn" id="pqok">Listo</button>`;
  escalonar();
  $("#pqok").onclick = () => {
    S.parq = { fecha:new Date().toISOString(), alerta: PARQ.some((_, i) => $("#pq" + i).checked) }; save(); habla(["hola"]); go("hoy");
  };
}
const nivelActual = () => NIVELES[S.nivel];
const path = () => `<div class="path">${NIVELES.map(n => `<div class="${n.id <= S.nivel ? "on" : ""} ${n.id === S.nivel ? "now" : ""}"><i></i>${n.n}</div>`).join("")}</div>`;
const meta = id => S.targets[id] || EJERCICIOS[id].r;
function ultimaVez(id) {
  for (let i = S.sesiones.length - 1; i >= 0; i--) {
    const h = S.sesiones[i].items?.filter(x => x.id === id && !x.saltado && x.reps != null);
    if (h && h.length) return `La vez pasada: ${h.map(x => x.reps).join(" · ")} rep`;
  }
  return "";
}
const sesionesNivel = () => S.sesiones.filter(s => s.nivel === S.nivel && !s.mini);

/* ---------- Hoy ---------- */
function verHoy() {
  document.body.classList.remove("training");
  if (!S.parq) return verParq();
  const ses = SESIONES[S.nivel], hechas = sesionesNivel().length, total = DIAS_NIVEL[S.nivel];
  const diaHoy = Math.min(hechas + 1, total);
  const ult = S.sesiones[S.sesiones.length - 1], dUlt = ult ? diasDesde(ult.fecha) : null;
  let aviso = "";
  if (S.parq.alerta) aviso += `<div class="card alert"><b>Consultá a tu médico</b><p>Marcaste al menos un punto del cuestionario. Antes de subir la intensidad, conviene que un médico te dé el visto bueno. Mientras, mantené el esfuerzo bien cómodo.</p></div>`;
  if (dUlt === 0) aviso += `<div class="card"><b>Sesión de hoy hecha ✅</b><p>Mañana toca descanso: caminá o hacé movilidad.</p></div>`;
  else if (dUlt === 1) aviso += `<div class="card"><b>Hoy toca descanso</b><p>Entrenaste ayer. La fuerza va con 48 h entre sesiones. Una caminata de 15 min suma igual.</p></div>`;
  else if (dUlt !== null && dUlt >= 4) aviso += `<div class="card"><b>Nunca dos veces seguidas</b><p>Hace ${dUlt} días que no entrenás. Hoy alcanza con la sesión mini de 10 min.</p></div>`;
  if (!S.ultimoRespaldo || diasDesde(S.ultimoRespaldo) > 30) aviso += `<div class="card"><b>Respaldo del mes</b><p>Tus datos viven solo en este teléfono. Exportá un respaldo desde Ajustes.</p></div>`;
  const minEst = Math.round(estimarSeg(ses) / 60), r = racha();
  const tiles = Array.from({ length: total }, (_, i) => {
    const id = ses.main[i % ses.main.length], est = i < hechas ? "hecho" : i === hechas ? "prox" : "bloq";
    return `<button class="tile ${est}" data-dia="${i}"><img src="${thumb(id)}" alt="" loading="lazy"><span>Día ${i + 1}</span>${est === "hecho" ? `<em>✓</em>` : est === "bloq" ? `<em>🔒</em>` : ""}</button>`;
  }).join("");
  app.innerHTML = `<header class="saludo"><div><p>${fechaLarga(new Date())}</p><h1>Hola${S.nombre ? ", " + S.nombre : ""}</h1></div>${S.offlineListo ? `<span class="offline">● Sin internet OK</span>` : ""}</header>
  ${path()}
  <div class="hero sesion" id="go">
    <div class="txt"><span class="kicker">Día ${diaHoy} de ${total} · ${nivelActual().n}</span><h2>${ses.n}</h2><p>${minEst} min · ${ses.main.length} ejercicios · ${ses.series} series</p><span class="cta">Empezar ▸</span></div>
    <img src="${thumb(ses.main[hechas % ses.main.length])}" alt="">
  </div>
  <div class="chipsrow"><div><b>🔥 ${r}</b><span>${r === 1 ? "semana" : "semanas"}</span></div><div><b>🛟 ${comodinesMes()}</b><span>comodines</span></div><div><b>⏱ ${minSemana(0)}</b><span>de 150 min</span></div></div>
  ${aviso}
  <h3 class="sec">Tu reto · ${nivelActual().n}</h3>
  <div class="grid">${tiles}</div>
  <div class="row"><button class="btn sec small" id="mini">⚡ Mini 10 min</button><button class="btn sec small" id="walk">🚶 + Caminata</button></div>`;
  escalonar();
  $("#go").onclick = () => verPrevia(ses);
  app.querySelectorAll(".tile.prox, .tile.hecho").forEach(t => t.onclick = () => verPrevia(ses));
  app.querySelectorAll(".tile.bloq").forEach(t => t.onclick = () => { vibra([10, 40, 10]); t.classList.remove("sacude"); void t.offsetWidth; t.classList.add("sacude"); });
  $("#mini").onclick = () => verPrevia(MINI);
  $("#walk").onclick = registrarCaminata;
  precargar(ses.main.slice(0, 3));
}
function estimarSeg(ses) {
  const d = id => EJERCICIOS[id].mode === "reps" ? meta(id) * 4 + 5 : EJERCICIOS[id].t + 5;
  return ses.warm.reduce((a, id) => a + d(id), 0) + ses.cool.reduce((a, id) => a + d(id), 0)
       + ses.series * ses.main.reduce((a, id) => a + d(id) + ses.rest, 0) + 10;
}
function verPrevia(ses) {
  vibra(10);
  const fila = (id, tag) => { const e = EJERCICIOS[id]; return `<li><img src="${thumb(id)}" alt=""><div><b>${e.n}</b><span>${tag || (e.mode === "reps" ? meta(id) + " repeticiones" : e.t + " segundos")}${S.likes[id] === -1 ? " · 👎" : ""}</span></div></li>`; };
  modal(`<h2>${ses.n}</h2><p>${Math.round(estimarSeg(ses) / 60)} min aprox.</p>
  <div class="prev"><h4>Calentamiento</h4><ul class="elist">${ses.warm.map(id => fila(id)).join("")}</ul>
  <h4>Principal · ${ses.series} series</h4><ul class="elist">${ses.main.map(id => fila(id)).join("")}</ul>
  <h4>Vuelta a la calma</h4><ul class="elist">${ses.cool.map(id => fila(id)).join("")}</ul></div>
  <button class="btn" id="arr">Empezar</button>`, sh => { $("#arr", sh).onclick = () => { cerrarModal(); entrenar(ses); }; });
  precargar([...ses.warm, ...ses.main, ...ses.cool]);
}
function registrarCaminata() {
  modal(`<h2>Registrar caminata</h2><p>¿Cuántos minutos?</p><div class="chips">${[10,15,20,30,45].map(m => `<button data-m="${m}">${m} min</button>`).join("")}</div>`,
    sh => sh.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
      S.caminatas.push({ fecha:new Date().toISOString(), min:+b.dataset.m }); save(); vibra(20); cerrarModal(); go(tab); }));
}

/* ---------- Motor de entrenamiento ---------- */
let T = null, wake = null;
function armarPasos(ses) {
  const p = [];
  const add = (id, bloque, serie) => { p.push({ tipo:"prep", id, bloque, serie, seg: p.length ? 6 : 10 }); p.push({ tipo:"work", id, bloque, serie }); };
  ses.warm.forEach(id => add(id, "Calentamiento", 1));
  for (let s = 1; s <= ses.series; s++) ses.main.forEach((id, i) => {
    add(id, "Principal", s);
    if (!(s === ses.series && i === ses.main.length - 1)) p.push({ tipo:"rest", seg: ses.rest, bloque:"Principal", serie:s });
  });
  ses.cool.forEach(id => add(id, "Vuelta a la calma", 1));
  return p;
}
async function entrenar(ses) {
  document.body.classList.add("training");
  T = { ses, pasos: armarPasos(ses), i: -1, inicio: Date.now(), pausa:false, hecho:[], dolor:null, cambios:{}, bloque:null };
  try { wake = await navigator.wakeLock?.request("screen"); } catch {}
  siguiente();
}
document.addEventListener("visibilitychange", async () => { if (T && document.visibilityState === "visible") { try { wake = await navigator.wakeLock?.request("screen"); } catch {} } });
function exDe(paso) { const id = T.cambios[paso.id] || paso.id; return { id, ...EJERCICIOS[id] }; }
function proximoWork() { for (let j = T.i + 1; j < T.pasos.length; j++) if (T.pasos[j].tipo === "work") return T.pasos[j]; return null; }
function siguiente() {
  clearInterval(T.tick); T.i++;
  if (T.i >= T.pasos.length) return cierre();
  const p = T.pasos[T.i];
  T.t0 = Date.now(); T.acum = 0; T.dicho = {}; T.reps = 0; T.frame = 0;
  if (p.tipo === "work") { const e = exDe(p); p.dur = e.mode === "time" ? e.t : null; }
  vibra(p.tipo === "work" ? 35 : 15);
  transicion(pintar);
  T.tick = setInterval(tick, 200);
  const intro = [];
  if (p.bloque !== T.bloque && p.tipo === "prep") { intro.push({ "Calentamiento":"calentamos", "Principal":"principal", "Vuelta a la calma":"calma" }[p.bloque]); T.bloque = p.bloque; }
  if (p.tipo === "prep") {
    const e = exDe(p);
    if (p.bloque === "Principal" && p.serie === T.ses.series && T.ses.series > 1 && e.id === T.ses.main[0]) intro.push("ultima");
    habla([...intro, "prep", "ex_" + e.id, num(e.mode === "reps" ? meta(e.id) : e.t), e.mode === "reps" ? "reps" : "segs"]);
  }
  if (p.tipo === "rest") { const n = proximoWork(); habla(["descansa", n && "sigue", n && "ex_" + exDe(n).id]); }
  if (p.tipo === "work") { const e = exDe(p); if (S.prefs.instr === "completa") habla(["cue_" + e.id + "_0"], false); }
}
const transcurrido = () => T.acum + (T.pausa ? 0 : (Date.now() - T.t0) / 1000);
function ponerCuadro(n) { const f = $("#fig"); if (f && f.classList.contains("anima")) f.classList.toggle("b", n === 1); }
function tick() {
  if (T.pausa) return;
  const p = T.pasos[T.i], el = transcurrido();
  if (p.tipo === "prep" || p.tipo === "rest" || (p.tipo === "work" && p.dur)) {
    const total = p.seg || p.dur, rest = Math.max(0, Math.ceil(total - el));
    if (p.tipo === "prep" && rest === 3 && !T.dicho.c3) { T.dicho.c3 = 1; habla(["cuenta3"]); }
    if (p.tipo === "work") {
      const e = exDe(p);
      ponerCuadro(Math.floor(el / 1.6) % 2);
      if (total >= 20 && rest === Math.floor(total / 2) && !T.dicho.mitad) { T.dicho.mitad = 1; habla(["mitad"]); }
      if (S.prefs.instr === "completa" && e.cue[1] && rest === Math.floor(total * 0.75) && !T.dicho.c2) { T.dicho.c2 = 1; habla(["cue_" + e.id + "_1"]); }
      if (rest === 5 && !T.dicho.fin) { T.dicho.fin = 1; habla(["final5"]); }
    }
    if (p.tipo === "rest" && rest === 5 && !T.dicho.fin) { T.dicho.fin = 1; habla(["cinco_seg"]); }
    anillo(1 - (total - el) / total, rest);
    if (el >= total) { if (p.tipo === "work") registrarHecho(p, e => ({ seg: e.t })); siguiente(); }
  } else { // repeticiones: 2 s bajar, 2 s subir
    const e = exDe(p), m = meta(e.id), ciclo = 4;
    const rep = Math.floor(el / ciclo), mitadCiclo = (el % ciclo) < 2;
    ponerCuadro(rep < m ? (mitadCiclo ? 1 : 0) : 0);
    if (rep !== T.reps && rep <= m) { T.reps = rep; if (rep > 0) { habla([num(rep)], false); vibra(8); } if (m >= 8 && rep === Math.ceil(m / 2)) habla(["mitad"], false); }
    const k = "f" + rep + mitadCiclo;
    if (!T.dicho[k] && rep < 2 && rep < m) { T.dicho[k] = 1; habla([mitadCiclo ? "baja" : "subi"], false); }
    anillo(Math.min(1, el / (m * ciclo)), Math.min(T.reps, m));
    if (rep >= m && !T.dicho.listo) { T.dicho.listo = 1; habla(["listo"]); $("#listo")?.classList.add("late"); }
  }
}
function registrarHecho(p, f) { const e = exDe(p); T.hecho.push({ id:e.id, orig:p.id, serie:p.serie, bloque:p.bloque, meta: e.mode === "reps" ? meta(e.id) : e.t, ...f(e) }); }
const C = 2 * Math.PI * 46;
function anillo(frac, n) {
  const fg = $(".fg"); if (fg) fg.style.strokeDashoffset = (1 - Math.max(0, Math.min(1, frac))) * C;
  const b = $("#big"); if (b && b.textContent !== String(n)) { b.textContent = n; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
}
function pintar() {
  const p = T.pasos[T.i];
  document.documentElement.style.setProperty("--phase", `var(${{ prep:"--prep", work:"--work", rest:"--rest" }[p.tipo]})`);
  const enP = p.bloque === "Principal", idx = enP && p.id ? T.ses.main.indexOf(p.id) + 1 : null;
  const top = enP ? `${idx ? `Ejercicio ${idx} de ${T.ses.main.length} · ` : ""}Serie ${p.serie} de ${T.ses.series}` : p.bloque;
  const prox = proximoWork(), pe = prox ? exDe(prox) : null;
  const hechoPct = Math.round(T.i / T.pasos.length * 100);
  const ring = inner => `<div class="ringwrap" id="ring"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="46" fill="none" stroke-width="3.5"/><circle class="fg" cx="50" cy="50" r="46" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>${inner}</div>`;
  let body;
  if (p.tipo === "rest") {
    body = `<div class="name">Descanso</div><div class="big" id="big">${p.seg}</div>
    ${pe ? `<div class="restnext"><p class="kicker">Sigue</p>${figura(pe.id, "estatica")}<h3>${pe.n}</h3><p>${pe.mode === "reps" ? meta(pe.id) + " repeticiones" : pe.t + " segundos"}${ultimaVez(pe.id) ? " · " + ultimaVez(pe.id) : ""}</p></div>` : ""}
    <div class="row"><button class="btn sec small" id="mas">+20 s</button><button class="btn small" id="skip2">Seguir ya</button></div>`;
  } else {
    const e = exDe(p), uv = e.mode === "reps" ? ultimaVez(e.id) : "";
    body = `<div class="name">${e.n}</div><div class="cue">${p.tipo === "prep" ? (uv || "Preparate") : (S.prefs.instr === "completa" ? e.cue[0] : "")}</div>
    ${ring(`<div class="media">${figura(e.id, p.tipo === "prep" ? "estatica" : "anima")}</div>`)}
    <div class="big" id="big">${p.tipo === "prep" ? p.seg : e.mode === "reps" ? 0 : e.t}</div>
    ${p.tipo === "work" && e.mode === "reps" ? `<div class="row repsrow"><button class="btn sec small" id="menos">−1</button><button class="done-btn" id="listo">Listo</button><button class="btn sec small" id="masr">+1</button></div>` : ""}
    ${pe && p.tipo === "work" ? `<div class="next"><img src="${thumb(pe.id)}" alt=""><div><p>Sigue</p><b>${pe.n}</b></div></div>` : `<div style="margin-top:auto"></div>`}`;
  }
  app.innerHTML = `<div class="tr ${p.tipo}"><div class="bar"><i style="width:${hechoPct}%"></i></div>
  <div class="top"><span class="phase">${{ prep:"Preparate", work:"Trabajo", rest:"Descanso" }[p.tipo]}</span><span>${top}</span><button class="x" id="fin" aria-label="Terminar">✕</button></div>
  ${body}
  <div class="controls"><button id="pau"><span>⏸</span>Pausa</button><button id="sal"><span>⏭</span>Saltar</button><button id="facil"><span>🪶</span>Más fácil</button><button id="duele"><span>🩹</span>Me duele</button></div></div>`;
  $("#pau").onclick = pausar; $("#sal").onclick = saltar; $("#facil").onclick = masFacil; $("#duele").onclick = meDuele;
  $("#fin").onclick = () => confirmar("¿Terminar la sesión?", "Se guarda lo que hiciste hasta acá.", cierre);
  $("#ring") && ($("#ring").onclick = pausar);
  if ($("#listo")) {
    $("#listo").onclick = () => { vibra(25); registrarHecho(p, () => ({ reps: Math.max(T.reps, 0) })); siguiente(); };
    $("#menos").onclick = () => { T.reps = Math.max(0, T.reps - 1); T.acum -= 4; anillo(0, T.reps); };
    $("#masr").onclick = () => { T.reps++; T.acum += 4; anillo(0, T.reps); };
  }
  if ($("#mas")) { $("#mas").onclick = () => { p.seg += 20; }; $("#skip2").onclick = siguiente; }
  const e = p.tipo !== "rest" ? exDe(p) : null;
  $("#facil").disabled = !(e && e.easy);
}
function pausar() {
  if (T.pausa) return;
  T.acum = transcurrido(); T.pausa = true; callar(); vibra(20);
  const d = document.createElement("div"); d.className = "paused"; d.innerHTML = `<div class="pbig">⏸</div>Pausa<p>Tocá en cualquier parte para seguir</p>`;
  d.onclick = () => { T.pausa = false; T.t0 = Date.now(); d.classList.add("out"); setTimeout(() => d.remove(), 200); habla(["seguimos"]); };
  document.body.appendChild(d);
}
function saltar() { const p = T.pasos[T.i]; if (p.tipo === "work") registrarHecho(p, () => ({ saltado:true })); siguiente(); }
function masFacil() {
  const p = T.pasos[T.i]; if (p.tipo === "rest") return;
  const e = exDe(p); if (!e.easy) return;
  T.cambios[p.id] = e.easy; habla(["cambiamos", "ex_" + e.easy]);
  if (p.tipo === "work") { T.t0 = Date.now(); T.acum = 0; T.reps = 0; T.dicho = {}; p.dur = EJERCICIOS[e.easy].mode === "time" ? EJERCICIOS[e.easy].t : null; }
  transicion(pintar);
}
function meDuele() {
  const p = T.pasos[T.i]; if (!T.pausa) { T.acum = transcurrido(); T.pausa = true; }
  habla(["duele"]);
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
      if (e && e.easy) masFacil(); else habla(["bajar_ritmo"]);
      return;
    }
    T.dolor = "articular";
    const id = p.id || (proximoWork() || {}).id;
    if (p.tipo === "work") registrarHecho(p, () => ({ saltado:true, dolor:true }));
    T.pasos = T.pasos.filter((x, j) => j <= T.i || x.id !== id);
    T.pasos = T.pasos.filter((x, j, a) => !(x.tipo === "rest" && (j === a.length - 1 || a[j + 1]?.tipo === "rest")));
    habla(["dejamos"]); siguiente();
  }), () => { T.pausa = false; T.t0 = Date.now(); });
}
function urgente() {
  clearInterval(T.tick); habla(["urgente"]); vibra([200, 100, 200]);
  guardarSesion({ esfuerzo:null, dolor:"urgente" });
  document.documentElement.style.setProperty("--phase", "var(--warn)");
  app.innerHTML = `<div class="tr"><h1 class="no">Paramos acá</h1>
  <div class="card alert"><b>Sentate o acostate y no sigas entrenando.</b><p>Si el dolor de pecho, el mareo o la falta de aire son fuertes o no se pasan en pocos minutos, llamá al <b>131 (SAMU)</b> o andá a urgencias. No manejes.</p></div>
  <a class="btn warn" href="tel:131">Llamar al 131</a><button class="btn sec" id="vol">Volver al inicio</button></div>`;
  $("#vol").onclick = salirEntreno;
}
function salirEntreno() { clearInterval(T?.tick); T = null; callar(); wake?.release?.(); wake = null; document.documentElement.style.setProperty("--phase", "var(--work)"); go("hoy"); }

/* ---------- Cierre ---------- */
function guardarSesion(extra) {
  const min = Math.max(1, Math.round((Date.now() - T.inicio) / 60000));
  const s = { fecha:new Date().toISOString(), nombre:T.ses.n, nivel:S.nivel, min, items:T.hecho, mini: T.ses === MINI, ...extra };
  S.sesiones.push(s); save(); return s;
}
function confeti() {
  const c = document.createElement("canvas"); c.className = "confeti"; document.body.appendChild(c);
  const x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight;
  const cols = ["#4ade80","#f59e42","#5aa8f0","#c084fc","#fde047"];
  const ps = Array.from({ length: 120 }, () => ({ x: W / 2, y: H * .35, vx: (Math.random() - .5) * 12, vy: Math.random() * -12 - 4, r: Math.random() * 6 + 3, c: cols[Math.random() * 5 | 0], a: Math.random() * 6 }));
  let t = 0; (function f() { x.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (++t < 140) requestAnimationFrame(f); else c.remove(); })();
}
function cierre() {
  clearInterval(T.tick);
  document.documentElement.style.setProperty("--phase", "var(--done)");
  const hechos = T.hecho.filter(h => !h.saltado).length, min = Math.max(1, Math.round((Date.now() - T.inicio) / 60000));
  habla(["cierre"]); vibra([40, 60, 80]); confeti();
  let esf = null, dolor = T.dolor === "articular" ? "articular" : T.dolor === "leve" ? "leve" : "no";
  const ids = [...new Set(T.hecho.filter(h => h.bloque === "Principal").map(h => h.id))];
  transicion(() => {
    app.innerHTML = `<div class="tr cierre"><div class="hero"><img src="img/coach.webp" alt=""><div><h1>Sesión hecha</h1><p>${min} min · ${hechos} ${hechos === 1 ? "ejercicio completado" : "ejercicios completados"}</p></div></div>
    <div class="card"><h2>¿Cómo te sentiste?</h2><p>1 muy fácil · 3 puedo hablar pero me cuesta un poco · 5 al límite</p>
    <div class="faces">${CARITAS.map((f, i) => `<button data-e="${i+1}">${f}</button>`).join("")}</div></div>
    <div class="card"><h2>¿Algo dolió?</h2><div class="chips">${[["no","No"],["leve","Molestia leve"],["articular","Articulación"]].map(([k, t]) => `<button data-p="${k}" class="${dolor === k ? "sel" : ""}">${t}</button>`).join("")}</div></div>
    ${ids.length ? `<div class="card"><h2>¿Te gustaron?</h2><div class="likes">${ids.map(id => `<button data-l="${id}" class="${S.likes[id] === 1 ? "sel" : S.likes[id] === -1 ? "neg" : ""}"><img src="${thumb(id)}" alt=""><span>${EJERCICIOS[id].n}</span><i>${S.likes[id] === -1 ? "👎" : "👍"}</i></button>`).join("")}</div><p>Tocá para alternar 👍 / 👎</p></div>` : ""}
    <button class="btn" id="guardar">Guardar</button></div>`;
    escalonar();
    app.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { esf = +b.dataset.e; vibra(10); app.querySelectorAll("[data-e]").forEach(x => x.classList.toggle("sel", x === b)); });
    app.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { dolor = b.dataset.p; app.querySelectorAll("[data-p]").forEach(x => x.classList.toggle("sel", x === b)); });
    app.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { const id = b.dataset.l; S.likes[id] = S.likes[id] === 1 ? -1 : 1; b.classList.toggle("sel", S.likes[id] === 1); b.classList.toggle("neg", S.likes[id] === -1); b.querySelector("i").textContent = S.likes[id] === 1 ? "👍" : "👎"; vibra(8); });
    $("#guardar").onclick = () => { const s = guardarSesion({ esfuerzo:esf, dolor }); semaforo(s, progresar(s)); };
  });
}
// Progresión con una sola kettlebell: reps → bajar lento → pausas → una pierna o un brazo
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
  const total = DIAS_NIVEL[S.nivel], hechas = Math.min(sesionesNivel().length, total);
  transicion(() => {
    app.innerHTML = `<div class="tr"><div class="card semaf"><div class="luz">${color}</div><h2>${titulo}</h2><p>${txt}</p></div>
    <div class="card"><h2>Reto ${nivelActual().n}: ${hechas} de ${total}</h2><div class="goal"><i style="width:${hechas / total * 100}%"></i></div></div>
    <button class="btn" id="vol">Volver al inicio</button></div>`;
    escalonar(); $("#vol").onclick = salirEntreno;
  });
}

/* ---------- Biblioteca ---------- */
let filtro = "Todo", busca = "";
function verBiblio() {
  const cats = ["Todo","Fuerza","Core","Resistencia","Flexibilidad"];
  const lista = Object.entries(EJERCICIOS).filter(([, e]) => (filtro === "Todo" || e.cat === filtro) && e.n.toLowerCase().includes(busca.toLowerCase()));
  app.innerHTML = `<h1>Biblioteca</h1><input type="search" id="bq" placeholder="Buscar ejercicio" value="${busca}">
  <div class="chips">${cats.map(c => `<button data-c="${c}" class="${c === filtro ? "sel" : ""}">${c}</button>`).join("")}</div>
  <div class="libgrid">${lista.map(([id, e]) => `<button class="card libcard" data-x="${id}"><img src="${thumb(id)}" alt="" loading="lazy"><b>${e.n}</b><span>${e.cat} · ${NIVELES[e.nivel].n}${S.likes[id] === 1 ? " · 👍" : S.likes[id] === -1 ? " · 👎" : ""}</span></button>`).join("")}</div>`;
  escalonar();
  $("#bq").oninput = ev => { busca = ev.target.value; const pos = ev.target.selectionStart; verBiblio(); const q = $("#bq"); q.focus(); q.setSelectionRange(pos, pos); };
  app.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { filtro = b.dataset.c; transicion(verBiblio); });
  app.querySelectorAll("[data-x]").forEach(b => b.onclick = () => detalle(b.dataset.x));
}
function detalle(id) {
  const e = EJERCICIOS[id];
  modal(`<div class="detfig">${figura(id, "anima")}</div><h2>${e.n}</h2>
  <span class="tag">${e.cat}</span><span class="tag">${NIVELES[e.nivel].n}</span><span class="tag">${e.eq}</span><span class="tag">${e.mode === "reps" ? meta(id) + " rep" : e.t + " s"}</span>
  <p>${e.cue.join(" ")}</p>${e.err.length ? `<p><b>Ojo con:</b> ${e.err.join(", ")}</p>` : ""}
  ${e.easy ? `<p>Más fácil: ${EJERCICIOS[e.easy].n}</p>` : ""}${e.hard ? `<p>Más difícil: ${EJERCICIOS[e.hard].n}</p>` : ""}${ultimaVez(id) ? `<p>${ultimaVez(id)}</p>` : ""}
  <button class="btn sec small" id="oir">🔊 Escuchar técnica</button>`, sh => {
    $("#oir", sh).onclick = () => habla(["ex_" + id, ...e.cue.map((_, i) => `cue_${id}_${i}`)]);
    let n = 0; const iv = setInterval(() => { const f = sh.querySelector(".fig.anima"); if (!f || !f.isConnected) return clearInterval(iv); f.classList.toggle("b", ++n % 2 === 1); }, 1400);
  });
}

/* ---------- Progreso ---------- */
function criterios() {
  const semanas = Math.max(1, Math.ceil((diasDesde(S.nivelDesde) + 1) / 7)), previstas = semanas * 3;
  const ses = sesionesNivel(), conEsf = ses.filter(s => s.esfuerzo);
  const comodo = conEsf.length ? conEsf.reduce((a, s) => a + s.esfuerzo, 0) / conEsf.length <= 3.2 : false;
  const sinDolor = !S.sesiones.slice(-6).some(s => s.dolor === "articular" || s.dolor === "urgente");
  const minSem = [2, 6, 12, Infinity][S.nivel];
  return { semanas, previstas, hechas: ses.length, okPct: ses.length > 0 && ses.length / previstas >= .8, comodo, sinDolor, okTiempo: semanas >= minSem, minSem };
}
function verProgreso() {
  const sem = [3,2,1,0].map(o => minSemana(o)), max = Math.max(150, ...sem);
  const c = criterios(), sig = NIVELES[S.nivel + 1], r = racha();
  const listo = sig && c.okPct && c.comodo && c.sinDolor && c.okTiempo;
  const pr = S.pruebas, p0 = pr[0], pu = pr[pr.length - 1];
  const chk = ok => `<span class="${ok ? "ok" : "no"}">${ok ? "✓" : "○"}</span>`;
  app.innerHTML = `<h1>Tu camino</h1>${path()}
  <div class="card"><h2>Esta semana: ${sem[3]} de 150 min</h2><div class="goal"><i style="width:${Math.min(100, sem[3] / 1.5)}%"></i></div>
  <div class="bars">${sem.map((m, i) => `<div style="--h:${Math.max(3, m / max * 100)}%;--i:${i}"><span>${m}</span></div>`).join("")}</div><p>Últimas 4 semanas (fuerza + caminatas)</p></div>
  <div class="card"><h2>🔥 Racha: ${r} ${r === 1 ? "semana" : "semanas"}</h2><p>Cuenta semanas con 2 o más sesiones. Tenés ${comodinesMes()} de 2 comodines este mes para una semana floja.</p></div>
  ${sig ? `<div class="card"><h2>Para subir a ${sig.n}</h2>
  <p>${chk(c.okPct)} 80% de sesiones: ${c.hechas} de ${c.previstas}</p><p>${chk(c.comodo)} Esfuerzo cómodo: ${c.comodo ? "sí" : "todavía no"}</p>
  <p>${chk(c.sinDolor)} Sin dolor articular: ${c.sinDolor ? "sí" : "no"}</p><p>${chk(c.okTiempo)} Semanas en ${nivelActual().n}: ${c.semanas} de ${c.minSem}</p>
  ${listo ? `<button class="btn" id="subir">Subir a ${sig.n}</button>` : `<p>Si no llegás, repetís la semana sin culpa.</p>`}</div>` : `<div class="card"><h2>Nivel Sostener</h2><p>Llegaste a la última etapa. Ahora se trata de mantener 150 min semanales.</p></div>`}
  <div class="card"><h2>Prueba mensual</h2>
  ${p0 ? `<p>Sentadillas en 1 min: ${p0.sent}${pu !== p0 ? " → " + pu.sent : ""}</p><p>Plancha: ${p0.plancha} s${pu !== p0 ? " → " + pu.plancha + " s" : ""}</p><p>Alcance manos a pies: ${p0.alcance} cm${pu !== p0 ? " → " + pu.alcance + " cm" : ""}</p><p>Última: ${fechaLarga(pu.fecha)}</p>` : `<p>Todavía no la hiciste. Se repite cada 4 semanas.</p>`}
  <button class="btn sec small" id="prueba">Cargar prueba</button></div>
  <div class="card"><h2>Historial</h2><ul class="list">${S.sesiones.slice(-8).reverse().map(s => `<li><span>${fechaLarga(s.fecha)} · ${s.nombre}</span><span>${s.min} min ${s.esfuerzo ? CARITAS[s.esfuerzo - 1] : ""}</span></li>`).join("") || "<li><span>Sin sesiones todavía</span><span></span></li>"}</ul></div>
  <button class="btn sec" id="exp">Exportar respaldo</button>`;
  escalonar();
  $("#subir") && ($("#subir").onclick = () => { S.nivel++; S.nivelDesde = new Date().toISOString(); save(); habla(["subiste"]); confeti(); go("progreso"); });
  $("#prueba").onclick = cargarPrueba; $("#exp").onclick = exportar;
}
function cargarPrueba() {
  modal(`<h2>Prueba mensual</h2>
  <label class="q">Sentadillas en 1 min<input type="number" id="t1" inputmode="numeric" class="in"></label>
  <label class="q">Plancha (segundos)<input type="number" id="t2" inputmode="numeric" class="in"></label>
  <label class="q">Alcance manos a pies (cm, negativo si no llegás)<input type="number" id="t3" inputmode="numeric" class="in"></label>
  <button class="btn" id="tok">Guardar</button>`, sh => $("#tok", sh).onclick = () => {
    S.pruebas.push({ fecha:new Date().toISOString(), sent:+$("#t1", sh).value || 0, plancha:+$("#t2", sh).value || 0, alcance:+$("#t3", sh).value || 0 });
    save(); cerrarModal(); go("progreso"); });
}

/* ---------- Ajustes ---------- */
function verAjustes() {
  app.innerHTML = `<h1>Ajustes</h1>
  <div class="card"><label class="q">Tu nombre (queda solo en este teléfono)<input type="text" id="anom" value="${S.nombre || ""}" class="in" style="width:140px"></label>
  <label class="q">Voz de la coach<input type="checkbox" id="av" ${S.prefs.voz ? "checked" : ""}></label>
  <label class="q">Que hable más (técnica en cada ejercicio)<input type="checkbox" id="ai" ${S.prefs.instr === "completa" ? "checked" : ""}></label>
  <label class="q">Vibrar al cambiar de fase<input type="checkbox" id="avb" ${S.prefs.vibrar ? "checked" : ""}></label>
  <button class="btn sec small" id="prob">🔊 Probar voz</button></div>
  <div class="card"><h2>Nivel</h2><div class="chips">${NIVELES.map(n => `<button data-n="${n.id}" class="${n.id === S.nivel ? "sel" : ""}">${n.n}</button>`).join("")}</div><p>${nivelActual().desc}</p></div>
  <div class="card"><h2>Tus datos</h2><p>Quedan solo en este teléfono. ${S.ultimoRespaldo ? "Último respaldo: " + fechaLarga(S.ultimoRespaldo) : "Nunca exportaste un respaldo."}</p>
  <button class="btn sec small" id="exp">Exportar respaldo</button><button class="btn sec small" id="imp">Importar respaldo</button>
  <button class="btn sec small" id="pq">Repetir cuestionario de salud</button><button class="btn warn small" id="rst">Borrar todo</button></div>
  <div class="card creditos"><h2>Créditos</h2><p>Voz: “Daniela” (es-AR) para Piper, entrenada con el corpus OpenSLR 61 de Google, licencia CC BY-SA 4.0. Ilustraciones: hechas para De a Poco.</p><p>De a Poco es un prototipo y no reemplaza el consejo médico.</p></div>`;
  escalonar();
  $("#anom").onchange = e => { S.nombre = e.target.value.trim().slice(0, 30); save(); };
  $("#av").onchange = e => { S.prefs.voz = e.target.checked; save(); };
  $("#ai").onchange = e => { S.prefs.instr = e.target.checked ? "completa" : "minima"; save(); };
  $("#avb").onchange = e => { S.prefs.vibrar = e.target.checked; save(); vibra(30); };
  $("#prob").onclick = () => habla(["prep", "ex_goblet", "n10", "reps", "cuenta3"]);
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

/* ---------- Hojas modales ---------- */
function modal(html, bind, alCerrar) {
  cerrarModal(true);
  const m = document.createElement("div"); m.className = "modal"; m.innerHTML = `<div class="sheet"><i class="grab"></i>${html}</div>`;
  m.onclick = e => { if (e.target === m) { cerrarModal(); alCerrar && alCerrar(); } };
  document.body.appendChild(m); bind && bind(m.firstChild);
}
function cerrarModal(ya) {
  document.querySelectorAll(".modal").forEach(m => { if (ya) return m.remove(); m.classList.add("out"); setTimeout(() => m.remove(), 220); });
}
function confirmar(t, p, ok) {
  modal(`<h2>${t}</h2><p>${p}</p><div class="row"><button class="btn sec" id="cno">Cancelar</button><button class="btn" id="csi">Sí</button></div>`,
    sh => { $("#cno", sh).onclick = () => cerrarModal(); $("#csi", sh).onclick = () => { cerrarModal(true); ok(); }; });
}

/* ---------- Offline ---------- */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => {
    if (!S.offlineListo) { S.offlineListo = true; save(); if (tab === "hoy" && !T) verHoy(); }
  }).catch(() => {});
}
go("hoy");
