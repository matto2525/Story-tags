// Story Pips: tap an NFC sticker on a keepsake, hear the story behind it.
import { welcomeEmail } from "./welcome.js";
import { landing, notify, insertSheet, industryPage, legalPage, thanksPage, promptsList, galleryPage, mosaicPage, setFlags, bulkPage, bulkQuote } from "./marketing.js";
import { shopPage, howPage, ideasPage, giftsPage, faqPage } from "./pages.js";
import { adPage, adThanks } from "./funnel.js";
import { OG_JPG } from "./og.js";
import { HEART, STICKER_FACE } from "./brand.js";
import { INDUSTRIES } from "./industries.js";
import { adminShell, table, empty, rangePick, metricChart } from "./admin-ui.js";
// Cloudflare Worker + D1 (database) + R2 (audio storage).

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
const TAG_ID_RE = /^[A-Z0-9]{4,32}$/;
const COOKIE = "st_pack";
const MAX_BYTES = 25 * 1024 * 1024;
// Picked files can be bigger: the phone shrinks them to MP3 before upload (server limit stays MAX_BYTES).
const MAX_UPLOAD_PICK = 100 * 1024 * 1024;

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runBackup(env));
  },
  async fetch(request, env, ctx) {
    setFlags(env);
    try {
      const res = await route(request, env, ctx);
      // Keep people's stories, packs and admin out of search engines.
      const path = new URL(request.url).pathname;
      if (/^\/(t|p|a|api|pack|admin|insert|notify|unsubscribe|hear)(\/|$)/.test(path)) {
        const r = new Response(res.body, res);
        r.headers.set("X-Robots-Tag", "noindex, nofollow");
        return r;
      }
      return res;
    } catch (err) {
      console.error(err);
      return html(env, "Something went wrong", `<div class="card center"><h1>Something went wrong</h1><p class="muted">Please try again in a moment.</p></div>`, 500);
    }
  },
};

async function route(req, env, ctx) {
  const url = new URL(req.url);
  // Send www and the old workers.dev address to the main domain, so sign-ins stay in one place.
  // The Stripe webhook is answered on any host: Stripe does not follow redirects.
  if (env.CANONICAL_HOST && url.hostname !== env.CANONICAL_HOST && url.hostname !== "localhost" && url.hostname !== "127.0.0.1" && !url.pathname.startsWith("/api/stripe/")) {
    url.hostname = env.CANONICAL_HOST; url.protocol = "https:"; url.port = "";
    return Response.redirect(url.toString(), req.method === "GET" || req.method === "HEAD" ? 301 : 308);
  }
  const p = url.pathname.replace(/\/+$/, "") || "/";
  const m = req.method;
  let r0;

  if (p === "/" && m === "GET") return landing(req, env);
  // Flyer QR codes point here. Shows the home page (counted as /f in analytics);
  // change this line to send flyer scans somewhere else without reprinting.
  if (p === "/f" && m === "GET") return landing(req, env);
  // Card QR codes point here: the same link on every card. People type their pack code on the next page.
  if (p === "/start") return Response.redirect(new URL("/pack", req.url).toString(), 302);
  if (p === "/privacy" || p === "/terms" || p === "/shipping") return legalPage(req, env, p.slice(1));
  if (p === "/notify" && m === "POST") return notify(req, env, (email, interest) => joinList(req, env, ctx, email, interest));
  if (p === "/unsubscribe" && (m === "GET" || m === "POST")) return unsubscribe(req, env);
  // Landing page for ads, not linked from the site: /hear?utm_content=<ad name>
  if (p === "/hear" && (m === "GET" || m === "HEAD")) return adPage(req, env);
  if (p === "/hear/thanks" && m === "GET") return adThanks(req, env);
  if (p === "/thanks" && m === "GET") return thanksPage(req, env);
  if (m === "GET" || m === "HEAD") {
    if (p === "/shop") return shopPage(req, env);
    if (p === "/how-it-works") return howPage(req, env);
    if (p === "/ideas") return ideasPage(req, env);
    if (p === "/gifts") return giftsPage(req, env);
    if (p === "/faq") return faqPage(req, env);
  }
  if (p === "/gallery" && m === "GET") return galleryPage(env);
  if ((p === "/mm" || p === "/mosaic") && m === "GET") return mosaicPage(req, env);
  // Bulk orders are paused while we launch the keepsake set. Turn back on by restoring these two lines.
  if (p === "/bulk") return Response.redirect(new URL("/shop", req.url).toString(), 302);
  if (p === "/notify-prompts" && m === "GET") return promptsList(env);
  if (p === "/insert" && m === "GET") return insertSheet(req, env);
  if ((r0 = p.match(/^\/for\/([a-z-]+)$/)) && m === "GET") { const res = await industryPage(req, env, r0[1]); if (res) return res; }
  if (p === "/help" && m === "GET") return helpPage(req, env);
  if (p === "/favicon.ico" || p === "/favicon-32.png") return icon(FAV_32);
  if (p === "/favicon.svg") return new Response(FAV_SVG, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
  if (p === "/icon-180.png" || p === "/icon-512.png") return icon(p === "/icon-512.png" ? ICON_512 : ICON_180);
  // Old or shared /ideas/... links go to the matching /for/... page.
  if ((r0 = p.match(/^\/ideas\/([a-z-]+)$/)) && (m === "GET" || m === "HEAD")) return Response.redirect(new URL(`/for/${r0[1] === "baby" ? "baby-books" : r0[1]}`, req.url).toString(), 301);
  if (p === "/manifest.webmanifest") return manifest(env);
  if (p === "/og.jpg") return icon(OG_JPG, "image/jpeg");
  if (p === "/robots.txt") return new Response(`User-agent: *\nDisallow: /t/\nDisallow: /p/\nDisallow: /a/\nDisallow: /api/\nDisallow: /pack\nDisallow: /admin\nDisallow: /insert\nDisallow: /thanks\n\nSitemap: https://${env.CANONICAL_HOST || url.host}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain" } });
  if (p === "/sitemap.xml") return sitemap(env);

  let r;
  // TagWriter's mirror can add "?uid=<chip serial>"; send those to the chip's own page.
  if (/^\/t\/[^/]*$/.test(p) && m === "GET" && /^[0-9A-Fa-f]{14}$/.test(url.searchParams.get("uid") || "") && !/^0+$/.test(url.searchParams.get("uid")))
    return redirect(`/t/${url.searchParams.get("uid").toUpperCase()}`);
  if ((r = p.match(/^\/t\/([^/]+)$/)) && m === "GET") return tagPage(req, env, normTag(r[1]));
  if ((r = p.match(/^\/t\/([^/]+)\/record$/)) && m === "GET") return recordPage(req, env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)$/)) && m === "POST") return saveRecording(req, env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)\/play$/)) && m === "POST") return countPlay(env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)\/remove$/)) && m === "POST") return removeRecording(req, env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)\/copy$/)) && m === "POST") return copyStory(req, env, normTag(r[1]));
  if ((r = p.match(/^\/api\/t\/([^/]+)\/(lock|unlock)$/)) && m === "POST") return lockStory(req, env, normTag(r[1]), r[2] === "lock");
  if ((r = p.match(/^\/a\/([^/]+)$/)) && (m === "GET" || m === "HEAD")) return streamAudio(req, env, normTag(r[1]));

  if ((r = p.match(/^\/p\/([^/]+)$/)) && m === "GET") return packLink(req, env, r[1]);
  if (p === "/pack" && m === "GET") return packDashboard(req, env);
  if (p === "/pack/login" && m === "POST") return packLogin(req, env);
  if (p === "/pack/add" && m === "POST") return packAdd(req, env);
  if (p === "/pack/logout") return redirect("/", clearCookie());
  if (p === "/pack/email" && m === "POST") return packSaveEmail(req, env);
  if (p === "/login" && m === "GET") return loginPage(req, env);
  if (p === "/logout") return redirect("/", clearUserCookie());
  if (p === "/my" && m === "GET") return myStories(req, env);
  if ((r0 = p.match(/^\/login\/link\/([a-f0-9]+)$/)) && m === "GET") return useLoginLink(req, env, r0[1]);
  if (p === "/api/login/start" && m === "POST") return loginStart(req, env);
  if (p === "/api/login/verify" && m === "POST") return loginVerify(req, env);
  if (p === "/pack/recover" && m === "GET") return recoverPage(req, env);
  if (p === "/pack/recover" && m === "POST") return recoverSend(req, env);

  if (p === "/admin" && m === "GET") return adminHome(req, env);
  if (p === "/admin/login/start" && m === "POST") return adminLoginStart(req, env);
  if (p === "/admin/login/verify" && m === "POST") return adminLoginVerify(req, env);
  if (p === "/admin/login/password" && m === "POST") return adminPasswordLogin(req, env, (await req.formData()).get("password"));
  if (p === "/admin/logout" && m === "POST") return adminLogout(req, env);
  if (p === "/admin/packs" && m === "POST") return adminCreatePacks(req, env);
  if (p === "/admin/cards" && m === "GET") return adminCards(req, env);
  if (p === "/admin/orders" && m === "GET") return adminOrders(req, env);
  if (p === "/admin/orders/new" && m === "GET") return adminOrderNew(req, env);
  if ((r0 = p.match(/^\/admin\/orders\/(\d{1,9})$/)) && m === "GET") return adminOrderPage(req, env, parseInt(r0[1], 10));
  if (p === "/admin/stats" && m === "GET") return adminStats(req, env);
  if (p === "/admin/customers" && m === "GET") return adminCustomers(req, env);
  if (p === "/admin/launch-list" && m === "GET") return adminLaunchList(req, env);
  if (p === "/admin/packs" && m === "GET") return adminPacks(req, env);
  if (p === "/admin/coins" && m === "GET") return adminCoins(req, env);
  if (p === "/admin/testing" && m === "GET") return adminTesting(req, env);
  if (p === "/admin/bulk" && m === "GET") return adminBulkPage(req, env);
  if (p === "/admin/settings" && m === "GET") return adminSettings(req, env);
  if (p === "/admin/orders" && m === "POST") return adminOrderAction(req, env);
  if (p === "/api/stripe/webhook" && m === "POST") return stripeWebhook(req, env);
  if (p === "/admin/encode" && m === "GET") return adminEncode(req, env);
  if (p === "/admin/backup" && m === "POST") { const u = new URL(req.url); if (!(await adminOk(req, env, u))) return denied(env); await runBackup(env); return redirect("/admin/settings?done=backup"); }
  if (p === "/admin/packs.csv" && m === "GET") return adminPacksCsv(req, env);
  if (p === "/admin/tag-urls.csv" && m === "GET") return adminTagUrlsCsv(req, env);
  if (p === "/admin/waitlist.csv" && m === "GET") return adminWaitlistCsv(req, env);
  if (p === "/admin/bulk" && m === "POST") return adminCreateBulk(req, env);
  if (p === "/admin/recovery" && m === "POST") return adminRecoveryDone(req, env);
  if (p === "/admin/codes" && m === "POST") return adminMakeCodes(req, env);
  if (p === "/admin/people" && m === "POST") return adminPeopleAction(req, env);
  if (p === "/admin/login-link" && m === "POST") return adminLoginLink(req, env);
  if (p === "/admin/reset-coin" && m === "POST") return adminResetCoin(req, env);
  if (p === "/admin/codes.csv" && m === "GET") return adminCodesCsv(req, env);
  if (p === "/admin/bulk-requests.csv" && m === "GET") return adminBulkCsv(req, env);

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

/* ---------------- tag codes + email accounts ----------------
   New tags (Dec 2026 on): each tag holds its own random 18-character code, written and locked at the factory.
   No pack codes. Whoever first saves a recording on a tag owns it, through a verified email.
   Saved recordings are permanent. (Old pack-code routes remain in the code but no pack-code tags are in use.) */
const CODE_ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0, 1, I, L, O
const CODE_LEN = 18;
const CODE_RE = new RegExp(`^[${CODE_ABC}]{${CODE_LEN}}$`);
const ACCT_PACK = "_ACCOUNTS_"; // placeholder pack row for account stories (can never be typed as a pack code)
const USER_COOKIE = "ts_user";
let acctReady = false;
async function ensureAccounts(env) {
  if (acctReady) return;
  try { await env.DB.prepare("ALTER TABLE tags ADD COLUMN user_id INTEGER").run(); } catch {}
  try { await env.DB.prepare("ALTER TABLE tags ADD COLUMN locked INTEGER NOT NULL DEFAULT 0").run(); } catch {}
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS tag_codes (code TEXT PRIMARY KEY, batch TEXT, created_at INTEGER NOT NULL, claimed_at INTEGER, user_id INTEGER)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS tag_codes_batch ON tag_codes (batch)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS tags_user ON tags (user_id)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS email_codes (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sent_at INTEGER NOT NULL)"),
    env.DB.prepare("INSERT OR IGNORE INTO packs (code, size, batch, created_at) VALUES (?, 0, '_accounts', ?)").bind(ACCT_PACK, now()),
  ]);
  acctReady = true;
}
function randomCode(len = CODE_LEN) {
  let out = "";
  while (out.length < len) {
    for (const b of crypto.getRandomValues(new Uint8Array(len * 2))) {
      if (b < 248 && out.length < len) out += CODE_ABC[b % 31]; // 248 = 31 * 8, keeps every letter equally likely
    }
  }
  return out;
}
async function getTagCode(env, id) {
  if (!CODE_RE.test(id)) return null;
  await ensureAccounts(env);
  return env.DB.prepare("SELECT * FROM tag_codes WHERE code = ?").bind(id).first();
}
const userCookie = (tok) => `${USER_COOKIE}=${tok}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
const clearUserCookie = () => `${USER_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
async function sessionUser(req, env) {
  const tok = getCookie(req, USER_COOKIE);
  if (!tok || !/^[a-f0-9]{64}$/.test(tok)) return null;
  await ensureAccounts(env);
  return env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?").bind(await sha256(tok)).first();
}
// The owner can redo a story for 24 hours after first saving it. After that it is locked for good.
const REDO_MS = 24 * 3600000;
const canRedo = (tag, user) => !!(tag && user && tag.audio_key && tag.user_id === user.id && now() - tag.created_at < REDO_MS);
const redoUntil = (tag) => new Date(tag.created_at + REDO_MS).toLocaleString("en-US", { timeZone: "America/Phoenix", weekday: "short", hour: "numeric", minute: "2-digit" });
const cleanEmail = (v) => String(v || "").trim().toLowerCase().slice(0, 120);

// Step 1 of sign-in: email a 6-digit code.
async function loginStart(req, env) {
  const f = await req.formData();
  const email = cleanEmail(f.get("email"));
  if (!EMAIL_RE.test(email)) return json({ error: "That doesn't look like an email address." }, 400);
  if (await guardBlocked(req, env, "login_send", 6)) return json({ error: "Too many tries. Please wait 15 minutes and try again." }, 429);
  await guardNote(req, env, "login_send");
  await ensureAccounts(env);
  const old = await env.DB.prepare("SELECT sent_at FROM email_codes WHERE email = ?").bind(email).first();
  if (old && now() - old.sent_at < 30000) return json({ error: "We just sent a code. Please wait 30 seconds before asking for another." }, 429);
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000, code = String(n).padStart(6, "0");
  await env.DB.prepare("INSERT OR REPLACE INTO email_codes (email, code_hash, expires, tries, sent_at) VALUES (?,?,?,0,?)")
    .bind(email, await sha256(email + "|" + code), now() + 15 * 60000, now()).run();
  const sent = await sendMail(env, email, `${code} is your Story Pips code`,
    `Your Story Pips code is ${code}\n\nType it on the page you have open. It works for 15 minutes.\n\nIf you didn't ask for this, you can ignore this email.\n\nStory Pips`);
  if (!sent && env.DEV_LOGIN_CODES === "1") return json({ ok: true, dev_code: code }); // local testing only
  if (!sent) return json({ error: "We couldn't send the email right now. Please try again in a few minutes." }, 503);
  return json({ ok: true });
}
// Step 2: check the code, create the account if new, sign this phone in.
async function loginVerify(req, env) {
  const f = await req.formData();
  const email = cleanEmail(f.get("email")), code = String(f.get("code") || "").replace(/\D/g, "");
  if (await guardBlocked(req, env, "login_verify", 12)) return json({ error: "Too many tries. Please wait 15 minutes and try again." }, 429);
  await ensureAccounts(env);
  const row = await env.DB.prepare("SELECT * FROM email_codes WHERE email = ?").bind(email).first();
  if (!row || row.expires < now()) return json({ error: "That code has expired. Tap Send a new code." }, 400);
  if (row.tries >= 5) return json({ error: "Too many wrong codes. Tap Send a new code." }, 400);
  if ((await sha256(email + "|" + code)) !== row.code_hash) {
    await guardNote(req, env, "login_verify");
    await env.DB.prepare("UPDATE email_codes SET tries = tries + 1 WHERE email = ?").bind(email).run();
    return json({ error: "That code isn't right. Check the email and try again." }, 400);
  }
  await env.DB.prepare("DELETE FROM email_codes WHERE email = ?").bind(email).run();
  await env.DB.prepare("INSERT OR IGNORE INTO users (email, created_at) VALUES (?,?)").bind(email, now()).run();
  const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  const tok = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?,?,?)").bind(await sha256(tok), user.id, now()).run();
  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json", "Set-Cookie": userCookie(tok) } });
}

// Shared email-code widget: used on the sign-in page and when saving a first story.
function emailStepHtml(heading, note) {
  return `<div id="emailStep">
    ${heading ? `<h2 style="margin-top:0">${heading}</h2>` : ""}
    <p class="small muted" style="margin-top:0">${note}</p>
    <div id="es1"><label for="esEmail">Your email</label><input type="email" id="esEmail" autocomplete="email" maxlength="120" placeholder="you@example.com">
      <div style="height:12px"></div><button class="btn block" type="button" id="esSend">Email me a code</button></div>
    <div id="es2" class="hidden"><p class="small">We sent a 6-digit code to <b id="esShow"></b>. Check your spam folder if you don't see it.</p>
      <label for="esCode">Code</label><input type="text" id="esCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" style="letter-spacing:4px;font-size:22px">
      <div style="height:12px"></div><button class="btn block" type="button" id="esVerify">Continue</button>
      <p class="center small"><a href="#" id="esResend">Send a new code</a> · <a href="#" id="esChange">Use a different email</a></p></div>
    <div id="esErr" class="err hidden"></div></div>`;
}
const EMAIL_STEP_JS = `
  function emailStep(onDone){const g=s=>document.getElementById(s),err=m=>{g('esErr').textContent=m;g('esErr').classList.toggle('hidden',!m)};
    async function post(u,d){const fd=new FormData();for(const k in d)fd.append(k,d[k]);const r=await fetch(u,{method:'POST',body:fd,credentials:'same-origin'});let j={};try{j=await r.json()}catch(e){}if(!r.ok)throw new Error(j.error||'Something went wrong. Please try again.');return j}
    async function send(){err('');const e=g('esEmail').value.trim();if(!e){err('Type your email first.');return}g('esSend').disabled=true;
      try{const j=await post('/api/login/start',{email:e});g('esShow').textContent=e;g('es1').classList.add('hidden');g('es2').classList.remove('hidden');if(j.dev_code)g('esCode').value=j.dev_code;g('esCode').focus()}catch(x){err(x.message)}g('esSend').disabled=false}
    g('esSend').onclick=send;g('esEmail').onkeydown=e=>{if(e.key==='Enter')send()};
    g('esResend').onclick=e=>{e.preventDefault();send()};g('esChange').onclick=e=>{e.preventDefault();err('');g('es2').classList.add('hidden');g('es1').classList.remove('hidden')};
    async function verify(){err('');g('esVerify').disabled=true;try{await post('/api/login/verify',{email:g('esEmail').value.trim(),code:g('esCode').value});onDone()}catch(x){err(x.message);g('esVerify').disabled=false}}
    g('esVerify').onclick=verify;g('esCode').oninput=()=>{if(g('esCode').value.replace(/\\D/g,'').length===6)verify()}}`;

async function loginPage(req, env) {
  let next = new URL(req.url).searchParams.get("next") || "/my";
  if (!next.startsWith("/") || next.startsWith("//")) next = "/my";
  if (await sessionUser(req, env)) return redirect(next);
  return html(env, "Sign in", `<div class="card"><h1>Find your stories</h1>
    ${emailStepHtml("", "Type the email you used when you saved your stories. We'll send you a code. No password needed.")}</div>
    <script>${EMAIL_STEP_JS}emailStep(()=>location.href=${JSON.stringify(next)});</script>`);
}

async function myStories(req, env) {
  const user = await sessionUser(req, env);
  if (!user) return redirect("/login?next=/my");
  const { results: tags } = await env.DB.prepare("SELECT * FROM tags WHERE user_id = ? AND audio_key IS NOT NULL ORDER BY created_at DESC").bind(user.id).all();
  const colors = ["var(--teal)", "var(--teal)", "var(--teal)", "var(--teal)"];
  const items = tags.map((t, i) => `<li><span class="num" style="background:${colors[i % 4]}">${i + 1}</span>
      <div style="flex:1;min-width:0"><a href="/t/${t.id}" style="font-weight:700;text-decoration:none;color:var(--ink)">${esc(t.title || "Untitled story")}</a>
      <div class="small muted">${fmtTime(t.duration) ? fmtTime(t.duration) + " · " : ""}${t.plays} play${t.plays === 1 ? "" : "s"} · saved ${esc(fmtDate(t.created_at))} · <a href="/a/${t.id}?dl=1">Save a copy</a></div></div>
      <button class="mini" data-src="/a/${t.id}?v=${t.updated_at}" aria-label="Play">▶</button></li>`).join("");
  return html(env, "My stories", `
    <div class="center"><h1>My stories</h1><p class="muted">${esc(user.email)}</p></div>
    <div class="card">${tags.length ? `<ul class="list">${items}</ul>` : `<p class="muted center">No stories yet. Tap a new Story Pip with your phone to record one.</p>`}</div>
    <div class="card"><h2>Add a story</h2><p class="muted small">Tap any new Story Pip with your phone. It opens the recorder. Each coin holds one story. You can redo it for 24 hours, then it's locked in for good.</p></div>
    <p class="center small"><a href="/logout">Sign out</a></p>
    <script>let cur=null,btn=null;const au=new Audio();au.onended=()=>{if(btn)btn.textContent='▶'};
    document.querySelectorAll('.mini').forEach(b=>b.onclick=()=>{if(btn===b&&!au.paused){au.pause();b.textContent='▶';return}
      if(btn)btn.textContent='▶';btn=b;if(cur!==b.dataset.src){cur=b.dataset.src;au.src=cur}au.play();b.textContent='❚❚'});</script>`);
}

// Saving the first story on a new-style tag claims it for the signed-in email. One story per tag, never replaced.
async function saveClaim(req, env, id, code) {
  const user = await sessionUser(req, env);
  if (!user) return json({ error: "Please confirm your email first." }, 401);
  const existing = await getTag(env, id);
  const redo = canRedo(existing, user);
  if (existing && existing.audio_key && !redo) return json({ error: "This coin's story is locked in for good. Stories can only be redone in the first 24 hours." }, 409);
  if (code.claimed_at && code.user_id !== user.id) return json({ error: "Someone else already saved a story on this coin." }, 409);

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

  // Claim first, so two phones can't both save on the same coin.
  const t = now();
  if (!code.claimed_at) {
    const r = await env.DB.prepare("UPDATE tag_codes SET claimed_at = ?, user_id = ? WHERE code = ? AND claimed_at IS NULL").bind(t, user.id, id).run();
    if (!r.meta?.changes) return json({ error: "Someone else just saved a story on this coin." }, 409);
  }
  const key = `audio/${id}/${t}`;
  try {
    await env.AUDIO.put(key, file.stream(), { httpMetadata: { contentType: mime.replace(/^video\//, "audio/") } });
  } catch (e) {
    if (!code.claimed_at) await env.DB.prepare("UPDATE tag_codes SET claimed_at = NULL, user_id = NULL WHERE code = ?").bind(id).run();
    return json({ error: "Saving failed. Please try again." }, 500);
  }
  if (redo) {
    await env.DB.prepare("UPDATE tags SET title=?, author=?, audio_key=?, mime=?, bytes=?, duration=?, updated_at=? WHERE id=?")
      .bind(title, author, key, mime, file.size, duration, t, id).run();
    if (existing.audio_key !== key) await dropAudio(env, existing.audio_key, id);
  } else {
    await env.DB.prepare("INSERT OR REPLACE INTO tags (id, pack_code, user_id, title, author, audio_key, mime, bytes, duration, plays, locked, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,0,1,?,?)")
      .bind(id, ACCT_PACK, user.id, title, author, key, mime, file.size, duration, t, t).run();
  }
  return json({ ok: true, url: `/t/${id}` });
}

/* ---------------- wrong-code guard ---------------- */
// Pack codes are random, but we still slow down anyone trying lots of codes:
// 10 wrong codes from one network in 15 minutes locks that network out for 15 minutes.
const GUARD_MAX = 10, GUARD_WINDOW = 15 * 60 * 1000;
let guardReady = false;
async function ensureGuard(env) {
  if (guardReady) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS code_fails (ip TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS code_fails_ip ON code_fails (ip, kind, at)"),
  ]);
  guardReady = true;
}
async function ipKey(req) {
  return (await sha256("tapsakes-guard|" + (req.headers.get("CF-Connecting-IP") || "local"))).slice(0, 32);
}
async function guardBlocked(req, env, kind = "code", max = GUARD_MAX) {
  await ensureGuard(env);
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM code_fails WHERE ip = ? AND kind = ? AND at > ?").bind(await ipKey(req), kind, now() - GUARD_WINDOW).first();
  return (r?.n || 0) >= max;
}
async function guardNote(req, env, kind = "code") {
  await ensureGuard(env);
  await env.DB.prepare("INSERT INTO code_fails (ip, kind, at) VALUES (?,?,?)").bind(await ipKey(req), kind, now()).run();
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM code_fails WHERE at < ?").bind(now() - 86400000).run();
}
const TOO_MANY = "Too many wrong codes. Please wait 15 minutes and try again.";

async function getPack(env, code) {
  if (!code) return null;
  let p = await env.DB.prepare("SELECT * FROM packs WHERE code = ?").bind(normPack(code)).first();
  // A code that was added into another pack opens that pack instead.
  for (let i = 0; p && p.merged_into && i < 5; i++) p = await env.DB.prepare("SELECT * FROM packs WHERE code = ?").bind(p.merged_into).first();
  return p;
}

// "Add another pack code": moves a second pack's stories and story count into the signed-in pack.
async function packAdd(req, env) {
  const pack = await sessionPack(req, env);
  if (!pack) return redirect("/pack");
  const form = await req.formData();
  const code = normPack(form.get("code"));
  if (await guardBlocked(req, env)) return redirect(`/pack?add=${encodeURIComponent(TOO_MANY)}`);
  const raw = code ? await env.DB.prepare("SELECT * FROM packs WHERE code = ?").bind(code).first() : null;
  let msg;
  if (!raw) { msg = "We couldn't find that code. Check the card and try again."; await guardNote(req, env); }
  else if (raw.code === pack.code || raw.merged_into) msg = "That code is already part of this pack.";
  if (msg) return redirect(`/pack?add=${encodeURIComponent(msg)}`);
  await env.DB.batch([
    env.DB.prepare("UPDATE tags SET pack_code = ? WHERE pack_code = ?").bind(pack.code, raw.code),
    env.DB.prepare("UPDATE packs SET merged_into = ? WHERE merged_into = ?").bind(pack.code, raw.code),
    env.DB.prepare("UPDATE packs SET size = size + ? WHERE code = ?").bind(raw.size, pack.code),
    env.DB.prepare("UPDATE packs SET merged_into = ? WHERE code = ?").bind(pack.code, raw.code),
  ]);
  return redirect(`/pack?added=${raw.size}`);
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
:root{--teal:#1F3A5F;--teal-d:#152A46;--orange:#B08A3E;--gold:#B08A3E;--gold-d:#8A6A2A;--green:#5E7A66;--purple:#1F3A5F;--ink:#22303F;--muted:#55606C;--line:#E3D5BC;--bg:#F7F0E6;--paper:#FFFCF6}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:Mulish,system-ui,-apple-system,Segoe UI,sans-serif;color:var(--ink);background:var(--bg) radial-gradient(ellipse at 50% 0,#FFFDF8 0,rgba(255,253,248,0) 70%) no-repeat;-webkit-font-smoothing:antialiased;line-height:1.55;font-size:18px}
a{color:var(--teal-d)}
.wrap{max-width:560px;margin:0 auto;padding:20px 18px 48px}
header.top{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;padding:18px 18px 16px;background:transparent;border-bottom:1px solid var(--line);overflow:hidden;min-height:76px}
header.top::after{content:'';position:absolute;left:50%;bottom:-4px;width:7px;height:7px;background:var(--gold);transform:translateX(-50%) rotate(45deg)}
header.top .fl{position:absolute;top:-4px;width:116px;height:auto;pointer-events:none}header.top .fl.l{left:-16px}header.top .fl.r{right:-14px;top:-12px}
@media(max-width:380px){header.top .fl{width:92px}}
header.top a{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)}
.brand{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:600;font-size:30px;color:var(--teal);letter-spacing:.2px}
.logo i{width:9px;height:9px;border-radius:2px;display:block}
.logo{flex:none;display:block}
h1{font-family:Lora,Georgia,serif;font-weight:600;font-size:31px;line-height:1.2;margin:6px 0 10px;color:var(--teal)}
h2{font-family:Lora,Georgia,serif;font-weight:600;font-size:21px;margin:0 0 8px;color:var(--teal)}
.tagline{font-family:Lora,Georgia,serif;font-style:italic;color:var(--muted);font-size:18px}
p{margin:0 0 12px}
.muted{color:var(--muted)}
.small{font-size:15.5px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:22px;margin:16px 0;box-shadow:0 1px 0 #fff inset,0 6px 18px rgba(80,60,30,.06)}
.center{text-align:center}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;padding:16px 24px;font:700 19px Mulish,system-ui,sans-serif;cursor:pointer;text-decoration:none;background:var(--teal);color:#fff;min-height:60px}
.btn:active{transform:translateY(1px)}
.btn.block{display:flex;width:100%}
.btn.ghost{background:var(--paper);color:var(--teal-d);border:2px solid var(--teal)}
.btn.orange{background:var(--orange)}
.btn.purple{background:var(--purple)}
.btn.danger{background:#fff;color:#b3261e;border:2px solid #f0c8c5}
.btn:disabled{opacity:.45;cursor:not-allowed}
label{display:block;font-weight:700;font-size:17px;margin:16px 0 8px}
input[type=text],input[type=email],input[type=number],select{width:100%;font:19px Mulish,system-ui,sans-serif;padding:15px 16px;border:2px solid #CDBFA6;border-radius:10px;background:#fff;color:var(--ink)}
input:focus,select:focus{outline:none;border-color:var(--teal)}
.code-input{text-transform:uppercase;letter-spacing:3px;text-align:center;font-weight:700!important;font-size:22px!important}
.err{background:#fdecea;color:#8a1c14;border-radius:10px;padding:12px 16px;margin:12px 0;font-size:17px}
.ok{background:#e8f7ec;color:#1f6b2d;border-radius:12px;padding:14px 18px;margin:12px 0 4px;font-size:18px;font-weight:700}
.pip{position:relative;width:132px;height:132px;margin:4px auto 16px}.pip.sm{width:104px;height:104px}.pip svg{display:block;width:100%;height:100%;border-radius:50%;box-shadow:0 2px 0 #fff inset,0 8px 20px rgba(80,60,30,.16)}
.pip::before,.pip::after{content:'';position:absolute;inset:0;border-radius:50%;border:2px solid var(--gold);opacity:0;pointer-events:none}
.pip.on::before{animation:ring 1.8s ease-out infinite}.pip.on::after{animation:ring 1.8s ease-out .9s infinite}
@keyframes ring{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.6);opacity:0}}
@media(prefers-reduced-motion:reduce){.pip.on::before,.pip.on::after,.rec.on{animation:none}}
.vbars{display:flex;align-items:center;justify-content:center;gap:5px;height:64px;margin:4px auto 10px}.vbars i{display:block;width:7px;height:10px;border-radius:4px;background:#E3D5BC;transition:height .08s}.vbars i.on{background:var(--teal)}
.dots{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0 auto 18px;max-width:320px}.dots i{width:20px;height:20px;border-radius:50%;border:2px solid var(--line);background:var(--paper)}.dots i.on{background:var(--teal);border-color:var(--gold)}
.play{width:140px;height:140px;border-radius:50%;border:0;background:var(--teal);color:#FFFCF6;display:flex;align-items:center;justify-content:center;margin:8px auto 14px;cursor:pointer;box-shadow:0 0 0 6px var(--paper),0 0 0 9px var(--gold),0 10px 26px rgba(31,58,95,.32)}
.play:focus-visible,.rec:focus-visible,.btn:focus-visible{outline:4px solid var(--gold);outline-offset:4px}
.play svg{width:48px;height:48px}
.bar{height:14px;background:#E9DFCD;border-radius:99px;overflow:hidden;cursor:pointer}
.bar>div{height:100%;width:0;background:var(--teal);border-radius:99px}
.times{display:flex;justify-content:space-between;font-size:17px;color:var(--muted);margin-top:6px}
.rec{width:124px;height:124px;border-radius:50%;border:0;background:var(--teal);margin:12px auto 12px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 0 0 6px var(--paper),0 0 0 9px var(--gold),0 10px 26px rgba(31,58,95,.3)}
.rec span{width:38px;height:38px;border-radius:50%;background:#C8453B;box-shadow:0 0 0 3px #FFFCF6;transition:all .15s}
.rec.on span{border-radius:6px;width:32px;height:32px}
.rec.on{animation:recpulse 1.6s ease-in-out infinite}@keyframes recpulse{50%{box-shadow:0 0 0 6px var(--paper),0 0 0 12px var(--gold),0 10px 26px rgba(31,58,95,.3)}}
.timer{font-size:34px;font-weight:400;letter-spacing:1px}
.row{display:flex;gap:10px}.row>*{flex:1}
.prompts{margin:6px 0 14px;padding-left:22px;font-size:18px;line-height:1.45}.prompts li{margin-bottom:8px}
.list{list-style:none;padding:0;margin:0}
.list li{display:flex;align-items:center;gap:12px;padding:16px 0;border-bottom:1px solid var(--line)}
.list li:last-child{border:0}
.dot{width:14px;height:14px;border-radius:4px;flex:none}
.meter{height:10px;background:#E9DFCD;border-radius:99px;overflow:hidden;margin:8px 0 4px}
.meter>div{height:100%;background:var(--green)}
.steps{counter-reset:s;list-style:none;padding:0;margin:0}
.steps li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;margin:10px 0}
.steps li::before{content:counter(s);flex:none;width:34px;height:34px;border-radius:50%;color:#FFFCF6;font:600 18px Lora,Georgia,serif;display:flex;align-items:center;justify-content:center;background:var(--teal);box-shadow:0 0 0 2px var(--paper),0 0 0 3.5px var(--gold)}
.hidden{display:none!important}
footer{text-align:center;font-size:16px;color:var(--muted);padding:24px 18px 34px;border-top:1px solid var(--line);margin-top:8px}footer i{font-family:Lora,Georgia,serif}
table{width:100%;border-collapse:collapse;font-size:15px}
.help h2{margin-top:6px}.help p,.help li{font-size:18px}.help ul{padding-left:22px;margin:6px 0 12px}.help li{margin:6px 0}
.rng{width:100%;height:44px;accent-color:var(--teal);margin:0}
.num{flex:none;width:32px;height:32px;border-radius:50%;color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center}
.mini{flex:none;width:52px;height:52px;border-radius:50%;border:0;background:var(--teal);color:#FFFCF6;box-shadow:0 0 0 2px var(--paper),0 0 0 3.5px var(--gold);font-size:18px;cursor:pointer}
.helpbtn{display:block;text-align:center;margin:18px 0 0;font-size:18px;font-weight:700}
@media print{header.top,footer,.noprint{display:none!important}body{background:#fff;font-size:14pt}.card{box-shadow:none;border:1px solid #ccc;page-break-inside:avoid}.wrap{max-width:none;padding:0}}td,th{text-align:left;padding:6px 4px;border-bottom:1px solid var(--line)}
`;

function html(env, title, body, status = 200, extraHead = "") {
  const app = env.APP_NAME || "Story Pips";
  const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#1F3A5F">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png?v=3">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3">
<meta name="apple-mobile-web-app-title" content="${esc(app)}">
<title>${esc(title)} · ${esc(app)}</title>
<meta name="description" content="${esc(app)} audio story coins. Record a story once, and anyone who taps the coin with a phone hears it on that phone. No app needed.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&family=Lora:ital,wght@0,600;1,400&family=Mulish:wght@400;700;900&display=swap" rel="stylesheet">
<style>${CSS}</style>${extraHead}</head><body>
<header class="top"><img class="fl l" src="/img/sprig-l.webp" alt="" width="120" height="85"><img class="fl r" src="/img/sprig-r.webp" alt="" width="120" height="103"><a href="${"/"}">${HEART(32, "#1F3A5F", "logo")}<span class="brand">${esc(app)}</span></a></header>
<main class="wrap">${body}</main>
<footer><a href="/help" style="font-weight:700">Need help? Tap here</a><br><i>${esc(app)} · A story in every heart.</i></footer>
${env.ANALYTICS_TOKEN ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${env.ANALYTICS_TOKEN}"}'></script>` : ""}</body></html>`;
  return new Response(doc, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// The Story Pip coin face. On the player it gets gold rings that ripple out while a story plays.
function pipArt(small = false, id = "") {
  return `<div class="pip${small ? " sm" : ""}"${id ? ` id="${id}"` : ""} aria-hidden="true">${STICKER_FACE(small ? 104 : 132, "")}</div>`;
}
const voiceBars = (n = 21) => `<div class="vbars" aria-hidden="true">${"<i></i>".repeat(n)}</div>`;
const seedFrom = (str) => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7);

/* ---------------- public pages ---------------- */

async function home(req, env) {
  const pack = await sessionPack(req, env);
  return html(env, "Home", `
  ${pipArt()}
  <div class="center"><h1>Every page has a story</h1>
  <p class="muted">Tap a Story Pip with your phone to hear the story behind it.</p></div>
  <div class="card">
    <h2>How it works</h2>
    <ol class="steps">
      <li><div>Tap a coin with your phone. No app needed.</div></li>
      <li><div>Record the story and save it with your email.</div></li>
      <li><div>Place the coin on your page or keepsake.</div></li>
      <li><div>Anyone who taps it later hears your voice.</div></li>
    </ol>
  </div>
  <a class="btn ghost block" href="/help">Read the simple guide</a>
  <div style="height:12px"></div>
  <a class="btn block" href="/my">See my stories</a>
  `);
}

function packForm(next, error) {
  return `${error ? `<div class="err">${esc(error)}</div>` : ""}
  <form method="post" action="/pack/login">
    <input type="hidden" name="next" value="${esc(next)}">
    <input class="code-input" type="text" name="code" placeholder="ABCD-EFGH" autocomplete="off" autocapitalize="characters" required maxlength="12">
    <div style="height:12px"></div>
    <button class="btn block" type="submit">Continue</button>
  </form>
  <p class="center small" style="margin-top:14px"><a href="/pack/recover">Lost your card? Get your code by email</a></p>`;
}

async function tagPage(req, env, id) {
  if (/^0+$/.test(id)) return html(env, "Tag not set up", `<div class="card center"><h1>This coin wasn't set up correctly</h1><p class="muted">Please email ${esc(env.SUPPORT_CONTACT || "us")} and we'll send you a replacement.</p></div>`, 400);
  if (!TAG_ID_RE.test(id)) return html(env, "Unknown tag", `<div class="card center"><h1>We don't recognize this coin</h1><p class="muted">Try tapping it again, holding the top of your phone flat against the tag.</p></div>`, 404);
  const code = await getTagCode(env, id);
  if (!code && CODE_RE.test(id)) return html(env, "Unknown tag", `<div class="card center"><h1>We don't recognize this coin</h1><p class="muted">Try tapping it again, holding the top of your phone flat against the coin. Still not working? Email ${esc(env.SUPPORT_CONTACT || "us")}.</p></div>`, 404);
  if (code) {
    const tag = await getTag(env, id);
    const user = await sessionUser(req, env);
    const mine = !!(user && tag && tag.user_id === user.id);
    if (tag && tag.audio_key) return playerPage(env, tag, mine, new URL(req.url).searchParams.has("saved") && mine, null, true, canRedo(tag, user) ? redoUntil(tag) : null);
    if (code.claimed_at && !(user && code.user_id === user.id))
      return html(env, "No story yet", `<div class="card center">${pipArt(true)}<h1>No story yet</h1><p class="muted">Someone is saving a story on this coin. Check back soon.</p></div>`);
    return redirect(`/t/${id}/record`);
  }
  const tag = await getTag(env, id);
  const pack = await sessionPack(req, env);
  const isOwner = tag && pack && tag.pack_code === pack.code;

  if (tag && tag.audio_key) return playerPage(env, tag, isOwner, new URL(req.url).searchParams.has("saved") && isOwner, isOwner ? new URL(req.url).searchParams.get("unlock") : null);

  // Tag has no story yet.
  if (tag && !isOwner) {
    return html(env, "No story yet", `<div class="card center">${pipArt(true)}<h1>No story yet</h1>
      <p class="muted">The person who owns this coin hasn't recorded its story yet. Check back soon.</p></div>`);
  }
  if (pack &&(isOwner || (await packUsed(env, pack.code)) < pack.size)) return redirect(`/t/${id}/record`);

  if (pack && !isOwner) {
    return html(env, "Pack is full", `<div class="card center">${pipArt(true)}<h1>This pack is full</h1>
      <p class="muted">All ${pack.size} tags in pack ${esc(fmtPack(pack.code))} already have stories. Is this tag from a different pack?</p>
      <a class="btn ghost block" href="/pack/logout">Use a different pack code</a></div>`);
  }

  // Only new-style coins are in use. Anything else is an unknown tag.
  if (!tag && !pack) return html(env, "Unknown tag", `<div class="card center"><h1>We don't recognize this coin</h1><p class="muted">Try tapping it again, holding the top of your phone flat against the coin. Still not working? Email ${esc(env.SUPPORT_CONTACT || "us")}.</p></div>`, 404);
  return redirect(`/t/${id}/record`);
}

function playerPage(env, tag, isOwner, saved, unlockMsg, acct, redoOpen) {
  const title = tag.title || "A Story Pips story";
  const body = `
  ${saved ? `<div class="ok center">Your story is saved! Anyone who taps this ${acct ? "coin" : "tag"} will hear it.</div>` : ""}
  ${pipArt(true, "pip")}
  <div class="center">
    <h1>${esc(title)}</h1>
    ${tag.author ? `<p class="muted">Told by ${esc(tag.author)}</p>` : ""}
    <button class="play" id="play" aria-label="Play story">
      <svg id="icoPlay" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>
      <svg id="icoPause" class="hidden" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>
    </button>
  </div>
  <p class="center muted" id="hint">Tap the big button to listen</p>
  <div class="bar" id="bar"><div id="fill"></div></div>
  <div class="times"><span id="cur">0:00</span><span id="dur">${fmtTime(tag.duration)}</span></div>
  <p class="center small muted" style="margin-top:18px">Recorded ${fmtDate(tag.updated_at)}</p>
  ${!isOwner && env.SUPPORT_CONTACT && /@/.test(env.SUPPORT_CONTACT) ? `<p class="center small" style="margin-top:4px"><a class="muted" href="mailto:${esc(env.SUPPORT_CONTACT.match(/[^\s,;]+@[^\s,;]+/)[0])}?subject=${encodeURIComponent("Report story " + tag.id)}&body=${encodeURIComponent("Story link: https://" + (env.CANONICAL_HOST || "storypips.com") + "/t/" + tag.id + "\n\nWhat's wrong with this story?\n")}">Report this story</a></p>` : ""}
  ${isOwner && acct ? `<div class="card"><h2>You made this story</h2><p class="muted small">Only you see this box. Everyone else just sees the play button.</p>
    ${redoOpen ? `<p>You can redo this story until <b>${esc(redoOpen)}</b> (Arizona time). After that it's locked in for good.</p>
    <a class="btn ghost block" href="/t/${tag.id}/record?edit=1">Redo this story</a><div style="height:10px"></div>`
    : `<p><b>&#128274; Locked in for good.</b> This story can't be recorded over or replaced.</p>`}
    <a class="btn ghost block" href="/a/${tag.id}?dl=1">Save a copy to my phone</a><div style="height:10px"></div><a class="btn block" href="/my">See all my stories</a></div>` : ""}
  ${!isOwner && acct ? `<div class="card center" style="margin-top:22px"><p style="margin:0 0 6px;font-weight:700">Want to hear your family's voices next to your photos too?</p>
    <p class="small muted" style="margin:0 0 12px">Tap a Story Pip with your phone and the recorded story plays on your phone. No app needed.</p>
    <a class="btn ghost block" href="/?ref=player">Make one for your family</a></div>` : ""}
  ${isOwner && !acct ? `<div class="card"><h2>You made this story</h2><p class="muted small">Only you see this box, because this phone is signed in to your pack. Everyone else just sees the play button.</p>
    ${tag.locked ? `<p><b>&#128274; Locked.</b> This story is safe and can't be recorded over.</p>
    ${unlockMsg ? `<div class="err">${unlockMsg === "wait" ? TOO_MANY : "That isn't this pack's code. Check the card and try again."}</div>` : ""}<details${unlockMsg ? " open" : ""}><summary class="small muted">Need to change it?</summary><form method="post" action="/api/t/${tag.id}/unlock" style="margin-top:10px"><label class="small">Type your pack code to unlock</label><input name="code" autocomplete="off" placeholder="XXXX-XXXX" required><div style="height:10px"></div><button class="btn ghost block">Unlock this story</button></form></details>`
    : `<form method="post" action="/api/t/${tag.id}/lock"><button class="btn block">&#128274; Lock this story</button></form><p class="small muted" style="margin:6px 0 12px">Lock it when you love it, so no one can record over it by accident.</p>
    <a class="btn ghost block" href="/t/${tag.id}/record?edit=1">Change this story</a>`}
    <div style="height:10px"></div><a class="btn ghost block" href="/pack">See all my tags</a></div>` : ""}
  <audio id="audio" preload="metadata" src="/a/${tag.id}?v=${tag.updated_at}"></audio>
  <script>
  const a=document.getElementById('audio'),b=document.getElementById('play'),f=document.getElementById('fill'),c=document.getElementById('cur'),d=document.getElementById('dur'),bar=document.getElementById('bar');
  const pip=document.getElementById('pip');let counted=false;
  const fmt=s=>!isFinite(s)?'0:00':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function ico(p){document.getElementById('icoPlay').classList.toggle('hidden',p);document.getElementById('icoPause').classList.toggle('hidden',!p)}
  b.onclick=()=>{if(a.paused){document.getElementById('hint').style.visibility='hidden';a.play();if(!counted){counted=true;fetch('/api/t/${tag.id}/play',{method:'POST'})}}else a.pause()};
  a.onplay=()=>{ico(true);pip.classList.add('on')};a.onpause=a.onended=()=>{ico(false);pip.classList.remove('on')};
  a.onloadedmetadata=()=>{if(isFinite(a.duration))d.textContent=fmt(a.duration)};
  a.ontimeupdate=()=>{c.textContent=fmt(a.currentTime);if(a.duration&&isFinite(a.duration))f.style.width=(a.currentTime/a.duration*100)+'%'};
  bar.onclick=e=>{if(a.duration&&isFinite(a.duration)){const r=bar.getBoundingClientRect();a.currentTime=(e.clientX-r.left)/r.width*a.duration}};
  </script>`;
  return html(env, title, body, 200, `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="Tap play to hear the story behind this scrapbook page.">`);
}

/* ---------------- help ---------------- */

function helpPage(req, env) {
  const support = env.SUPPORT_CONTACT || "";
  return html(env, "How to use Story Pips: simple guide", `<div class="help">
  <div class="center"><h1>Simple guide</h1><p class="muted">Everything you need to listen to and record stories.</p></div>

  <div class="card"><h2>To listen to a story</h2>
    <ol class="steps">
      <li><div>Unlock your phone.</div></li>
      <li><div>Hold your phone flat on the coin for 2 seconds. On an <b>iPhone</b>, use the <b>top edge</b> of the phone. On most <b>Android</b> phones, use the <b>middle of the back</b>.</div></li>
      <li><div>A message pops up at the top of the screen. Tap it.</div></li>
      <li><div>Tap the big round play button.</div></li>
    </ol></div>

  <div class="card"><h2>To record a story</h2>
    <ol class="steps">
      <li><div>Tap a new coin with your phone, the same way as listening. The recorder opens. No app, no codes.</div></li>
      <li><div>Give the story a name, tap the big round button, and tell the story. Tap again to stop, then tap <b>Save story</b>.</div></li>
      <li><div>Type your email and the 6-digit code we send you. That saves the story to you. You have 24 hours to redo it, then it's locked in for good.</div></li>
      <li><div>Peel the coin and press it onto your page, photo or keepsake.</div></li>
    </ol>
    <p class="small muted">Tip: talk like you're showing the page to a grandchild. Who is in it, where you were, and why it matters. One to three minutes is perfect.</p></div>

  <div class="card"><h2>Nothing happens when I tap</h2>
    <ul>
      <li>Make sure your phone is <b>unlocked</b> and the screen is on.</li>
      <li>Hold it <b>still</b> for 2 seconds, and slowly slide it around a little.</li>
      <li>Thick or metal phone cases can block the coin. Try without the case.</li>
      <li><b>Android:</b> NFC may be turned off. Open <b>Settings</b>, search for <b>NFC</b>, and turn it on.</li>
      <li><b>iPhone 7, 8 or X:</b> swipe to open Control Center and tap the <b>NFC Tag Reader</b> button first. (iPhone XS and newer work automatically.)</li>
      <li>Still stuck? Have someone with a newer phone try, or ask the person who made the page to share the link.</li>
    </ul></div>

  <div class="card" id="mic"><h2>The microphone isn't working</h2>
    <ul>
      <li>When your phone asks to use the microphone, tap <b>Allow</b>.</li>
      <li><b>iPhone:</b> open <b>Settings</b>, then <b>Apps</b>, then <b>Safari</b>, then <b>Microphone</b>, and choose <b>Allow</b>. Then tap the tag again.</li>
      <li><b>Android:</b> in Chrome, tap the small icon left of the web address, tap <b>Permissions</b>, and turn on <b>Microphone</b>.</li>
      <li>You can also record on another device and use <b>Upload an audio file</b> on the recording screen.</li>
    </ul></div>

  <div class="card"><h2>Other questions</h2>
    <ul>
      <li><b>Can I change a story?</b> For 24 hours after you save it, yes: tap the coin and choose <b>Redo this story</b>. After that it's locked in for good, so no one can record over it.</li>
      <li><b>Do listeners need an app or the code?</b> No. Anyone can tap and listen. Only you can change your stories.</li>
      <li><b>New phone?</b> Go to <a href="/my">storypips.com/my</a> and sign in with your email.</li>
      <li><b>Lost your card?</b> Keep a photo of it on your phone. ${support ? `For help, contact ${esc(support)}.` : ""}</li>
    </ul></div>

  <button class="btn ghost block noprint" onclick="print()">Print this guide</button>
  </div>`);
}

/* ---------------- record ---------------- */

const STORY_IDEAS = [
  "Who is in this picture, and how do you know them?",
  "What was happening the day this was taken?",
  "What do you remember most about that day: a sound, a smell, a feeling?",
  "Why did you keep this? What does it mean to you?",
  "Tell a funny thing that happened around this time.",
  "What do you want the person holding this to know?",
  "Where did this come from, and who had it before you?",
  "What was life like for you back then?",
  "What would you say to the person in this photo today?",
  "What's a saying or a lesson you learned from them?",
  "What did their voice or laugh sound like? Describe them.",
  "What's one thing about this that nobody else knows?",
  "If you could go back to this moment, what would you do again?",
  "Sing the song or say the words that go with this memory.",
  "What did you have to work hard for, and was it worth it?",
  "Tell the story you always get asked to tell.",
];

async function recordPage(req, env, id) {
  if (!TAG_ID_RE.test(id)) return redirect("/");
  const acct = await getTagCode(env, id);
  if (!acct && CODE_RE.test(id)) return redirect(`/t/${id}`);
  let pack = null, tag = null, signedIn = false;
  if (acct) {
    tag = await getTag(env, id);
    const user = await sessionUser(req, env);
    if (tag && tag.audio_key && !(canRedo(tag, user) && new URL(req.url).searchParams.has("edit"))) return redirect(`/t/${id}`);
    if (acct.claimed_at && !(user && acct.user_id === user.id)) return redirect(`/t/${id}`);
    signedIn = !!user;
  } else {
  pack = await sessionPack(req, env);
  if (!pack) return redirect(`/t/${id}`);
  tag = await getTag(env, id);
  if (tag && tag.pack_code !== pack.code) return redirect(`/t/${id}`);
  if (!tag && (await packUsed(env, pack.code)) >= pack.size) return redirect(`/t/${id}`);
  // A tag that already has a story always plays it first, even if the tag was written with the
  // recorder address. Owners reach the recorder only through an explicit "change" link (?edit=1).
  if (tag?.audio_key && !new URL(req.url).searchParams.has("edit")) return redirect(`/t/${id}`);
  if (tag?.locked) return redirect(`/t/${id}`);
  }
  const max = parseInt(env.MAX_SECONDS || "300", 10);
  const mine = acct ? [] : (await env.DB.prepare("SELECT id, title, author, audio_key, duration FROM tags WHERE pack_code = ? AND audio_key IS NOT NULL AND id != ? ORDER BY updated_at DESC").bind(pack.code, id).all()).results;
  const seen = new Set(), reuse = mine.filter((t) => !seen.has(t.audio_key) && seen.add(t.audio_key)).slice(0, 12);

  const body = `
  <div class="center"><h1>${tag && tag.audio_key ? "Record a new version" : "Tell the story"}</h1>
  <p class="muted">Three quick steps: name it, record it, save it. Talk like you're telling someone you love, sitting right next to you.</p></div>
  ${reuse.length ? `<div class="card" id="reuse"><h2 style="margin-top:0">Same story as another coin?</h2>
    <p class="small muted" style="margin-top:0">Put a story you already recorded on this coin too. No need to record it again.</p>
    ${reuse.map((t) => `<form method="post" action="/api/t/${id}/copy" style="margin:0 0 10px"><input type="hidden" name="from" value="${esc(t.id)}"><button class="btn ghost block" style="text-align:left">Use "${esc(t.title || "Untitled story")}"${t.duration ? ` · ${fmtTime(t.duration)}` : ""}</button></form>`).join("")}
    <p class="small muted" style="margin-bottom:0">Or record a new story below.</p></div>` : ""}

  <div class="card" id="ideas">
    <h2 style="margin-top:0">Not sure what to say?</h2>
    <p class="small muted" style="margin-top:0">Pick one of these and just start talking. One to three minutes is perfect.</p>
    <ul class="prompts" id="promptList"></ul>
    <button class="btn ghost block" type="button" id="morePrompts">Show me different ideas</button>
  </div>

  <div class="card">
    <h2>Step 1: Give it a name</h2>
    <p class="small muted" style="margin-top:0">This shows at the top when someone taps the coin.</p>
    <label for="title">Name of this story</label>
    <input type="text" id="title" maxlength="80" placeholder="e.g. Grandpa's first fishing trip" value="${esc(tag?.title || "")}">
    <label for="author">Who is telling it? <span class="muted small" style="font-weight:400">(optional)</span></label>
    <input type="text" id="author" maxlength="60" placeholder="e.g. Grandma Rose" value="${esc(tag?.author || "")}">
  </div>

  <div class="card center" id="recCard">
    <h2>Step 2: Record your story</h2>
    <p class="small" style="margin-top:0">Tap the big round button, talk, then tap it again when you're done.</p>
    ${tag?.audio_key ? `<button class="btn ghost block" id="trimOld" type="button" style="margin-bottom:14px">Just trim the current recording</button>` : ""}
    <p class="small muted" id="micNote">When you tap the big round button, your phone may ask to use the microphone. Tap <b>Allow</b>.</p>
    ${voiceBars()}
    <div class="timer" id="timer">0:00</div>
    <p class="small muted">Up to ${Math.round(max / 60)} minutes</p>
    <button class="rec" id="rec" aria-label="Start recording"><span></span></button>
    <p id="recHint" style="font-weight:700">Tap the big round button to start</p>
    <div id="err" class="err hidden"></div>
  </div>

  <div class="card hidden" id="reviewCard">
    <h2>Step 3: Listen, then save</h2>
    <p class="small muted">Happy with it? Tap <b>Save story</b>. Want to try again? Tap <b>Re-record</b>.</p>
    ${acct ? `<p class="small"><b>Take your time.</b> After you save, you have 24 hours to redo it. Then it's locked in for good, so no one can ever record over it.</p>` : ""}
    <audio id="preview" controls style="width:100%"></audio>
    <div id="trimBox" class="hidden">
      <h2 style="margin-top:20px">Trim the start or end <span class="muted small" style="font-weight:400">(optional)</span></h2>
      <p class="small muted">Slide to cut off quiet parts at the beginning or end.</p>
      <canvas id="wave" style="width:100%;height:90px;display:block;border-radius:10px;background:#f2f5f6"></canvas>
      <label for="tStart">Start at <span id="tStartLbl">0:00</span></label>
      <input type="range" class="rng" id="tStart" min="0" max="10" step="1" value="0">
      <label for="tEnd">End at <span id="tEndLbl">0:00</span></label>
      <input type="range" class="rng" id="tEnd" min="0" max="10" step="1" value="10">
      <button class="btn ghost block" id="playSel" type="button" style="margin-top:10px">▶ Play trimmed version</button>
    </div>
    <div style="height:14px"></div>
    <div class="row"><button class="btn ghost" id="redo">Re-record</button><button class="btn" id="save">Save story</button></div>
    <div class="meter hidden" id="meter"><div id="meterFill" style="width:0"></div></div>
    <p class="small muted hidden" id="saving">Saving…</p>
  </div>
  ${acct && !signedIn ? `<div class="card hidden" id="emailCard">${emailStepHtml("Last step: confirm your email", "Your story saves to your email, so it's yours and you can find all your stories on any phone. We'll send a 6-digit code. No password.")}</div>` : ""}

  <p class="center small muted">Prefer to record somewhere else? <a href="#" id="pick">Upload an audio file</a></p>
  <input type="file" id="file" accept="audio/*" class="hidden">
  ${tag && !acct ? `<form method="post" action="/api/t/${id}/remove" onsubmit="return confirm('Remove this story? The tag will be blank again.')" class="center" style="margin-top:20px"><button class="btn danger" type="submit">Remove this story</button></form>` : ""}

  <script src="/vendor/lame.min.js" defer></script>
  <script>
  const PROMPTS=${JSON.stringify(STORY_IDEAS)};
  (function(){let order=PROMPTS.map((_,i)=>i).sort(()=>Math.random()-.5),at=0;
    const show=()=>{const l=document.getElementById('promptList');l.innerHTML='';for(let k=0;k<3;k++){const li=document.createElement('li');li.textContent=PROMPTS[order[at%order.length]];at++;l.appendChild(li)}};
    show();document.getElementById('morePrompts').onclick=show})();
  const MAX=${max}, ID=${JSON.stringify(id)}, NEED_EMAIL=${acct && !signedIn ? "true" : "false"};
  ${acct && !signedIn ? EMAIL_STEP_JS : ""}
  const $=s=>document.getElementById(s);
  const tiles=[...document.querySelectorAll('.vbars i')];
  let rec,stream,chunks=[],blob,startT,tick,ctx,an,raf,dur=0;
  const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function pickType(){const t=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/aac','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
    if(!window.MediaRecorder)return null;for(const x of t){try{if(MediaRecorder.isTypeSupported(x))return x}catch(e){}}return ''}
  function showErr(m){$('err').textContent=m;$('err').classList.remove('hidden')}
  function viz(){raf=requestAnimationFrame(viz);const d=new Uint8Array(an.fftSize);an.getByteTimeDomainData(d);let s=0;for(const v of d){const x=(v-128)/128;s+=x*x}
    const lvl=Math.min(1,Math.sqrt(s/d.length)*4),n=Math.round(lvl*tiles.length);
    tiles.forEach((t,i)=>{const k=Math.abs(i-(tiles.length-1)/2)/(tiles.length/2);t.style.height=Math.round(10+lvl*52*(1-k*.75))+'px';t.className=lvl>.04?'on':''})}
  async function start(){
    $('err').classList.add('hidden');
    const type=pickType();if(type===null){showErr("This browser can't record audio. Try Safari on iPhone or Chrome on Android, or upload a file below.");return}
    try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){showErr('Your phone did not allow the microphone. See the help page, under "The microphone isn’t working", for how to turn it on.');return}
    chunks=[];rec=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:64000}:undefined);
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{blob=new Blob(chunks,{type:rec.mimeType||type||'audio/mp4'});stream.getTracks().forEach(t=>t.stop());cancelAnimationFrame(raf);tiles.forEach(t=>{t.className='';t.style.height=''});review()};
    rec.start(1000);startT=Date.now();$('rec').classList.add('on');$('recHint').textContent='Recording… tap the button again when you are done';$('micNote').classList.add('hidden');
    try{ctx=new (window.AudioContext||window.webkitAudioContext)();an=ctx.createAnalyser();an.fftSize=512;ctx.createMediaStreamSource(stream).connect(an);viz()}catch(e){}
    tick=setInterval(()=>{dur=(Date.now()-startT)/1000;$('timer').textContent=fmt(dur);if(dur>=MAX)stop()},250);
  }
  function stop(){clearInterval(tick);$('rec').classList.remove('on');$('recHint').textContent='Tap the big round button to start';if(rec&&rec.state!=='inactive')rec.stop();if(ctx)ctx.close()}
  let buf=null,stopAt=null;
  function review(){$('preview').src=URL.createObjectURL(blob);$('recCard').classList.add('hidden');$('reviewCard').classList.remove('hidden');$('trimBox').classList.add('hidden');buf=null;setupTrim(blob)}
  const sS=()=>+$('tStart').value/10, sE=()=>+$('tEnd').value/10;
  async function setupTrim(b){
    try{const ab=await b.arrayBuffer();const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();
      buf=await new Promise((res,rej)=>{const p=ac.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)});try{ac.close()}catch(e){}
      if(!buf||buf.duration<2){buf=null;return}
      const mx=Math.floor(buf.duration*10);['tStart','tEnd'].forEach(i=>$(i).max=mx);$('tStart').value=0;$('tEnd').value=mx;dur=buf.duration;
      $('trimBox').classList.remove('hidden');upd();
    }catch(e){buf=null}
  }
  function upd(src){
    let a=+$('tStart').value,b=+$('tEnd').value;
    if(b-a<10){if(src==='tStart'){a=Math.max(0,b-10);$('tStart').value=a}else{b=Math.min(+$('tEnd').max,a+10);$('tEnd').value=b}}
    $('tStartLbl').textContent=fmt(sS());$('tEndLbl').textContent=fmt(sE());draw();
  }
  function draw(){
    if(!buf)return;const c=$('wave'),dpr=window.devicePixelRatio||1,w=c.clientWidth*dpr,h=90*dpr;c.width=w;c.height=h;
    const g=c.getContext('2d'),d=buf.getChannelData(0),step=Math.max(1,Math.floor(d.length/(w/3))),a=sS()/buf.duration*w,b=sE()/buf.duration*w;
    let peak=0.01;for(let i=0;i<d.length;i+=Math.max(1,Math.floor(d.length/5000)))peak=Math.max(peak,Math.abs(d[i]));
    for(let x=0;x<w;x+=3){const st=Math.floor(x/w*d.length);let m=0;for(let j=0;j<step&&st+j<d.length;j++)m=Math.max(m,Math.abs(d[st+j]));
      const bh=Math.max(2*dpr,m/peak*(h-8*dpr));g.fillStyle=(x>=a&&x<=b)?'#1F3A5F':'#cfd6da';g.fillRect(x,(h-bh)/2,2*dpr,bh)}
    g.fillStyle='#B08A3E';g.fillRect(a-1*dpr,0,3*dpr,h);g.fillRect(b-2*dpr,0,3*dpr,h);
  }
  $('tStart').oninput=()=>upd('tStart');$('tEnd').oninput=()=>upd('tEnd');window.addEventListener('resize',draw);
  $('playSel').onclick=()=>{const p=$('preview');p.currentTime=sS();stopAt=sE();p.play()};
  $('preview').ontimeupdate=()=>{const p=$('preview');if(stopAt!==null&&p.currentTime>=stopAt){p.pause();stopAt=null}};
  const trimmed=()=>buf&&(sS()>0.05||sE()<buf.duration-0.15);
  async function encodeWav(s,e){
    const sr=22050,len=Math.ceil((e-s)*sr),OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,off=new OAC(1,len,sr);
    const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start(0,s,e-s);
    const out=await new Promise(r=>{off.oncomplete=ev=>r(ev.renderedBuffer);const p=off.startRendering();if(p&&p.then)p.then(r)});
    const x=out.getChannelData(0),n=x.length,fade=Math.min(n/4,sr*0.03);
    const v=new DataView(new ArrayBuffer(44+n*2)),ws=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
    ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVE');ws(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
    v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,n*2,true);
    for(let i=0;i<n;i++){let y=x[i];if(i<fade)y*=i/fade;if(i>n-fade)y*=(n-i)/fade;y=Math.max(-1,Math.min(1,y));v.setInt16(44+i*2,y<0?y*0x8000:y*0x7FFF,true)}
    return new Blob([v],{type:'audio/wav'});
  }
  // Shrink every story to a small MP3 (mono, 24 kHz, 48 kbps) on the phone before upload.
  async function encodeMp3(s,e,onPct){
    if(!window.lamejs)throw new Error('no encoder');
    const sr=24000,len=Math.ceil((e-s)*sr),OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,off=new OAC(1,len,sr);
    const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start(0,s,e-s);
    const out=await new Promise(r=>{off.oncomplete=ev=>r(ev.renderedBuffer);const p=off.startRendering();if(p&&p.then)p.then(r)});
    const x=out.getChannelData(0),n=x.length,fade=Math.min(n/4,sr*0.03),enc=new lamejs.Mp3Encoder(1,sr,48),parts=[],B=1152;
    const pcm=new Int16Array(B);
    for(let i=0,k=0;i<n;i+=B,k++){
      const m=Math.min(B,n-i),c=m===B?pcm:new Int16Array(m);
      for(let j=0;j<m;j++){let y=x[i+j];const q=i+j;if(q<fade)y*=q/fade;if(q>n-fade)y*=(n-q)/fade;y=Math.max(-1,Math.min(1,y));c[j]=y<0?y*0x8000:y*0x7FFF}
      const o=enc.encodeBuffer(c);if(o.length)parts.push(new Uint8Array(o));
      if(k%200===199){onPct&&onPct(i/n);await new Promise(r=>setTimeout(r,0))}
    }
    const f=enc.flush();if(f.length)parts.push(new Uint8Array(f));
    return new Blob(parts,{type:'audio/mpeg'});
  }
  if($('trimOld'))$('trimOld').onclick=async()=>{$('trimOld').disabled=true;$('trimOld').textContent='Loading…';try{const r=await fetch('/a/'+ID);blob=await r.blob();dur=0;review()}catch(e){alert('Could not load the recording.')}$('trimOld').disabled=false;$('trimOld').textContent='Just trim the current recording'};
  $('rec').onclick=()=>{rec&&rec.state==='recording'?stop():start()};
  $('redo').onclick=()=>{blob=null;dur=0;$('timer').textContent='0:00';$('reviewCard').classList.add('hidden');$('recCard').classList.remove('hidden')};
  $('pick').onclick=e=>{e.preventDefault();$('file').click()};
  $('file').onchange=()=>{const f=$('file').files[0];if(!f)return;if(f.size>${MAX_UPLOAD_PICK}){alert('That file is too large (100 MB max).');return}
    blob=f;dur=0;const t=new Audio();t.preload='metadata';t.onloadedmetadata=()=>{if(isFinite(t.duration))dur=t.duration};t.src=URL.createObjectURL(f);review()};
  $('preview').onloadedmetadata=()=>{const d=$('preview').duration;if(isFinite(d)&&d>0)dur=d};
  $('save').onclick=async()=>{
    if(!blob)return;$('save').disabled=true;$('redo').disabled=true;$('meter').classList.remove('hidden');$('saving').classList.remove('hidden');
    let up=blob;
    if(buf){const cut=trimmed(),a=cut?sS():0,b=cut?sE():buf.duration;$('saving').textContent='Making it smaller…';
      try{const mp=await encodeMp3(a,b,f=>{$('saving').textContent='Making it smaller… '+Math.round(f*100)+'%'});if(cut||mp.size<blob.size){up=mp;if(cut)dur=b-a}}
      catch(e){if(cut){try{up=await encodeWav(a,b);dur=b-a}catch(e2){up=blob}}}
      $('saving').textContent='Saving…'}
    if(NEED_EMAIL){$('meter').classList.add('hidden');$('saving').classList.add('hidden');$('emailCard').classList.remove('hidden');$('emailCard').scrollIntoView({behavior:'smooth'});
      emailStep(()=>{$('emailCard').classList.add('hidden');$('meter').classList.remove('hidden');$('saving').textContent='Saving…';$('saving').classList.remove('hidden');upload(up)});return}
    upload(up)};
  function upload(up){
    const fd=new FormData();fd.append('audio',up,'story');fd.append('title',$('title').value);fd.append('author',$('author').value);fd.append('duration',String(dur||0));
    const x=new XMLHttpRequest();x.open('POST','/api/t/'+ID);
    x.upload.onprogress=e=>{if(e.lengthComputable)$('meterFill').style.width=(e.loaded/e.total*100)+'%'};
    x.onload=()=>{if(x.status===200){location.href='/t/'+ID+'?saved=1'}else{let m='Saving failed. Please try again.';try{m=JSON.parse(x.responseText).error||m}catch(e){}alert(m);$('save').disabled=false;$('redo').disabled=false;$('saving').classList.add('hidden')}};
    x.onerror=()=>{alert('Connection lost. Please try again.');$('save').disabled=false;$('redo').disabled=false};
    x.send(fd)}
  </script>`;
  return html(env, "Record", body);
}

async function saveRecording(req, env, id) {
  if (/^0+$/.test(id) || !TAG_ID_RE.test(id)) return json({ error: "Unknown tag." }, 400);
  const acct = await getTagCode(env, id);
  if (acct) return saveClaim(req, env, id, acct);
  if (CODE_RE.test(id)) return json({ error: "Unknown coin." }, 404);
  const pack = await sessionPack(req, env);
  if (!pack) return json({ error: "Please enter your pack code first." }, 401);
  const tag = await getTag(env, id);
  if (tag && tag.pack_code !== pack.code) return json({ error: "This tag belongs to a different pack." }, 403);
  if (!tag && (await packUsed(env, pack.code)) >= pack.size) return json({ error: `All ${pack.size} tags in this pack are already used.` }, 403);
  if (tag && tag.locked) return json({ error: "This story is locked. Unlock it first if you really want to replace it." }, 423);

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
    if (tag.audio_key && tag.audio_key !== key) await dropAudio(env, tag.audio_key, id);
  } else {
    await env.DB.prepare("INSERT INTO tags (id, pack_code, title, author, audio_key, mime, bytes, duration, plays, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,0,?,?)")
      .bind(id, pack.code, title, author, key, mime, file.size, duration, t, t).run();
  }
  return json({ ok: true, url: `/t/${id}` });
}

// One recording can play on several stickers ("same story on every sticker"). Only delete the
// audio file when no other sticker still uses it.
async function dropAudio(env, key, exceptId) {
  const o = await env.DB.prepare("SELECT COUNT(*) AS n FROM tags WHERE audio_key = ? AND id != ?").bind(key, exceptId).first();
  if (!o || !o.n) await env.AUDIO.delete(key);
}

// Put a story the pack already recorded onto this sticker too.
async function copyStory(req, env, id) {
  if (/^0+$/.test(id) || !TAG_ID_RE.test(id)) return redirect("/");
  const pack = await sessionPack(req, env);
  if (!pack) return redirect(`/t/${id}`);
  const f = await req.formData();
  const src = await getTag(env, normTag(String(f.get("from") || "")));
  if (!src || src.pack_code !== pack.code || !src.audio_key) return redirect(`/t/${id}/record`);
  const tag = await getTag(env, id);
  if (tag && (tag.pack_code !== pack.code || tag.locked)) return redirect(`/t/${id}`);
  if (!tag && (await packUsed(env, pack.code)) >= pack.size) return redirect(`/t/${id}`);
  const t = now();
  if (tag) {
    const old = tag.audio_key;
    await env.DB.prepare("UPDATE tags SET title=?, author=?, audio_key=?, mime=?, bytes=?, duration=?, updated_at=? WHERE id=?")
      .bind(src.title, src.author, src.audio_key, src.mime, src.bytes, src.duration, t, id).run();
    if (old && old !== src.audio_key) await dropAudio(env, old, id);
  } else {
    await env.DB.prepare("INSERT INTO tags (id, pack_code, title, author, audio_key, mime, bytes, duration, plays, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,0,?,?)")
      .bind(id, pack.code, src.title, src.author, src.audio_key, src.mime, src.bytes, src.duration, t, t).run();
  }
  return redirect(`/t/${id}?saved=1`);
}

// Lock a story so it can't be recorded over or removed by accident. Unlocking needs the pack code typed again.
async function lockStory(req, env, id, lock) {
  const pack = await sessionPack(req, env);
  const tag = await getTag(env, id);
  if (!pack || !tag || tag.pack_code !== pack.code || !tag.audio_key) return redirect(`/t/${id}`);
  try { await env.DB.prepare("ALTER TABLE tags ADD COLUMN locked INTEGER NOT NULL DEFAULT 0").run(); } catch {}
  if (!lock) {
    const f = await req.formData();
    if (await guardBlocked(req, env)) return redirect(`/t/${id}?unlock=wait`);
    if (normPack(f.get("code")) !== pack.code) { await guardNote(req, env); return redirect(`/t/${id}?unlock=wrong`); }
  }
  await env.DB.prepare("UPDATE tags SET locked = ? WHERE id = ?").bind(lock ? 1 : 0, id).run();
  return redirect(`/t/${id}`);
}

async function removeRecording(req, env, id) {
  const pack = await sessionPack(req, env);
  const tag = await getTag(env, id);
  if (!pack || !tag || tag.pack_code !== pack.code || tag.locked) return redirect(`/t/${id}`);
  if (tag.audio_key) await dropAudio(env, tag.audio_key, id);
  // Keep the tag in the pack (it still counts as used) but blank its audio.
  await env.DB.prepare("UPDATE tags SET audio_key=NULL, title=NULL, author=NULL, duration=NULL, bytes=NULL, updated_at=? WHERE id=?").bind(now(), id).run();
  return redirect("/pack");
}

async function countPlay(env, id) {
  if (TAG_ID_RE.test(id)) {
    await env.DB.prepare("UPDATE tags SET plays = plays + 1 WHERE id = ?").bind(id).run();
    try { await env.DB.prepare("INSERT INTO daily_stats (day, metric, n) VALUES (?, 'play', 1) ON CONFLICT(day, metric) DO UPDATE SET n = n + 1").bind(azDay(Date.now())).run(); }
    catch { await ensureDaily(env); }
  }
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
  if (new URL(req.url).searchParams.get("dl") === "1") {
    const ext = type.includes("wav") ? "wav" : type.includes("webm") ? "webm" : type.includes("mpeg") ? "mp3" : "m4a";
    const name = (tag.title || "Story Pips story").replace(/[^\w\- ]+/g, "").trim().slice(0, 60) || "Story Pips story";
    base["Content-Disposition"] = `attachment; filename="${name}.${ext}"`;
  }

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
  if (await guardBlocked(req, env)) return html(env, "Pack code", `<div class="card"><h1>Enter your pack code</h1>${packForm("/pack", TOO_MANY)}</div>`, 429);
  const pack = await getPack(env, code);
  if (!pack) { await guardNote(req, env); return html(env, "Pack code", `<div class="card"><h1>Enter your pack code</h1>${packForm("/pack", "We couldn't find that pack code. Check the card and try again.")}</div>`, 404); }
  return redirect("/pack", setCookie(pack.code));
}

async function packLogin(req, env) {
  const form = await req.formData();
  const code = normPack(form.get("code"));
  let next = String(form.get("next") || "/pack");
  if (!next.startsWith("/") || next.startsWith("//")) next = "/pack";
  if (await guardBlocked(req, env)) return html(env, "Pack code", `<div class="card"><h1>Enter your pack code</h1>${packForm(next, TOO_MANY)}</div>`, 429);
  const pack = await getPack(env, code);
  if (!pack) {
    await guardNote(req, env);
    return html(env, "Pack code", `<div class="card"><h1>Enter your pack code</h1>${packForm(next, "We couldn't find that code. It's the 8 characters on the card in your pack, like ABCD-EFGH.")}</div>`, 400);
  }
  return redirect(next, setCookie(pack.code));
}

async function packDashboard(req, env) {
  const pack = await sessionPack(req, env);
  if (!pack) return html(env, "My pack", `<div class="card"><h1>Enter your pack code</h1><p class="muted">It's printed on the card inside your pack.</p>${packForm("/pack")}</div>`);
  const { results: tags } = await env.DB.prepare("SELECT * FROM tags WHERE pack_code = ? ORDER BY created_at ASC").bind(pack.code).all();
  const used = tags.length, left = pack.size - used;
  const qs = new URL(req.url).searchParams, added = parseInt(qs.get("added") || "0", 10) || 0, addErr = (qs.get("add") || "").slice(0, 120), emailNote = qs.get("email");
  const colors = ["var(--teal)", "var(--teal)", "var(--teal)", "var(--teal)"];
  const items = tags.map((t, i) => `<li><span class="num" style="background:${t.audio_key ? colors[i % 4] : "#B9AE9B"}">${i + 1}</span>
      <div style="flex:1;min-width:0"><a href="/t/${t.id}" style="font-weight:700;text-decoration:none;color:var(--ink)">${esc(t.title || (t.audio_key ? "Untitled story" : "Blank tag"))}</a>
      <div class="small muted">${t.audio_key ? `${fmtTime(t.duration) ? fmtTime(t.duration) + " · " : ""}${t.plays} play${t.plays === 1 ? "" : "s"}` : "No story yet"} · <a href="/t/${t.id}/record${t.audio_key ? "?edit=1" : ""}">${t.audio_key ? "Change" : "Record"}</a>${t.audio_key ? ` · <a href="/a/${t.id}?dl=1">Save a copy</a>` : ""}</div></div>
      ${t.audio_key ? `<button class="mini" data-src="/a/${t.id}?v=${t.updated_at}" aria-label="Play">▶</button>` : ""}</li>`).join("");
  const grid = Array.from({ length: pack.size }, (_, i) => `<i class="${i < used ? "on" : ""}"></i>`).join("");
  return html(env, "My pack", `
    <div class="center"><h1>My ${esc(env.APP_NAME || "Story Pips")}</h1><p class="muted">Pack ${esc(fmtPack(pack.code))}</p></div>
    <div class="dots">${grid}</div>
    ${/^Bulk/.test(pack.batch || "") ? `<p class="center"><b>One story on every sticker.</b> ${esc((pack.batch.match(/x(\d+)$/) || [])[1] ? Number(pack.batch.match(/x(\d+)$/)[1]).toLocaleString("en-US") + " stickers open" : "Your stickers open")} this story. Change it anytime and they all update.</p>` : `<p class="center"><b>${used}</b> of ${pack.size} tags used · <b>${left}</b> left</p>`}
    <div class="card">
      ${used ? `<ul class="list">${items}</ul>` : `<p class="muted center">No stories yet. Stick a tag on a page and tap it with your phone to record its story.</p>`}
    </div>
    ${left > 0 ? `<div class="card"><h2>Add a story</h2><p class="muted small">Tap a new tag with your phone. It will open the recorder automatically.</p></div>` : ""}
    <div class="card" id="backup"><h2>Lost-card backup</h2>
      ${emailNote === "saved" ? `<p style="color:#1f7a3a;font-weight:700">Saved. If you lose your card, we can email your code.</p>` : emailNote === "removed" ? `<p style="color:#1f7a3a;font-weight:700">Removed.</p>` : emailNote === "bad" ? `<p style="color:#b3261e;font-weight:700">That doesn't look like an email address.</p>` : ""}
      ${pack.email ? `<p class="small">Backup email: <b>${esc(maskEmail(pack.email))}</b></p>
      <form method="post" action="/pack/email"><input type="hidden" name="remove" value="1"><button class="btn ghost">Remove it</button></form>`
      : `<p class="muted small">Optional. Add an email and we'll send your pack code there if you ever lose the card. We only use it for that.</p>
      <form method="post" action="/pack/email" class="row"><input type="email" name="email" placeholder="you@example.com" autocomplete="email" maxlength="120" required aria-label="Backup email"><button class="btn">Save</button></form>`}</div>
    <div class="card" id="addpack"><h2>Have another pack?</h2>
      ${added ? `<p style="color:#1f7a3a;font-weight:700">Done! ${added} more stories were added to this pack.</p>` : ""}${addErr ? `<p style="color:#b3261e;font-weight:700">${esc(addErr)}</p>` : ""}
      <p class="muted small">Type the code from your other pack card to keep all your stickers together under this code.</p>
      <form method="post" action="/pack/add" class="row"><input name="code" placeholder="ABCD-EFGH" maxlength="12" autocomplete="off" autocapitalize="characters" required aria-label="Other pack code"><button class="btn">Add</button></form></div>
    <div class="card" id="install"><h2>Put this on your home screen</h2>
      <p class="small muted">Get back to your stories with one tap, like an app. Nothing to download.</p>
      <div id="howIos"><ol class="steps"><li><div>Tap the <b>Share</b> button (a square with an arrow pointing up) at the bottom of Safari.</div></li><li><div>Scroll down and tap <b>Add to Home Screen</b>.</div></li><li><div>Tap <b>Add</b>.</div></li></ol></div>
      <div id="howAnd" class="hidden"><ol class="steps"><li><div>Tap the <b>three dots</b> at the top right of Chrome.</div></li><li><div>Tap <b>Add to Home screen</b>.</div></li><li><div>Tap <b>Add</b>.</div></li></ol></div>
    </div>
    <p class="center small"><a href="/pack/logout">Sign out of this pack</a></p>
    <script>
    if(/android/i.test(navigator.userAgent)){document.getElementById('howIos').classList.add('hidden');document.getElementById('howAnd').classList.remove('hidden')}
    if(matchMedia('(display-mode: standalone)').matches||!/iphone|ipad|android/i.test(navigator.userAgent))document.getElementById('install').classList.add('hidden');
    let cur=null,btn=null;const au=new Audio();
    au.onended=()=>{if(btn)btn.textContent='▶'};
    document.querySelectorAll('.mini').forEach(b=>b.onclick=()=>{
      if(btn===b&&!au.paused){au.pause();b.textContent='▶';return}
      if(btn)btn.textContent='▶';btn=b;if(cur!==b.dataset.src){cur=b.dataset.src;au.src=cur}au.play();b.textContent='❚❚'});
    </script>`);
}

/* ---------------- lost-card email backup ---------------- */
// Customers can save an email on their pack. If they lose the card, /pack/recover emails them the code.
let recoveryReady = false;
async function ensureRecovery(env) {
  if (recoveryReady) return;
  try { await env.DB.prepare("ALTER TABLE packs ADD COLUMN email TEXT").run(); } catch {}
  await env.DB.batch([
    env.DB.prepare("CREATE INDEX IF NOT EXISTS packs_email ON packs (email)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS recovery_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, codes TEXT NOT NULL, created_at INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0)"),
  ]);
  recoveryReady = true;
}
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;
const maskEmail = (e) => { const [u, d] = String(e).split("@"); return (u.length <= 2 ? u[0] + "*" : u.slice(0, 2) + "*".repeat(Math.min(6, u.length - 2))) + "@" + d; };
function recoveryText(origin, codes) {
  return `Here ${codes.length > 1 ? "are your Story Pips pack codes" : "is your Story Pips pack code"}:\n\n${codes.map((c) => `${fmtPack(c)}\nOpen your pack: ${origin}/p/${c}`).join("\n\n")}\n\nKeep this email somewhere safe. Anyone with this code can record and change your stories.\n\nIf you didn't ask for this, you can ignore this email.\n\nStory Pips`;
}
// Sends email through Brevo (brevo.com) when the BREVO_API_KEY secret is set, or Resend (RESEND_API_KEY) as a fallback.
// Returns true if it sent. From address: MAIL_FROM_EMAIL (default help@storypips.com), name: MAIL_FROM_NAME (default Story Pips).
// opts.html adds an HTML version; opts.headers adds email headers.
async function sendMail(env, to, subject, text, opts = {}) {
  const fromEmail = env.MAIL_FROM_EMAIL || "help@storypips.com", fromName = env.MAIL_FROM_NAME || "Story Pips";
  try {
    if (env.BREVO_API_KEY) {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ sender: { name: fromName, email: fromEmail }, to: [{ email: to }], subject, textContent: text, ...(opts.html ? { htmlContent: opts.html } : {}), ...(opts.headers ? { headers: opts.headers } : {}) }),
      });
      if (!r.ok) console.error("brevo send failed", r.status, await r.text());
      return r.ok;
    }
    if (env.RESEND_API_KEY) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: `${fromName} <${fromEmail}>`, to: [to], subject, text, ...(opts.html ? { html: opts.html } : {}), ...(opts.headers ? { headers: opts.headers } : {}) }),
      });
      return r.ok;
    }
  } catch (e) { console.error("send failed", e); }
  return false;
}

/* ---------------- email list: welcome email and unsubscribe ---------------- */
// One row per address, across all signup forms. welcomed_at makes sure nobody gets the welcome email twice.
async function ensureSubscribers(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, joined_at INTEGER NOT NULL, welcomed_at INTEGER, unsubscribed_at INTEGER)").run();
}
// Never throws: a mail problem must not break the signup itself.
async function joinList(req, env, ctx, email, interest) {
  try {
    await ensureSubscribers(env);
    const token = crypto.randomUUID().replace(/-/g, "");
    // Signing up again after unsubscribing puts the address back on the list.
    await env.DB.prepare("INSERT INTO subscribers (email, token, joined_at) VALUES (?,?,?) ON CONFLICT(email) DO UPDATE SET unsubscribed_at = NULL").bind(email, token, now()).run();
    if (!EMAIL_RE.test(email)) return;
    // Stops someone from using the form to send mail to lots of strangers.
    if (await guardBlocked(req, env, "welcome_send", 6)) return;
    const row = await env.DB.prepare("UPDATE subscribers SET welcomed_at = ? WHERE email = ? AND welcomed_at IS NULL RETURNING token").bind(now(), email).first();
    if (!row) return;
    await guardNote(req, env, "welcome_send");
    const origin = env.CANONICAL_HOST ? `https://${env.CANONICAL_HOST}` : new URL(req.url).origin, unsubUrl = `${origin}/unsubscribe?u=${row.token}`;
    const mail = welcomeEmail(env, { origin, unsubUrl, interest });
    ctx.waitUntil((async () => {
      const sent = await sendMail(env, email, mail.subject, mail.text, { html: mail.html, headers: { "List-Unsubscribe": `<${unsubUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } });
      // Not sent: clear the mark, so signing up again retries.
      if (!sent) await env.DB.prepare("UPDATE subscribers SET welcomed_at = NULL WHERE email = ?").bind(email).run();
    })().catch((e) => console.error("welcome failed", e)));
  } catch (e) { console.error("join list failed", e); }
}
// GET only shows a button, because mail scanners open links. POST (the button, or the mail app's own Unsubscribe) does it.
async function unsubscribe(req, env) {
  await ensureSubscribers(env);
  const token = String(new URL(req.url).searchParams.get("u") || "");
  const row = /^[a-f0-9]{32}$/.test(token) ? await env.DB.prepare("SELECT email FROM subscribers WHERE token = ?").bind(token).first() : null;
  if (!row) return html(env, "Unsubscribe", `<div class="card center"><h1>That link didn't work</h1><p>Email ${esc(env.SUPPORT_CONTACT || "help@storypips.com")} and we'll take you off the list.</p></div>`, 404);
  if (req.method === "POST") {
    await env.DB.prepare("UPDATE subscribers SET unsubscribed_at = ? WHERE token = ?").bind(now(), token).run();
    return html(env, "Unsubscribed", `<div class="card center"><h1>You're unsubscribed</h1><p>We won't send any more news to ${esc(maskEmail(row.email))}. Any stories you saved are not affected.</p></div>`);
  }
  return html(env, "Unsubscribe", `<div class="card center"><h1>Stop our emails?</h1><p>We'll take ${esc(maskEmail(row.email))} off our list.</p><form method="post" action="/unsubscribe?u=${token}"><button class="btn">Unsubscribe</button></form></div>`);
}

async function packSaveEmail(req, env) {
  const pack = await sessionPack(req, env);
  if (!pack) return redirect("/pack");
  await ensureRecovery(env);
  const f = await req.formData();
  if (f.get("remove")) {
    await env.DB.prepare("UPDATE packs SET email = NULL WHERE code = ?").bind(pack.code).run();
    return redirect("/pack?email=removed#backup");
  }
  const email = String(f.get("email") || "").trim().toLowerCase().slice(0, 120);
  if (!EMAIL_RE.test(email)) return redirect("/pack?email=bad#backup");
  await env.DB.prepare("UPDATE packs SET email = ? WHERE code = ?").bind(email, pack.code).run();
  return redirect("/pack?email=saved#backup");
}

function recoverForm(msg, ok) {
  return `<div class="card"><h1>Lost your pack card?</h1>
    ${msg ? `<div class="${ok ? "ok" : "err"}">${esc(msg)}</div>` : ""}
    <p class="muted">If you saved an email on your pack, we'll send your pack code there.</p>
    <form method="post" action="/pack/recover"><input type="email" name="email" placeholder="you@example.com" autocomplete="email" required maxlength="120" style="width:100%">
    <div style="height:12px"></div><button class="btn block">Email me my code</button></form>
    <p class="small muted" style="margin-top:14px">Didn't save an email? Your code is also on the card that came in your set, and on any page you printed from your pack.</p>
    <p class="center small"><a href="/pack">Back to enter a code</a></p></div>`;
}
async function recoverPage(req, env) {
  return html(env, "Lost your card?", recoverForm());
}
async function recoverSend(req, env) {
  if (await guardBlocked(req, env, "recover", 5)) return html(env, "Lost your card?", recoverForm("Too many tries. Please wait 15 minutes and try again."), 429);
  await guardNote(req, env, "recover");
  await ensureRecovery(env);
  const f = await req.formData();
  const email = String(f.get("email") || "").trim().toLowerCase().slice(0, 120);
  if (!EMAIL_RE.test(email)) return html(env, "Lost your card?", recoverForm("That doesn't look like an email address."), 400);
  const { results } = await env.DB.prepare("SELECT code FROM packs WHERE email = ? AND merged_into IS NULL LIMIT 10").bind(email).all();
  if (results.length) {
    const codes = results.map((r) => r.code), origin = new URL(req.url).origin;
    const sent = await sendMail(env, email, "Your Story Pips pack code", recoveryText(origin, codes));
    await env.DB.prepare("INSERT INTO recovery_requests (email, codes, created_at, sent) VALUES (?,?,?,?)").bind(email, codes.join(","), now(), sent ? 1 : 0).run();
  }
  // Same answer either way, so no one can use this page to check which emails have packs.
  return html(env, "Lost your card?", recoverForm("If that email is saved on a Story Pips pack, your code is on its way. Check your inbox and spam folder.", true));
}

async function adminMakeCodes(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureAccounts(env);
  const f = await req.formData();
  const batch = String(f.get("batch") || "").trim().slice(0, 40) || "Batch";
  const count = Math.max(1, Math.min(10000, parseInt(f.get("count"), 10) || 0));
  const t = now();
  for (let done = 0; done < count; ) {
    const stmts = [];
    for (let i = 0; i < 500 && done < count; i++, done++) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO tag_codes (code, batch, created_at) VALUES (?,?,?)").bind(randomCode(), batch, t));
    await env.DB.batch(stmts);
  }
  return redirect(`/admin/coins?done=codes`);
}
async function adminCodesCsv(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureAccounts(env);
  const batch = url.searchParams.get("batch") || "";
  const { results } = await env.DB.prepare("SELECT code FROM tag_codes WHERE batch = ? ORDER BY rowid").bind(batch).all();
  const host = env.CANONICAL_HOST || url.host;
  return csv([["number", "code", "url"]].concat(results.map((r, i) => [i + 1, r.code, `https://${host}/t/${r.code}`])), `storypips-tag-urls-${batch.replace(/[^\w-]+/g, "-")}.csv`);
}

async function adminRecoveryDone(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureRecovery(env);
  const f = await req.formData();
  await env.DB.prepare("UPDATE recovery_requests SET sent = 1 WHERE id = ?").bind(parseInt(f.get("id"), 10) || 0).run();
  return redirect(`/admin/customers?done=recovery`);
}

/* ---------------- admin ---------------- */

async function sha256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
// Admin sign-in. The owner's email is the admin_email row in the settings table (never in this public repo);
// they sign in with a code sent to it. Extra admins (like Kevin) each get their own password, stored as a hash
// in admin_people, and can be removed any time. Either way the browser gets its own admin cookie, kept apart from
// customer sign-ins, so a customer session or test sign-in link for the owner's email never opens the admin.
const ADMIN_COOKIE = "ts_admin", ADMIN_MS = 30 * 86400000;
const adminCookie = (tok) => `${ADMIN_COOKIE}=${tok}; Path=/admin; Max-Age=${ADMIN_MS / 1000}; HttpOnly; Secure; SameSite=Lax`;
async function adminWho(req, env) {
  const tok = getCookie(req, ADMIN_COOKIE);
  if (!tok || !/^[a-f0-9]{64}$/.test(tok)) return null;
  await ensureAdminPeople(env);
  const s = await env.DB.prepare("SELECT s.person_id, p.name FROM admin_sessions s LEFT JOIN admin_people p ON p.id = s.person_id WHERE s.token_hash = ? AND s.created_at > ?")
    .bind(await sha256(tok), now() - ADMIN_MS).first();
  if (!s) return null;
  if (s.person_id === 0) return { owner: true, name: "Owner" };
  return s.name ? { owner: false, name: s.name } : null; // removed admins lose access right away
}
async function adminSession(env, personId) {
  const tok = randHex(32);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_sessions WHERE created_at < ?").bind(now() - ADMIN_MS),
    env.DB.prepare("INSERT INTO admin_sessions (token_hash, person_id, created_at) VALUES (?,?,?)").bind(await sha256(tok), personId, now()),
  ]);
  return adminCookie(tok);
}
// Email the owner an 8-digit code. The answer is the same for any other address, so it never says who the owner is.
async function adminLoginStart(req, env) {
  const f = await req.formData(), email = cleanEmail(f.get("email"));
  if (!EMAIL_RE.test(email)) return json({ error: "That doesn't look like an email address." }, 400);
  if (await guardBlocked(req, env, "admin_send", 6)) return json({ error: "Too many tries. Please wait 15 minutes and try again." }, 429);
  await guardNote(req, env, "admin_send");
  const owner = cleanEmail(await getSetting(env, "admin_email"));
  if (!owner || email !== owner) return json({ ok: true });
  await ensureAccounts(env);
  const key = "admin|" + owner; // kept apart from customer codes
  const old = await env.DB.prepare("SELECT sent_at FROM email_codes WHERE email = ?").bind(key).first();
  if (old && now() - old.sent_at < 30000) return json({ ok: true });
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 100000000).padStart(8, "0");
  await env.DB.prepare("INSERT OR REPLACE INTO email_codes (email, code_hash, expires, tries, sent_at) VALUES (?,?,?,0,?)")
    .bind(key, await sha256(key + "|" + code), now() + 15 * 60000, now()).run();
  const sent = await sendMail(env, owner, `${code} is your Story Pips admin code`,
    `Your Story Pips admin code is ${code}\n\nType it on the admin page you have open. It works for 15 minutes.\n\nNever share this code. If you didn't ask for it, you can ignore this email.\n\nStory Pips`);
  if (!sent && env.DEV_LOGIN_CODES === "1") return json({ ok: true, dev_code: code }); // local testing only
  if (!sent) {
    await env.DB.prepare("DELETE FROM email_codes WHERE email = ?").bind(key).run();
    return json({ error: "We couldn't send the email right now. Please try again in a few minutes." }, 503);
  }
  return json({ ok: true });
}
async function adminLoginVerify(req, env) {
  const f = await req.formData(), code = String(f.get("code") || "").replace(/\D/g, "");
  const wrong = json({ error: "That code isn't right, or it has expired. Check the email, or send a new code." }, 400);
  if (await guardBlocked(req, env, "admin_verify", 12)) return json({ error: "Too many tries. Please wait 15 minutes and try again." }, 429);
  await ensureAccounts(env); await ensureAdminPeople(env);
  const owner = cleanEmail(await getSetting(env, "admin_email")), key = "admin|" + owner;
  // Counts the try and reads the code in one step, so parallel guesses can't get past the limit of 5.
  const row = owner && cleanEmail(f.get("email")) === owner
    ? await env.DB.prepare("UPDATE email_codes SET tries = tries + 1 WHERE email = ? AND tries < 5 AND expires > ? RETURNING code_hash").bind(key, now()).first() : null;
  if (!row || (await sha256(key + "|" + code)) !== row.code_hash) { await guardNote(req, env, "admin_verify"); return wrong; }
  const used = await env.DB.prepare("DELETE FROM email_codes WHERE email = ? AND code_hash = ? RETURNING email").bind(key, row.code_hash).first();
  if (!used) return wrong; // already used
  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json", "Set-Cookie": await adminSession(env, 0) } });
}
// Extra admins: trade their password for the admin cookie, so it never stays in the web address.
async function adminPasswordLogin(req, env, pw) {
  if (await guardBlocked(req, env, "admin_pw", 10)) return adminSignIn(env, "Too many tries. Please wait 15 minutes and try again.", 429);
  await ensureAdminPeople(env);
  const p = await env.DB.prepare("SELECT id FROM admin_people WHERE token_hash = ?").bind(await sha256(String(pw || "").trim())).first();
  if (!p) { await guardNote(req, env, "admin_pw"); return adminSignIn(env, "That password isn't right.", 401); }
  return redirect("/admin", await adminSession(env, p.id));
}
async function adminLogout(req, env) {
  const tok = getCookie(req, ADMIN_COOKIE);
  await ensureAdminPeople(env);
  if (tok) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(await sha256(tok)).run();
  return redirect("/admin", `${ADMIN_COOKIE}=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
}
async function adminOk(req, env, url) { return !!(await adminWho(req, env, url)); }
let adminPeopleReady = false;
async function ensureAdminPeople(env) {
  if (adminPeopleReady) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_people (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS login_links (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL, created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, person_id INTEGER NOT NULL, created_at INTEGER NOT NULL)"), // person_id 0 = owner
  ]);
  adminPeopleReady = true;
}
const randHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, "0")).join("");
const TEST_BATCH_RE = /^test/i;

// Owner only: add or remove an extra admin. The new password is shown once on the result page.
async function adminPeopleAction(req, env) {
  const url = new URL(req.url), who = await adminWho(req, env, url);
  if (!who) return denied(env);
  if (!who.owner) return adminPage(req, env, () => ({ title: "Settings", nav: "settings", status: 403, body: `<div class="card"><p>Only the main admin can add or remove admins.</p></div>` }));
  await ensureAdminPeople(env);
  const f = await req.formData();
  if (f.get("remove")) {
    await env.DB.prepare("DELETE FROM admin_people WHERE id = ?").bind(parseInt(f.get("remove"), 10) || 0).run();
    return redirect(`/admin/settings?done=removed`);
  }
  const name = String(f.get("name") || "").trim().slice(0, 40) || "Admin";
  const pw = randomCode(16);
  await env.DB.prepare("INSERT INTO admin_people (name, token_hash, created_at) VALUES (?,?,?)").bind(name, await sha256(pw), now()).run();
  const site = env.CANONICAL_HOST ? `https://${env.CANONICAL_HOST}` : url.origin;
  return adminPage(req, env, () => ({ title: `Admin access for ${name}`, nav: "settings", back: "/admin/settings", slim: true, body: `<div class="card">
    <p>Copy this now. It won't be shown again. If it gets lost, remove ${esc(name)} and add them again.</p>
    <p><b>Password:</b> <code style="font-size:18px">${esc(pw)}</code></p>
    <p class="small muted">They go to <b>${esc(site)}/admin</b>, tap "I have an admin password" and type it.</p>
    <a class="btn" href="/admin/settings">Done</a></div>` }));
}

// Test sign-in link: signs a phone in to a customer account without an email code. For testing only.
async function adminLoginLink(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureAdminPeople(env); await ensureAccounts(env);
  const f = await req.formData();
  const email = cleanEmail(f.get("email"));
  if (!EMAIL_RE.test(email)) return redirect(`/admin/testing?done=bademail`);
  const t = randHex(24);
  await env.DB.prepare("INSERT INTO login_links (token_hash, email, expires, created_at) VALUES (?,?,?,?)").bind(await sha256(t), email, now() + 14 * 86400000, now()).run();
  const link = `${env.CANONICAL_HOST ? `https://${env.CANONICAL_HOST}` : url.origin}/login/link/${t}`;
  return adminPage(req, env, () => ({ title: "Test sign-in link", nav: "testing", back: "/admin/testing", slim: true, body: `<div class="card">
    <p>Opening this link on any phone signs it in as <b>${esc(email)}</b>, with no email code. Works for 14 days, on as many phones as you like.</p>
    <p><code style="word-break:break-all">${esc(link)}</code></p>
    <p class="small muted">For testing only. Don't give these to customers.</p>
    <a class="btn" href="/admin/testing">Done</a></div>` }));
}
async function useLoginLink(req, env, t) {
  await ensureAdminPeople(env); await ensureAccounts(env);
  if (!/^[a-f0-9]{48}$/.test(t)) return redirect("/login");
  const row = await env.DB.prepare("SELECT * FROM login_links WHERE token_hash = ?").bind(await sha256(t)).first();
  if (!row || row.expires < now()) return html(env, "Link expired", `<div class="card center"><h1>This test link has expired</h1><p><a href="/login">Sign in with your email</a></p></div>`, 400);
  await env.DB.prepare("INSERT OR IGNORE INTO users (email, created_at) VALUES (?,?)").bind(row.email, now()).run();
  const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(row.email).first();
  const tok = randHex(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?,?,?)").bind(await sha256(tok), user.id, now()).run();
  return redirect("/my", userCookie(tok));
}

// Reset a TEST coin so it can be claimed again (removes its story). Only works on batches whose name starts with "Test".
async function adminResetCoin(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureAccounts(env);
  const f = await req.formData(), code = String(f.get("code") || "");
  const row = await env.DB.prepare("SELECT * FROM tag_codes WHERE code = ?").bind(code).first();
  let done = "";
  if (row && TEST_BATCH_RE.test(row.batch || "")) {
    const tag = await getTag(env, code);
    if (tag?.audio_key) await dropAudio(env, tag.audio_key, code);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM tags WHERE id = ?").bind(code),
      env.DB.prepare("UPDATE tag_codes SET claimed_at = NULL, user_id = NULL WHERE code = ?").bind(code),
    ]);
    done = "?done=reset";
  }
  return redirect(`/admin/testing${done}`);
}
const denied = (env) => adminSignIn(env);
function adminSignIn(env, error = "", status = 401) {
  return html(env, "Admin", `<div class="card"><h1>Admin</h1>
    <div id="a1"><label for="aEmail">Your email</label><input type="email" id="aEmail" autocomplete="email" maxlength="120">
      <div style="height:12px"></div><button class="btn block" type="button" id="aSend">Email me a code</button></div>
    <div id="a2" class="hidden"><p class="small">If <b id="aShow"></b> is the admin email, an 8-digit code is on its way. Check your spam folder if you don't see it.</p>
      <label for="aCode">8-digit code from the email</label><input type="text" id="aCode" inputmode="numeric" autocomplete="one-time-code" maxlength="8" style="letter-spacing:4px;font-size:22px">
      <div style="height:12px"></div><button class="btn block" type="button" id="aVerify">Sign in</button>
      <p class="center small"><a href="/admin">Start over</a></p></div>
    <div id="aErr" class="err${error ? "" : " hidden"}">${esc(error)}</div>
    <details id="aPwBox" style="margin-top:18px"><summary class="small">I have an admin password</summary>
      <form method="post" action="/admin/login/password" style="margin-top:10px"><label for="aPw">Admin password</label><input type="password" id="aPw" name="password" autocomplete="current-password" required>
      <div style="height:12px"></div><button class="btn ghost block">Sign in with password</button></form></details></div>
    <script>(()=>{const g=s=>document.getElementById(s),err=m=>{g('aErr').textContent=m;g('aErr').classList.toggle('hidden',!m)};
      async function post(u,d){const fd=new FormData();for(const k in d)fd.append(k,d[k]);const r=await fetch(u,{method:'POST',body:fd,credentials:'same-origin'});let j={};try{j=await r.json()}catch(e){}if(!r.ok)throw new Error(j.error||'Something went wrong. Please try again.');return j}
      async function send(){err('');const e=g('aEmail').value.trim();if(!e){err('Type your email first.');return}g('aSend').disabled=true;
        try{await post('/admin/login/start',{email:e});g('aShow').textContent=e;g('a1').classList.add('hidden');g('aPwBox').classList.add('hidden');g('a2').classList.remove('hidden');g('aCode').focus()}catch(x){err(x.message)}g('aSend').disabled=false}
      async function verify(){if(g('aVerify').disabled)return;err('');g('aVerify').disabled=true;try{await post('/admin/login/verify',{email:g('aEmail').value.trim(),code:g('aCode').value});location.href='/admin'}catch(x){err(x.message);g('aVerify').disabled=false}}
      g('aSend').onclick=send;g('aEmail').onkeydown=e=>{if(e.key==='Enter')send()};
      g('aVerify').onclick=verify;g('aCode').oninput=()=>{if(g('aCode').value.replace(/\\D/g,'').length===8)verify()}})();</script>`, status);
}

/* ---------------- admin pages (the look is in admin-ui.js) ---------------- */
const FLASH = { backup: "Backup finished.", recovery: "Marked as sent.", codes: "Codes made. Download the CSV below.", reset: "Test coin is blank again.", removed: "Admin removed. They're signed out everywhere.",
  added: "Order added.", shipped: "Marked as shipped.", unshipped: "Moved back to To ship.", stripe: "Stripe secret saved.", badstripe: "That doesn't look like a Stripe signing secret. It starts with whsec_. Nothing was changed.", bademail: "That doesn't look like an email address." };
const PAGE = 50;
const num = (n) => (n || 0).toLocaleString("en-US");
const shortDate = (ms) => new Date(ms).toLocaleDateString("en-US", { timeZone: "America/Phoenix", month: "short", day: "numeric", year: "numeric" });
const dateTime = (ms) => new Date(ms).toLocaleString("en-US", { timeZone: "America/Phoenix", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const itemName = (size) => (size === 10 ? "Keepsake set" : size === 5 ? "Test pack (5)" : `${size} pack`);
const orderPill = (o) => (o.status === "shipped" ? `<span class="pill ok">Shipped</span>` : `<span class="pill warn">To ship</span>`);
// "shop-2-sets" -> "Shop: 2 sets", "ad-grandma-video" -> "Ad: grandma video"
const sourceName = (s) => (/^ad-/.test(s) ? "Ad: " + s.slice(3).replace(/-/g, " ") : s === "ad" ? "Ad (no name)" : /^shop-/.test(s) ? "Shop: " + s.slice(5).replace(/-/g, " ") : s === "launch" ? "Launch list form" : s === "prompts" ? "Story prompts" : s.replace(/^bulk-/, "Bulk: ").replace(/-/g, " "));
const waitlistReady = (env) => env.DB.prepare("CREATE TABLE IF NOT EXISTS waitlist (email TEXT NOT NULL, interest TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (email, interest))").run();

// Every admin page goes through here: signed-in check, orders-to-ship badge and the "done" message.
async function adminPage(req, env, build) {
  const url = new URL(req.url), who = await adminWho(req, env);
  if (!who) return denied(env);
  await ensureOrders(env);
  const open = (await env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE status != 'shipped'").first()).n;
  const o = await build({ url, who, open });
  return o instanceof Response ? o : adminShell(env, { who, open, flash: FLASH[url.searchParams.get("done")], flashBad: /^bad/.test(url.searchParams.get("done") || ""), ...o });
}
const pickDays = (url) => { const n = parseInt(url.searchParams.get("days"), 10); return [7, 30, 90, 365].includes(n) ? n : 30; };
// Per-day numbers for the last n days and the n days before that.
async function daySeries(env, n) {
  await waitlistReady(env); await ensureDaily(env); await ensureOrders(env); await ensureAccounts(env);
  const t = now(), all = [...Array(2 * n)].map((_, i) => azDay(t - (2 * n - 1 - i) * 86400000)), start = Date.parse(all[0] + "T00:00:00Z") + AZ_MS;
  const q = (sql, bind = start) => env.DB.prepare(sql).bind(bind);
  const out = await env.DB.batch([
    q(`SELECT ${AZ_DAY_SQL("created_at")} d, COALESCE(SUM(amount_cents),0) n FROM orders WHERE created_at >= ? GROUP BY d`),
    q(`SELECT ${AZ_DAY_SQL("created_at")} d, COUNT(DISTINCT ${CHECKOUT}) n FROM orders WHERE created_at >= ? GROUP BY d`),
    q(`SELECT ${AZ_DAY_SQL("created_at")} d, COUNT(*) n FROM orders WHERE created_at >= ? GROUP BY d`),
    // An email counts once, on the day it first signed up.
    q(`SELECT ${AZ_DAY_SQL("at")} d, COUNT(*) n FROM (SELECT MIN(created_at) at FROM waitlist GROUP BY email) WHERE at >= ? GROUP BY d`),
    q(`SELECT ${AZ_DAY_SQL("t.created_at")} d, COUNT(*) n FROM tags t JOIN packs p ON p.code = t.pack_code WHERE t.created_at >= ? AND ${REAL_STORY} GROUP BY d`),
    q("SELECT day d, n FROM daily_stats WHERE metric='play' AND day >= ?", all[0]),
  ]);
  const [sales, orders, sets, emails, stories, plays] = out.map((r) => { const m = Object.fromEntries(r.results.map((x) => [x.d, x.n])), v = all.map((d) => m[d] || 0); return { prev: v.slice(0, n), now: v.slice(n) }; });
  return { days: all.slice(n), sales, orders, sets, emails, stories, plays };
}
function salesMetrics(s, pre) {
  const m = [{ name: "Total sales", money: true, ...s.sales, none: "No sales in this period" }, { name: "Orders", ...s.orders, none: "No orders in this period" }];
  const e = { name: "Launch list signups", ...s.emails, none: "No signups in this period" };
  return [...(pre ? [e, ...m] : [...m, e]), { name: "Story plays", ...s.plays, none: "No plays in this period" }];
}

async function adminHome(req, env) {
  const u0 = new URL(req.url);
  if (u0.searchParams.get("token")) return adminPasswordLogin(req, env, u0.searchParams.get("token")); // older sign-in links
  return adminPage(req, env, async ({ url, open }) => {
    await ensureRecovery(env); await ensureBulk(env);
    const pre = env.PRELAUNCH === "1", n = pickDays(url), s = await daySeries(env, n);
    const [recent, src, misc] = (await env.DB.batch([
      env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 6"),
      env.DB.prepare("SELECT interest, COUNT(*) n FROM waitlist GROUP BY interest ORDER BY n DESC LIMIT 6"),
      env.DB.prepare("SELECT (SELECT COUNT(*) FROM recovery_requests WHERE sent = 0) recov, (SELECT COUNT(*) FROM bulk_requests) bulk"),
    ])).map((r) => r.results);
    const free = await freePacks(env, 10), stripe = await stripeSecret(env);
    const todo = [
      open && ["/admin/orders?show=open", `${open} order${open === 1 ? "" : "s"} to ship`, "Pack them, then mark them shipped."],
      misc[0].recov && ["/admin/customers", `${misc[0].recov} lost pack code${misc[0].recov === 1 ? "" : "s"} to email`, "The automatic email didn't go out."],
      misc[0].bulk && ["/admin/bulk", `${misc[0].bulk} bulk request${misc[0].bulk === 1 ? "" : "s"}`, "People who asked about a large order."],
      !stripe && ["/admin/settings#stripe", "Connect Stripe", "Paid orders can't appear here until this is done."],
      free < 20 && ["/admin/packs", `Only ${free} pack codes left`, "Each order needs one. Make more before you run out."],
      !env.MAILING_ADDRESS && ["", "Add a postal address for emails", "US law requires one in marketing emails. A PO Box is fine."],
      pre && ["", "The store is in pre-launch mode", "Buy buttons collect emails instead of taking payment.", true],
    ].filter(Boolean);
    return {
      title: "Home", nav: "home", actions: rangePick(n, "/admin"),
      body: `${metricChart("perf", s.days, salesMetrics(s, pre))}
      <div class="g2"><div>
        <div class="card flush"><div class="in ch"><h2 style="margin:0">Recent orders</h2>${recent.length ? `<a href="/admin/orders">See all</a>` : ""}</div>
        ${recent.length ? orderTable(recent) : empty("No orders yet", pre ? "Orders appear here once the store starts selling." : "Paid Stripe orders appear here by themselves.", `<a class="btn" href="/admin/orders/new">Add an order by hand</a>`)}</div>
      </div><div>
        <div class="card flush todo"><div class="in"><h2 style="margin:0">Things to do</h2></div>${todo.length ? todo.map(([href, t, d, calm]) => { const c = `<span class="dot${calm ? " calm" : ""}"></span><span><b>${t}</b><span class="muted sm">${d}</span></span>`; return href ? `<a href="${href}">${c}</a>` : `<div class="i">${c}</div>`; }).join("") : `<div class="i muted">You're all caught up.</div>`}</div>
        <div class="card"><div class="ch"><h2>Where signups came from</h2>${src.length ? `<a href="/admin/launch-list">See all</a>` : ""}</div>${src.length ? table(["Source", ["Signups", "r"]], src.map((w) => [esc(sourceName(w.interest)), num(w.n)])) : `<p class="muted">No signups yet. Each form and each ad gets its own line here.</p>`}</div>
      </div></div>`,
    };
  });
}

async function adminCustomers(req, env) {
  return adminPage(req, env, async ({ url }) => {
    await ensureAccounts(env); await ensureRecovery(env);
    const [buyers, users, recov] = (await env.DB.batch([
      env.DB.prepare(`SELECT COALESCE(NULLIF(LOWER(TRIM(email)),''), 'name:' || LOWER(TRIM(name))) k, MAX(email) email, MAX(name) name, COUNT(DISTINCT ${CHECKOUT}) orders, COALESCE(SUM(amount_cents),0) spent, MIN(created_at) at FROM orders GROUP BY k`),
      env.DB.prepare("SELECT u.email, u.created_at at, (SELECT COUNT(*) FROM tags t WHERE t.user_id = u.id AND t.audio_key IS NOT NULL) stories FROM users u"),
      env.DB.prepare("SELECT * FROM recovery_requests WHERE sent = 0 ORDER BY created_at DESC LIMIT 20"),
    ])).map((r) => r.results);
    const all = new Map(buyers.map((b) => [b.k, { ...b, stories: 0 }]));
    for (const u of users) { const k = u.email.toLowerCase(), c = all.get(k) || { email: u.email, name: "", orders: 0, spent: 0, at: u.at }; all.set(k, { ...c, account: true, stories: u.stories, at: Math.min(c.at, u.at) }); }
    const list = [...all.values()].sort((a, b) => b.spent - a.spent || b.at - a.at), shown = list.slice(0, 500);
    return {
      title: "Customers", nav: "customers",
      body: `${recov.length ? `<div class="card"><h2>Lost pack codes to email</h2><p class="muted">${env.BREVO_API_KEY || env.RESEND_API_KEY ? "These didn't send by themselves." : "Automatic emails are off."} Tap Email to send the code from your mail app, then tap Sent.</p>
        ${table(["Asked", "Email", "Codes", ["", "r"]], recov.map((r) => [shortDate(r.created_at), esc(r.email), esc(r.codes), `<div style="display:flex;gap:6px;justify-content:flex-end"><a class="btn" href="mailto:${esc(r.email)}?subject=${encodeURIComponent("Your Story Pips pack code")}&body=${encodeURIComponent(recoveryText(url.origin, r.codes.split(",")))}">Email</a><form method="post" action="/admin/recovery"><input type="hidden" name="id" value="${r.id}"><button class="btn">Sent</button></form></div>`]))}</div>` : ""}
      <div class="card flush">${list.length ? table(["Customer", "Story account", ["Orders", "r"], ["Spent", "r"], ["Stories", "r"], "Since"], shown.map((c) => [`<b>${esc(c.name || c.email)}</b>${c.name && c.email ? `<div class="muted sm">${esc(c.email)}</div>` : ""}`, c.account ? `<span class="pill ok">Signed up</span>` : `<span class="muted">None</span>`,
          c.orders ? `<a href="/admin/orders?q=${encodeURIComponent(c.email || c.name)}">${c.orders}</a>` : "0", usd(c.spent), num(c.stories), shortDate(c.at)]))
        : empty("No customers yet", "Anyone who orders, or signs in to save a story, is listed here.")}</div>${list.length > shown.length ? `<p class="muted">Showing the top 500 of ${num(list.length)}.</p>` : ""}`,
    };
  });
}

async function adminLaunchList(req, env) {
  return adminPage(req, env, async ({ url }) => {
    await waitlistReady(env); await ensureSubscribers(env);
    const src = url.searchParams.get("from") || "", pg = Math.max(1, parseInt(url.searchParams.get("page"), 10) || 1);
    const [sources, tot, rows] = (await env.DB.batch([
      env.DB.prepare("SELECT interest, COUNT(*) n, MAX(created_at) at FROM waitlist GROUP BY interest ORDER BY n DESC"),
      env.DB.prepare(`SELECT (SELECT COUNT(DISTINCT email) FROM waitlist) n, (SELECT COUNT(DISTINCT email) FROM waitlist WHERE created_at >= ?) wk,
        (SELECT COUNT(DISTINCT w.email) FROM waitlist w JOIN subscribers s ON s.email = w.email WHERE s.unsubscribed_at IS NOT NULL) gone`).bind(now() - 7 * 86400000),
      env.DB.prepare(`SELECT w.email, GROUP_CONCAT(w.interest) src, MIN(w.created_at) at, MAX(s.welcomed_at) welcomed, MAX(s.unsubscribed_at) gone FROM waitlist w LEFT JOIN subscribers s ON s.email = w.email
        WHERE (?1 = '' OR w.email IN (SELECT email FROM waitlist WHERE interest = ?1)) GROUP BY w.email ORDER BY at DESC LIMIT ?2 OFFSET ?3`).bind(src, PAGE + 1, (pg - 1) * PAGE),
    ])).map((r) => r.results), t = tot[0];
    const stat = (l, v) => `<div class="t"><span class="l" style="border:0">${l}</span><span class="v">${v}</span></div>`;
    return {
      title: "Launch list", nav: "list", actions: t.n ? `<a class="btn" href="/admin/waitlist.csv">Export CSV</a>` : "",
      body: `<div class="card flush"><div class="mt" style="--c:3">${stat("People who signed up", num(t.n))}${stat("New in the last 7 days", num(t.wk))}${stat("Unsubscribed", num(t.gone))}</div></div>
      <div class="g2"><div class="card flush">${src ? `<div class="in">Only <b>${esc(sourceName(src))}</b>. <a href="/admin/launch-list">Show everyone</a></div>` : ""}
        ${rows.length ? table(["Email", "Came from", "Signed up", "Emails"], rows.slice(0, PAGE).map((r) => [esc(r.email), r.src.split(",").map((x) => esc(sourceName(x))).join(", "), shortDate(r.at), r.gone ? `<span class="pill">Unsubscribed</span>` : r.welcomed ? `<span class="pill ok">Welcome sent</span>` : `<span class="pill warn">Not welcomed</span>`])) + pager(url, pg, rows.length > PAGE)
          : empty("No signups yet", "People who leave their email on the website or an ad page are listed here.", `<a class="btn" href="/hear" target="_blank" rel="noopener">See the ad page</a>`)}</div>
      <div class="card"><h2>By source</h2>${sources.length ? table(["Source", ["Signups", "r"]], sources.map((w) => [`<a href="/admin/launch-list?from=${encodeURIComponent(w.interest)}">${esc(sourceName(w.interest))}</a>`, num(w.n)])) : ""}<p class="muted sm">Someone who signs up in two places counts once in the total and once in each source. The CSV leaves out people who unsubscribed.</p></div></div>`,
    };
  });
}
function pager(url, pg, more) {
  if (pg === 1 && !more) return "";
  const to = (p) => { const u = new URL(url); u.searchParams.set("page", p); u.searchParams.delete("done"); return esc(u.pathname + u.search); };
  return `<div class="pgn">${pg > 1 ? `<a class="btn" href="${to(pg - 1)}">Previous</a>` : ""}<span class="muted">Page ${pg}</span>${more ? `<a class="btn" href="${to(pg + 1)}">Next</a>` : ""}</div>`;
}

async function adminPacks(req, env) {
  return adminPage(req, env, async () => {
    const { results: inv } = await env.DB.prepare(`SELECT COALESCE(p.batch,'') AS batch, p.size, COUNT(*) AS made,
        SUM(EXISTS (SELECT 1 FROM orders o WHERE o.pack_code = p.code)) AS sold,
        SUM(EXISTS (SELECT 1 FROM tags t WHERE t.pack_code = p.code)) AS used,
        SUM(p.merged_into IS NULL AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.pack_code = p.code) AND NOT EXISTS (SELECT 1 FROM tags t WHERE t.pack_code = p.code)) AS free,
        MIN(p.created_at) AS at FROM packs p WHERE p.code != '_ACCOUNTS_' GROUP BY 1, p.size ORDER BY at DESC`).all();
    return {
      title: "Pack codes", nav: "packs", actions: inv.length ? `<a class="btn" href="/admin/packs.csv">Export CSV</a><a class="btn pri" href="#make">Make pack codes</a>` : "",
      body: `<div class="card flush">${inv.length ? table(["Batch", ["Made", "r"], ["On orders", "r"], ["In use", "r"], ["Free", "r"], "Print"], inv.map((b) => { const q = encodeURIComponent(b.batch); return [`<b>${esc(b.batch || "(no name)")}</b><div class="muted sm">${b.size} per pack · ${shortDate(b.at)}</div>`, num(b.made), num(b.sold), num(b.used), `<b>${num(b.free)}</b>`, `<a href="/admin/cards?batch=${q}">Cards</a> · <a href="/admin/cards?style=labels&batch=${q}">Labels</a>`]; })) : empty("No pack codes yet", "Make your first batch below.")}</div>
      <p class="muted sm">Free means not on an order and never used. A new order takes the oldest free code of its size. It skips the batches named Test packs, qa-test and Demo.</p>
      <div class="card" id="make"><h2>Make pack codes</h2><p class="muted">Each pack gets a secret code and a card to print with a QR code.</p>
        <form method="post" action="/admin/packs"><div class="fr wrap"><div><label for="ps">Pack size</label><select id="ps" name="size"><option value="10">10 stories</option><option value="20">20 stories</option><option value="5">5 stories (test)</option></select></div>
        <div><label for="pc">How many packs</label><input id="pc" type="number" name="count" min="1" max="500" value="25"></div><div><label for="pb">Batch name</label><input id="pb" type="text" name="batch" placeholder="e.g. Jan 2027 run 1"></div><button class="btn pri">Create packs</button></div></form></div>`,
    };
  });
}

async function adminCoins(req, env) {
  return adminPage(req, env, async ({ url }) => {
    await ensureAccounts(env);
    const { results: b } = await env.DB.prepare("SELECT COALESCE(batch,'') batch, COUNT(*) AS n, SUM(claimed_at IS NOT NULL) AS claimed, MIN(created_at) AS at FROM tag_codes GROUP BY 1 ORDER BY at DESC LIMIT 100").all();
    return {
      title: "Coins", nav: "coins", actions: `<a class="btn" href="/admin/encode">Write tags by hand</a>`,
      body: `<div class="card flush">${b.length ? table(["Batch", ["Coins", "r"], ["With a story", "r"], "Made", "Factory file"], b.map((x) => [`<b>${esc(x.batch)}</b>`, num(x.n), num(x.claimed), shortDate(x.at), `<a href="/admin/codes.csv?batch=${encodeURIComponent(x.batch)}">Download CSV</a>`])) : empty("No coin codes yet", "Make a batch below, then send its file to the factory.")}</div>
      <div class="card"><h2>Make coin codes for the factory</h2><p class="muted">Each coin gets its own random code, written into the chip and locked at the factory. Send the file to the factory only.</p>
        <form method="post" action="/admin/codes"><div class="fr wrap"><div><label for="cb">Batch name</label><input id="cb" type="text" name="batch" maxlength="40" placeholder="e.g. Factory run 1" required></div><div><label for="cc">How many coins</label><input id="cc" type="number" name="count" min="1" max="10000" value="5000"></div><button class="btn pri">Make codes</button></div></form></div>
      <div class="card"><h2>Other ways to write chips</h2>
        <p><b>One address on every chip.</b> Ask the supplier to turn on NTAG213 "UID mirror" over the 14 zeros, so each chip fills in its own number:</p><p><code>https://${esc(env.CANONICAL_HOST || url.host)}/t/00000000000000</code></p>
        <p><b>A different address for each chip.</b> These work with any pack.</p>
        <form method="get" action="/admin/tag-urls.csv" class="fr" style="max-width:380px"><input type="number" name="count" min="1" max="10000" value="200" aria-label="How many addresses"><button class="btn">Download addresses</button></form></div>`,
    };
  });
}

async function adminTesting(req, env) {
  return adminPage(req, env, async () => {
    await ensureAccounts(env);
    const { results: c } = await env.DB.prepare("SELECT c.code, c.batch, c.claimed_at, u.email, t.title FROM tag_codes c LEFT JOIN users u ON u.id = c.user_id LEFT JOIN tags t ON t.id = c.code WHERE c.batch LIKE 'Test%' ORDER BY c.rowid LIMIT 40").all();
    return {
      title: "Testing", nav: "testing",
      body: `<div class="card flush"><div class="in"><h2>Test coins</h2><p class="muted" style="margin:0">Open a coin's link on your phone to act like you tapped it, or write the link onto a blank tag. Reset erases its story so you can try again.</p></div>
        ${c.length ? table(["Coin", "Story", "Saved by", ["", "r"]], c.map((x) => [`<a href="/t/${x.code}" target="_blank" rel="noopener">${x.code}</a>`, x.claimed_at ? esc(x.title || "Story") : `<span class="pill">Blank</span>`, esc(x.email || ""), x.claimed_at ? `<form method="post" action="/admin/reset-coin" data-sure="Erase the story on this test coin?"><input type="hidden" name="code" value="${x.code}"><button class="btn">Reset</button></form>` : ""]))
          : empty("No test coins yet", `Make a batch named "Test coins" with 10 codes.`, `<a class="btn" href="/admin/coins">Go to Coins</a>`)}</div>
      <div class="card"><h2>Test sign-in link</h2><p class="muted">Signs a phone in as a customer without the email code.</p>
        <form method="post" action="/admin/login-link" class="fr" style="max-width:480px"><input type="email" name="email" placeholder="tester@example.com" required aria-label="Test email"><button class="btn">Make link</button></form></div>
      <p class="muted sm">For old-style test packs, use any code from a "Test packs" batch at <a href="/pack" target="_blank" rel="noopener">/pack</a>.</p>`,
    };
  });
}

async function adminBulkPage(req, env) {
  return adminPage(req, env, async () => {
    await ensureBulk(env);
    const { results: r } = await env.DB.prepare("SELECT * FROM bulk_requests ORDER BY created_at DESC LIMIT 200").all();
    return {
      title: "Bulk requests", nav: "bulk", actions: r.length ? `<a class="btn" href="/admin/bulk-requests.csv">Export CSV</a>` : "",
      body: `<div class="card flush">${r.length ? table(["Asked", "Who", "What for", ["Quantity", "r"]], r.map((b) => [shortDate(b.created_at), `<b>${esc(b.name || "")}</b><div><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></div>`, `${esc(b.use || "")}<div class="muted sm">${[b.needed && `Needed by ${esc(b.needed)}`, esc(b.notes || "")].filter(Boolean).join(" · ")}</div>`, esc(b.qty)])) : empty("No bulk requests", "Bulk orders are paused on the website while you launch the keepsake set.")}</div>
      <div class="card"><h2>Set up a one-story bulk order</h2><p class="muted">Do this after they pay. It makes one pack code and one address that every sticker in the order shares.</p>
        <form method="post" action="/admin/bulk"><div class="fr wrap"><div><label for="bn">Customer or project</label><input id="bn" type="text" name="name" maxlength="60" placeholder="e.g. J. Smith book launch" required></div><div><label for="bq">Stickers</label><input id="bq" type="number" name="qty" min="1" max="100000" value="500"></div><button class="btn pri">Create bulk order</button></div></form></div>`,
    };
  });
}

async function adminSettings(req, env) {
  return adminPage(req, env, async ({ who }) => {
    await ensureAdminPeople(env);
    const { results: people } = await env.DB.prepare("SELECT id, name, created_at FROM admin_people ORDER BY created_at").all();
    const last = await getSetting(env, "last_backup"), stripe = await stripeSecret(env), ev = await getSetting(env, "stripe_last_event");
    return {
      title: "Settings", nav: "settings", slim: true,
      body: `${who.owner ? `<div class="card" id="people"><h2>Admin people</h2><p class="muted">Give someone their own admin password. You can remove it any time.</p>
        ${people.length ? table(["Name", "Added", ["", "r"]], people.map((p) => [`<b>${esc(p.name)}</b>`, shortDate(p.created_at), `<form method="post" action="/admin/people" data-sure="Remove ${esc(p.name)} from the admin?"><input type="hidden" name="remove" value="${p.id}"><button class="btn bad">Remove</button></form>`])) : ""}
        <form method="post" action="/admin/people" class="fr" style="margin-top:12px"><input type="text" name="name" placeholder="Name, e.g. Kevin" required maxlength="40" aria-label="Name"><button class="btn pri">Add admin</button></form></div>` : ""}
      <div class="card" id="stripe"><div class="ch"><h2>Stripe orders</h2>${stripe ? `<span class="pill ok">Connected</span>` : `<span class="pill warn">Not connected</span>`}</div>
        <p class="muted">${stripe ? `Paid orders appear by themselves. ${ev ? `Last message from Stripe: ${esc(ev)}.` : "No messages from Stripe yet."}` : "In Stripe, add a webhook to <b>https://storypips.com/api/stripe/webhook</b> for the event <b>checkout.session.completed</b>. Then paste its signing secret here."}</p>
        <form method="post" action="/admin/orders" class="fr"${stripe ? ` data-sure="Replace the Stripe secret that works now?"` : ""}><input type="hidden" name="action" value="whsec"><input type="password" name="whsec" placeholder="whsec_..." autocomplete="off" required aria-label="Stripe signing secret"><button class="btn">${stripe ? "Replace" : "Save"}</button></form></div>
      <div class="card"><h2>Backups</h2><p class="muted">Every night, by itself. ${last ? `Last backup: ${esc(last)}.` : "No backup has run yet."}</p><form method="post" action="/admin/backup"><button class="btn">Run a backup now</button></form></div>
      <div class="card"><h2>Sign out</h2><p class="muted">Signed in as ${esc(who.name)} on this device.</p><form method="post" action="/admin/logout"><button class="btn">Sign out</button></form></div>`,
    };
  });
}

async function adminCreatePacks(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const f = await req.formData();
  const size = [5, 10, 20].includes(parseInt(f.get("size"), 10)) ? parseInt(f.get("size"), 10) : 10;
  const count = Math.min(500, Math.max(1, parseInt(f.get("count") || "1", 10)));
  const batch = String(f.get("batch") || "").trim().slice(0, 60) || new Date().toISOString().slice(0, 10);
  const t = now();
  const stmts = [];
  const made = new Set();
  while (made.size < count) made.add(randCode(8));
  for (const code of made) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO packs (code, size, batch, created_at) VALUES (?,?,?,?)").bind(code, size, batch, t));
  for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
  return redirect(`/admin/cards?batch=${encodeURIComponent(batch)}`);
}

async function adminCards(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const batch = url.searchParams.get("batch") || "";
  const one = normPack(url.searchParams.get("code") || "");
  const { results: packs } = one
    ? await env.DB.prepare("SELECT * FROM packs WHERE code = ?").bind(one).all()
    : await env.DB.prepare("SELECT * FROM packs WHERE COALESCE(batch,'') = ? ORDER BY created_at, code").bind(batch).all();
  const app = esc(env.APP_NAME || "Story Pips");
  const origin = url.origin;
  if (url.searchParams.get("style") === "labels") return codeLabels(packs, batch, origin.replace(/^http:\/\/(?!localhost)/, "https://"), app);
  const cards = packs.map((p) => `
    <div class="pc">
      <div class="pc-l">
        <div class="pc-brand">${HEART(18, "#1F3A5F", "logo")}${app}</div>
        <div class="pc-sub">${p.size} tags · Every page has a story</div>
        <ol>
          <li>Stick a tag on your page</li>
          <li>Tap it with your phone</li>
          <li>Enter this code once, then record</li>
        </ol>
        <div class="pc-code">${fmtPack(p.code)}</div>
      </div>
      <div class="pc-r"><div class="qr" data-url="${esc(origin)}/start"></div><div class="pc-scan">scan, then type your code</div></div>
    </div>`).join("");
  const page = `<!doctype html><html><head><meta charset="utf-8"><title>Pack cards · ${esc(batch)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Mulish:wght@300;400;700;900&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
  <style>
  :root{--teal:#1F3A5F;--orange:#B08A3E;--green:#5E7A66;--purple:#3F5A4A}
  body{font-family:Mulish,sans-serif;margin:0;padding:20px;color:#3b3f45}
  .bar{margin-bottom:16px}.bar button{font:700 15px Mulish;padding:10px 18px;border-radius:99px;border:0;background:var(--teal);color:#fff;cursor:pointer}
  .sheet{display:grid;grid-template-columns:repeat(2,3.5in);gap:0;justify-content:start}
  .pc{width:3.5in;height:2in;border:1px dashed #ccc;padding:.16in;display:flex;gap:.12in;box-sizing:border-box;page-break-inside:avoid}
  .pc-l{flex:1;display:flex;flex-direction:column;min-width:0}
  .pc-brand{display:flex;align-items:center;gap:6px;font-weight:700;font-size:12pt}
  .logo{display:inline-block;vertical-align:middle}
  .logo{flex:none;display:block}
  .pc-sub{font-size:7pt;color:#7a7f87;margin:1px 0 4px}
  ol{margin:0;padding-left:13px;font-size:7.5pt;line-height:1.35}
  .pc-code{margin-top:auto;font-weight:700;font-size:15pt;letter-spacing:2px;color:#152A46}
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

// Avery 5160 / 8160 address labels: 30 per letter sheet, 2.625in x 1in.
function codeLabels(packs, batch, origin, app) {
  const labels = packs.map((p) => `
    <div class="lb"><div class="qr" data-url="${esc(origin)}/start"></div>
      <div class="tx"><div class="br">${app} · ${p.size} stories</div><div class="cd">${fmtPack(p.code)}</div><div class="sm">Your pack code</div></div></div>`).join("");
  const page = `<!doctype html><html><head><meta charset="utf-8"><title>Code labels · ${esc(batch)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Mulish:wght@400;800&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
  <style>
  @page{size:letter;margin:0}
  body{font-family:Mulish,sans-serif;margin:0;color:#33373d}
  .bar{padding:14px 20px;font-size:14px}.bar button{font:800 15px Mulish;padding:10px 18px;border-radius:99px;border:0;background:#1F3A5F;color:#fff;cursor:pointer}
  .sheet{width:8.5in;padding:.5in .1875in 0;box-sizing:border-box;display:grid;grid-template-columns:repeat(3,2.625in);grid-auto-rows:1in;column-gap:.125in}
  .lb{width:2.625in;height:1in;box-sizing:border-box;padding:.1in .12in;display:flex;align-items:center;gap:.1in;overflow:hidden}
  .lb:nth-child(30n){page-break-after:always}
  .qr svg{width:.78in;height:.78in;display:block}
  .tx{min-width:0}.br{font-size:7.5pt;font-weight:800}.cd{font-size:15pt;font-weight:800;letter-spacing:1.5px;color:#152A46;line-height:1.15}.sm{font-size:6.5pt;color:#7a7f87}
  @media screen{.lb{outline:1px dashed #ddd}}
  @media print{.bar{display:none}}
  </style></head><body>
  <div class="bar"><b>${packs.length} code labels</b> · batch "${esc(batch)}" · <button onclick="print()">Print</button> Avery 5160 or 8160 (30 per sheet). Print at 100% / Actual size.</div>
  <div class="sheet">${labels}</div>
  <script>document.querySelectorAll('.qr').forEach(el=>{const q=qrcode(0,'M');q.addData(el.dataset.url);q.make();el.innerHTML=q.createSvgTag({cellSize:3,margin:0,scalable:true})})</script>
  </body></html>`;
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function adminPacksCsv(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const { results } = await env.DB.prepare("SELECT p.code, p.size, p.batch, p.serial, p.created_at, (SELECT COUNT(*) FROM tags t WHERE t.pack_code=p.code) AS used FROM packs p ORDER BY created_at, code").all();
  const rows = [["serial_number", "pack_code", "size", "batch", "used", "qr_url_same_on_every_card", "created"]].concat(
    results.map((r) => [r.serial || "", fmtPack(r.code), r.size, r.batch || "", r.used, `${url.origin}/start`, new Date(r.created_at).toISOString()]));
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


/* ---------------- home-screen icon ---------------- */

function manifest(env) {
  const app = env.APP_NAME || "Story Pips";
  // display "browser" keeps the home-screen shortcut in the normal browser, so the
  // pack sign-in is shared with what opens when someone taps a tag.
  return new Response(JSON.stringify({
    name: app, short_name: app, start_url: "/pack", display: "browser",
    background_color: "#F6EFE3", theme_color: "#1F3A5F",
    icons: [{ src: "/icon-180.png", sizes: "180x180", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  }), { headers: { "Content-Type": "application/manifest+json" } });
}
function icon(b64, type = "image/png") {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Response(bin, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
}
function sitemap(env) {
  const base = `https://${env.CANONICAL_HOST || "storypips.com"}`;
  const paths = ["/", "/shop", "/how-it-works", "/ideas", "/gifts", "/faq", "/gallery", ...INDUSTRIES.map((i) => `/for/${i.slug}`), "/help", "/privacy", "/terms", "/shipping"];
  const day = "2026-12-26";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${base}${p}</loc><lastmod>${day}</lastmod><priority>${p === "/" ? "1.0" : /^\/(for\/|shop|how|ideas|gifts)/.test(p) ? "0.8" : "0.4"}</priority></url>`).join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml" } });
}
const ICON_180 = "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";
const ICON_512 = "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";

/* ---------------- bulk (one story on many stickers) ---------------- */
// A bulk order is a pack with one sticker id. Every sticker in the order is written with the same
// URL (/t/<id>), so they all play the one recording, and changing it updates every sticker at once.
async function ensureBulk(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS bulk_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL,
    name TEXT, email TEXT, qty TEXT, use TEXT, needed TEXT, notes TEXT)`).run();
}

async function adminCreateBulk(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  const f = await req.formData();
  const name = String(f.get("name") || "").trim().slice(0, 60) || "Bulk order";
  const qty = Math.min(100000, Math.max(1, parseInt(f.get("qty") || "100", 10) || 100));
  const code = randCode(8), id = "B" + randCode(9), t = now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO packs (code, size, batch, created_at, serial) VALUES (?,?,?,?,?)").bind(code, 1, `Bulk: ${name} x${qty}`, t, `BULK-${id.slice(1)}`),
    env.DB.prepare("INSERT INTO tags (id, pack_code, title, plays, created_at, updated_at) VALUES (?,?,?,0,?,?)").bind(id, code, name, t, t),
  ]);
  const o = url.origin;
  return adminPage(req, env, () => ({ title: "Bulk order made", nav: "bulk", back: "/admin/bulk", slim: true, body: `
    <div class="card"><table>
      <tr><td>Customer</td><td><b>${esc(name)}</b></td></tr>
      <tr><td>Stickers</td><td><b>${qty.toLocaleString("en-US")}</b></td></tr>
      <tr><td>Pack code</td><td><b>${fmtPack(code)}</b></td></tr>
    </table></div>
    <div class="card"><h2>1. Send the customer this link</h2>
      <p class="small muted">It signs them in so they can record or upload their one story. They can change it anytime.</p>
      <p><code>${esc(o)}/p/${code}</code></p>
      <p class="small muted">Then they tap the story on their page (or open <code>${esc(o)}/t/${id}/record</code>).</p></div>
    <div class="card"><h2>2. Write every sticker with this same URL</h2>
      <p><code>${esc(o)}/t/${id}</code></p>
      <p class="small muted">Plain URL, no UID mirror. In NXP TagWriter, save it as a dataset and use "write multiple" for the whole run, or give it to the factory to encode on every tag.</p></div>
    <a class="btn" href="/admin/bulk">Done</a>` }));
}

async function adminBulkCsv(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureBulk(env);
  const { results } = await env.DB.prepare("SELECT * FROM bulk_requests ORDER BY created_at").all();
  return csv([["created", "name", "email", "quantity", "use", "needed_by", "notes"]].concat(results.map((r) => [new Date(r.created_at).toISOString(), r.name, r.email, r.qty, r.use, r.needed, r.notes])), "bulk-requests.csv");
}

async function adminWaitlistCsv(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureSubscribers(env); // the export leaves out anyone who unsubscribed
  const { results } = await env.DB.prepare("SELECT email, interest, created_at FROM waitlist WHERE email NOT IN (SELECT email FROM subscribers WHERE unsubscribed_at IS NOT NULL) ORDER BY created_at").all();
  return csv([["email", "interest", "signed_up"]].concat(results.map((r) => [r.email, r.interest, new Date(r.created_at).toISOString()])), "waitlist.csv");
}


/* ---------------- settings helpers ---------------- */
async function getSetting(env, key) {
  try { const r = await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first(); return r ? r.value : null; } catch { return null; }
}
async function setSetting(env, key, value) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)").run();
  await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind(key, String(value)).run();
}

/* ---------------- backups ---------------- */
// Copies any audio not yet in the backup bucket, and saves a JSON export of the database.
async function runBackup(env) {
  if (!env.BACKUP) return { copied: 0 };
  let copied = 0, cursor;
  do {
    const list = await env.AUDIO.list({ cursor, limit: 500 });
    for (const o of list.objects) {
      if (await env.BACKUP.head(o.key)) continue;
      const obj = await env.AUDIO.get(o.key);
      if (!obj) continue;
      await env.BACKUP.put(o.key, obj.body, { httpMetadata: obj.httpMetadata });
      copied++;
    }
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
  const dump = {};
  for (const t of ["packs", "tags", "orders", "waitlist", "subscribers", "settings"]) {
    try { dump[t] = (await env.DB.prepare(`SELECT * FROM ${t}`).all()).results; } catch { dump[t] = null; }
  }
  if (dump.settings) dump.settings = dump.settings.filter((r) => r.key !== "admin_token_sha256" && r.key !== "stripe_whsec");
  const day = new Date().toISOString().slice(0, 10);
  await env.BACKUP.put(`db/${day}.json`, JSON.stringify(dump), { httpMetadata: { contentType: "application/json" } });
  const when = new Date().toLocaleString("en-US", { timeZone: "America/Phoenix" }) + " (Arizona time)";
  await setSetting(env, "last_backup", `${when}, ${copied} new recording${copied === 1 ? "" : "s"} copied`);
  return { copied };
}

/* ---------------- orders ---------------- */
async function ensureOrders(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL, name TEXT, email TEXT, address TEXT,
    size INTEGER NOT NULL, pack_code TEXT, status TEXT NOT NULL DEFAULT 'new', tracking TEXT, notes TEXT, shipped_at INTEGER)`).run();
  try { await env.DB.prepare("ALTER TABLE orders ADD COLUMN stripe_id TEXT").run(); } catch {}
  try { await env.DB.prepare("ALTER TABLE orders ADD COLUMN amount_cents INTEGER").run(); } catch {}
}

/* ---------------- Stripe: paid checkouts become orders automatically ----------------
   Stripe sends checkout.session.completed to /api/stripe/webhook. The signing secret (whsec_...) comes from
   the STRIPE_WEBHOOK_SECRET secret or, if that isn't set, from the admin Orders page (saved in settings). */
async function stripeSecret(env) { return env.STRIPE_WEBHOOK_SECRET || (await getSetting(env, "stripe_whsec")) || ""; }

async function stripeVerify(body, header, secret) {
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(",").map((x) => x.split("=")).filter((x) => x.length === 2 && x[0] !== "v1"));
  const sigs = header.split(",").filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  const t = parseInt(parts.t, 10);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 600) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((sig) => sig.length === hex.length && [...sig].reduce((d, c, i) => d | (c.charCodeAt(0) ^ hex.charCodeAt(i)), 0) === 0);
}

function packsForAmount(env, cents) {
  const set = parseFloat(env.PRICE_SET || "34.99");
  for (const [n, pr] of [[2, env.PRICE_SET2 || "59.99"], [3, env.PRICE_SET3 || "84.99"]]) if (Math.round(parseFloat(pr) * 100) === cents) return n;
  for (let n = 1; n <= 5; n++) if (Math.round(set * n * 100) === cents) return n;
  const tiers = [[1, env.PRICE_10 || "24.99"], [2, env.PRICE_20 || "44.99"], [3, env.PRICE_30 || "59.99"]];
  for (const [n, price] of tiers) if (Math.round(parseFloat(price) * 100) === cents) return n;
  return 1;
}

async function stripeWebhook(req, env) {
  const body = await req.text();
  if (!(await stripeVerify(body, req.headers.get("Stripe-Signature"), await stripeSecret(env)))) return new Response("bad signature", { status: 400 });
  let ev; try { ev = JSON.parse(body); } catch { return new Response("bad json", { status: 400 }); }
  await setSetting(env, "stripe_last_event", `${ev.type} at ${new Date().toISOString()}`);
  if (ev.type !== "checkout.session.completed") return new Response("ignored");
  const ss = ev.data && ev.data.object || {};
  if (ss.payment_status && ss.payment_status !== "paid") return new Response("not paid");
  await ensureOrders(env);
  if (await env.DB.prepare("SELECT 1 FROM orders WHERE stripe_id = ? LIMIT 1").bind(ss.id).first()) return new Response("duplicate");
  const cd = ss.customer_details || {};
  const ship = (ss.collected_information && ss.collected_information.shipping_details) || ss.shipping_details || {};
  const a = ship.address || cd.address || {};
  const name = ship.name || cd.name || "";
  const address = [name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(" "), a.country && a.country !== "US" ? a.country : ""].filter(Boolean).join("\n");
  const gift = (ss.custom_fields || []).map((f) => (f.text && f.text.value) || "").filter(Boolean).join(" / ");
  const n = packsForAmount(env, ss.amount_subtotal);
  const paid = ((ss.amount_total || 0) / 100).toFixed(2);
  const total = ss.amount_total || 0, share = Math.floor(total / n);
  for (let i = 1; i <= n; i++) {
    const cents = i === 1 ? total - share * (n - 1) : share;
    const pack = await nextFreePack(env, 10);
    const notes = [`Stripe: $${paid} paid`, n > 1 ? `pack ${i} of ${n}` : "", cd.phone ? `Phone ${cd.phone}` : "", gift ? `Gift message: ${gift}` : ""].filter(Boolean).join(" · ");
    await env.DB.prepare("INSERT INTO orders (created_at, name, email, address, size, pack_code, notes, stripe_id, amount_cents) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(now(), name.slice(0, 120), String(cd.email || "").slice(0, 200), address.slice(0, 500), 10, pack ? pack.code : null, notes.slice(0, 300), ss.id, cents).run();
  }
  return new Response("ok");
}

async function nextFreePack(env, size) {
  return env.DB.prepare(`SELECT code FROM packs p WHERE size = ? AND merged_into IS NULL AND COALESCE(batch,'') NOT IN ('Test packs','qa-test','Demo')
    AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.pack_code = p.code)
    AND NOT EXISTS (SELECT 1 FROM tags t WHERE t.pack_code = p.code)
    ORDER BY created_at, code LIMIT 1`).bind(size).first();
}

async function freePacks(env, size) {
  return (await env.DB.prepare(`SELECT COUNT(*) n FROM packs p WHERE size=? AND merged_into IS NULL AND COALESCE(batch,'') NOT IN ('Test packs','qa-test','Demo') AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.pack_code=p.code) AND NOT EXISTS (SELECT 1 FROM tags t WHERE t.pack_code=p.code)`).bind(size).first()).n;
}
// A checkout for 2 or 3 sets is saved as one row per set, all with the same stripe_id.
const CHECKOUT = "COALESCE(stripe_id, 'm' || id)";
const orderTable = (rows) => table(["Order", "Date", "Customer", "Item", ["Paid", "r"], "Status"], rows.map((o) => [`<a class="k" href="/admin/orders/${o.id}">#${o.id}</a>`, shortDate(o.created_at), esc(o.name || o.email || "No name"), itemName(o.size), o.amount_cents ? usd(o.amount_cents) : `<span class="muted">Not set</span>`, orderPill(o)]), "go");

async function adminOrders(req, env) {
  return adminPage(req, env, async ({ url, open }) => {
    const show = ["open", "shipped"].includes(url.searchParams.get("show")) ? url.searchParams.get("show") : "", q = (url.searchParams.get("q") || "").trim().slice(0, 80), pg = Math.max(1, parseInt(url.searchParams.get("page"), 10) || 1);
    const where = [], bind = [];
    if (show) where.push(show === "open" ? "status != 'shipped'" : "status = 'shipped'");
    if (q) {
      const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`, id = /^#?\d+$/.test(q) ? parseInt(q.replace("#", ""), 10) : -1;
      where.push(`(id = ? OR ${["name", "email", "address", "tracking", "notes"].map((c) => `${c} LIKE ? ESCAPE '\\'`).join(" OR ")} OR pack_code = ?)`);
      bind.push(id, like, like, like, like, like, normPack(q));
    }
    const { results } = await env.DB.prepare(`SELECT * FROM orders ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${show === "open" ? "created_at, id" : "created_at DESC, id DESC"} LIMIT ${PAGE + 1} OFFSET ${(pg - 1) * PAGE}`).bind(...bind).all();
    const tab = (k, l) => `<a href="/admin/orders?${new URLSearchParams({ ...(k && { show: k }), ...(q && { q }) }).toString().replace(/&/g, "&amp;")}"${k === show ? ' aria-current="page"' : ""}>${l}</a>`;
    return {
      title: "Orders", nav: "orders", q, actions: `<a class="btn pri" href="/admin/orders/new">Add order</a>`,
      body: `<div class="card flush"><div class="tabs">${tab("", "All")}${tab("open", `To ship${open ? ` (${open})` : ""}`)}${tab("shipped", "Shipped")}</div>
        ${q ? `<div class="in">Results for <b>${esc(q)}</b>. <a href="/admin/orders">Clear search</a></div>` : ""}
        ${results.length ? orderTable(results.slice(0, PAGE)) + pager(url, pg, results.length > PAGE)
          : q ? empty("No matching orders", "Try a name, an email, or an order number.") : show === "open" ? empty("Nothing to ship", "You're all caught up.") : show ? empty("Nothing shipped yet", "Orders move here when you mark them shipped.")
          : empty("No orders yet", env.PRELAUNCH === "1" ? "The website is collecting emails for now. Orders appear here once it starts selling." : "Paid Stripe orders appear here by themselves.", `<a class="btn" href="/admin/orders/new">Add an order by hand</a>`)}</div>
      <p class="muted sm">Pack codes ready for new orders: ${num(await freePacks(env, 10))} for keepsake sets, ${num(await freePacks(env, 20))} for 20 packs.</p>`,
    };
  });
}

async function adminOrderNew(req, env) {
  return adminPage(req, env, async () => ({
    title: "Add order", nav: "orders", back: "/admin/orders", slim: true,
    body: `<div class="card"><p class="muted">For a sale that didn't come through Stripe, like in person or Venmo. A pack code is assigned by itself.</p>
      <form method="post" action="/admin/orders"><input type="hidden" name="action" value="add">
      <div class="fr f"><div><label for="oz">Item</label><select id="oz" name="size"><option value="10">Keepsake set</option><option value="20">20 pack</option><option value="5">Test pack (5)</option></select></div><div><label for="op">Amount paid ($)</label><input id="op" type="text" name="paid" inputmode="decimal" placeholder="${esc(env.PRICE_SET || "34.99")}"></div></div>
      <div class="f"><label for="on">Name</label><input id="on" type="text" name="name" required></div><div class="f"><label for="oe">Email</label><input id="oe" type="email" name="email"></div>
      <div class="f"><label for="oa">Shipping address</label><textarea id="oa" name="address" rows="4"></textarea></div><div class="f"><label for="ot">Notes</label><input id="ot" type="text" name="notes" placeholder="e.g. paid by Venmo"></div>
      <button class="btn pri">Add order</button></form></div>`,
  }));
}

async function adminOrderPage(req, env, id) {
  return adminPage(req, env, async () => {
    const o = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first();
    if (!o) return { title: "Order not found", nav: "orders", back: "/admin/orders", status: 404, body: `<div class="card">${empty("There's no order with that number", "It may have been typed wrong.")}</div>` };
    const mates = o.stripe_id ? (await env.DB.prepare("SELECT id FROM orders WHERE stripe_id = ? AND id != ? ORDER BY id").bind(o.stripe_id, id).all()).results : [];
    const stories = o.pack_code ? (await env.DB.prepare("SELECT COUNT(*) n FROM tags WHERE pack_code = ? AND audio_key IS NOT NULL").bind(o.pack_code).first()).n : 0;
    const act = (a) => `<input type="hidden" name="action" value="${a}"><input type="hidden" name="id" value="${o.id}">`;
    return {
      title: `Order #${o.id}`, tag: orderPill(o), nav: "orders", back: "/admin/orders",
      body: `<div class="g2"><div>
        <div class="card"><h2>${itemName(o.size)}</h2><dl class="kv"><dt>Ordered</dt><dd>${dateTime(o.created_at)}</dd><dt>Paid</dt><dd>${o.amount_cents ? usd(o.amount_cents) : "Not set"}</dd>
          <dt>Pack code</dt><dd>${o.pack_code ? `${esc(fmtPack(o.pack_code))} · <a href="/admin/cards?code=${o.pack_code}" target="_blank" rel="noopener">Print card</a>` : `None left. <a href="/admin/packs">Make more</a>`}</dd><dt>Stories recorded with this pack</dt><dd>${stories}</dd></dl>
          ${mates.length ? `<p class="muted" style="margin-top:12px">Same checkout, ships together: ${mates.map((m) => `<a href="/admin/orders/${m.id}">#${m.id}</a>`).join(", ")}</p>` : ""}</div>
        <div class="card"><h2>Shipping</h2>${o.status === "shipped" ? `<p>Shipped ${shortDate(o.shipped_at)}${o.tracking ? `. Tracking: <b>${esc(o.tracking)}</b>` : ". No tracking number saved."}</p><form method="post" action="/admin/orders" data-sure="Move this order back to To ship?">${act("unship")}<button class="btn">Undo</button></form>`
          : `<form method="post" action="/admin/orders">${act("ship")}<label for="tr">Tracking number (optional)</label><div class="fr"><input id="tr" type="text" name="tracking" maxlength="80"><button class="btn pri">Mark shipped</button></div></form><p class="muted sm" style="margin-top:10px">This doesn't email the customer.</p>`}</div>
      </div><div>
        <div class="card"><h2>Customer</h2><p><b>${esc(o.name || "No name")}</b>${o.email ? `<br><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : ""}</p>
          <div class="ch"><h3 style="margin:0">Ship to</h3>${o.address ? `<button type="button" class="btn" data-copy="${esc(o.address)}">Copy</button>` : ""}</div><p class="pre">${esc(o.address || "No address")}</p></div>
        <div class="card"><h2>Notes</h2><p class="pre${o.notes ? "" : " muted"}">${esc(o.notes || "No notes")}</p></div></div></div>`,
    };
  });
}

async function adminOrderAction(req, env) {
  const url = new URL(req.url);
  if (!(await adminOk(req, env, url))) return denied(env);
  await ensureOrders(env);
  const f = await req.formData();
  let back = `/admin/orders`;
  const id = parseInt(f.get("id"), 10) || 0;
  if (f.get("action") === "add") {
    const size = [5, 10, 20].includes(parseInt(f.get("size"), 10)) ? parseInt(f.get("size"), 10) : 10;
    const pack = await nextFreePack(env, size);
    const paid = Math.round(parseFloat(String(f.get("paid") || "").replace(/[$,\s]/g, "")) * 100);
    await env.DB.prepare("INSERT INTO orders (created_at, name, email, address, size, pack_code, notes, amount_cents) VALUES (?,?,?,?,?,?,?,?)")
      .bind(now(), String(f.get("name") || "").slice(0, 120), String(f.get("email") || "").slice(0, 200), String(f.get("address") || "").slice(0, 500), size, pack ? pack.code : null, String(f.get("notes") || "").slice(0, 300), Number.isFinite(paid) && paid > 0 ? paid : null).run();
    back += "?done=added";
  } else if (f.get("action") === "whsec") {
    const v = String(f.get("whsec") || "").trim();
    const ok = /^whsec_[A-Za-z0-9]+$/.test(v);
    if (ok) await setSetting(env, "stripe_whsec", v);
    back = `/admin/settings?done=${ok ? "stripe" : "badstripe"}`;
  } else if (f.get("action") === "ship") {
    await env.DB.prepare("UPDATE orders SET status='shipped', shipped_at=?, tracking=? WHERE id=?")
      .bind(now(), String(f.get("tracking") || "").slice(0, 80), id).run();
    back += `/${id}?done=shipped`;
  } else if (f.get("action") === "unship") {
    await env.DB.prepare("UPDATE orders SET status='new', shipped_at=NULL WHERE id=?").bind(id).run();
    back += `/${id}?done=unshipped`;
  }
  return redirect(back);
}

/* ---------------- tag-writing helper ---------------- */
function adminEncode(req, env) {
  return adminPage(req, env, ({ url }) => {
    const origin = `https://${env.CANONICAL_HOST || url.host}`;
    return { title: "Write tags", nav: "encode", back: "/admin/coins", slim: true, body: `
      <p class="muted">Each sticker needs its own address. Copy it, write it with NFC Tools, then tap Next.</p>
      <div class="card" style="text-align:center">
        <p class="sm muted" style="margin:0">Tag <b id="n">1</b></p>
        <p id="u" style="font-size:22px;font-weight:700;word-break:break-all;margin:10px 0 18px"></p>
        <button class="btn pri" id="copy">Copy address</button>
                <button class="btn" id="next">Next tag</button>
        <p id="copied" hidden style="margin-top:12px">Copied</p>
      </div>
      <div class="card"><h2>In NFC Tools (iPhone or Android)</h2>
        <ol>
          <li><div>Tap <b>Write</b>, then <b>Add a record</b>, then <b>URL / URI</b>.</div></li>
          <li><div>Paste the address and tap <b>OK</b>.</div></li>
          <li><div>Tap <b>Write</b> and hold your phone on a blank sticker.</div></li>
          <li><div>Tap the sticker to test it. You should see "This tag is ready for a story."</div></li>
        </ol>
        <p class="sm muted">Leave tags unlocked while testing. Lock them in NFC Tools (Other, Lock tag) only right before shipping. Locking can't be undone.</p>
      </div>
      <script>
        const A="${ALPHABET}",O=${JSON.stringify(origin)};let n=1;
        function code(){const b=crypto.getRandomValues(new Uint8Array(7));return [...b].map(x=>A[x%A.length]).join("")}
        function show(){document.getElementById('u').textContent=O+'/t/'+code();document.getElementById('n').textContent=n;document.getElementById('copied').hidden=true}
        document.getElementById('copy').onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('u').textContent)}catch(e){const r=document.createRange();r.selectNode(document.getElementById('u'));getSelection().removeAllRanges();getSelection().addRange(r);document.execCommand('copy')}document.getElementById('copied').hidden=false};
        document.getElementById('next').onclick=()=>{n++;show()};show();
      </script>` };
  });
}

const FAV_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1F3A5F"/><g fill="#F6EFE3"><rect x="11.1" y="22" width="4.6" height="16.0" rx="2.3"/><rect x="17.3" y="15" width="4.6" height="27.5" rx="2.3"/><rect x="23.5" y="13" width="4.6" height="34.0" rx="2.3"/><rect x="29.7" y="18" width="4.6" height="33.5" rx="2.3"/><rect x="35.9" y="13" width="4.6" height="34.0" rx="2.3"/><rect x="42.1" y="15" width="4.6" height="27.5" rx="2.3"/><rect x="48.3" y="22" width="4.6" height="16.0" rx="2.3"/></g></svg>`;
const FAV_32 = "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADTklEQVR4AexVW0iTYRh+/n8qlgcssFAwTYOwNbSi8BCFZIUaRZdeWFGgdKLEC8tBaWREQlcRFUFlFBTY6cKyujULtAw1QrvQDouJ6WzqmJv/3/d+c3POz/2bOq/62ft97+F5n/fh+w+T4XVVp2TGGfXZNcb1OU1GQ47ZaMhVF8YYF3EybprhNRIeAVWG3ILxmKguyPI5SNIuQFqBBbsYF3EybppBs9zUXECVPnu3BDQyS3QXQrXTDGaNbhHyGcPWZZDkO6Ea6If3dvW67OWyTlEPShIS/ABDUmKnkOiQ5AMyJDUrJBMCIWWzZYYLSkBmUR5SNxtY2/Qf5TIKtk9PakdZMnvik/3hdGFh2LhvJ1ZlpGPlmmQUVZZhf/Vp6MLDPW2Eodyes0c5hrDUQ3kPSORIUrIsynvnUjbpUVBxBHuNxxAZHcVLkTFR0IXpuE+LLiIclCOfMISlHuqlnD/TFBAZE8373TsPJpfSe3UovVs3GU1tS2LdPS7BU5WZnqaAmS2uTEJ6GuJXJyE+NQmJzHdlg1+FAoiw/MUt5JUVz8pot456ajbriMf3dfJPlIC4iNO3RrFQwNptW7A0Lhb6HTmEmZfp83M5V1rWBiGPUIBt2MrBznEH3+ez2EfGePv4mI3vvotQgC8olPF/AcITUBSFn7o6ufNgjouqqrxTVVw7D7wWoYBvLZ8w0PcLrU+avKBzc1sbXnGu7uY2IYFQwOCP37hZUoG2Z2+ETcEkiYO4LCazsE0owBtp7umFw2ZH3+cv3mm//s/Obt5j7unzi6OipgC6FdeLT6HBeJXwAdmjyiugHurVatAUQAQjgxYoExOgneIx9qFyOpzkcnPaHRgdGgY9cH/7B6ZhOcDPEpAAd/+f7yY8KL+I+uPnoXq9IeTfP1mDh6w2ZOpHMFdQAoi4t60TJMT9iaUc+ZTr/dhFYVAms2MTP54aNHQ73l6rBxkdvwZcWKbZdALtwmoAyQ+PG0EWAHQ2SLsMCXMWgPlebLasOJQbjMfCbLF/FpotX/76vpc90ocXezqgHqLZMg2u7Wx5yv4qCpmZKA6l0QxmhbUd757THC6AnEsdzS8jrKN6KMoFqOprpjC4F5pIBOZKqf2ck3HTDJrlygP/AAAA//9WcJvCAAAABklEQVQDAMSzSH4HSMtAAAAAAElFTkSuQmCC";

/* ---------------- admin stats ---------------- */
// Days are counted in Arizona time (UTC-7 all year, no daylight saving).
const AZ_MS = 7 * 3600 * 1000;
function azDay(ms) { return new Date(ms - AZ_MS).toISOString().slice(0, 10); }
const AZ_DAY_SQL = (col) => `date((${col} - ${AZ_MS}) / 1000, 'unixepoch')`;
async function ensureDaily(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS daily_stats (day TEXT NOT NULL, metric TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, metric))").run();
}
// A saved story from a real customer: leaves out every batch whose name starts with "Test", plus demo and QA packs, and test coins.
const REAL_STORY = `t.audio_key IS NOT NULL AND COALESCE(p.batch,'') NOT LIKE 'test%' AND COALESCE(p.batch,'') NOT IN ('qa-test','Demo') AND t.id NOT IN (SELECT code FROM tag_codes WHERE batch LIKE 'test%')`;
const usd = (c) => "$" + ((c || 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function adminStats(req, env) {
  return adminPage(req, env, async ({ url }) => {
    const n = pickDays(url), s = await daySeries(env, n), pre = env.PRELAUNCH === "1";
    const [k, fun, top, recorded] = (await env.DB.batch([
      env.DB.prepare(`SELECT (SELECT COUNT(DISTINCT ${CHECKOUT}) FROM orders) AS checkouts, (SELECT COUNT(*) FROM orders) AS sets, (SELECT COALESCE(SUM(amount_cents),0) FROM orders) AS rev,
        (SELECT COUNT(DISTINCT email) FROM waitlist) AS emails, (SELECT COALESCE(SUM(t.plays),0) FROM tags t JOIN packs p ON p.code = t.pack_code WHERE ${REAL_STORY}) AS plays,
        (SELECT COUNT(*) FROM tags t JOIN packs p ON p.code = t.pack_code WHERE ${REAL_STORY}) AS stories, (SELECT COALESCE(SUM(bytes),0) FROM tags WHERE audio_key IS NOT NULL) AS bytes`),
      // Packs that went out on an order, how many got a story, how many got 3 or more.
      env.DB.prepare(`SELECT COUNT(*) AS sold, COALESCE(SUM(c > 0),0) AS used, COALESCE(SUM(c >= 3),0) AS used3 FROM (SELECT (SELECT COUNT(*) FROM tags t WHERE t.pack_code = o.pack_code AND t.audio_key IS NOT NULL) c FROM orders o WHERE o.pack_code IS NOT NULL)`),
      env.DB.prepare(`SELECT t.title, t.plays FROM tags t JOIN packs p ON p.code = t.pack_code WHERE ${REAL_STORY} AND t.plays > 0 ORDER BY t.plays DESC LIMIT 10`),
      env.DB.prepare("SELECT interest, COUNT(*) n FROM waitlist GROUP BY interest ORDER BY n DESC LIMIT 12"),
    ])).map((r) => r.results), a = k[0], f = fun[0];
    const pct = (x) => (f.sold ? ` <span class="muted">(${Math.round((x / f.sold) * 100)}%)</span>` : "");
    return {
      title: "Analytics", nav: "stats", actions: rangePick(n, "/admin/stats"),
      body: `${metricChart("sales", s.days, salesMetrics(s, pre))}
      ${metricChart("use", s.days, [{ name: "Stories recorded", ...s.stories, none: "No customer stories in this period" }, { name: "Sets sold", ...s.sets, none: "No sets sold in this period" }])}
      <div class="g11"><div class="card"><h2>All time</h2><dl class="kv"><dt>Total sales</dt><dd>${usd(a.rev)}</dd><dt>Orders</dt><dd>${num(a.checkouts)}</dd><dt>Average order</dt><dd>${a.checkouts ? usd(a.rev / a.checkouts) : "No orders yet"}</dd><dt>Sets per order</dt><dd>${a.checkouts ? (a.sets / a.checkouts).toFixed(1) : "No orders yet"}</dd>
          <dt>Launch list</dt><dd>${num(a.emails)}</dd><dt>Customer stories</dt><dd>${num(a.stories)}</dd><dt>Plays of customer stories</dt><dd>${num(a.plays)}</dd><dt>Audio stored</dt><dd>${(a.bytes / 1048576).toFixed(1)} MB</dd></dl></div>
        <div class="card"><h2>Do customers use it?</h2>${f.sold ? `<dl class="kv"><dt>Packs sent out on orders</dt><dd>${num(f.sold)}</dd><dt>Recorded at least 1 story</dt><dd>${num(f.used)}${pct(f.used)}</dd><dt>Recorded 3 or more</dt><dd>${num(f.used3)}${pct(f.used3)}</dd></dl>` : `<p class="muted">After your first orders, this shows how many buyers record a story. A set nobody records on won't get recommended or bought again.</p>`}</div>
        <div class="card"><h2>Most played stories</h2>${top.length ? table(["Story", ["Plays", "r"]], top.map((t) => [esc(t.title || "Untitled"), num(t.plays)])) : `<p class="muted">No plays of customer stories yet.</p>`}</div>
        <div class="card"><h2>Where signups came from</h2>${recorded.length ? table(["Source", ["Signups", "r"]], recorded.map((w) => [esc(sourceName(w.interest)), num(w.n)])) : `<p class="muted">No signups yet.</p>`}</div></div>
      <p class="muted sm">Days are in Arizona time. Test, demo and QA packs are left out of stories. The daily play count includes test plays, and starts Dec 10, 2026.</p>`,
    };
  });
}
