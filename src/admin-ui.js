// The look of the admin: side menu, top bar, cards, tables and the line chart. Desktop first; on a phone
// the side menu becomes a drawer. No data access here: src/index.js reads the database and calls these.
import { HEART } from "./brand.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ICONS = {
  home: '<path d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z"/>',
  orders: '<path d="M4 4h12l1 7v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5z"/><path d="M3 11h4l1 2h4l1-2h4"/>',
  customers: '<circle cx="10" cy="7" r="3"/><path d="M4 17c.6-3.2 3-5 6-5s5.400 1.800 6 5"/>',
  list: '<rect x="3" y="5" width="14" height="10.500" rx="1.500"/><path d="m3.500 6.500 6.500 5 6.500-5"/>',
  chart: '<path d="M4 17V11M10 17V4M16 17V8"/>',
  packs: '<path d="m10 3 7 3.500v7L10 17l-7-3.500v-7z"/><path d="m3 6.500 7 3.500 7-3.500M10 10v7"/>',
  coins: '<circle cx="10" cy="10" r="7"/><path d="M7 9v2M10 7.500v5M13 9v2"/>',
  test: '<path d="M8 3v5l-4.300 7.300A1.200 1.200 0 0 0 4.700 17h10.600a1.200 1.200 0 0 0 1-1.700L12 8V3M7 3h6M6.300 12h7.400"/>',
  settings: '<circle cx="10" cy="10" r="2.500"/><path d="M10 3v2.500M10 14.500V17M3 10h2.500M14.500 10H17M5 5l1.800 1.800M13.200 13.200 15 15M15 5l-1.800 1.800M6.800 13.200 5 15"/>',
  store: '<path d="M4 9v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9M3 7l1.500-4h11L17 7a2.300 2.300 0 0 1-4.600 0 2.300 2.300 0 0 1-4.800 0A2.300 2.300 0 0 1 3 7z"/>',
  search: '<circle cx="9" cy="9" r="5"/><path d="m13 13 4 4"/>',
  menu: '<path d="M3 5.500h14M3 10h14M3 14.500h14"/>',
  back: '<path d="M12 4 6 10l6 6"/>',
};
export const icon = (n, size = 20) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ""}</svg>`;

const NAV = [
  ["home", "Home", "/admin", "home"],
  ["orders", "Orders", "/admin/orders", "orders", [["bulk", "Bulk requests", "/admin/bulk"]]],
  ["customers", "Customers", "/admin/customers", "customers"],
  ["list", "Launch list", "/admin/launch-list", "list"],
  ["stats", "Analytics", "/admin/stats", "chart"],
  ["", "Production"],
  ["packs", "Pack codes", "/admin/packs", "packs"],
  ["coins", "Coins", "/admin/coins", "coins", [["encode", "Write tags", "/admin/encode"]]],
  ["testing", "Testing", "/admin/testing", "test"],
];

const CSS = `
:root{--navy:#1F3A5F;--navy-d:#152A46;--gold:#B08A3E;--ink:#23282F;--muted:#5C646E;--line:#E3E1DC;--bg:#F3F1ED;--side:#EAE7E1;--card:#fff}
*{box-sizing:border-box}html,body{margin:0}
body{font:400 14px/1.5 Mulish,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased}
a{color:#1D4F91}a:hover{text-decoration:none}.ic{flex:none;display:block}
:focus-visible{outline:2px solid #2F6FBF;outline-offset:2px}
.skip{position:absolute;left:-999px}.skip:focus{left:10px;top:10px;z-index:99;background:#fff;padding:8px 12px}
.bar{position:fixed;z-index:30;top:0;left:0;right:0;height:56px;background:var(--navy-d);color:#fff;display:flex;align-items:center;gap:16px;padding:0 16px}
.bar .logo{display:flex;align-items:center;gap:9px;color:#fff;text-decoration:none;width:208px;font:italic 600 23px/1 "Cormorant Garamond",Georgia,serif;flex:none}
.bar form.find{flex:1;max-width:560px;margin:0 auto;position:relative}
.bar .find .ic{position:absolute;left:11px;top:9px;color:#C3CDDA;pointer-events:none}
.bar .find input{width:100%;height:38px;border-radius:10px;border:1px solid #4A5E7C;background:#22395A;color:#fff;font:inherit;padding:0 12px 0 40px}
.bar .find input::placeholder{color:#C3CDDA}.bar .me{display:flex;align-items:center;gap:9px;flex:none;font-weight:600}
.bar .me b{width:32px;height:32px;border-radius:9px;background:var(--gold);color:#20170A;display:grid;place-items:center}
.burger{display:none;background:none;border:0;color:#fff;padding:10px;margin:-6px;cursor:pointer}
.side{position:fixed;z-index:20;top:56px;bottom:0;left:0;width:240px;background:var(--side);border-right:1px solid var(--line);padding:12px 10px;display:flex;flex-direction:column;overflow-y:auto}
.side a{display:flex;align-items:center;gap:10px;color:#333A43;text-decoration:none;font-weight:600;padding:7px 10px;border-radius:8px;min-height:34px;margin-bottom:2px}
.side a:hover{background:#DFDBD3}.side a[aria-current]{background:#fff;color:var(--navy-d);box-shadow:0 1px 1px rgba(0,0,0,.08)}
.side a.sub{padding-left:40px;font-weight:400}.side a.sub[aria-current]{font-weight:600}
.side h2{font-size:12px;font-weight:700;color:var(--muted);margin:16px 10px 6px}.side .n{margin-left:auto;background:var(--navy);color:#fff;border-radius:9px;padding:0 8px;font-size:12px;line-height:20px}
.side .end{margin-top:auto;padding-top:16px}
main{margin:56px 0 0 240px;padding:24px 28px 64px}.pg{max-width:1120px;margin:0 auto}.pg.slim{max-width:760px}
.hd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}.hd h1{font-size:21px;line-height:1.3;margin:0;font-weight:700}.hd .act{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.hd .bk{color:var(--ink);display:grid;place-items:center;width:32px;height:32px;border-radius:8px}.hd .bk:hover{background:#E1DDD5}
.card{background:var(--card);border-radius:12px;box-shadow:0 0 0 1px rgba(30,35,45,.08),0 1px 2px rgba(30,35,45,.07);padding:16px;margin-bottom:16px;min-width:0}
.card h2{font-size:15px;line-height:1.4;margin:0 0 8px;font-weight:700}.card h3{font-size:14px;margin:18px 0 6px}.card p{margin:0 0 10px}.card>:last-child{margin-bottom:0}
.card.flush{padding:0;overflow:hidden}.card.flush>.in{padding:14px 16px}
.ch{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.muted{color:var(--muted)}.sm{font-size:13px}.num{font-variant-numeric:tabular-nums}
.g2{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;align-items:start}.g11{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:6px 13px;border-radius:8px;border:1px solid #CFCBC3;background:#fff;color:var(--ink);font:600 14px/1.3 Mulish,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap}
.btn:hover{background:#F6F4F0}.btn.pri{background:var(--navy);border-color:var(--navy);color:#fff}.btn.pri:hover{background:var(--navy-d)}.btn.bad{color:#A32020}
form{margin:0}label{display:block;font-weight:600;margin:0 0 4px}.f{margin-bottom:12px}.fr{display:flex;gap:12px;align-items:flex-end}.fr>*{flex:1;min-width:0}.fr>.btn{flex:none}
main input:not([type=hidden]),main select,main textarea{width:100%;min-height:36px;border:1px solid #8E949C;border-radius:8px;background:#fff;color:var(--ink);font:inherit;padding:6px 11px}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse}th{font-size:12.500px;font-weight:600;color:var(--muted);text-align:left;background:#F8F6F3;white-space:nowrap}
th,td{padding:10px 16px;border-bottom:1px solid #EDEAE5;vertical-align:middle}tr:last-child td{border-bottom:0}th.r,td.r{text-align:right;font-variant-numeric:tabular-nums}
.card:not(.flush) th,.card:not(.flush) td{padding-left:0}.card:not(.flush) th{background:none}
tr.go td:nth-child(2){white-space:nowrap}tr.go:hover td{background:#FAF8F5}tr.go a.k{font-weight:700;color:var(--ink);text-decoration:none}tr.go a.k:hover{text-decoration:underline}
.pill{display:inline-block;border-radius:8px;padding:1px 9px;font-size:12.500px;font-weight:600;white-space:nowrap;background:#E9E7E2;color:#474D55}.pill.warn{background:#FFE8B0;color:#5C4000}.pill.ok{background:#D3EFDC;color:#12492A}
.tabs{display:flex;gap:4px;padding:8px;border-bottom:1px solid #EDEAE5;flex-wrap:wrap;align-items:center}.tabs a{padding:5px 12px;border-radius:8px;color:#444B54;font-weight:600;text-decoration:none}.tabs a:hover{background:#F3F0EB}.tabs a[aria-current]{background:#E9E5DE;color:var(--ink)}
.tabs form{margin-left:auto;display:flex;gap:6px}.tabs input{min-width:230px}
.empty{text-align:center;padding:44px 20px;color:var(--muted)}.empty b{display:block;color:var(--ink);font-size:15px;margin-bottom:4px}.empty .btn{margin-top:14px}
.todo a,.todo div.i{display:flex;gap:12px;align-items:center;padding:12px 16px;border-top:1px solid #EDEAE5;color:var(--ink);text-decoration:none}.todo a:hover{background:#FAF8F5}.todo a::after{content:"›";margin-left:auto;font-size:20px;color:var(--muted)}.todo b{display:block}
.dot{width:9px;height:9px;border-radius:50%;background:#C98A00;flex:none}.dot.calm{background:#9AA1AA}
.flash{background:#E2F3E7;border:1px solid #A9D7B7;border-radius:10px;padding:10px 14px;margin-bottom:16px;font-weight:600;color:#12492A}
.flash.no{background:#FBE6E3;border-color:#E5B1AA;color:#7A1A12}
.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 18px;margin:0}.kv dt{color:var(--muted)}.kv dd{margin:0;text-align:right;font-weight:600}
.pre{white-space:pre-line}code{font-family:ui-monospace,Consolas,monospace;font-size:13px;background:#F4F1EC;border-radius:6px;padding:2px 6px;word-break:break-all}
.mt{display:grid;grid-template-columns:repeat(var(--c,4),minmax(0,1fr));gap:4px;padding:8px}
.mt button,.mt .t{text-align:left;background:none;border:0;border-radius:9px;padding:9px 12px;font:inherit;color:inherit}.mt button{cursor:pointer}.mt button:hover{background:#F6F4F0}.mt button[aria-pressed=true]{background:#EFECE6}
.mt .l{font-weight:600;font-size:13px;border-bottom:1px dotted #A9A59D;display:inline-block}.mt .v{display:block;font-size:20px;line-height:1.35;font-weight:700}.mt .d{font-size:12.500px;color:var(--muted)}
.plot{position:relative;padding:4px 16px 0}.plot svg{display:block;width:100%;height:230px;overflow:visible}.plot text{font:12px Mulish,sans-serif;fill:#5C646E}
.plot .none{position:absolute;inset:0 0 34px;display:grid;place-items:center;color:var(--muted);pointer-events:none}
.tip{position:absolute;z-index:3;pointer-events:none;background:#fff;border-radius:9px;box-shadow:0 2px 12px rgba(20,30,45,.22);padding:8px 11px;font-size:13px;white-space:nowrap}
.leg{display:flex;gap:18px;justify-content:center;padding:4px 16px 12px;font-size:13px;color:var(--muted)}.leg i{display:inline-block;width:18px;height:0;border-top:2px solid var(--navy);vertical-align:middle;margin-right:7px}.leg i.p{border-top:2px dashed #8E99A6}
details.tbl{border-top:1px solid #EDEAE5;padding:10px 16px}details.tbl summary{cursor:pointer;color:var(--muted)}details.tbl .tw{max-height:260px;overflow:auto;margin-top:8px}
.pgn{display:flex;gap:8px;justify-content:center;align-items:center;padding:12px}
.scrim{display:none}
@media(max-width:1000px){.g2,.g11{grid-template-columns:minmax(0,1fr)}}
@media(max-width:800px){.burger{display:block}.bar{gap:10px;padding:0 12px}.bar .logo{width:auto}.bar .logo span,.bar .me span{display:none}.side{transform:translateX(-100%);visibility:hidden;transition:transform .18s;width:270px}.nav .side{transform:none;visibility:visible}.nav .scrim{display:block;position:fixed;inset:56px 0 0;background:rgba(20,30,45,.45);z-index:15}
main{margin-left:0;padding:16px 12px 48px}.mt{grid-template-columns:repeat(2,minmax(0,1fr))}.side a,.btn{min-height:44px}main input:not([type=hidden]),main select,main textarea,.bar .find input{font-size:16px;min-height:44px}.bar .find .ic{top:12px}.tabs form{margin-left:0;width:100%}.tabs input{min-width:0}.fr.wrap{flex-wrap:wrap}.fr.wrap>*{flex-basis:100%}th,td{padding:10px 12px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;

// o: title, nav (menu key), who, open (orders to ship), body, actions, back, flash, slim, status
export function adminShell(env, o) {
  const cur = (k) => (k === o.nav ? ' aria-current="page"' : "");
  const nav = NAV.map(([k, label, href, ic, subs]) => (!k ? `<h2>${label}</h2>`
    : `<a href="${href}"${cur(k)}>${icon(ic)}${label}${k === "orders" && o.open ? `<span class="n" title="Orders to ship">${o.open}</span>` : ""}</a>`
      + (subs && (k === o.nav || subs.some((s) => s[0] === o.nav)) ? subs.map(([sk, sl, sh]) => `<a class="sub" href="${sh}"${cur(sk)}>${sl}</a>`).join("") : ""))).join("");
  const name = o.who?.name || "Admin";
  const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#152A46"><title>${esc(o.title)} · Story Pips admin</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&family=Mulish:wght@400;600;700&display=swap" rel="stylesheet"><style>${CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar"><button class="burger" type="button" aria-label="Menu" aria-expanded="false">${icon("menu", 22)}</button><a class="logo" href="/admin" aria-label="Admin home">${HEART(26, "#D9B565", "")}<span>Story Pips</span></a>
<form class="find" action="/admin/orders" role="search">${icon("search")}<input type="search" name="q" placeholder="Search orders" aria-label="Search orders by name, email or number" value="${esc(o.q || "")}"></form>
<div class="me"><b aria-hidden="true">${esc(name[0])}</b><span>${esc(name)}</span></div></header>
<nav class="side" aria-label="Admin">${nav}<div class="end"><a href="/" target="_blank" rel="noopener">${icon("store")}View website</a><a href="/admin/settings"${cur("settings")}>${icon("settings")}Settings</a></div></nav><div class="scrim"></div>
<main id="main"><div class="pg${o.slim ? " slim" : ""}">
<div class="hd">${o.back ? `<a class="bk" href="${esc(o.back)}" aria-label="Back">${icon("back")}</a>` : ""}<h1>${esc(o.title)}</h1>${o.tag || ""}${o.actions ? `<div class="act">${o.actions}</div>` : ""}</div>
${o.flash ? `<div class="flash${o.flashBad ? " no" : ""}" role="status">${esc(o.flash)}</div>` : ""}${o.body}</div></main>
<script>(()=>{const b=document.querySelector('.burger'),t=v=>{const n=document.body.classList.toggle('nav',v);b.setAttribute('aria-expanded',n)};b.onclick=()=>t();document.querySelector('.scrim').onclick=()=>t(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')t(false)});
document.addEventListener('submit',e=>{const m=e.target.dataset.sure;if(m&&!confirm(m))e.preventDefault()});
document.addEventListener('click',e=>{const c=e.target.closest('[data-copy]');if(c)navigator.clipboard.writeText(c.dataset.copy).then(()=>{const o=c.textContent;c.textContent='Copied';setTimeout(()=>c.textContent=o,1500)})})})()</script></body></html>`;
  return new Response(doc, { status: o.status || 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin" } });
}

// cols: "Label" or ["Label", "r"] for right-aligned numbers. rows: arrays of HTML.
export const table = (cols, rows, rowCls = "") => `<div class="tw"><table><thead><tr>${cols.map((c) => (Array.isArray(c) ? `<th class="${c[1]}">${c[0]}</th>` : `<th>${c}</th>`)).join("")}</tr></thead><tbody>${rows.map((r) => `<tr${rowCls ? ` class="${rowCls}"` : ""}>${r.map((v, i) => `<td${Array.isArray(cols[i]) ? ` class="${cols[i][1]}"` : ""}>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
export const empty = (title, text, action = "") => `<div class="empty"><b>${title}</b>${text}${action ? `<br>${action}` : ""}</div>`;
export const rangePick = (n, path) => `<form method="get" action="${path}"><select name="days" aria-label="Date range" onchange="this.form.submit()">${[[7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"], [365, "Last 12 months"]].map(([v, l]) => `<option value="${v}"${v === n ? " selected" : ""}>${l}</option>`).join("")}</select><noscript><button class="btn">Go</button></noscript></form>`;

// Number tabs over one line chart, with the period before as a dashed line.
// metrics: [{ name, money, now: [n per day], prev: [n per day], none: "text when all zero" }]
export function metricChart(id, days, metrics) {
  const sum = (a) => a.reduce((x, y) => x + y, 0), fmt = (m, v) => (m.money ? "$" + (v / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v.toLocaleString("en-US"));
  const change = (a, b) => (!a && !b ? "No change" : !b ? "None in the period before" : `${a >= b ? "▲" : "▼"} ${Math.abs(Math.round(((a - b) / b) * 100))}% vs period before`);
  const data = JSON.stringify({ days, metrics }).replace(/</g, "\\u003c");
  return `<div class="card flush" id="${id}"><div class="mt" style="--c:${metrics.length}">${metrics.map((m, i) => { const a = sum(m.now), b = sum(m.prev);
    return `<button type="button" aria-pressed="${i === 0}"><span class="l">${esc(m.name)}</span><span class="v">${fmt(m, a)}</span><span class="d">${change(a, b)}</span></button>`; }).join("")}</div>
  <div class="plot"></div><div class="leg"><span><i></i>This period</span><span><i class="p"></i>Period before</span></div>
  <details class="tbl"><summary>Show as a table</summary><div class="tw">${table(["Day", ...metrics.map((m) => [esc(m.name), "r"])], days.map((d, i) => [d, ...metrics.map((m) => fmt(m, m.now[i]))]).reverse())}</div></details>
  <script>(()=>{const D=${data},R=document.getElementById('${id}'),P=R.querySelector('.plot'),B=[...R.querySelectorAll('.mt button')];let cur=0;
  const lab=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  function draw(){const m=D.metrics[cur],n=D.days.length,W=Math.max(260,P.clientWidth-32),H=230,L=m.money?58:36,T=12,F=26,all=m.now.concat(m.prev),big=Math.max(...all);
    const u=m.money?100:1,raw=Math.max(big/u,4)/4,mag=Math.pow(10,Math.floor(Math.log10(raw))),st=Math.max(1,[1,2,2.5,5,10].map(k=>k*mag).find(s=>s>=raw&&(s>=10||s%1===0||m.money))||10*mag),top=st*4*u;
    const f=v=>m.money?'$'+(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):v.toLocaleString('en-US'),fa=v=>m.money?'$'+(v/100).toLocaleString('en-US'):v.toLocaleString('en-US');
    const x=i=>L+(n>1?i*(W-L-8)/(n-1):0),y=v=>H-F-(v/top)*(H-F-T),path=a=>a.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('');
    let g='';for(let k=0;k<=4;k++){const v=top*k/4;g+='<line x1="'+L+'" x2="'+W+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(k?'#ECE9E3':'#CFCBC3')+'"/><text x="'+(L-9)+'" y="'+(y(v)+4)+'" text-anchor="end">'+fa(v)+'</text>'}
    const ticks=Math.min(n,Math.max(2,Math.floor((W-L)/95)));const gap=Math.ceil((n-1)/(ticks-1));for(let i=n-1;i>=0;i-=gap)g+='<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="'+(i===n-1?'end':i<gap/2?'start':'middle')+'">'+lab(D.days[i])+'</text>';
    P.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img">'+g+(big?'<path d="'+path(m.prev)+'" fill="none" stroke="#8E99A6" stroke-width="2" stroke-dasharray="3 5"/><path d="'+path(m.now)+'" fill="none" stroke="#1F3A5F" stroke-width="2" stroke-linejoin="round"/>':'')+'<g class="h" hidden style="display:none"><line y1="'+T+'" y2="'+(H-F)+'" stroke="#8E99A6"/><circle r="4.5" fill="#1F3A5F" stroke="#fff" stroke-width="2"/></g></svg>'+(big?'':'<div class="none"></div>')+'<div class="tip" style="display:none"></div>';
    const s=P.querySelector('svg'),h=P.querySelector('.h'),t=P.querySelector('.tip');s.setAttribute('aria-label',m.name+' per day. The table below has every number.');if(!big){P.querySelector('.none').textContent=m.none;return}
    s.onpointermove=e=>{const r=s.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.round(((e.clientX-r.left)*W/r.width-L)/((W-L-8)/(n-1)))));h.style.display='';const l=h.firstChild,c=h.lastChild;l.setAttribute('x1',x(i));l.setAttribute('x2',x(i));c.setAttribute('cx',x(i));c.setAttribute('cy',y(m.now[i]));
      t.innerHTML='<b>'+lab(D.days[i])+'</b><br>'+f(m.now[i])+'<br><span class="muted">'+f(m.prev[i])+' in the period before</span>';t.style.display='';const px=x(i)*r.width/W+16;t.style.left=(px+t.offsetWidth+16>P.clientWidth?px-t.offsetWidth-12:px+12)+'px';t.style.top='14px'};
    s.onpointerleave=()=>{h.style.display='none';t.style.display='none'}}
  B.forEach((b,i)=>b.onclick=()=>{cur=i;B.forEach((o,j)=>o.setAttribute('aria-pressed',j===i));draw()});draw();addEventListener('resize',draw)})()</script></div>`;
}
