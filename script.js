/* PokéROM — app logic
   Environment directives: tell linters this is modern browser code (ES2021 + DOM).
   - jshint.com / JSHint:  esversion 11 (== ES2021), browser globals allowed
   - ESLint:               browser env (document, localStorage, URL, Blob, timers)
   Without these, ES5-default linters flag every arrow function, template literal
   and const/let as separate "errors". */
/* jshint esversion: 11, browser: true, asi: false */
/* eslint-env browser, es2021 */

const ROMS = [
  {id:1, title:"Pokemon Rejuvenation:Where love lies", tag:"rpgxp", size:"2.1GB", g:["#8e6ce0","#5a3ba8"], img:"poke1.jpg",
   desc:"A classic top-down journey through the Velox region. Catch and train a team of pocket monsters, challenge eight gyms, and stop Team Cinder from waking the legendary crystal guardian beneath the capital."},
  {id:2, title:"Pokemon Rejuvenation", tag:"rpgxp", size:"4.5 GB", g:["#4ec9a7","#2b7a5e"], img:"poke4.jpeg",
   desc:"A slow-paced life sim set in a quiet flower valley. Tend your farm, befriend wild creatures, trade at the weekend market, and help the village prepare for the annual Blossom Festival."},
  {id:3, title:"Pokemon Ruby", tag:"gba", size:"12 MB", g:["#ffcb05","#e5a400"], img:"poke6.jpeg",
   desc:"Arcade kart racing across 16 tracks. Drift through shortcuts, chain boost pads, and hurl power-ups at your rivals on the way to the Byte Grand Prix trophy."},
  {id:4, title:"Pokemon Sapphire", tag:"gba", size:"16 MB", g:["#e3350d","#a82408"], img:"poke5.jpeg",
   desc:"A treasure-hunt adventure across scorched ruins and living volcanoes. Solve ancient stone puzzles and capture the elusive ember spirits before the relic's flame burns out forever."},
  {id:5, title:"Pokemon Platinum", tag:"nds", size:"480 MB", g:["#3b5ca8","#24406f"], img:"poke2.jpeg",
   desc:"A rhythm RPG where every battle is a duet. Conduct your team's melodies to calm the restless night creatures and bring music back to the sleeping towns of the Lunaris coast."},
  {id:6, title:"Pokemon Black2 ", tag:"nds", size:"610 MB", g:["#f78c6b","#c75b39"], img:"poke3.jpeg",
   desc:"A grid-based strategy campaign fought across falling-star islands. Assemble a squad, exploit type matchups, and outmaneuver the Eclipse Army before the last star hits the sea."},
];

const $  = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = {
  get(k, d){ try{ const v = JSON.parse(localStorage.getItem("romhub_"+k)); return v === null || v === undefined ? d : v; }catch(e){ return d; } },
  set(k, v){ localStorage.setItem("romhub_"+k, JSON.stringify(v)); },
  del(k){ localStorage.removeItem("romhub_"+k); }
};

/* ---------- accounts & session ---------- */
function getUsers(){ return store.get("users", {}); }
function saveUsers(u){ store.set("users", u); }
function getSession(){ return store.get("session", null); }

// seed a demo account on first run
(function seedDemo(){
  const u = getUsers();
  if(!u.demo){ u.demo = "demo123"; saveUsers(u); }
})();

let state = {
  tags: store.get("tags", {rpgxp:true, gba:true, nds:true}),
  loggedIn: false,
  name: "Guest-042",
  history: store.get("history", [])
};

// restore an existing session after refresh
(function restoreSession(){
  const s = getSession();
  if(s && getUsers()[s] !== undefined){ state.loggedIn = true; state.name = s; }
})();

function toast(msg){
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove("show"), 2200);
}

/* ---------- navigation ---------- */
$$("nav button").forEach(b => b.addEventListener("click", () => {
  $$("nav button").forEach(x => x.classList.remove("active"));
  $$(".screen").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  $("#screen-" + b.dataset.screen).classList.add("active");
}));

/* ---------- settings tags ---------- */
$$('input[data-tag]').forEach(inp => {
  inp.checked = state.tags[inp.dataset.tag];
  inp.addEventListener("change", () => {
    state.tags[inp.dataset.tag] = inp.checked;
    store.set("tags", state.tags);
    renderFolder(); renderTagCount();
  });
});
function renderTagCount(){
  const n = Object.values(state.tags).filter(Boolean).length;
  $("#tagCount").textContent = `${n} of 3 tags shown in the folder`;
}

/* ---------- rom folder ---------- */
function renderFolder(){
  const active = ROMS.filter(r => state.tags[r.tag]);
  $("#folderSub").textContent = `${active.length} of ${ROMS.length} ROMs · filtered by settings tags`;
  const list = $("#romList");
  if(!active.length){
    list.innerHTML = `<div class="empty"><b>No ROMs visible</b>All console tags are switched off.<br>Enable a tag in Settings to see games here.</div>`;
    return;
  }
  list.innerHTML = active.map(r => `
    <div class="rom" onclick="openRom(${r.id})">
      <div class="cover" data-letter="${r.title[0]}" style="background:linear-gradient(145deg,${r.g[0]},${r.g[1]})">
        ${r.img ? `<img src="${r.img}" alt="${r.title} cover" loading="lazy" onload="this.parentElement.classList.add('has-img')" onerror="this.remove()">` : `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8"></svg>`}
      </div>
      <div class="info">
        <b>${r.title}</b>
        <span class="tagchip ${r.tag}" style="font-size:11px;padding:3px 9px">${r.tag.toUpperCase()}</span>
        <small style="margin-left:6px">${r.size}</small>
      </div>
      <div class="actions">
        <button class="btn dl" onclick="event.stopPropagation(); dlRom(${r.id})"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>Get</button>
      </div>
    </div>`).join("");
}


function openRom(id){
  const r = ROMS.find(x => x.id === id);
  $("#modalCard").innerHTML = `
    <button class="modal-close" onclick="closeRom()" aria-label="Close">&#10005;</button>
    <div class="modal-cover" data-letter="${r.title[0]}" style="background:linear-gradient(145deg,${r.g[0]},${r.g[1]})">
      ${r.img ? `<img src="${r.img}" alt="${r.title} cover" onload="this.parentElement.classList.add('has-img')" onerror="this.remove()">` : ``}
    </div>
    <h3>${r.title}</h3>
    <div class="modal-meta">
      <span class="tagchip ${r.tag}" style="font-size:11px;padding:3px 10px">${r.tag.toUpperCase()}</span>
      <span>${r.size}</span>
    </div>
    <p class="modal-desc">${r.desc}</p>
    <button class="auth" style="margin-top:14px" onclick="dlRom(${r.id})">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" style="width:16px;height:16px;stroke:currentColor"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>
      Download</button>`;
  $("#romModal").classList.add("open");
}
function closeRom(){ $("#romModal").classList.remove("open"); }
document.addEventListener("keydown", e => { if(e.key === "Escape") closeRom(); });

function dlRom(id){
  const r = ROMS.find(x => x.id === id);
  const blob = new Blob([`RomHub demo file\nTitle: ${r.title}\nConsole: ${r.tag.toUpperCase()}\nThis is a placeholder download for the blueprint demo.`], {type:"text/plain"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = r.title.replace(/\s+/g,"_") + ".rom.txt";
  a.click(); URL.revokeObjectURL(a.href);
  toast("Download started: " + r.title);
}

/* ---------- login / logout ---------- */
function renderAuth(){
  const box = $("#authBox");
  if(state.loggedIn){
    box.innerHTML = `
      <div class="logged-row"><span class="status-dot"></span>Signed in as <b>${esc(state.name)}</b></div>
      <button class="auth in" id="logoutBtn">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" style="width:16px;height:16px;stroke:currentColor"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
        Log out</button>`;
    $("#logoutBtn").addEventListener("click", logout);
  } else {
    box.innerHTML = `
      <div class="logged-row">You are browsing as a guest</div>
      <button class="auth" id="loginOpenBtn">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" style="width:16px;height:16px;stroke:currentColor"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>
        Log in</button>`;
    $("#loginOpenBtn").addEventListener("click", openGate);
  }
  renderAuthPill();
}

function openGate(){ $("#gate").classList.add("open"); }
function closeGate(){ $("#gate").classList.remove("open"); }

function renderAuthPill(){
  $("#authPill").classList.toggle("on", state.loggedIn);
  $("#authPillTxt").textContent = state.loggedIn ? state.name : "Guest";
}


function gateError(msg){ const el = $("#gateErr"); if(el) el.textContent = msg; }

function login(){
  const u = $("#gateUser").value.trim();
  const p = $("#gatePass").value;
  const users = getUsers();
  if(!u || !p){ gateError("Enter a username and password."); return; }
  if(users[u] === undefined){ gateError("No account with that username."); return; }
  if(users[u] !== p){ gateError("Wrong password — try again."); return; }
  state.loggedIn = true; state.name = u;
  store.set("session", u);
  $("#gatePass").value = ""; gateError("");
  closeGate(); renderAuth(); renderHistory();
  toast("Logged in as " + u);
}

function register(){
  const u = $("#gateUser").value.trim();
  const p = $("#gatePass").value;
  const users = getUsers();
  if(!u || !p){ gateError("Enter a username and password."); return; }
  if(u.length < 3){ gateError("Username needs at least 3 characters."); return; }
  if(p.length < 4){ gateError("Password needs at least 4 characters."); return; }
  if(users[u] !== undefined){ gateError("That username is taken."); return; }
  users[u] = p; saveUsers(users);
  state.loggedIn = true; state.name = u;
  store.set("session", u);
  $("#gatePass").value = ""; gateError("");
  closeGate(); renderAuth(); renderHistory();
  toast("Account created — welcome, " + u);
}

function logout(){
  state.loggedIn = false; state.name = "Guest-042";
  store.del("session");
  renderAuth(); renderHistory();
  openGate();
  toast("Logged out — see you soon");
}

/* ---------- profile / history ---------- */
function renderProfile(){
  $("#nameView").textContent = state.loggedIn ? state.name : "Guest-042";
  $("#nameRow").textContent  = state.loggedIn ? state.name : "Guest-042";
}

function renderHistory(){
  renderProfile();
  const box = $("#historyList");
  if(!state.loggedIn){
    box.innerHTML = `<p style="font-size:13px;color:var(--txt3)">Log in to view your synced history.</p>`;
    return;
  }
  if(!state.history.length){
    box.innerHTML = `<p style="font-size:13px;color:var(--txt3)">Nothing here yet — play a ROM and it will show up.</p>`;
    return;
  }
  box.innerHTML = state.history.map(h => `
    <div class="hist-item">
      <span class="tagchip ${h.tag}" style="font-size:10px;padding:2px 7px">${h.tag.toUpperCase()}</span>
      ${h.title}
      <time>${new Date(h.time).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</time>
    </div>`).join("");
}

$("#gateForm").addEventListener("submit", e => { e.preventDefault(); login(); });
$("#gateRegister").addEventListener("click", register);
if(!state.loggedIn){ openGate(); }

renderFolder(); renderTagCount(); renderAuth(); renderHistory();
