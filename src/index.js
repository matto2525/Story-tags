// Story Tags: tap an NFC tag on a scrapbook page, hear the story behind it.
// Cloudflare Worker + D1 (database) + R2 (audio storage).

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
const TAG_ID_RE = /^[A-Z0-9]{4,32}$/;
const COOKIE = "st_pack";
const MAX_BYTES = 25 * 1024 * 1024;

export default {
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (err) {
      console.error(err);
      return html(env, "Something went wrong", `<div class="card center"><h1>Something went wrong</h1><p class="muted">Please try again in a moment.</p></div>`, 500);
    }
  },
};

async function route(req, env) {
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, "") || "/";
  const m = req.method;

  if (p === "/" && m === "GET") return home(req, env);
  if (p === "/favicon.ico") return new Response(null, { status: 204 });

  let r;
  if ((r = p.match(/^\/t\/([^/]+)$/)) && m === "GET") return tagPage(req, env, normTag(r[1]));
  if ((r = p.match(/^\/t\/([^/]+)\/record$/)) && m === "GET") return recordPage(req, env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)$/)) && m === "POST") return saveRecording(req, env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)\/play$/)) && m === "POST") return countPlay(env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)\/remove$/)) && m === "POST") return removeRecording(req, env, normTag(r[1]));
  if ((r = p.match(/^\/a\/([^/]+)$/)) && (m === "GET" || m === "HEAD")) return streamAudio(req, env, normTag(r[1]));

  if ((r = p.match(/^\/p\/([^/]+)$/)) && m === "GET") return packLink(req, env, r[1]);
  if (p === "/pack" && m === "GET") return packDashboard(req, env);
  if (p === "/pack/login" && m === "POST") return packLogin(req, env);
  if (p === "/pack/logout") return redirect("/", clearCookie());

  if (p === "/admin" && m === "GET") return adminHome(req, env);
  if (p === "/admin/packs" && m === "POST") return adminCreatePacks(req, env);
  if (p === "/admin/cards" && m === "GET") return adminCards(req, env);
  if (p === "/admin/packs.csv" && m === "GET") return adminPacksCsv(req, env);
  if (p === "/admin/tag-urls.csv" && m === "GET") return adminTagUrlsCsv(req, env);

  return html(env, "Not found", `<div class="card center"><h1>Page not found</h1><p><a href="/">Go home</a></p></div>`, 404);
}

/* ---------------- helpers ---------------- */

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const normTag = (s) => decodeURIComponent(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
const normPack = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const fmtPack = (c) => (c.length === 8 ? c.slice(0, 4) + "-" + c.slice(4) : c);
const now = () => Date.now();

function randCode(n) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

function getCookie(req, name) {
  const c = req.headers.get("Cookie") || "";
  for (const part of c.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}
const setCookie = (code) => `${COOKIE}=${encodeURIComponent(code)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
const clearCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

function redirect(to, cookie) {
  const h = new Headers({ Location: to });
  if (cookie) h.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: h });
}
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });

async function getPack(env, code) {
  if (!code) return null;
  return env.DB.prepare("SELECT * FROM packs WHERE code = ?").bind(normPack(code)).first();
}
async function sessionPack(req, env) {
  return getPack(env, getCookie(req, COOKIE));
}
async function getTag(env, id) {
  if (!TAG_ID_RE.test(id)) return null;
  return env.DB.prepare("SELECT * FROM tags WHERE id = ?").bind(id).first();
}
async function packUsed(env, code) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM tags WHERE pack_code = ?").bind(code).first();
  return r ? r.n : 0;
}
function fmtTime(sec) {
  if (!sec || !isFinite(sec)) return "";
  sec = Math.round(sec);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
function fmtDate(ms) {
  return new Date(ms).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/* ---------------- layout ---------------- */

const CSS = `
:root{--teal:#4FB2CF;--teal-d:#2E8FAD;--orange:#FD8530;--green:#3DC045;--purple:#8A3DB9;--ink:#3b3f45;--muted:#7a7f87;--line:#e7e9ec;--bg:#fafbfb}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:Mulish,system-ui,-apple-system,Segoe UI,sans-serif;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;line-height:1.5}
a{color:var(--teal-d)}
.wrap{max-width:560px;margin:0 auto;padding:20px 18px 48px}
header.top{display:flex;align-items:center;gap:10px;padding:14px 18px;background:#fff;border-bottom:1px solid var(--line)}
header.top a{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)}
.brand{font-weight:700;letter-spacing:.2px;font-size:17px}
.logo{display:grid;grid-template-columns:repeat(2,9px);gap:2px}
.logo i{width:9px;height:9px;border-radius:2px;display:block}
.logo i:nth-child(1){background:var(--teal)}.logo i:nth-child(2){background:var(--orange)}.logo i:nth-child(3){background:var(--green)}.logo i:nth-child(4){background:var(--purple)}
h1{font-weight:300;font-size:30px;line-height:1.2;margin:6px 0 10px;letter-spacing:-.3px}
h2{font-weight:700;font-size:17px;margin:0 0 8px}
p{margin:0 0 12px}
.muted{color:var(--muted)}
.small{font-size:13px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:22px;margin:16px 0;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.center{text-align:center}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;padding:14px 22px;font:700 16px Mulish,system-ui,sans-serif;cursor:pointer;text-decoration:none;background:var(--teal);color:#fff;min-height:50px}
.btn:active{transform:translateY(1px)}
.btn.block{display:flex;width:100%}
.btn.ghost{background:#fff;color:var(--teal-d);border:2px solid var(--teal)}
.btn.orange{background:var(--orange)}
.btn.purple{background:var(--purple)}
.btn.danger{background:#fff;color:#b3261e;border:2px solid #f0c8c5}
.btn:disabled{opacity:.45;cursor:not-allowed}
label{display:block;font-weight:700;font-size:14px;margin:14px 0 6px}
input[type=text],input[type=number],select{width:100%;font:16px Mulish,system-ui,sans-serif;padding:13px 14px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)}
input:focus,select:focus{outline:none;border-color:var(--teal)}
.code-input{text-transform:uppercase;letter-spacing:3px;text-align:center;font-weight:700!important;font-size:22px!important}
.err{background:#fdecea;color:#8a1c14;border-radius:10px;padding:10px 14px;margin:12px 0;font-size:14px}
.ok{background:#e8f7ec;color:#1f6b2d;border-radius:10px;padding:10px 14px;margin:12px 0;font-size:14px}
.mosaic{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin:0 auto 18px;max-width:260px}
.mosaic i{aspect-ratio:1;border-radius:4px;display:block;background:#eef1f3;transition:background .12s,transform .12s}
.mosaic i.t{background:var(--teal)}.mosaic i.o{background:var(--orange)}.mosaic i.g{background:var(--green)}.mosaic i.p{background:var(--purple)}
.play{width:112px;height:112px;border-radius:50%;border:0;background:var(--teal);color:#fff;display:flex;align-items:center;justify-content:center;margin:8px auto 14px;cursor:pointer;box-shadow:0 8px 22px rgba(79,178,207,.35)}
.play svg{width:44px;height:44px}
.bar{height:8px;background:#eef1f3;border-radius:99px;overflow:hidden;cursor:pointer}
.bar>div{height:100%;width:0;background:var(--teal);border-radius:99px}
.times{display:flex;justify-content:space-between;font-size:13px;color:var(--muted);margin-top:6px}
.rec{width:96px;height:96px;border-radius:50%;border:0;background:var(--orange);margin:8px auto 10px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 22px rgba(253,133,48,.35)}
.rec span{width:34px;height:34px;border-radius:50%;background:#fff;transition:all .15s}
.rec.on span{border-radius:6px;width:30px;height:30px}
.timer{font-size:28px;font-weight:300;letter-spacing:1px}
.row{display:flex;gap:10px}.row>*{flex:1}
.list{list-style:none;padding:0;margin:0}
.list li{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}
.list li:last-child{border:0}
.dot{width:14px;height:14px;border-radius:4px;flex:none}
.meter{height:10px;background:#eef1f3;border-radius:99px;overflow:hidden;margin:8px 0 4px}
.meter>div{height:100%;background:var(--green)}
.steps{counter-reset:s;list-style:none;padding:0;margin:0}
.steps li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;margin:10px 0}
.steps li::before{content:counter(s);flex:none;width:26px;height:26px;border-radius:7px;color:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;background:var(--teal)}
.steps li:nth-child(2)::before{background:var(--orange)}.steps li:nth-child(3)::before{background:var(--green)}.steps li:nth-child(4)::before{background:var(--purple)}
.hidden{display:none!important}
footer{text-align:center;font-size:12px;color:var(--muted);padding:24px}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:6px 4px;border-bottom:1px solid var(--line)}
`;

function html(env, title, body, status = 200, extraHead = "") {
  const app = env.APP_NAME || "Story Tags";
  const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#4FB2CF">
<title>${esc(title)} · ${esc(app)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mulish:wght@300;400;700&display=swap" rel="stylesheet">
<style>${CSS}</style>${extraHead}</head><body>
<header class="top"><a href="/"><span class="logo"><i></i><i></i><i></i><i></i></span><span class="brand">${esc(app)}</span></a></header>
<main class="wrap">${body}</main>
<footer>${esc(app)} · Every page has a story</footer>
</body></html>`;
  return new Response(doc, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

function mosaicTiles(n = 24, seed = 1, cls = "") {
  const colors = ["t", "o", "g", "p", "", "", ""];
  let s = seed, out = "";
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    out += `<i class="${colors[s % colors.length]}"></i>`;
  }
  return `<div class="mosaic ${cls}">${out}</div>`;
}
const seedFrom = (str) => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7);

/* ---------------- public pages ---------------- */

async function home(req, env) {
  const pack = await sessionPack(req, env);
  return html(env, "Home", `
  ${mosaicTiles(24, 3)}
  <div class="center"><h1>Every page has a story</h1>
  <p class="muted">Tap a Story Tag on a scrapbook page with your phone to hear the story behind it.</p></div>
  <div class="card">
    <h2>How it works</h2>
    <ol class="steps">
      <li><div>Stick a tag on your finished scrapbook page.</div></li>
      <li><div>Tap the tag with your phone. No app needed.</div></li>
      <li><div>Enter the code from your pack card the first time.</div></li>
      <li><div>Record the story. Anyone who taps it later hears your voice.</div></li>
    </ol>
  </div>
  ${pack ? `<a class="btn block" href="/pack">Go to my pack</a>` : `
  <div class="card">
    <h2>Have a pack?</h2>
    <p class="muted small">Enter the code printed on the card inside your pack.</p>
    ${packForm("/pack")}
  </div>`}
  `);
}

function packForm(next, error) {
  return `${error ? `<div class="err">${esc(error)}</div>` : ""}
  <form method="post" action="/pack/login">
    <input type="hidden" name="next" value="${esc(next)}">
    <input class="code-input" type="text" name="code" placeholder="ABCD-EFGH" autocomplete="off" autocapitalize="characters" required maxlength="12">
    <div style="height:12px"></div>
    <button class="btn block" type="submit">Continue</button>
  </form>`;
}

async function tagPage(req, env, id) {
  if (!TAG_ID_RE.test(id)) return html(env, "Unknown tag", `<div class="card center"><h1>We don't recognize this tag</h1><p class="muted">Try tapping it again, holding the top of your phone flat against the tag.</p></div>`, 404);
  const tag = await getTag(env, id);
  const pack = await sessionPack(req, env);
  const isOwner = tag && pack && tag.pack_code === pack.code;

  if (tag && tag.audio_key) return playerPage(env, tag, isOwner);

  // Tag has no story yet.
  if (tag && !isOwner) {
    return html(env, "No story yet", `<div class="card center">${mosaicTiles(16, seedFrom(id))}<h1>No story yet</h1>
      <p class="muted">The person who owns this tag hasn't recorded its story yet. Check back soon.</p></div>`);
  }
  if (pack &&(isOwner || (await packUsed(env, pack.code)) < pack.size)) return redirect(`/t/${id}/record`);

  if (pack && !isOwner) {
    return html(env, "Pack is full", `<div class="card center">${mosaicTiles(16, 5)}<h1>This pack is full</h1>
      <p class="muted">All ${pack.size} tags in pack ${esc(fmtPack(pack.code))} already have stories. Is this tag from a different pack?</p>
      <a class="btn ghost block" href="/pack/logout">Use a different pack code</a></div>`);
  }

  return html(env, "New tag", `
    ${mosaicTiles(24, seedFrom(id))}
    <div class="center"><h1>This tag is ready for a story</h1>
    <p class="muted">Enter the code from the card in your Story Tags pack. You only need to do this once on this phone.</p></div>
    <div class="card">${packForm(`/t/${id}/record`)}</div>
    <p class="center small muted">Just tapped someone's page and expected a story? It hasn't been recorded yet.</p>`);
}

function playerPage(env, tag, isOwner) {
  const title = tag.title || "A scrapbook story";
  const body = `
  ${mosaicTiles(24, seedFrom(tag.id))}
  <div class="center">
    <h1>${esc(title)}</h1>
    ${tag.author ? `<p class="muted">Told by ${esc(tag.author)}</p>` : ""}
    <button class="play" id="play" aria-label="Play story">
      <svg id="icoPlay" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>
      <svg id="icoPause" class="hidden" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>
    </button>
  </div>
  <div class="bar" id="bar"><div id="fill"></div></div>
  <div class="times"><span id="cur">0:00</span><span id="dur">${fmtTime(tag.duration)}</span></div>
  <p class="center small muted" style="margin-top:18px">Recorded ${fmtDate(tag.updated_at)}</p>
  ${isOwner ? `<div class="card"><h2>This is your tag</h2><p class="muted small">Only people with your pack code see this.</p>
    <a class="btn ghost block" href="/t/${tag.id}/record">Record a new version</a>
    <div style="height:10px"></div><a class="btn ghost block" href="/pack">See all my tags</a></div>` : ""}
  <audio id="audio" preload="metadata" src="/a/${tag.id}?v=${tag.updated_at}"></audio>
  <script>
  const a=document.getElementById('audio'),b=document.getElementById('play'),f=document.getElementById('fill'),c=document.getElementById('cur'),d=document.getElementById('dur'),bar=document.getElementById('bar');
  const tiles=[...document.querySelectorAll('.mosaic i')];let counted=false,raf;
  const fmt=s=>!isFinite(s)?'0:00':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function ico(p){document.getElementById('icoPlay').classList.toggle('hidden',p);document.getElementById('icoPause').classList.toggle('hidden',!p)}
  b.onclick=()=>{if(a.paused){a.play();if(!counted){counted=true;fetch('/api/t/${tag.id}/play',{method:'POST'})}}else a.pause()};
  a.onplay=()=>{ico(true);pulse()};a.onpause=()=>{ico(false);cancelAnimationFrame(raf)};a.onended=()=>{ico(false);cancelAnimationFrame(raf)};
  a.onloadedmetadata=()=>{if(isFinite(a.duration))d.textContent=fmt(a.duration)};
  a.ontimeupdate=()=>{c.textContent=fmt(a.currentTime);if(a.duration&&isFinite(a.duration))f.style.width=(a.currentTime/a.duration*100)+'%'};
  bar.onclick=e=>{if(a.duration&&isFinite(a.duration)){const r=bar.getBoundingClientRect();a.currentTime=(e.clientX-r.left)/r.width*a.duration}};
  let last=0;function pulse(t){raf=requestAnimationFrame(pulse);if(t-last<180)return;last=t;const i=Math.floor(Math.random()*tiles.length);tiles[i].style.transform='scale(.8)';setTimeout(()=>tiles[i].style.transform='',160)}
  </script>`;
  return html(env, title, body, 200, `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="Tap play to hear the story behind this scrapbook page.">`);
}

/* ---------------- record ---------------- */

async function recordPage(req, env, id) {
  if (!TAG_ID_RE.test(id)) return redirect("/");
  const pack = await sessionPack(req, env);
  if (!pack) return redirect(`/t/${id}`);
  const tag = await getTag(env, id);
  if (tag && tag.pack_code !== pack.code) return redirect(`/t/${id}`);
  if (!tag && (await packUsed(env, pack.code)) >= pack.size) return redirect(`/t/${id}`);
  const max = parseInt(env.MAX_SECONDS || "300", 10);

  const body = `
  <div class="center"><h1>${tag ? "Record a new version" : "Tell the story"}</h1>
  <p class="muted">What's happening on this page? Who's in it, and why does it matter? Talk like you're showing it to a grandchild.</p></div>

  <div class="card">
    <label for="title">Page title</label>
    <input type="text" id="title" maxlength="80" placeholder="e.g. Grandpa's first fishing trip" value="${esc(tag?.title || "")}">
    <label for="author">Told by</label>
    <input type="text" id="author" maxlength="60" placeholder="e.g. Grandma Tami" value="${esc(tag?.author || "")}">
  </div>

  <div class="card center" id="recCard">
    ${mosaicTiles(32, 11, "live")}
    <div class="timer" id="timer">0:00</div>
    <p class="small muted">Up to ${Math.round(max / 60)} minutes</p>
    <button class="rec" id="rec" aria-label="Start recording"><span></span></button>
    <p class="small muted" id="recHint">Tap to start recording</p>
    <div id="err" class="err hidden"></div>
  </div>

  <div class="card hidden" id="reviewCard">
    <h2>Listen back</h2>
    <audio id="preview" controls style="width:100%"></audio>
    <div style="height:14px"></div>
    <div class="row"><button class="btn ghost" id="redo">Re-record</button><button class="btn" id="save">Save story</button></div>
    <div class="meter hidden" id="meter"><div id="meterFill" style="width:0"></div></div>
    <p class="small muted hidden" id="saving">Saving…</p>
  </div>

  <p class="center small muted">Prefer to record somewhere else? <a href="#" id="pick">Upload an audio file</a></p>
  <input type="file" id="file" accept="audio/*" class="hidden">
  ${tag ? `<form method="post" action="/api/t/${id}/remove" onsubmit="return confirm('Remove this story? The tag will be blank again.')" class="center" style="margin-top:20px"><button class="btn danger" type="submit">Remove this story</button></form>` : ""}

  <script>
  const MAX=${max}, ID=${JSON.stringify(id)};
  const $=s=>document.getElementById(s);
  const tiles=[...document.querySelectorAll('.mosaic.live i')], cols=['t','o','g','p'];
  let rec,stream,chunks=[],blob,startT,tick,ctx,an,raf,dur=0;
  const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function pickType(){const t=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/aac','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
    if(!window.MediaRecorder)return null;for(const x of t){try{if(MediaRecorder.isTypeSupported(x))return x}catch(e){}}return ''}
  function showErr(m){$('err').textContent=m;$('err').classList.remove('hidden')}
  function viz(){raf=requestAnimationFrame(viz);const d=new Uint8Array(an.fftSize);an.getByteTimeDomainData(d);let s=0;for(const v of d){const x=(v-128)/128;s+=x*x}
    const lvl=Math.min(1,Math.sqrt(s/d.length)*4),n=Math.round(lvl*tiles.length);
    tiles.forEach((t,i)=>{t.className=i<n?cols[i%4]:''})}
  async function start(){
    $('err').classList.add('hidden');
    const type=pickType();if(type===null){showErr("This browser can't record audio. Try Safari on iPhone or Chrome on Android, or upload a file below.");return}
    try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){showErr('Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again.');return}
    chunks=[];rec=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:64000}:undefined);
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{blob=new Blob(chunks,{type:rec.mimeType||type||'audio/mp4'});stream.getTracks().forEach(t=>t.stop());cancelAnimationFrame(raf);tiles.forEach(t=>t.className='');review()};
    rec.start(1000);startT=Date.now();$('rec').classList.add('on');$('recHint').textContent='Recording. Tap to stop.';
    try{ctx=new (window.AudioContext||window.webkitAudioContext)();an=ctx.createAnalyser();an.fftSize=512;ctx.createMediaStreamSource(stream).connect(an);viz()}catch(e){}
    tick=setInterval(()=>{dur=(Date.now()-startT)/1000;$('timer').textContent=fmt(dur);if(dur>=MAX)stop()},250);
  }
  function stop(){clearInterval(tick);$('rec').classList.remove('on');$('recHint').textContent='Tap to start recording';if(rec&&rec.state!=='inactive')rec.stop();if(ctx)ctx.close()}
  function review(){$('preview').src=URL.createObjectURL(blob);$('recCard').classList.add('hidden');$('reviewCard').classList.remove('hidden')}
  $('rec').onclick=()=>{rec&&rec.state==='recording'?stop():start()};
  $('redo').onclick=()=>{blob=null;dur=0;$('timer').textContent='0:00';$('reviewCard').classList.add('hidden');$('recCard').classList.remove('hidden')};
  $('pick').onclick=e=>{e.preventDefault();$('file').click()};
  $('file').onchange=()=>{const f=$('file').files[0];if(!f)return;if(f.size>${MAX_BYTES}){alert('That file is too large (25 MB max).');return}
    blob=f;dur=0;const t=new Audio();t.preload='metadata';t.onloadedmetadata=()=>{if(isFinite(t.duration))dur=t.duration};t.src=URL.createObjectURL(f);review()};
  $('preview').onloadedmetadata=()=>{const d=$('preview').duration;if(isFinite(d)&&d>0)dur=d};
  $('save').onclick=()=>{
    if(!blob)return;$('save').disabled=true;$('redo').disabled=true;$('meter').classList.remove('hidden');$('saving').classList.remove('hidden');
    const fd=new FormData();fd.append('audio',blob,'story');fd.append('title',$('title').value);fd.append('author',$('author').value);fd.append('duration',String(dur||0));
    const x=new XMLHttpRequest();x.open('POST','/api/t/'+ID);
    x.upload.onprogress=e=>{if(e.lengthComputable)$('meterFill').style.width=(e.loaded/e.total*100)+'%'};
    x.onload=()=>{if(x.status===200){location.href='/t/'+ID+'?saved=1'}else{let m='Saving failed. Please try again.';try{m=JSON.parse(x.responseText).error||m}catch(e){}alert(m);$('save').disabled=false;$('redo').disabled=false;$('saving').classList.add('hidden')}};
    x.onerror=()=>{alert('Connection lost. Please try again.');$('save').disabled=false;$('redo').disabled=false};
    x.send(fd)};
  </script>`;
  return html(env, "Record", body);
}

async function saveRecording(req, env, id) {
  if (!TAG_ID_RE.test(id)) return json({ error: "Unknown tag." }, 400);
  const pack = await sessionPack(req, env);
  if (!pack) return json({ error: "Please enter your pack code first." }, 401);
  const tag = await getTag(env, id);
  if (tag && tag.pack_code !== pack.code) return json({ error: "This tag belongs to a different pack." }, 403);
  if (!tag && (await packUsed(env, pack.code)) >= pack.size) return json({ error: `All ${pack.size} tags in this pack are already used.` }, 403);

  const len = parseInt(req.headers.get("Content-Length") || "0", 10);
  if (len > MAX_BYTES + 100000) return json({ error: "Recording is too large (25 MB max)." }, 413);

  const form = await req.formData();
  const file = form.get("audio");
  if (!file || typeof file === "string" || file.size === 0) return json({ error: "No audio received." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "Recording is too large (25 MB max)." }, 413);
  const mime = (file.type || "audio/mp4").split(";")[0];
  if (!mime.startsWith("audio/") && mime !== "video/webm" && mime !== "video/mp4") return json({ error: "That file isn't audio." }, 400);

  const title = String(form.get("title") || "").trim().slice(0, 80);
  const author = String(form.get("author") || "").trim().slice(0, 60);
  let duration = parseFloat(form.get("duration") || "0");
  if (!isFinite(duration) || duration < 0) duration = 0;

  const t = now();
  const key = `audio/${id}/${t}`;
  await env.AUDIO.put(key, file.stream(), { httpMetadata: { contentType: mime.replace(/^video\//, "audio/") } });

  if (tag) {
    await env.DB.prepare("UPDATE tags SET title=?, author=?, audio_key=?, mime=?, bytes=?, duration=?, updated_at=? WHERE id=?")
      .bind(title, author, key, mime, file.size, duration, t, id).run();
    if (tag.audio_key && tag.audio_key !== key) await env.AUDIO.delete(tag.audio_key);
  } else {
    await env.DB.prepare("INSERT INTO tags (id, pack_code, title, author, audio_key, mime, bytes, duration, plays, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,0,?,?)")
      .bind(id, pack.code, title, author, key, mime, file.size, duration, t, t).run();
  }
  return json({ ok: true, url: `/t/${id}` });
}

async function removeRecording(req, env, id) {
  const pack = await sessionPack(req, env);
  const tag = await getTag(env, id);
  if (!pack || !tag || tag.pack_code !== pack.code) return redirect(`/t/${id}`);
  if (tag.audio_key) await env.AUDIO.delete(tag.audio_key);
  // Keep the tag in the pack (it still counts as used) but blank its audio.
  await env.DB.prepare("UPDATE tags SET audio_key=NULL, title=NULL, author=NULL, duration=NULL, bytes=NULL, updated_at=? WHERE id=?").bind(now(), id).run();
  return redirect("/pack");
}

async function countPlay(env, id) {
  if (TAG_ID_RE.test(id)) await env.DB.prepare("UPDATE tags SET plays = plays + 1 WHERE id = ?").bind(id).run();
  return new Response(null, { status: 204 });
}

async function streamAudio(req, env, id) {
  const tag = await getTag(env, id);
  if (!tag || !tag.audio_key) return new Response("Not found", { status: 404 });
  const head = await env.AUDIO.head(tag.audio_key);
  if (!head) return new Response("Not found", { status: 404 });
  const size = head.size;
  const type = head.httpMetadata?.contentType || tag.mime || "audio/mp4";
  const base = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600", ETag: head.httpEtag };

  const range = req.headers.get("Range");
  const mm = range && range.match(/^bytes=(\d*)-(\d*)$/);
  if (mm && (mm[1] || mm[2])) {
    let start, end;
    if (mm[1] === "") { const n = parseInt(mm[2], 10); start = Math.max(0, size - n); end = size - 1; }
    else { start = parseInt(mm[1], 10); end = mm[2] ? Math.min(parseInt(mm[2], 10), size - 1) : size - 1; }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    const len = end - start + 1;
    if (req.method === "HEAD") return new Response(null, { status: 206, headers: { ...base, "Content-Length": String(len), "Content-Range": `bytes ${start}-${end}/${size}` } });
    const obj = await env.AUDIO.get(tag.audio_key, { range: { offset: start, length: len } });
    return new Response(obj.body, { status: 206, headers: { ...base, "Content-Length": String(len), "Content-Range": `bytes ${start}-${end}/${size}` } });
  }
  if (req.method === "HEAD") return new Response(null, { headers: { ...base, "Content-Length": String(size) } });
  const obj = await env.AUDIO.get(tag.audio_key);
  return new Response(obj.body, { headers: { ...base, "Content-Length": String(size) } });
}

/* ---------------- packs ---------------- */

async function packLink(req, env, code) {
  const pack = await getPack(env, code);
  if (!pack) return html(env, "Pack code", `<div class="card"><h1>Enter your pack code</h1>${packForm("/pack", "We couldn't find that pack code. Check the card and try again.")}</div>`, 404);
  return redirect("/pack", setCookie(pack.code));
}

async function packLogin(req, env) {
  const form = await req.formData();
  const code = normPack(form.get("code"));
  let next = String(form.get("next") || "/pack");
  if (!next.startsWith("/") || next.startsWith("//")) next = "/pack";
  const pack = await getPack(env, code);
  if (!pack) {
    return html(env, "Pack code", `<div class="card"><h1>Enter your pack code</h1>${packForm(next, "We couldn't find that code. It's the 8 characters on the card in your pack, like ABCD-EFGH.")}</div>`, 400);
  }
  return redirect(next, setCookie(pack.code));
}

async function packDashboard(req, env) {
  const pack = await sessionPack(req, env);
  if (!pack) return html(env, "My pack", `<div class="card"><h1>Enter your pack code</h1><p class="muted">It's printed on the card inside your Story Tags pack.</p>${packForm("/pack")}</div>`);
  const { results: tags } = await env.DB.prepare("SELECT * FROM tags WHERE pack_code = ? ORDER BY created_at DESC").bind(pack.code).all();
  const used = tags.length, left = pack.size - used;
  const colors = ["var(--teal)", "var(--orange)", "var(--green)", "var(--purple)"];
  const items = tags.map((t, i) => `<li><span class="dot" style="background:${t.audio_key ? colors[i % 4] : "#dfe3e6"}"></span>
      <div style="flex:1;min-width:0"><a href="/t/${t.id}" style="font-weight:700;text-decoration:none;color:var(--ink)">${esc(t.title || (t.audio_key ? "Untitled story" : "Blank tag"))}</a>
      <div class="small muted">${t.audio_key ? `${fmtTime(t.duration) ? fmtTime(t.duration) + " · " : ""}${t.plays} play${t.plays === 1 ? "" : "s"}` : "No story yet"}</div></div>
      <a class="small" href="/t/${t.id}/record">${t.audio_key ? "Re-record" : "Record"}</a></li>`).join("");
  const grid = Array.from({ length: pack.size }, (_, i) => `<i class="${i < used ? ["t", "o", "g", "p"][i % 4] : ""}"></i>`).join("");
  return html(env, "My pack", `
    <div class="center"><h1>My Story Tags</h1><p class="muted">Pack ${esc(fmtPack(pack.code))}</p></div>
    <div class="mosaic" style="grid-template-columns:repeat(10,1fr);max-width:300px">${grid}</div>
    <p class="center"><b>${used}</b> of ${pack.size} tags used · <b>${left}</b> left</p>
    <div class="card">
      ${used ? `<ul class="list">${items}</ul>` : `<p class="muted center">No stories yet. Stick a tag on a page and tap it with your phone to record its story.</p>`}
    </div>
    ${left > 0 ? `<div class="card"><h2>Add a story</h2><p class="muted small">Tap a new tag with your phone. It will open the recorder automatically.</p></div>` : ""}
    <p class="center small"><a href="/pack/logout">Sign out of this pack</a></p>`);
}

/* ---------------- admin ---------------- */

async function sha256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
// Admin password: either the ADMIN_TOKEN secret, or a SHA-256 hash stored in the settings table.
async function adminOk(req, env, url) {
  const tok = url.searchParams.get("token") || req.headers.get("X-Admin-Token");
  if (!tok) return false;
  if (env.ADMIN_TOKEN && tok === env.ADMIN_TOKEN) return true;
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_token_sha256'").first();
    return !!row && row.value === (await sha256(tok));
  } catch { return false; }
}
const denied = (env) => html(env, "Admin", `<div class="card center"><h1>Admin</h1><p class="muted">Add ?token=YOUR_ADMIN_TOKEN to the address.</p></div>`, 401);

async function adminHome(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const tok = encodeURIComponent(url.searchParams.get("token"));
  const s = await env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM packs) AS packs,
      (SELECT COUNT(*) FROM packs WHERE code IN (SELECT pack_code FROM tags)) AS active,
      (SELECT COUNT(*) FROM tags WHERE audio_key IS NOT NULL) AS stories,
      (SELECT COALESCE(SUM(plays),0) FROM tags) AS plays,
      (SELECT COALESCE(SUM(bytes),0) FROM tags) AS bytes`).first();
  const { results: batches } = await env.DB.prepare("SELECT batch, size, COUNT(*) AS n, MIN(created_at) AS at FROM packs GROUP BY batch, size ORDER BY at DESC LIMIT 50").all();
  const origin = url.origin;
  return html(env, "Admin", `
    <h1>Admin</h1>
    <div class="card"><table>
      <tr><td>Packs made</td><td><b>${s.packs}</b></td></tr>
      <tr><td>Packs in use</td><td><b>${s.active}</b></td></tr>
      <tr><td>Stories recorded</td><td><b>${s.stories}</b></td></tr>
      <tr><td>Total plays</td><td><b>${s.plays}</b></td></tr>
      <tr><td>Audio stored</td><td><b>${(s.bytes / 1048576).toFixed(1)} MB</b></td></tr>
    </table></div>

    <div class="card"><h2>Make pack codes</h2>
      <p class="muted small">Each pack gets a secret code and a printable insert card with a QR code.</p>
      <form method="post" action="/admin/packs?token=${tok}">
        <div class="row">
          <div><label>Pack size</label><select name="size"><option value="10">10 tags</option><option value="20">20 tags</option></select></div>
          <div><label>How many packs</label><input type="number" name="count" min="1" max="500" value="25"></div>
        </div>
        <label>Batch name</label><input type="text" name="batch" placeholder="e.g. Dec 2026 run 1">
        <div style="height:14px"></div><button class="btn block">Create packs</button>
      </form></div>

    <div class="card"><h2>Batches</h2>
      ${batches.length ? `<table><tr><th>Batch</th><th>Size</th><th>Packs</th><th></th></tr>${batches.map((b) => `<tr><td>${esc(b.batch || "(none)")}</td><td>${b.size}</td><td>${b.n}</td><td><a href="/admin/cards?token=${tok}&batch=${encodeURIComponent(b.batch || "")}">Print cards</a></td></tr>`).join("")}</table>
      <p class="small" style="margin-top:10px"><a href="/admin/packs.csv?token=${tok}">Download all pack codes (CSV)</a></p>` : `<p class="muted">No packs yet.</p>`}
    </div>

    <div class="card"><h2>Encoding the NFC tags</h2>
      <p class="small"><b>Option A, easiest:</b> every tag gets the same URL with NTAG213 "UID mirror" turned on, so each chip fills in its own serial number:</p>
      <p class="small"><code>${esc(origin)}/t/00000000000000</code></p>
      <p class="small muted">Give that URL to your tag supplier and ask for UID mirroring over the 14 zeros. Then any tag works with any pack.</p>
      <p class="small"><b>Option B:</b> unique serial URLs, one per tag.</p>
      <form method="get" action="/admin/tag-urls.csv"><input type="hidden" name="token" value="${esc(url.searchParams.get("token"))}">
        <div class="row"><input type="number" name="count" min="1" max="10000" value="200"><button class="btn ghost">Download URLs</button></div></form>
    </div>`);
}

async function adminCreatePacks(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const f = await req.formData();
  const size = f.get("size") === "20" ? 20 : 10;
  const count = Math.min(500, Math.max(1, parseInt(f.get("count") || "1", 10)));
  const batch = String(f.get("batch") || "").trim().slice(0, 60) || new Date().toISOString().slice(0, 10);
  const t = now();
  const stmts = [];
  const made = new Set();
  while (made.size < count) made.add(randCode(8));
  for (const code of made) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO packs (code, size, batch, created_at) VALUES (?,?,?,?)").bind(code, size, batch, t));
  for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
  return redirect(`/admin/cards?token=${encodeURIComponent(url.searchParams.get("token"))}&batch=${encodeURIComponent(batch)}`);
}

async function adminCards(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const batch = url.searchParams.get("batch") || "";
  const { results: packs } = await env.DB.prepare("SELECT * FROM packs WHERE COALESCE(batch,'') = ? ORDER BY created_at, code").bind(batch).all();
  const app = esc(env.APP_NAME || "Story Tags");
  const origin = url.origin;
  const cards = packs.map((p) => `
    <div class="pc">
      <div class="pc-l">
        <div class="pc-brand"><span class="logo"><i></i><i></i><i></i><i></i></span>${app}</div>
        <div class="pc-sub">${p.size} tags · Every page has a story</div>
        <ol>
          <li>Stick a tag on your page</li>
          <li>Tap it with your phone</li>
          <li>Enter this code once, then record</li>
        </ol>
        <div class="pc-code">${fmtPack(p.code)}</div>
      </div>
      <div class="pc-r"><div class="qr" data-url="${esc(origin)}/p/${p.code}"></div><div class="pc-scan">or scan to start</div></div>
    </div>`).join("");
  const page = `<!doctype html><html><head><meta charset="utf-8"><title>Pack cards · ${esc(batch)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Mulish:wght@300;400;700&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
  <style>
  :root{--teal:#4FB2CF;--orange:#FD8530;--green:#3DC045;--purple:#8A3DB9}
  body{font-family:Mulish,sans-serif;margin:0;padding:20px;color:#3b3f45}
  .bar{margin-bottom:16px}.bar button{font:700 15px Mulish;padding:10px 18px;border-radius:99px;border:0;background:var(--teal);color:#fff;cursor:pointer}
  .sheet{display:grid;grid-template-columns:repeat(2,3.5in);gap:0;justify-content:start}
  .pc{width:3.5in;height:2in;border:1px dashed #ccc;padding:.16in;display:flex;gap:.12in;box-sizing:border-box;page-break-inside:avoid}
  .pc-l{flex:1;display:flex;flex-direction:column;min-width:0}
  .pc-brand{display:flex;align-items:center;gap:6px;font-weight:700;font-size:12pt}
  .logo{display:grid;grid-template-columns:repeat(2,6px);gap:1.5px}.logo i{width:6px;height:6px;border-radius:1.5px;display:block}
  .logo i:nth-child(1){background:var(--teal)}.logo i:nth-child(2){background:var(--orange)}.logo i:nth-child(3){background:var(--green)}.logo i:nth-child(4){background:var(--purple)}
  .pc-sub{font-size:7pt;color:#7a7f87;margin:1px 0 4px}
  ol{margin:0;padding-left:13px;font-size:7.5pt;line-height:1.35}
  .pc-code{margin-top:auto;font-weight:700;font-size:15pt;letter-spacing:2px;color:#2E8FAD}
  .pc-r{width:1.05in;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .qr svg,.qr img{width:1in;height:1in;display:block}
  .pc-scan{font-size:6.5pt;color:#7a7f87;margin-top:2px}
  @media print{.bar{display:none}body{padding:0}@page{margin:.5in}}
  </style></head><body>
  <div class="bar"><b>${packs.length} pack cards</b> · batch "${esc(batch)}" · <button onclick="print()">Print</button> <span style="font-size:13px;color:#777">Prints 10 per page (business-card size). Use cardstock.</span></div>
  <div class="sheet">${cards}</div>
  <script>document.querySelectorAll('.qr').forEach(el=>{const q=qrcode(0,'M');q.addData(el.dataset.url);q.make();el.innerHTML=q.createSvgTag({cellSize:3,margin:0,scalable:true})})</script>
  </body></html>`;
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function adminPacksCsv(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const { results } = await env.DB.prepare("SELECT p.code, p.size, p.batch, p.created_at, (SELECT COUNT(*) FROM tags t WHERE t.pack_code=p.code) AS used FROM packs p ORDER BY created_at, code").all();
  const rows = [["pack_code", "size", "batch", "used", "qr_url", "created"]].concat(
    results.map((r) => [fmtPack(r.code), r.size, r.batch || "", r.used, `${url.origin}/p/${r.code}`, new Date(r.created_at).toISOString()]));
  return csv(rows, "pack-codes.csv");
}

async function adminTagUrlsCsv(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const n = Math.min(10000, Math.max(1, parseInt(url.searchParams.get("count") || "100", 10)));
  const set = new Set();
  while (set.size < n) set.add(randCode(7));
  const rows = [["tag_code", "url"]].concat([...set].map((c) => [c, `${url.origin}/t/${c}`]));
  return csv(rows, "tag-urls.csv");
}

function csv(rows, name) {
  const body = rows.map((r) => r.map((v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\n");
  return new Response(body, { headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="${name}"` } });
}
