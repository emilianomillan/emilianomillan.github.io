const stops = [
  { at: 0, bg: "#eef0f2", ink: "#101418", muted: "#5d6570", accent: "#0b5a43", line: "#cdd2d8" },
  { at: 0.56, bg: "#eef0f2", ink: "#101418", muted: "#5d6570", accent: "#0b5a43", line: "#cdd2d8" },
  { at: 0.68, bg: "#ead0da", ink: "#211a35", muted: "#6b5a73", accent: "#a62c69", line: "#d1b5c4" },
  { at: 0.75, bg: "#2c1b5e", ink: "#f2edff", muted: "#b5aadf", accent: "#ff6fc8", line: "#4b3d88" },
  { at: 1, bg: "#160f38", ink: "#f2edff", muted: "#a99fd2", accent: "#ff4fd8", line: "#3b306f" },
];
const colorKeys = ["bg", "ink", "muted", "accent", "line"];
const weekend = 5 / 7;
const seekLabels = ["un lunes", "un martes", "un miércoles", "un jueves", "un viernes", "un sábado", "un domingo"];
const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const root = document.documentElement;
const fader = document.getElementById("fader");
const nameEl = document.getElementById("name");
const seekEl = document.getElementById("seek");
const hint = document.getElementById("hint");
const dayEls = document.querySelectorAll(".days span");

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function fitName() {
  nameEl.style.fontSize = "100px";
  const available = nameEl.parentElement.clientWidth;
  const size = (100 * available) / nameEl.scrollWidth;
  nameEl.style.fontSize = size * 0.995 + "px";
}

function setMix(x) {
  let i = 0;
  while (i < stops.length - 2 && x > stops[i + 1].at) i++;
  const from = stops[i];
  const to = stops[i + 1];
  let t = clamp((x - from.at) / (to.at - from.at), 0, 1);
  if (i === 2) t = t * t * (3 - 2 * t);
  for (const key of colorKeys) {
    root.style.setProperty("--" + key, mixColor(from[key], to[key], t));
  }
  const k = x < 0.68 ? (x / 0.68) * 0.2 : x < 0.75 ? 0.2 + ((x - 0.68) / 0.07) * 0.65 : 0.85 + ((x - 0.75) / 0.25) * 0.15;
  root.style.setProperty("--wdth", 62 + k * 88);
  root.style.setProperty("--wght", 300 + k * 600);
  root.style.setProperty("--wdth-h", 80 + k * 50);

  const oa = clamp((0.75 - x) / 0.07, 0, 1);
  const ob = clamp((x - 0.68) / 0.07, 0, 1);
  root.style.setProperty("--oa", oa);
  root.style.setProperty("--ob", ob);

  const fun = x >= weekend;
  document.querySelectorAll(".swap > .a").forEach((el) => {
    el.inert = fun;
    el.classList.toggle("off", oa === 0);
  });
  document.querySelectorAll(".swap > .b").forEach((el) => {
    el.inert = !fun;
    el.classList.toggle("off", ob === 0);
  });

  const day = Math.min(6, Math.floor(x * 7));
  seekEl.textContent = `Si me buscas ${seekLabels[day]}, me encuentras así.`;
  dayEls.forEach((el, d) => el.classList.toggle("now", d === day));
  fader.setAttribute("aria-valuetext", dayNames[day]);

  const name = fun ? "Emiliano" : "Emiliano Millán";
  if (nameEl.textContent !== name) nameEl.textContent = name;
  fitName();
  if (ob > 0) refreshIdleCrowd();
}

let saved = 0.5 / 7;
try {
  const stored = parseFloat(localStorage.getItem("week"));
  if (!isNaN(stored)) saved = stored;
} catch (e) {}
fader.value = saved;

fader.addEventListener("input", () => {
  const x = parseFloat(fader.value);
  setMix(x);
  hint.classList.add("gone");
  try {
    localStorage.setItem("week", x);
  } catch (e) {}
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

fader.addEventListener("change", () => {
  const x = parseFloat(fader.value);
  const target = (Math.min(6, Math.floor(x * 7)) + 0.5) / 7;
  if (reduceMotion) {
    fader.value = target;
    fader.dispatchEvent(new Event("input"));
    return;
  }
  const startTime = performance.now();
  function step(now) {
    const t = Math.min(1, (now - startTime) / 200);
    fader.value = x + (target - x) * t;
    fader.dispatchEvent(new Event("input"));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
});

fader.addEventListener("keydown", (e) => {
  const steps = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 };
  const current = Math.min(6, Math.floor(parseFloat(fader.value) * 7));
  let day = null;
  if (e.key in steps) day = clamp(current + steps[e.key], 0, 6);
  if (e.key === "Home") day = 0;
  if (e.key === "End") day = 6;
  if (day === null) return;
  e.preventDefault();
  fader.value = (day + 0.5) / 7;
  fader.dispatchEvent(new Event("input"));
});

if ("ResizeObserver" in window) {
  new ResizeObserver(fitName).observe(document.querySelector(".hero"));
} else {
  window.addEventListener("resize", fitName);
}
document.fonts.ready.then(fitName);

const gantry = document.getElementById("gantry");
const pods = gantry.querySelectorAll(".pod");
const statusEl = document.getElementById("status");
const bestEl = document.getElementById("best");

let state = "idle";
let timers = [];
let lightsOutAt = 0;
let best = null;

try {
  best = parseFloat(localStorage.getItem("best")) || null;
} catch (e) {}
if (best) bestEl.textContent = Math.round(best) + " ms";

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function setLights(n) {
  pods.forEach((pod, i) => pod.classList.toggle("on", i < n));
}

function startSequence() {
  state = "lights";
  setLights(0);
  statusEl.textContent = "Atento…";
  for (let i = 1; i <= 5; i++) {
    timers.push(setTimeout(() => setLights(i), i * 900));
  }
  const hold = 5 * 900 + 400 + Math.random() * 2400;
  timers.push(
    setTimeout(() => {
      setLights(0);
      state = "go";
      lightsOutAt = performance.now();
    }, hold)
  );
}

function verdict(ms) {
  if (ms < 200) return "Reacción de pole position.";
  if (ms < 260) return "Buen arranque, te defendiste en la primera curva.";
  if (ms < 350) return "Arrancaste bien, pero te pasaron dos antes de la curva 1.";
  return "Te quedaste en la parrilla.";
}

function press() {
  if (state === "idle" || state === "done") {
    startSequence();
  } else if (state === "lights") {
    clearTimers();
    setLights(0);
    state = "done";
    statusEl.textContent = "Salida en falso. Cinco segundos de penalización. Toca para intentar otra vez.";
  } else if (state === "go") {
    const ms = performance.now() - lightsOutAt;
    state = "done";
    let record = "";
    if (!best || ms < best) {
      best = ms;
      bestEl.textContent = Math.round(ms) + " ms";
      record = " Nuevo récord.";
      try {
        localStorage.setItem("best", ms);
      } catch (e) {}
    }
    statusEl.innerHTML = `<strong>${Math.round(ms)} ms</strong>. ${verdict(ms)}${record} Toca para otra salida.`;
  }
}

gantry.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  press();
});
gantry.addEventListener("keydown", (e) => {
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    if (!e.repeat) press();
  }
});

const crowd = document.getElementById("crowd");
const crowdStart = document.getElementById("crowdStart");
const crowdStatus = document.getElementById("crowdStatus");
const crowdLevelEl = document.getElementById("crowdLevel");
const svgNS = "http://www.w3.org/2000/svg";
const bodyColors = ["#2a2152", "#33285f", "#3c306f", "#2f2560", "#43367f", "#271e4a"];
const glowColors = ["#ff4fd8", "#5cf2ff", "#ffd84f"];

let crowdState = "idle";
let crowdStartAt = 0;
let level = 1;
let misses = 0;
let currentHit = null;

function rand(a, b) {
  return a + Math.random() * (b - a);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function levelSettings(n) {
  return {
    density: Math.min(2.1, 1 + 0.22 * (n - 1)),
    stick: Math.min(0.42, 0.12 + 0.06 * (n - 1)),
    whiteStick: n >= 2 ? Math.min(0.16, 0.05 * (n - 1)) : 0,
    cup: n >= 3 ? Math.min(0.14, 0.04 * (n - 2)) : 0,
    decoyPhone: n >= 5 ? Math.min(0.06, 0.015 * (n - 4)) : 0,
    phoneGlow: n >= 4 ? 0.2 : 0.6,
    minRow: n >= 4 ? 1 : n >= 2 ? 2 : 3,
  };
}

function person(x, y, s, role) {
  const color = pick(bodyColors);
  const r = Math.random();
  const raised = role !== "none";
  const right = raised || r < 0.55;
  const left = role !== "phone" && role !== "fake" && (r < 0.3 || r > 0.85);
  let out = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})" class="p">`;
  if (right) out += `<path d="M12 -2 L23 -42" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`;
  if (left) out += `<path d="M-12 -2 L-23 -42" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`;
  out += `<rect x="-17" y="-8" width="34" height="80" rx="15" fill="${color}"/>`;
  out += `<circle cy="-22" r="11.5" fill="${color}"/>`;
  if (role === "stick" || role === "white") {
    const c = role === "white" ? "#eefcff" : pick(glowColors);
    out += `<path d="M23 -42 L27 -62" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".35" filter="url(#blur)"/>`;
    out += `<path d="M23 -42 L27 -62" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (role === "cup") {
    out += `<path d="M16 -56 L30 -56 L28 -40 L18 -40 Z" fill="#e8f6ff" opacity=".9"/>`;
  }
  if (role === "fake") {
    out += `<rect x="17" y="-65" width="12" height="19" rx="2.5" fill="#26203f" stroke="#5a5185" stroke-width="1.5"/>`;
  }
  if (role === "phone") {
    out += `<rect x="16" y="-66" width="14" height="21" rx="2.5" fill="#bff8ff" opacity="${glow}" filter="url(#blur)"/>`;
    out += `<rect x="17" y="-65" width="12" height="19" rx="2.5" fill="#f4feff"/>`;
  }
  return out + "</g>";
}

let glow = 0.6;

function buildCrowd(withTarget) {
  const set = levelSettings(level);
  glow = set.phoneGlow;
  const narrow = crowd.clientWidth > 0 && crowd.clientWidth < 560;
  const width = narrow ? 440 : 800;
  const height = 400;
  crowd.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const rows = [
    { y: 150, s: 0.5, n: 26 },
    { y: 182, s: 0.58, n: 23 },
    { y: 216, s: 0.67, n: 20 },
    { y: 254, s: 0.78, n: 17 },
    { y: 298, s: 0.9, n: 14 },
    { y: 348, s: 1.04, n: 12 },
    { y: 404, s: 1.2, n: 10 },
  ];
  const minRow = narrow ? Math.max(2, set.minRow) : set.minRow;
  const targetRow = Math.floor(rand(minRow, 6));

  let svg = `<defs><filter id="blur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
  const beams = [["#ff4fd8", -260], ["#5cf2ff", -90], ["#ff4fd8", 120], ["#5cf2ff", 300], ["#ffd84f", 30]];
  beams.forEach(([c, dx]) => {
    const cx = width / 2;
    svg += `<polygon points="${cx},0 ${cx + 6},0 ${cx + dx + 40},${height} ${cx + dx},${height}" fill="${c}" opacity=".09"/>`;
  });
  svg += `<rect x="0" y="0" width="${width}" height="8" fill="#ff4fd8" opacity=".5"/>`;

  let hit = null;
  rows.forEach((row, ri) => {
    const n = Math.max(6, Math.round((row.n * set.density * width) / 800));
    const targetCol = Math.floor(rand(2, n - 2));
    for (let c = 0; c < n; c++) {
      const x = (c + 0.5 + rand(-0.35, 0.35)) * (width / n);
      const y = row.y + rand(-6, 6);
      const r = Math.random();
      let role = "none";
      if (r < set.stick) role = "stick";
      else if (r < set.stick + set.whiteStick) role = "white";
      else if (r < set.stick + set.whiteStick + set.cup) role = "cup";
      else if (r < set.stick + set.whiteStick + set.cup + set.decoyPhone) role = "fake";
      if (withTarget && ri === targetRow && c === targetCol) {
        role = "phone";
        hit = { x: x + 23 * row.s, y: y - 55 * row.s };
      }
      svg += person(x, y, row.s, role);
    }
  });

  if (hit) {
    const radius = (narrow ? 24 : 20) - Math.min(6, level - 1);
    svg += `<circle class="hit" cx="${hit.x.toFixed(1)}" cy="${hit.y.toFixed(1)}" r="${radius}" fill="transparent"/>`;
  }
  crowd.innerHTML = svg;
  crowd.dataset.mode = narrow ? "narrow" : "wide";
  return hit;
}

function refreshIdleCrowd() {
  if (crowdState !== "idle") return;
  const mode = crowd.clientWidth < 560 ? "narrow" : "wide";
  if (crowd.dataset.mode === mode) return;
  buildCrowd(false);
}

function startCrowd() {
  currentHit = buildCrowd(true);
  crowdStart.hidden = true;
  crowdState = "searching";
  misses = 0;
  crowdLevelEl.textContent = "Nivel " + level;
  crowdStatus.textContent = level === 1 ? "Busca el celular." : `Nivel ${level}. Busca el celular.`;
  crowdStartAt = performance.now();
}

crowdStart.addEventListener("click", startCrowd);

crowd.addEventListener("click", (e) => {
  if (crowdState !== "searching") return;
  if (e.target.closest(".hit")) {
    const seconds = ((performance.now() - crowdStartAt) / 1000).toFixed(1);
    crowdState = "done";
    const ring = document.createElementNS(svgNS, "circle");
    ring.setAttribute("cx", currentHit.x);
    ring.setAttribute("cy", currentHit.y);
    ring.setAttribute("r", 22);
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", "#ffffff");
    ring.setAttribute("stroke-width", 3);
    crowd.appendChild(ring);

    let extra = "";
    if (misses === 1) extra = " Antes señalaste a una persona que solo estaba bailando.";
    if (misses > 1) extra = ` Antes señalaste a ${misses} personas que solo estaban bailando.`;
    crowdStatus.innerHTML = `<strong>${seconds} s</strong>. Lo encontraste en el nivel ${level}.${extra}`;
    level++;
    crowdStart.textContent = "Nivel " + level;
    crowdStart.hidden = false;
  } else if (e.target.closest(".p")) {
    misses++;
    crowdStatus.textContent = "Ese está viviendo el set. Sigue buscando.";
  }
});

const cookies = document.getElementById("cookies");
const cookiesTitle = document.getElementById("cookiesTitle");
const cookiesText = document.getElementById("cookiesText");
const accept = document.getElementById("accept");
const reject = document.getElementById("reject");

function acceptCookies() {
  cookiesTitle.textContent = "Gracias";
  cookiesText.textContent = "Sabía que ibas a aceptar.";
  reject.remove();
  accept.remove();
  setTimeout(() => (cookies.hidden = true), 1400);
}

function escape(e) {
  if (e) e.preventDefault();
  const w = reject.offsetWidth + 24;
  const h = reject.offsetHeight + 24;
  if (!reject.classList.contains("escaped")) {
    const r = reject.getBoundingClientRect();
    reject.style.left = r.left + "px";
    reject.style.top = r.top + "px";
    reject.classList.add("escaped");
    reject.offsetWidth;
  }
  const x = 12 + Math.random() * (window.innerWidth - w - 12);
  const y = 12 + Math.random() * (window.innerHeight - h - 130);
  reject.style.left = x + "px";
  reject.style.top = y + "px";
}

reject.addEventListener("pointerenter", (e) => {
  if (e.pointerType === "mouse") escape();
});
reject.addEventListener("pointerdown", escape);
reject.addEventListener("keydown", (e) => {
  if (e.key === " " || e.key === "Enter") {
    escape(e);
    accept.focus();
  }
});
reject.addEventListener("click", (e) => escape(e));
accept.addEventListener("click", acceptCookies);

document.querySelectorAll(".dots").forEach((el) => {
  const total = parseInt(el.dataset.total);
  const filled = parseInt(el.dataset.filled);
  let html = "";
  for (let i = 0; i < total; i++) html += i < filled ? "<i></i>" : '<i class="todo"></i>';
  el.innerHTML = html;
});

const spill = document.querySelector(".spill");
if (spill) {
  const spillIt = () => spill.classList.add("go");
  if ("IntersectionObserver" in window) {
    const watcher = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            spillIt();
            watcher.disconnect();
          }
        });
      },
      { rootMargin: "0px 0px -60% 0px" }
    );
    watcher.observe(spill);
  }
  spill.querySelector(".cup").addEventListener("click", () => {
    spill.classList.remove("go");
    spill.offsetWidth;
    spillIt();
  });
}

setMix(saved);
