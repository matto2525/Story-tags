import { HEART, STICKER_FACE } from "./brand.js";
// Story Pips public website: landing/store page, waitlist signups, printable pack insert.

import { INDUSTRIES, ART, bySlug } from "./industries.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Mulish:wght@300;400;600;700;800;900&family=Caveat:wght@600&display=swap" rel="stylesheet">`;

const LOGO = HEART(30, "#1F3A5F", "lg");

// A round Story Pip as it looks on a page.
const STICKER = (size = 64) => STICKER_FACE(size);

// Scrapbook page mockup: a 12x12 mosaic grid layout with photo blocks, a title strip and a coin.
function pageMockup() {
  // [col,row,w,h,class]
  const blocks = [
    [0, 0, 6, 5, "ph1"], [6, 0, 3, 3, "ph2"], [9, 0, 3, 3, "c-o"], [6, 3, 6, 4, "ph3"],
    [0, 5, 3, 3, "c-t"], [3, 5, 3, 3, "ph4"], [0, 8, 6, 4, "ph5"], [6, 7, 2, 2, "c-g"],
    [8, 7, 2, 2, "c-p"], [10, 7, 2, 2, "c-t2"], [6, 9, 6, 3, "title"],
  ];
  const cells = blocks.map(([c, r, w, h, k]) =>
    `<div class="blk ${k}" style="grid-column:${c + 1}/span ${w};grid-row:${r + 1}/span ${h}">${k === "title" ? `<span>Salt River, 1987</span>` : ""}</div>`).join("");
  return `<div class="page"><div class="grid">${cells}</div><div class="page-stk">${STICKER(58)}</div></div>`;
}

// Phone mockup showing the listener screen.
export function phoneMockup(demo) {
  const fmt = (d) => { d = Math.round(d || 0); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, "0")}`; };
  const play = `<svg class="pl" viewBox="0 0 24 24" width="30" height="30" fill="#fff"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg><svg class="pz" viewBox="0 0 24 24" width="28" height="28" fill="#fff"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>`;
  return `<div class="phone"><div class="notch"></div><div class="screen">
    <div class="ps-top">${LOGO}<b>Story Pips</b></div>
    <div class="ps-tiles">${Array.from({ length: 16 }, (_, i) => `<i class="${["t", "o", "", "g", "p", "", "t", "", "o", "g", "", "p", "t", "", "o", ""][i]}"></i>`).join("")}</div>
    <div class="ps-title">${demo ? esc(demo.title || "A sample story") : "Wild horses at Salt River"}</div>
    <div class="ps-by">${demo ? (demo.author ? `Told by ${esc(demo.author)}` : "Tap play to listen") : "Told by Grandma"}</div>
    ${demo ? `<button type="button" class="ps-play live" id="demoPlay" aria-label="Play a sample story">${play}</button>` : `<div class="ps-play" aria-hidden="true">${play}</div>`}
    <div class="ps-bar"><div id="demoBar"${demo ? ` style="width:0"` : ""}></div></div><div class="ps-times"><span id="demoCur">${demo ? "0:00" : "0:42"}</span><span>${demo ? fmt(demo.duration) : "2:15"}</span></div>
  </div></div>${demo ? `<script>(function(){var b=document.getElementById("demoPlay"),a=new Audio("/a/${esc(demo.id)}"),bar=document.getElementById("demoBar"),cur=document.getElementById("demoCur");a.preload="none";
function f(s){s=Math.floor(s||0);return Math.floor(s/60)+":"+("0"+s%60).slice(-2)}
window.playDemo=function(){if(a.paused){a.play();b.classList.add("on")}else{a.pause();b.classList.remove("on")}};b.onclick=window.playDemo;
a.ontimeupdate=function(){bar.style.width=(a.currentTime/(a.duration||1)*100)+"%";cur.textContent=f(a.currentTime)};a.onended=function(){b.classList.remove("on")};})();</script>` : ""}`;
}

// The homepage demo plays a real recording on the coin DEMO_TAG (default DEMOSTORY), once one is recorded.
export async function getDemo(env) {
  const id = env.DEMO_TAG || "DEMOSTORY";
  try { return await env.DB.prepare("SELECT id, title, author, duration FROM tags WHERE id = ? AND audio_key IS NOT NULL").bind(id).first(); } catch { return null; }
}

// Product pack mockup: envelope-style pack with card + coins.
function packMockup(n) {
  const coins = Array.from({ length: n }, () => STICKER(n > 10 ? 22 : 30)).join("");
  return `<div class="pack"><div class="pack-head">${LOGO}<b>Story Pips</b><span>${n} coins</span></div>
    <div class="pack-sheet" style="grid-template-columns:repeat(${n > 10 ? 10 : 5},1fr)">${coins}</div>
    <div class="pack-card"><div><b>Tap any coin to start</b><span>No codes to type</span></div><div class="qr-fake"></div></div></div>`;
}

const CSS = `
:root{--teal:#1F3A5F;--teal-d:#152A46;--orange:#B08A3E;--green:#5E7A66;--purple:#3F5A4A;--ink:#2B2623;--muted:#5b6068;--line:#E8DFD0;--cream:#FBF7F0}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:84px}body{margin:0;font-family:Mulish,system-ui,sans-serif;color:var(--ink);font-size:18px;line-height:1.6;background:#fff;-webkit-font-smoothing:antialiased}
a{color:var(--teal-d)}img,svg{max-width:100%}
.w{max-width:1120px;margin:0 auto;padding:0 22px}
.lg{display:inline-block;vertical-align:middle;flex:none}
nav{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.95);backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
nav .w{display:flex;align-items:center;gap:22px;height:68px}
.brand{display:flex;align-items:center;gap:10px;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:600;font-size:30px;text-decoration:none;color:#1F3A5F;letter-spacing:-.2px}
nav .links{margin-left:auto;display:flex;gap:22px;align-items:center}
nav .links a{color:var(--ink);text-decoration:none;font-weight:600;font-size:16px}
nav .links a.cta{background:var(--teal);color:#fff;padding:10px 18px;border-radius:99px}
nav .links a:not(.cta):hover{color:var(--teal);text-decoration:underline;text-underline-offset:6px}nav .links a[aria-current]:not(.cta){color:var(--teal);box-shadow:0 2px 0 var(--orange)}
.menu{display:none;border:0;padding:0}.menu summary{width:48px;height:48px;border:2px solid var(--line);border-radius:12px;background:#fff;flex-direction:column;align-items:center;justify-content:center;gap:5px}.menu summary::after,.menu[open] summary::after{content:none}.menu summary::-webkit-details-marker{display:none}.menu summary span{width:20px;height:2px;border-radius:2px;background:var(--teal)}
.menu-p{position:absolute;left:0;right:0;top:68px;background:#fff;border-bottom:1px solid var(--line);box-shadow:0 18px 30px rgba(40,50,60,.12);padding:6px 22px 16px;max-height:calc(100vh - 68px);overflow:auto}.menu-p a{display:block;padding:14px 0;font-size:19px;font-weight:700;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line)}.menu-p a:last-child{border:0}.menu-p a[aria-current]{color:var(--teal);box-shadow:inset 4px 0 0 var(--orange);padding-left:14px}
@media(max-width:980px){nav .links a:not(.cta){display:none}.menu{display:block}nav .w{gap:14px}}@media(max-width:380px){.brand{font-size:25px}}
.more-link{margin-top:28px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:99px;padding:16px 28px;font:700 18px Mulish,sans-serif;text-decoration:none;cursor:pointer;background:var(--teal);color:#fff;min-height:58px}
.btn.alt{background:#fff;color:var(--teal-d);border:2px solid var(--teal)}.btn.orange{background:var(--orange)}
h1,h2,h3{letter-spacing:-.4px;line-height:1.15}
h1{font-family:Fraunces,Georgia,serif;font-size:clamp(36px,5.6vw,58px);font-weight:500;line-height:1.1;margin:0 0 18px}h1 b{color:#1F3A5F;font-weight:600}
h1 b{font-weight:800;color:var(--teal-d)}
h2{font-family:Fraunces,Georgia,serif;font-size:clamp(28px,4vw,40px);font-weight:500;margin:0 0 14px}
h3{font-size:21px;font-weight:800;margin:0 0 8px}
.lead{font-size:21px;color:var(--muted);max-width:560px}
section{padding:84px 0}
.eyebrow{font-weight:800;text-transform:uppercase;letter-spacing:2px;font-size:14px;color:var(--orange);margin-bottom:10px}
.center{text-align:center}.center .lead{margin-left:auto;margin-right:auto}
/* hero */
.hero{background:linear-gradient(180deg,var(--cream),#fff);padding:64px 0 72px;overflow:hidden}
.hero .w{display:grid;grid-template-columns:1.05fr .95fr;gap:48px;align-items:center}
@media(max-width:900px){.hero .w{grid-template-columns:1fr}.hero-art{order:-1}}
.hero .actions{display:flex;gap:12px;flex-wrap:wrap;margin:26px 0 14px}
.trust{display:flex;gap:18px;flex-wrap:wrap;color:var(--muted);font-size:16px;font-weight:600}
.trust span::before{content:"✓ ";color:var(--green);font-weight:800}
.shopgrid{display:grid;grid-template-columns:1.1fr .9fr;gap:34px;align-items:start;margin-top:30px;text-align:left}@media(max-width:900px){.shopgrid{grid-template-columns:1fr}}
.shopimg img{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 14px 40px rgba(60,30,30,.12)}.shopimg .incl{margin-top:18px}
.opts{display:flex;flex-direction:column;gap:14px}.opt{position:relative;background:#fff;border:2px solid var(--line);border-radius:18px;padding:18px 20px;display:grid;grid-template-columns:1fr auto;gap:2px 14px;align-items:center}
.opt.best{border-color:#1F3A5F;box-shadow:0 12px 30px rgba(123,45,59,.14)}.opt .badge{position:absolute;top:-11px;left:18px;right:auto;background:#1F3A5F;color:#fff;font-size:12px;font-weight:800;letter-spacing:.06em;padding:3px 10px;border-radius:999px}
.opt>b{font-size:20px}.opt .sub{grid-column:1;color:var(--muted);font-size:15px}.opt .price{grid-column:2;grid-row:1/3;font-size:28px;font-weight:800;margin:0}.opt .per{grid-column:1/3;font-size:14px;color:var(--muted);margin:6px 0 10px}.opt .btn{grid-column:1/3}
.safe{margin-top:40px;text-align:left;background:#fff;border:1px solid var(--line);border-radius:18px;padding:22px 24px}.safe h3{margin:0 0 12px;font-size:22px}
.safe-g{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}@media(max-width:900px){.safe-g{grid-template-columns:1fr 1fr}}@media(max-width:520px){.safe-g{grid-template-columns:1fr}}.safe-g b{display:block;font-size:16px;margin-bottom:4px}.safe-g span{font-size:15px;color:var(--muted);line-height:1.45}
.gift-photo img{display:block;width:100%;height:auto;max-width:960px;margin:30px auto 0;border-radius:18px;box-shadow:0 18px 50px rgba(60,40,30,.12)}
.gift2{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:30px}@media(max-width:860px){.gift2{grid-template-columns:1fr}}.gift2 .g{background:#fff;border:1px solid var(--line);border-radius:18px;padding:24px}
.gift2 .gt{font-size:13px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#1F3A5F}.gift2 h3{font-size:22px;margin:8px 0}.gift2 ul{margin:12px 0 0;padding-left:20px}.gift2 li{margin:4px 0}
.codebox{display:inline-flex;flex-direction:column;gap:2px;margin:18px 0 4px;padding:12px 18px;border:2px dashed #1F3A5F;border-radius:14px;background:#fff}.codebox span{font-size:13px;color:var(--muted);font-weight:700;letter-spacing:.06em;text-transform:uppercase}.codebox b{font-size:28px;letter-spacing:.08em;color:#1F3A5F}.codebox small{font-size:13px;color:var(--muted)}
.hero-photo{max-width:480px;margin:0 auto;width:100%}.hero-vid{display:none}@media(min-width:901px){.hero-photo:has(.hero-vid){max-width:none}.hero-vid{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:20px;box-shadow:0 24px 60px rgba(60,30,30,.16);background:#efe7dc}.hero-vid~.hero-pic{display:none}.watch{display:none}}@media(max-width:900px){.hero-photo{max-width:320px}}.hero-photo img{display:block;width:100%;height:auto;border-radius:20px;box-shadow:0 24px 60px rgba(60,30,30,.16)}
/* animated hero: folder opens, phone taps a pip, story plays (10s loop) */
.ha{position:relative;aspect-ratio:3/4;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(60,30,30,.16);background:#efe7dc;container-type:inline-size}
.hero-photo .ha img{box-shadow:none;border-radius:0}
.ha .hero-pic img{width:100%;height:100%;object-fit:cover;animation:haCov 10s ease-in-out infinite;transform-origin:50% 40%}
.ha-in{position:absolute;inset:0;overflow:hidden;opacity:0;animation:haIn 10s ease-in-out infinite}
.hero-photo .ha-in img{position:absolute;width:200%;max-width:none;height:auto;left:-100%;top:-6.25%}
.ha-rip{position:absolute;left:45.5%;top:40%;width:0;height:0}
.ha-rip i{position:absolute;left:-9.5cqw;top:-9.5cqw;width:19cqw;height:19cqw;border-radius:50%;border:.9cqw solid #B08A3E;opacity:0;animation:haRip 10s ease-out infinite}
.ha-rip i:nth-child(2){animation-name:haRip2}.ha-rip i:nth-child(3){animation-name:haRip3}
.ha-ph{position:absolute;left:28.5%;top:37%;width:34%;aspect-ratio:1/2;background:#1d2430;border-radius:4.5cqw;padding:1.6cqw;box-shadow:0 3cqw 6cqw rgba(20,30,50,.35);transform-origin:50% 0;opacity:0;animation:haPh 10s ease-in-out infinite}
.ha-sc{height:100%;background:#F6EFE3;border-radius:3.2cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2cqw;padding:2cqw;text-align:center}
.ha-lg{width:9cqw;height:auto}
.ha-sc b{font-family:Lora,Georgia,serif;font-size:3.6cqw;line-height:1.2;color:#1F3A5F}
.ha-sc span{font-size:2.6cqw;font-weight:700;color:#5b6472}
.ha-eq{display:flex;gap:1cqw;align-items:center;height:8cqw}
.ha-eq i{width:1.5cqw;height:100%;border-radius:1cqw;background:#1F3A5F;transform:scaleY(.3);animation:haEq .9s ease-in-out infinite alternate}
.ha-eq i:nth-child(2){animation-delay:-.2s}.ha-eq i:nth-child(3){animation-delay:-.5s}.ha-eq i:nth-child(4){animation-delay:-.1s}.ha-eq i:nth-child(5){animation-delay:-.7s}.ha-eq i:nth-child(6){animation-delay:-.35s}.ha-eq i:nth-child(7){animation-delay:-.6s}
@keyframes haCov{0%{transform:scale(1)}25%{transform:scale(1.05)}100%{transform:scale(1.05)}}
@keyframes haIn{0%,22%{opacity:0;transform:scale(1.04)}30%{opacity:1;transform:scale(1)}88%{opacity:1}96%,100%{opacity:0}}
@keyframes haPh{0%,33%{opacity:0;transform:translate(70%,60%) rotate(-4deg)}44%{opacity:1;transform:translate(0,4%) rotate(-10deg)}48%{transform:translate(0,0) rotate(-10deg)}80%{opacity:1;transform:translate(0,0) rotate(-10deg)}88%,100%{opacity:0;transform:translate(70%,60%) rotate(-4deg)}}
@keyframes haRip{0%,47%{opacity:0;transform:scale(1)}49%{opacity:.9}62%,100%{opacity:0;transform:scale(2.6)}}
@keyframes haRip2{0%,54%{opacity:0;transform:scale(1)}56%{opacity:.9}69%,100%{opacity:0;transform:scale(2.6)}}
@keyframes haRip3{0%,61%{opacity:0;transform:scale(1)}63%{opacity:.9}76%,100%{opacity:0;transform:scale(2.6)}}
@keyframes haEq{to{transform:scaleY(1)}}
@keyframes haInF{0%,22%{opacity:0}30%,88%{opacity:1}96%,100%{opacity:0}}@keyframes haPhF{0%,36%{opacity:0;transform:rotate(-10deg)}44%,80%{opacity:1;transform:rotate(-10deg)}88%,100%{opacity:0;transform:rotate(-10deg)}}
@media(prefers-reduced-motion:reduce){.ha .hero-pic img,.ha-eq i{animation:none}.ha-rip{display:none}.ha-in{animation-name:haInF}.ha-ph{animation-name:haPhF}}
.how-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center;margin-top:34px}@media(max-width:860px){.how-split{grid-template-columns:1fr}}
.how-photo img{display:block;width:100%;height:auto;border-radius:18px;box-shadow:0 16px 40px rgba(60,30,30,.12)}.steps3.col{display:flex;flex-direction:column;gap:16px;margin:0}
.demo-vid{display:block;width:100%;height:auto;max-width:960px;margin:30px auto 0;border-radius:18px;box-shadow:0 18px 50px rgba(60,40,30,.12);background:#F7F0E6}
.hero-art{position:relative;height:520px;max-width:520px;width:100%;margin:0 auto}
@media(max-width:520px){.hero-art{height:420px}}
/* scrapbook page */
.page{position:absolute;left:0;top:10px;width:78%;aspect-ratio:1;background:#fff;border-radius:6px;box-shadow:0 18px 50px rgba(40,50,60,.18);padding:5%;transform:rotate(-4deg)}
.grid{display:grid;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(12,1fr);gap:3px;width:100%;height:100%;background-image:linear-gradient(#eef1f3 1px,transparent 1px),linear-gradient(90deg,#eef1f3 1px,transparent 1px);background-size:calc(100%/12) calc(100%/12)}
.blk{border-radius:3px}
.ph1{background:linear-gradient(160deg,#c9a38a 0%,#efe2d3 45%,#c9a57a 46%,#a9814f 100%)}
.ph2{background:linear-gradient(200deg,#f4d6a6,#e49a5a)}
.ph3{background:linear-gradient(170deg,#bfdcea 0%,#e8f1f4 40%,#7d6a55 41%,#5e4b39 60%,#b59a73 61%,#d6c19c 100%)}
.ph4{background:linear-gradient(140deg,#c2e3c5,#78b27e)}
.ph5{background:linear-gradient(175deg,#f7d9b0 0%,#f0b27a 40%,#8a6a4a 41%,#6b4f35 100%)}
.c-o{background:var(--orange)}.c-t{background:var(--teal)}.c-g{background:var(--green)}.c-p{background:var(--purple)}.c-t2{background:#9ad3e4}
.title{background:#fff;border:2px solid var(--line);display:flex;align-items:center;justify-content:center}
.title span{font-family:Caveat,cursive;font-size:clamp(16px,2.4vw,26px);color:var(--ink)}
.page-stk{position:absolute;right:7%;bottom:7%;filter:drop-shadow(0 3px 6px rgba(0,0,0,.18))}
.page-stk::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:3px solid rgba(123,45,59,.55);animation:ring 2.2s ease-out infinite}
@keyframes ring{0%{transform:scale(.8);opacity:1}100%{transform:scale(1.5);opacity:0}}
/* phone */
.phone{position:absolute;right:0;bottom:0;width:46%;min-width:180px;aspect-ratio:9/18.5;background:#1d2126;border-radius:34px;padding:9px;box-shadow:0 24px 60px rgba(20,30,40,.35);transform:rotate(5deg)}
.notch{position:absolute;top:14px;left:50%;transform:translateX(-50%);width:32%;height:16px;background:#1d2126;border-radius:10px;z-index:2}
.screen{background:#fafbfb;border-radius:26px;width:100%;height:100%;padding:34px 14px 14px;display:flex;flex-direction:column;align-items:center;overflow:hidden}
.ps-top{align-self:stretch;display:flex;gap:6px;align-items:center;font-size:12px;padding-bottom:8px;border-bottom:1px solid var(--line);margin-bottom:12px}
.ps-top .lg{width:14px;height:13px}
.ps-tiles{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:82%;margin-bottom:12px}
.ps-tiles i{aspect-ratio:1;border-radius:3px;background:#eef1f3}.ps-tiles i.t{background:var(--teal)}.ps-tiles i.o{background:var(--orange)}.ps-tiles i.g{background:var(--green)}.ps-tiles i.p{background:var(--purple)}
.ps-title{font-size:15px;text-align:center;line-height:1.2;font-weight:600}
.ps-by{font-size:11px;color:var(--muted);margin:4px 0 12px}
.ps-play{width:64px;height:64px;border-radius:50%;background:var(--teal);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(123,45,59,.45);padding-left:4px;border:0}.ps-play.live{cursor:pointer;animation:pulse 2s infinite}.ps-play .pz,.ps-play.on .pl{display:none}.ps-play.on .pz{display:block}.ps-play.on{padding-left:0;animation:none}@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(123,45,59,.5)}70%{box-shadow:0 0 0 16px rgba(123,45,59,0)}100%{box-shadow:0 0 0 0 rgba(123,45,59,0)}}
.ps-bar{width:100%;height:6px;background:#e9edef;border-radius:9px;margin-top:16px;overflow:hidden}.ps-bar div{width:32%;height:100%;background:var(--teal)}
.ps-times{width:100%;display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:4px}
/* steps */
.steps3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:44px}
@media(max-width:820px){.steps3{grid-template-columns:1fr}}
.step{background:#fff;border:1px solid var(--line);border-radius:18px;padding:28px;text-align:left}
.step .n{width:46px;height:46px;border-radius:12px;color:#fff;font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center;margin-bottom:16px}
.step p{color:var(--muted);margin:0}
/* features */
.feat{background:var(--cream)}
.feats{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:40px}
@media(max-width:820px){.feats{grid-template-columns:1fr 1fr}}@media(max-width:540px){.feats{grid-template-columns:1fr}}
.f{background:#fff;border-radius:16px;padding:24px}
.f .ic{width:42px;height:42px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:12px}
.f p{color:var(--muted);margin:0;font-size:17px}
/* story split */
.split{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
@media(max-width:860px){.split{grid-template-columns:1fr}}
.quote{font-family:Caveat,cursive;font-size:34px;line-height:1.25;color:var(--ink);background:var(--cream);border-radius:18px;padding:30px 32px;position:relative}
.quote small{display:block;font-family:Mulish,sans-serif;font-size:16px;color:var(--muted);margin-top:12px}
.ideas{list-style:none;padding:0;margin:20px 0 0}.ideas li{padding:10px 0 10px 34px;position:relative;border-bottom:1px solid var(--line)}
.ideas li::before{content:"";position:absolute;left:0;top:15px;width:18px;height:18px;border-radius:5px;background:var(--teal)}
.ideas li:nth-child(2)::before{background:var(--orange)}.ideas li:nth-child(3)::before{background:var(--green)}.ideas li:nth-child(4)::before{background:var(--purple)}
/* shop */
.shop{background:linear-gradient(180deg,#fff,var(--cream))}
.prods{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:44px;max-width:900px;margin-left:auto;margin-right:auto}
@media(max-width:760px){.prods{grid-template-columns:1fr}}
.prods.one{grid-template-columns:1fr;max-width:440px}
.prods.three{grid-template-columns:repeat(3,1fr);max-width:1060px;align-items:start}@media(max-width:900px){.prods.three{grid-template-columns:1fr;max-width:440px}}
.prod{background:#fff;border:2px solid var(--line);border-radius:22px;padding:28px;position:relative;display:flex;flex-direction:column}
.prod.best{border-color:var(--teal)}
.badge{position:absolute;top:-14px;right:22px;background:var(--orange);color:#fff;font-weight:800;font-size:14px;padding:6px 14px;border-radius:99px}
.price{font-size:44px;font-weight:800;letter-spacing:-1px;margin:6px 0 0}.price small{font-size:17px;font-weight:600;color:var(--muted);letter-spacing:0}
.per{color:var(--muted);font-size:16px;margin-bottom:14px}
.incl{list-style:none;padding:0;margin:0 0 22px;flex:1}.incl li{padding:6px 0 6px 28px;position:relative}.incl li::before{content:"✓";position:absolute;left:0;color:var(--green);font-weight:800}
.pack{background:linear-gradient(160deg,#fff,#f3f7f8);border:1px solid var(--line);border-radius:16px;padding:16px;margin-bottom:18px}
.pack-head{display:flex;align-items:center;gap:8px;font-size:16px}.pack-head .lg{width:20px;height:18px}.pack-head span{margin-left:auto;font-weight:800;color:var(--teal-d);font-size:14px;text-transform:uppercase;letter-spacing:1px}
.pack-sheet{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;justify-items:center;background:#fff;border-radius:10px;padding:12px;margin:12px 0;border:1px dashed #d6dcdf}
.pack-card{display:flex;align-items:center;justify-content:space-between;background:#fff;border-radius:10px;padding:10px 12px;border:1px solid var(--line)}
.pack-card b{display:block;font-size:12px;color:var(--muted)}.pack-card span{font-weight:800;letter-spacing:2px;color:var(--teal-d)}
.qr-fake{width:42px;height:42px;background:repeating-conic-gradient(#33373d 0 25%,#fff 0 50%) 0 0/10px 10px;border-radius:3px}
.note{color:var(--muted);font-size:16px;text-align:center;margin-top:22px}
.plist{font-size:21px;line-height:1.5;margin:28px 0;padding-left:28px}.plist li{margin-bottom:12px}
.prompts-cta{background:#fff4ea}
.buyfacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px 22px;max-width:820px;margin:26px auto 0;text-align:left;font-size:16px;color:var(--ink)}
.holiday{display:inline-block;margin:24px auto 0;background:#fff4ea;border:2px solid #ffd7b5;border-radius:99px;padding:8px 18px;font-size:17px}
/* faq */
.faq{max-width:780px;margin:36px auto 0}
details{border-bottom:1px solid var(--line);padding:18px 0}summary{font-weight:800;font-size:19px;cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:16px}
summary::after{content:"+";color:var(--teal-d);font-size:26px;line-height:1}details[open] summary::after{content:"–"}
details p{color:var(--muted);margin:10px 0 0}
/* bottom */
.have{background:var(--teal);color:#fff;border-radius:24px;padding:40px;display:grid;grid-template-columns:1.2fr 1fr;gap:30px;align-items:center}
.have h2{color:#fff}.have p{color:#F6EFE3;margin:0}
@media(max-width:760px){.have{grid-template-columns:1fr;padding:28px}}
.have form{display:flex;gap:10px;flex-wrap:wrap}
.have input{flex:1;min-width:180px;font:800 22px Mulish,sans-serif;letter-spacing:3px;text-transform:uppercase;text-align:center;padding:14px;border-radius:14px;border:0}
.have .btn{background:#fff;color:var(--teal-d)}
.signup{display:flex;gap:10px;max-width:520px;margin:22px auto 0;flex-wrap:wrap}.signup input{flex:1;min-width:220px;font:18px Mulish,sans-serif;padding:15px 18px;border:2px solid #cfd4d8;border-radius:99px}
footer{padding:44px 0;color:var(--muted);font-size:16px;border-top:1px solid var(--line)}
footer .w{display:flex;flex-wrap:wrap;gap:18px;align-items:center}footer .w div:last-child{margin-left:auto;display:flex;gap:18px;flex-wrap:wrap}
.ok{background:#e8f7ec;color:#1f6b2d;border-radius:12px;padding:14px 18px;font-weight:700;margin:18px auto;max-width:620px;text-align:center}
`;

const SEO = {
  scrapbooks: ["Audio Story Coins for Scrapbooks & Photo Albums", "Add an audio story coin you tap with your phone to any scrapbook page. Record the story behind the photos once, and anyone who taps it with a phone hears it. No app."],
  memorials: ["Voice Memorial Coins for Photos, Urns & Memory Boxes", "Keep a loved one's voice with their photo, urn or memory box. Record stories or upload a saved voicemail, and family taps with a phone to listen."],
  heirlooms: ["Record the Story Behind Family Heirlooms", "Story coins you tap with a phone that keep the story with the heirloom: recipe boxes, quilts, watches, furniture and family Bibles. Record once, hear it for years."],
  family: ["Recordable Storybook Coins for Grandparents", "Record yourself reading a picture book and add a coin inside the cover. Grandkids tap it with a phone to hear you read at bedtime. No app."],
  weddings: ["Audio Story Coins for Wedding Albums & Guest Books", "Put your vows, toasts and blessings right on the album page. Guests and family tap with a phone to hear them. Great for audio guest books too."],
  "memory-care": ["Family Voice Messages for Senior Living & Memory Care", "Familiar voices on photo boards, memory boxes and life-story books. Families record, and anyone taps with a phone to listen. No batteries, no app."],
  holidays: ["Voice Message Coins for Ornaments, Cards & Gifts", "Add a recorded message to a Christmas ornament, card or gift tag. Whoever you give it to taps it with a phone to hear your voice. No app needed."],
  "baby-books": ["Audio Story Coins for Baby Books & Nursery Keepsakes", "Add a first laugh, a lullaby or a message from Grandma to any baby book page. Tap with a phone to hear it. No app, no batteries."],
  veterans: ["Record Veterans' Stories for Shadow Boxes, Flags & Photos", "Let veterans and families tell what the medals and photos mean. Add a story coin you tap with a phone to a shadow box or flag case and record the story."],
};

function jsonLd(obj) { return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`; }
export function faqLd(items) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}

// Meta Pixel + Google Analytics 4. Nothing loads until the visitor taps "OK" on the cookie banner.
// Set META_PIXEL_ID and GA4_ID in wrangler.toml; leave both empty to turn tracking (and the banner) off.
function tracking(env, extra = "") {
  const px = String(env.META_PIXEL_ID || "").replace(/\D/g, ""), ga = String(env.GA4_ID || "").replace(/[^A-Z0-9-]/gi, "");
  if (!px && !ga) return "";
  return `<div id="ck" class="ck" hidden><p>We use cookies to see which ads and pages help people find ${"Story Pips"}. <a href="/privacy#cookies">Details</a></p><div><button type="button" class="btn alt" data-ck="no">No thanks</button><button type="button" class="btn" data-ck="yes">OK</button></div></div>
<script>(function(){var PX="${px}",GA="${ga}",K="ts_consent",q=[];
function get(){try{return localStorage.getItem(K)}catch(e){return null}}function set(v){try{localStorage.setItem(K,v)}catch(e){}}
window.tsTrack=function(fb,gname,data){q.push([fb,gname,data]);if(window.tsOn)flush()};
function flush(){while(q.length){var e=q.shift();if(PX&&window.fbq&&e[0])fbq("track",e[0],e[2]?{value:e[2].value,currency:"USD",num_items:e[2].packs}:{});if(GA&&window.gtag&&e[1])gtag("event",e[1],e[2]?{value:e[2].value,currency:"USD",items:[{item_id:"pack10",item_name:"Story Pips 10-pack",quantity:e[2].packs}]}:{})}}
function load(){if(window.tsOn)return;window.tsOn=1;
if(GA){var s=document.createElement("script");s.async=1;s.src="https://www.googletagmanager.com/gtag/js?id="+GA;document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",GA)}
if(PX){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");fbq("init",PX);fbq("track","PageView")}
flush()}
var b=document.getElementById("ck"),c=get();if(c==="yes")load();else if(c!=="no")b.hidden=false;
b.addEventListener("click",function(e){var v=e.target.getAttribute("data-ck");if(!v)return;set(v);b.hidden=true;if(v==="yes")load()});
window.tsCookies=function(){set("");b.hidden=false};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-buy]");if(a)tsTrack("InitiateCheckout","begin_checkout",{value:+a.getAttribute("data-price"),packs:+a.getAttribute("data-buy")})});
document.addEventListener("submit",function(e){var f=e.target;if(f.action&&f.action.indexOf("/notify")>-1&&!f.hasAttribute("data-lead-later"))tsTrack("Lead","generate_lead")});
${extra}})();</script>`;
}

// Header links, in order. Phones get the same list in the menu button.
const NAV = [["/how-it-works", "How it works"], ["/ideas", "Ideas"], ["/gallery", "Gallery"], ["/gifts", "Gifts"], ["/faq", "Questions"], ["/my", "My stories"]];
const navLink = (href, name, path) => `<a href="${href}"${path === href || (href === "/ideas" && path.startsWith("/for/")) ? ` aria-current="page"` : ""}>${name}</a>`;

// minimal: true drops the site menu and the footer signup, for ad pages with a single next step.
export function page(env, { title, desc, body, banner = "", path = "/", ld = [], track = "", minimal = false }) {
  const app = env.APP_NAME || "Story Pips";
  const base = `https://${env.CANONICAL_HOST || "storypips.com"}`;
  const canonical = base + path;
  const org = { "@context": "https://schema.org", "@type": "Organization", name: app, url: base, logo: `${base}/icon-512.png`, email: env.SUPPORT_CONTACT || undefined, sameAs: env.FACEBOOK_URL ? [env.FACEBOOK_URL] : undefined };
  const site = { "@context": "https://schema.org", "@type": "WebSite", name: app, url: base };
  const ldTags = [org, ...(path === "/" ? [site] : []), ...ld].map(jsonLd).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(app)}"><meta property="og:url" content="${esc(canonical)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${base}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${base}/og.jpg">
${ldTags}
<meta name="theme-color" content="#1F3A5F"><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3"><link rel="apple-touch-icon" href="/icon-180.png?v=3">
${FONTS}<style>${CSS}${IDEAS_CSS}${GALLERY_CSS}</style></head><body>
${minimal ? "" : `<nav><div class="w"><a class="brand" href="/">${LOGO}${esc(app)}</a>
  <div class="links">${NAV.map(([h, n]) => navLink(h, n, path)).join("")}<a class="cta" href="/shop"${path === "/shop" ? ` aria-current="page"` : ""}>Shop</a></div>
  <details class="menu"><summary aria-label="Menu"><span></span><span></span><span></span></summary><div class="menu-p">${[["/shop", "Shop the set"], ...NAV].map(([h, n]) => navLink(h, n, path)).join("")}</div></details></div></nav>`}
${banner}
${body}
${minimal ? minimalFooter(env) : `<footer><div class="w"><form class="signup" method="post" action="/notify" style="margin:0 0 26px;max-width:560px;flex-basis:100%"><input type="hidden" name="interest" value="prompts"><input type="email" name="email" placeholder="Email for 10 free story prompts" required aria-label="Email"><button class="btn">Get the prompts</button></form></div><div class="w"><div><a class="brand" href="/" style="font-size:18px">${LOGO}${esc(app)}</a></div><div>Tap a keepsake. Hear its story.</div>
<div><a href="/shop">Shop</a><a href="/how-it-works">How it works</a><a href="/ideas">Ideas</a><a href="/gifts">Gifts</a><a href="/gallery">Gallery</a><a href="/faq">Questions</a><a href="/help">Help</a><a href="/my">My stories</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/shipping">Shipping &amp; returns</a>${env.FACEBOOK_URL ? `<a href="${esc(env.FACEBOOK_URL)}" target="_blank" rel="noopener">Facebook</a>` : ""}${env.META_PIXEL_ID || env.GA4_ID ? `<a href="#" onclick="tsCookies();return false">Cookie settings</a>` : ""}${env.SUPPORT_CONTACT ? `<a href="mailto:${esc(env.SUPPORT_CONTACT)}">${esc(env.SUPPORT_CONTACT)}</a>` : ""}</div></div></footer>`}
${tracking(env, track)}
${env.ANALYTICS_TOKEN ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${env.ANALYTICS_TOKEN}"}'></script>` : ""}</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

function minimalFooter(env) {
  return `<footer><div class="w"><div>${esc(env.APP_NAME || "Story Pips")}</div><div><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/shipping">Shipping &amp; returns</a>${env.META_PIXEL_ID || env.GA4_ID ? `<a href="#" onclick="tsCookies();return false">Cookie settings</a>` : ""}${env.SUPPORT_CONTACT ? `<a href="mailto:${esc(env.SUPPORT_CONTACT)}">${esc(env.SUPPORT_CONTACT)}</a>` : ""}</div></div></footer>`;
}

export const joinedBanner = (url) => url.searchParams.has("joined") ? `<div class="w"><div class="ok">Thank you! You're on the list. We're emailing you 10 story prompts to start with, and we'll write again as soon as the keepsake sets are ready.</div></div>` : "";

function signupForm(interest, title, sub, button = "Notify me") {
  return `<div id="notify" style="margin-top:46px" class="center"><h3>${esc(title)}</h3><p class="note" style="margin-top:4px">${esc(sub)}</p>
  <form class="signup" method="post" action="/notify"><input type="hidden" name="interest" value="${esc(interest)}"><input type="email" name="email" placeholder="you@email.com" required pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Enter an email like you@email.com" aria-label="Email"><button class="btn${button === "Join the list" ? " orange" : ""}">${button}</button></form></div>`;
}

// Christmas order-by note, shown Nov 1 through the cutoff. CUTOFF_DAY is the last December day to order
// (11:59 pm Arizona time). Orders ship by the next business day; USPS Ground takes 3 to 7 business days.
const CUTOFF_DAY = 14;
// PRELAUNCH = "1" in wrangler.toml: buy buttons become a launch-list signup and the Christmas note is hidden.
export let PRE = false;
export function setFlags(env) { PRE = String(env.PRELAUNCH || "") === "1"; }
function holidayCutoff(now = new Date()) {
  if (PRE) return null;
  const y = now.getUTCFullYear(), end = Date.UTC(y, 11, CUTOFF_DAY + 1, 7); // midnight Arizona (UTC-7)
  if (now.getUTCMonth() < 10 || now.getTime() >= end) return null;
  const d = new Date(Date.UTC(y, 11, CUTOFF_DAY, 12));
  return { day: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }), short: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }) };
}
export function holidayNote(now = new Date()) {
  const c = holidayCutoff(now);
  if (!c) return "";
  return `<p class="holiday">🎄 <b>For Christmas, order by ${c.day}, 11:59 pm Arizona time.</b> Those orders ship by the next business day.</p>`;
}

function offerStrip(env) {
  const c = holidayCutoff();
  return `<div class="offer"><div><b>Keepsake set $${esc(env.PRICE_SET || "34.99")}</b><span>10 story coins + 2 album labels</span></div><div><b>Free shipping</b><span>${PRE ? "Launching soon" : "Ships in 1 business day"}</span></div>${c ? `<div><b>🎄 Order by ${esc(c.short)}</b><span>for Christmas</span></div>` : ""}</div>
  <p class="havecode">Already saved stories? <a href="/my">See my stories</a></p>`;
}

export function setOptions(env) {
  return [
    { n: 1, price: env.PRICE_SET || "34.99", link: env.BUY_URL_SET || "", name: "One set", sub: "10 stories", tag: "" },
    { n: 2, price: env.PRICE_SET2 || "59.99", link: env.BUY_URL_SET2 || "", name: "Two sets", sub: "One for each grandparent", tag: PRE ? "Great for gifts" : "Most popular" },
    { n: 3, price: env.PRICE_SET3 || "84.99", link: env.BUY_URL_SET3 || "", name: "Three sets", sub: "For the whole family", tag: "Best value" },
  ];
}

// Every "Join the launch list" button links to #notify, so each page needs exactly one signup form with that id.
// Pass interest = "" when the page already has its own signupForm.
function shopSection(env, interest = "launch") {
  const app = env.APP_NAME || "Story Pips";
  const opts = setOptions(env), one = parseFloat(opts[0].price);
  const anyLive = !PRE && opts.some((o) => o.link);
  const card = (o) => {
    const save = Math.round(one * o.n - parseFloat(o.price));
    const btn = PRE ? `<a class="btn${o.n === 2 ? " orange" : " alt"}" style="width:100%" href="#notify">Join the launch list</a>`
      : o.link ? `<a class="btn${o.n === 2 ? " orange" : " alt"}" style="width:100%" href="${esc(o.link)}" data-buy="${o.n}" data-price="${esc(o.price)}">Buy ${o.n === 1 ? "one set" : o.n + " sets"} · $${esc(o.price)}</a>`
      : `<a class="btn alt" style="width:100%" href="#notify">Get notified</a>`;
    return `<div class="opt${o.n === 2 ? " best" : ""}">${o.tag ? `<div class="badge">${o.tag}</div>` : ""}<b>${o.name}</b><span class="sub">${o.sub}</span>
      <div class="price">$${esc(o.price)}</div><div class="per">${o.n * 10} story coins · $${(parseFloat(o.price) / o.n).toFixed(2)} a set${save > 0 ? ` · <b>save $${save}</b>` : ""}</div>${btn}</div>`;
  };
  return `<section class="shop" id="shop"><div class="w center">
  <div class="eyebrow">Shop</div><h2>The ${esc(app)} Keepsake Set</h2>
  <p class="lead">A blue floral keepsake folder holding 10 story coins and 2 album labels. Tap, record, and place each coin beside a photo.</p>
  <div class="shopgrid">
    <div class="shopimg"><picture><source srcset="/img/folder-open-sm.webp 760w, /img/folder-open.webp 1500w" sizes="(max-width:900px) 92vw, 600px" type="image/webp"><img src="/img/folder-open.jpg" srcset="/img/folder-open-sm.jpg 760w, /img/folder-open.jpg 1500w" sizes="(max-width:900px) 92vw, 600px" alt="Inside the ${esc(app)} keepsake folder: five simple steps on the left, 10 story coins and 2 album label coins on the right" width="1500" height="1000" loading="lazy"></picture>
      <ul class="incl"><li>10 story coins: tap one with a phone to hear its story</li><li>2 album label coins: "This album has stories you can hear"</li><li>Blue floral keepsake folder with step-by-step instructions inside</li><li>No app, no codes. Tap a coin and record</li><li>Free US shipping</li></ul><p class="note" style="margin:6px 0 0">Sales tax is added at checkout where required. Small parts: not for children under 3.</p></div>
    <div class="opts">${opts.map(card).join("")}
      <p class="note" style="margin:6px 0 0;text-align:left">Saving stories from both sides of the family? Get a set for each grandparent.</p></div>
  </div>
  ${anyLive ? `${holidayNote()}<div class="buyfacts"><span>🚚 <b>Free shipping.</b> Ships the same or next business day by USPS, then arrives in 3 to 7 business days.</span><span>🎁 <b>Gifting?</b> Enter their address at checkout and it ships straight to them.</span></div>` : ""}
  ${interest && (PRE || opts.some((o) => !o.link)) ? signupForm(interest, "Join the launch list", "Leave your email and we'll tell you the day the keepsake sets are ready.", "Join the list") : ""}
  ${safeBlock()}
</div></section>`;
}

export function safeBlock() {
  return `<div class="safe"><h3>Your stories are safe</h3><div class="safe-g">
    <div><b>🔒 Locked in for good</b><span>After 24 hours, no one can record over a story. Not a curious grandchild, not anyone.</span></div>
    <div><b>📧 Saved to your email</b><span>Every story is tied to your email, so you can find them all at storypips.com/my on any phone.</span></div>
    <div><b>📥 Keep your own copy</b><span>Download any of your stories to your phone or computer with one tap, so a copy lives with your family too.</span></div>
    <div><b>☁️ Backed up</b><span>Stories are stored with Cloudflare and backed up separately, so one problem can't erase them.</span></div>
  </div></div>`;
}

export function featuresGrid() {
  return `<div class="feats" style="text-align:left">
    <div class="f"><div class="ic" style="background:#e3f3f8">📱</div><h3>No app, ever</h3><p>Stories open right in the phone's web browser. Nothing to download, nothing to update.</p></div>
    <div class="f"><div class="ic" style="background:#fff0e5">🔎</div><h3>Big and clear</h3><p>Large text and big buttons, with printed step-by-step instructions inside every folder.</p></div>
    <div class="f"><div class="ic" style="background:#e6f7e8">✂️</div><h3>Locked in for good</h3><p>Listen, trim and re-record until it’s right. You get 24 hours to redo it after saving, then no one can record over it.</p></div>
    <div class="f"><div class="ic" style="background:#f1e7f7">🎙️</div><h3>Use recordings you already have</h3><p>Upload a saved voicemail or the sound from a video, not just new recordings.</p></div>
    <div class="f"><div class="ic" style="background:#e3f3f8">🔒</div><h3>Yours, by email</h3><p>No codes or passwords. Your stories save to your email, and listeners can hear them but never change them.</p></div>
    <div class="f"><div class="ic" style="background:#fff0e5">🔋</div><h3>Nothing to charge</h3><p>The phone powers the coin for a moment when it taps, like a contactless card.</p></div>
  </div>`;
}

// short = the homepage version: the photo and a link to /gifts.
export function giftSection(short) {
  return `<section class="feat" id="gift"><div class="w">
  <div class="center"><div class="eyebrow">Gifting</div><h2>Two ways to give it</h2><p class="lead">Either way, the stories end up right next to the photos, in the voice of the person who lived them.</p></div>
  <div class="gift-photo"><picture><source srcset="/img/album-gift-sm.webp 800w, /img/album-gift.webp 1800w" sizes="(max-width:1000px) 92vw, 960px" type="image/webp"><img src="/img/album-gift.jpg" srcset="/img/album-gift-sm.jpg 800w, /img/album-gift.jpg 1800w" sizes="(max-width:1000px) 92vw, 960px" alt="Three floral Story Pips folders on an open family photo album, with a Story Pip beside an old photo and a phone playing its story" width="1800" height="1126" loading="lazy"></picture></div>
  ${short ? `<p class="center more-link"><a class="btn alt" href="/gifts">See gift ideas</a></p>` : `<div class="gift2">
    <div class="g"><div class="gt">For Mom, Grandma or Grandpa</div><h3>Give them the coins. Get their stories back.</h3>
      <p>Hand them the folder and ask for the stories only they can tell. They tap a coin with their phone and talk. No app, no passwords, big buttons.</p>
      <ul><li>Great for Mother's Day, birthdays and reunions</li><li>Set one by the phone with a sticky note of story ideas</li><li>The stories save to their email, so they can't get lost</li></ul></div>
    <div class="g"><div class="gt">From you and the kids</div><h3>Record it first. Give it ready to play.</h3>
      <p>Record the grandkids saying what they love about Grandma, or tell the story of a favorite photo. Place the coins in an album and give it ready to tap.</p>
      <ul><li>Each coin is locked 24 hours after you save, so it arrives exactly how you made it</li><li>Anyone can listen without an account</li><li>Ships straight to them, free</li></ul></div>
  </div>`}</div></section>`;
}

export function faqBlock(items) {
  return `<div class="faq">${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;
}

const havePack = `<section style="padding-top:0"><div class="w"><div class="have">
  <div><h2>Already saved a story?</h2><p>See every story saved to your email, any time.</p></div>
  <a class="btn" href="/my">My stories</a>
</div></div></section>`;

// The four-panel picture: peel, place, tap, listen.
export function watchPicture() {
  return `<picture><source media="(max-width:700px)" srcset="/img/how-it-works-m.webp" type="image/webp"><source media="(max-width:700px)" srcset="/img/how-it-works-m.jpg"><source srcset="/img/how-it-works.webp" type="image/webp"><img class="demo-vid" src="/img/how-it-works.jpg" alt="How Story Pips work: 1 peel a coin from the folder, 2 place it beside a photo, 3 hold any phone to it, 4 hear the story with no app" width="1920" height="1080" loading="lazy"></picture>`;
}

export function stepsSection(app, title = "Tap, talk, done", lead = "If you can take a phone call, you can record a story. Big buttons, simple steps, nothing to install.") {
  return `<section id="how"><div class="w">
  <div class="center"><div class="eyebrow">Step by step</div><h2>${title}</h2>
  <p class="lead">${lead}</p></div>
  <div class="how-split">
    <div class="how-photo"><picture><source srcset="/img/coins-closeup-sm.webp 640w, /img/coins-closeup.webp 1200w" sizes="(max-width:860px) 92vw, 540px" type="image/webp"><img src="/img/coins-closeup.jpg" srcset="/img/coins-closeup-sm.jpg 640w, /img/coins-closeup.jpg 1200w" sizes="(max-width:860px) 92vw, 540px" alt="Four ivory Story Pips on cream paper, three showing the gold heart and one turned over to show its peel-off backing" width="1200" height="1200" loading="lazy"></picture></div>
    <div class="steps3 col">
      <div class="step"><div class="n" style="background:var(--teal)">1</div><h3>Tap a coin</h3><p>Hold your phone on any coin from the folder. The recorder opens. No app, no codes.</p></div>
      <div class="step"><div class="n" style="background:var(--orange)">2</div><h3>Tell the story</h3><p>Press the big round button and talk. Listen back, trim it, and save it with your email. You get 24 hours to redo it, then it's locked in for good.</p></div>
      <div class="step"><div class="n" style="background:var(--green)">3</div><h3>Place it by a photo</h3><p>Peel the back and press the coin onto the page, card or keepsake. Anyone who taps it hears the story.</p></div>
    </div>
  </div></div></section>`;
}

// Example pages (Mosaic Moments layouts, used with permission) with a Story Pip added. Images live in /public/gallery.
const GALLERY = [
  ["thanksgiving", "Thanksgiving 2021", "Dad's famous strawberry crepes, in his words"],
  ["blessing-day", "Blessing Day", "A message from Mom and Dad on her big day"],
  ["first-christmas", "First Christmas", "Grandma tells the story of the morning"],
  ["seasons", "Grateful for Seasons", "Why fall is her favorite, told in her voice"],
  ["snow-puppy", "Snow Puppy", "The day Sadie saw snow for the first time"],
  ["wedding", "Together", "The day I said I do, told by the bride"],
];
const GALLERY_CSS = `.gal{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:34px;text-align:left}@media(max-width:820px){.gal{grid-template-columns:repeat(2,1fr);gap:12px}}
.gal button{all:unset;cursor:zoom-in;display:block;background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 8px 24px rgba(60,40,30,.08)}.gal button:focus-visible{outline:3px solid var(--teal)}
.gal img{display:block;width:100%;height:auto;aspect-ratio:1}.gal b{display:block;padding:12px 14px 0;font-size:17px}.gal span{display:block;padding:2px 14px 14px;font-size:14px;color:var(--muted)}
.credit{font-size:14px;color:var(--muted);margin-top:18px}.credit a{color:var(--teal-d)}
dialog.lb{border:0;padding:0;border-radius:18px;max-width:min(92vw,820px);background:#fff}dialog.lb::backdrop{background:rgba(30,20,20,.7)}dialog.lb img{display:block;width:100%;height:auto}dialog.lb p{margin:0;padding:12px 16px;font-size:16px}dialog.lb button{position:absolute;top:8px;right:8px;border:0;background:#fff;border-radius:99px;width:40px;height:40px;font-size:22px;cursor:pointer}`;
function gallery(limit = GALLERY.length) {
  return `<div class="gal">${GALLERY.slice(0, limit).map(([k, t, d]) => `<button type="button" data-full="/gallery/${k}.jpg" data-cap="${esc(t)}: ${esc(d)}"><img src="/gallery/${k}-sm.jpg" alt="${esc(t)} scrapbook page with a Story Pips story coin" loading="lazy" width="520" height="520"><b>${esc(t)}</b><span>${esc(d)}</span></button>`).join("")}</div>
  <p class="credit">Example pages by <a href="https://www.mosaicmoments.com/" target="_blank" rel="noopener">Mosaic Moments</a>, shown with a Story Pips story coin added.</p>
  <dialog class="lb" id="lb"><button type="button" aria-label="Close" onclick="this.closest('dialog').close()">×</button><img alt=""><p></p></dialog>
  <script>(function(){var d=document.getElementById("lb");document.querySelectorAll(".gal button").forEach(function(b){b.onclick=function(){d.querySelector("img").src=b.dataset.full;d.querySelector("p").textContent=b.dataset.cap;d.showModal()}});d.onclick=function(e){if(e.target===d)d.close()}})();</script>`;
}

export function galleryPage(env) {
  const body = `<section><div class="w center"><div class="eyebrow">Gallery</div><h1 style="font-size:46px">See it on real pages</h1>
  <p class="lead">One small coin, and the page tells its own story. Tap any page to see it bigger.</p>${gallery()}
  <p style="margin-top:30px"><a class="btn orange" href="/shop">${PRE ? "See the set" : "Shop the set"}</a></p></div></section>`;
  return page(env, { title: "Gallery: Story Pips on real scrapbook pages | Story Pips", desc: "Examples of Story Pips audio story coins on real scrapbook pages.", body, path: "/gallery" });
}

// Watercolor illustrations (Dec 15) for the idea cards; cards without one keep their drawn art.
const IDEA_PHOTO = {
  scrapbooks: ["scrapbook", "Watercolor of a scrapbook page with seaside photos and a Story Pip beside them"],
  memorials: ["memorial", "Watercolor of a framed photo of a smiling gardener beside her gloves and a letter with a Story Pip"],
  heirlooms: ["teacup", "Watercolor of hands unwrapping a blue and white teacup, with a gift tag that has a Story Pip on it"],
  family: ["baking", "Watercolor of a grandmother and granddaughter baking star cookies beside a recipe card with a Story Pip"],
  "memory-care": ["grandma", "Watercolor of a grandmother and her daughter looking through a photo album with a Story Pip on the page"],
  holidays: ["christmas", "Watercolor of a Christmas gift with a velvet bow and a paper tag that has a Story Pip on it"],
  "baby-books": ["baby", "Watercolor of a baby book with footprints and a smiling baby photo, with a Story Pip on the page"],
};
export function ideaArt(slug, big) {
  const ph = IDEA_PHOTO[slug];
  if (!ph) return ART[slug];
  const [n, alt] = ph, sz = big ? "(max-width:600px) 92vw, 520px" : "(max-width:560px) 92vw, (max-width:1000px) 46vw, 290px";
  return `<picture><source srcset="/img/mood/${n}-sm.webp 640w, /img/mood/${n}.webp 1200w" sizes="${sz}" type="image/webp"><img src="/img/mood/${n}-sm.jpg" srcset="/img/mood/${n}-sm.jpg 640w, /img/mood/${n}.jpg 1200w" sizes="${sz}" alt="${esc(alt)}" width="1200" height="800" loading="lazy"></picture>`;
}
export function ideasGrid(exclude, limit = INDUSTRIES.length) {
  return `<div class="ideas-grid">${INDUSTRIES.filter((i) => i.slug !== exclude).sort((a, b) => !IDEA_PHOTO[a.slug] - !IDEA_PHOTO[b.slug]).slice(0, limit).map((i) => `
    <a class="idea" href="/for/${i.slug}"><div class="idea-art">${ideaArt(i.slug)}</div><div class="idea-body"><h3>${esc(i.name)}</h3><p>${esc(i.short)}</p><span class="more" style="color:${i.color}">See ideas →</span></div></a>`).join("")}</div>`;
}

const IDEAS_CSS = `
.offer{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px;max-width:560px}.offer div{flex:1 1 150px;background:#fff;border:2px solid var(--line);border-radius:14px;padding:10px 14px}.offer b{display:block;font-size:16px;line-height:1.3;color:var(--ink)}.offer span{display:block;font-size:14px;line-height:1.35;color:var(--muted)}.havecode{font-size:15px;color:var(--muted);margin:12px 0 0}.havecode a{color:var(--teal-d);font-weight:700}
.ck{position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:640px;margin:0 auto;background:#fff;border:2px solid var(--line);border-radius:18px;box-shadow:0 12px 40px rgba(40,30,30,.18);padding:14px 16px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}.ck[hidden]{display:none}.ck p{margin:0;flex:1 1 260px;font-size:15px}.ck div{display:flex;gap:8px}.ck .btn{padding:10px 18px;font-size:15px}
.quick{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;margin-top:22px;background:#fff;border:2px solid var(--line);border-radius:16px;padding:10px 10px 10px 18px;max-width:470px}
@media(max-width:600px){.quick{flex-wrap:wrap;padding:14px}.quick label{flex-basis:100%}}
.quick label{font-weight:800;font-size:15px;line-height:1.25}.quick label span{display:block;font-weight:400;font-size:13px;color:var(--muted)}
.quick input{flex:1;min-width:0;width:100%;text-overflow:clip;font:800 18px Mulish,sans-serif;letter-spacing:2px;text-transform:uppercase;padding:12px 14px;border:2px solid #cfd4d8;border-radius:12px}
.quick input::placeholder{letter-spacing:0;text-transform:none;font-weight:400;color:#7a7f87}
.quick button{font:800 17px Mulish,sans-serif;background:var(--teal);color:#fff;border:0;border-radius:12px;padding:13px 22px;cursor:pointer;min-height:48px}
.ideas-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:40px;text-align:left}
@media(max-width:1000px){.ideas-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:560px){.ideas-grid{grid-template-columns:1fr}}
.idea{background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden;text-decoration:none;color:var(--ink);display:flex;flex-direction:column;transition:transform .15s,box-shadow .15s}
.idea:hover{transform:translateY(-3px);box-shadow:0 12px 28px rgba(40,50,60,.12)}
.idea-art svg{display:block;width:100%;height:auto}.idea-art img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover}.idea-body{padding:18px 20px 20px}.idea-body h3{font-size:19px}.idea-body p{color:var(--muted);font-size:16px;margin:0 0 10px}
.more{font-weight:800;font-size:16px}
.ind-art{max-width:520px;width:100%;margin:0 auto;border-radius:22px;overflow:hidden;box-shadow:0 18px 50px rgba(40,50,60,.14)}.ind-art svg{display:block;width:100%;height:auto}.ind-art img{display:block;width:100%;height:auto}
.uses{display:grid;grid-template-columns:repeat(2,1fr);gap:18px;margin-top:36px}@media(max-width:700px){.uses{grid-template-columns:1fr}}
.use{background:#fff;border-radius:16px;padding:22px 24px;border-left:6px solid var(--teal)}.use p{color:var(--muted);margin:0;font-size:17px}
.prompts{list-style:none;padding:0;margin:24px 0 0;counter-reset:q}.prompts li{counter-increment:q;position:relative;padding:14px 0 14px 52px;border-bottom:1px solid var(--line);font-size:19px}
.prompts li::before{content:counter(q);position:absolute;left:0;top:12px;width:34px;height:34px;border-radius:9px;background:var(--orange);color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:17px}
.callout{background:var(--cream);border-radius:18px;padding:22px 26px;margin-top:28px;font-size:17px;color:var(--ink)}
.hero-collage{position:relative;height:520px;max-width:540px;width:100%;margin:0 auto}
.hero-collage .tile{position:absolute;width:47%;border-radius:18px;overflow:hidden;box-shadow:0 14px 34px rgba(40,50,60,.16);background:#fff}.hero-collage .tile svg{display:block;width:100%;height:auto}
.hero-collage .t1{left:0;top:0;transform:rotate(-4deg)}.hero-collage .t2{right:0;top:0;transform:rotate(3deg)}.hero-collage .t3{left:3%;bottom:6px;transform:rotate(3deg)}
.hero-collage .phone{right:6%;bottom:0;width:33%;min-width:150px;transform:rotate(5deg)}
@media(max-width:520px){.hero-collage{height:430px}}
`;

export const HOME_FAQ = [
    ["Do the people listening need an app?", "No. They hold their phone on the coin and the story opens in their web browser. They press play. That's it."],
    ["Which phones work?", "iPhone XS and newer, and most Android phones from the last several years. Older iPhones (7, 8, X) work too by turning on the tag reader in Control Center. Our guide shows how."],
    ["How long can a story be?", "Up to 5 minutes per coin. Most of the best stories are one to three minutes."],
    ["Can I change a story later?", "For 24 hours after you save it, yes. Tap the coin and choose “Redo this story.” After that it’s locked in for good, so no one can ever record over it by accident."],
    ["Do the coins need batteries or charging?", "Never. The phone powers the coin for the moment it's being tapped, the same way a contactless payment card works."],
    ["What can I stick them on?", "Paper, cardstock, wood, plastic, glass and fabric-covered boards. Metal blocks the signal, so put the coin on a non-metal spot or a small card instead."],
    ["What if I get a new phone?", "Your stories are saved to your email, not your phone. On any phone, go to storypips.com/my and sign in with a code we email you."],
    ["Can I give coins as a gift?", "Yes. Each coin stands on its own. Whoever saves the first story on a coin owns it, so you can hand blank coins to anyone."],
    ["How long will my stories stay online?", "There are no monthly fees, and stories stay up as long as Story Pips is running. Every story is backed up every night."],
    ["Can I keep my own copy of a story?", "Yes. On your My stories page, tap “Save a copy” next to any story to download the audio file to your phone or computer."],
    ["What happens if Story Pips ever shuts down?", "We'd post a notice on this website and email customers with as much warning as we can, so you have time to save a copy of every story."],
    ["Who can hear my stories?", "Anyone who taps the coin. Story links are random and hidden from search engines, but they aren't password protected, so don't record anything you need kept private. Saved stories lock 24 hours after saving, and then no one can change them."],
    ["What if a coin stops working?", "Email us a photo and we'll mail you a free replacement."],
    ["Are the coins safe around little kids?", "Coins are small parts and can be a choking hazard. Keep them away from children under 3, and place them on pages and keepsakes out of reach of babies and toddlers."],
    ["Can I send a set as a gift?", "Yes. At checkout, enter their name and address as the shipping address and it goes straight to them."],
    ["How fast does it ship?", "Orders ship the same or next business day by USPS from Arizona, then arrive in 3 to 7 business days. Shipping is free."],
    ["What is your return policy?", "Unopened sets can be returned within 30 days. Once a story has been saved on any coin in a set, the sale is final, but we'll always replace a coin that doesn't work."],
];

// The homepage shows only these; /faq has all of them.
const HOME_TOP_FAQ = HOME_FAQ.filter(([q]) => /^(Do the people|Which phones|Can I change|What can I stick|How long will my|Can I give coins)/.test(q));

export const PROMPTS_CTA = `<section class="prompts-cta"><div class="w center">
  <div class="eyebrow">Free</div><h2>10 questions to ask Mom or Dad while you still can</h2>
  <p class="lead">A one-page list of story prompts that actually get good answers.</p>
  <form class="signup" method="post" action="/notify"><input type="hidden" name="interest" value="prompts"><input type="email" name="email" placeholder="you@email.com" required aria-label="Email"><button class="btn orange">Show me the prompts</button></form>
  <p class="note" style="font-size:14px">The list opens on the next page, ready to print, and we'll email you a copy. After that, only occasional new ideas by email. Unsubscribe anytime.</p>
</div></section>`;

export async function landing(req, env) {
  const url = new URL(req.url);
  const demo = await getDemo(env);
  const app = env.APP_NAME || "Story Pips";
  const body = `
<header class="hero"><div class="w">
  <div>
    <div class="eyebrow">Tap a keepsake. Hear its story.</div>
    <h1>Hear their voice <b>right next to the photo</b></h1>
    <p class="lead">Grandma telling the story behind the photo. Dad's toast at the wedding. ${esc(app)} are small recordable memory tags you place beside a photo. Tap one with your phone and the recorded voice plays right on your phone. No app needed.</p>
    <div class="actions"><a class="btn orange" href="/shop">${PRE ? "See the set" : "Shop the set"}</a>${demo ? `<button type="button" class="btn alt" onclick="playDemo()">▶ Hear a real story</button>` : `<a class="btn alt" href="/how-it-works">See how it works</a>`}</div>
    <div class="trust"><span>No app to download</span><span>iPhone &amp; Android</span><span>No batteries</span></div>
    ${offerStrip(env)}
  </div>
  <div class="hero-photo"><div class="ha" role="img" aria-label="The Story Pips folder opens, a phone taps a navy Story Pip, and Grandma's recorded story starts playing">
    <picture class="hero-pic"><source srcset="/img/cover.webp" type="image/webp"><img src="/img/cover.jpg" alt="" width="900" height="1200" fetchpriority="high"></picture>
    <div class="ha-in" aria-hidden="true"><picture><source srcset="/img/inside.webp" type="image/webp"><img src="/img/inside.jpg" alt="" width="1200" height="900" loading="lazy"></picture></div>
    <div class="ha-rip" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="ha-ph" aria-hidden="true"><div class="ha-sc">${HEART(30, "#1F3A5F", "ha-lg")}<b>Grandma's fishing trip</b><div class="ha-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span>&#9654; Playing &middot; 0:42</span></div></div>
  </div></div>
</div></header>

${stepsSection(app)}

<section id="gallery"><div class="w center"><div class="eyebrow">Gallery</div><h2>See it on real pages</h2><p class="lead">One small coin, and the page tells its own story.</p>${gallery(3)}<p class="more-link"><a class="btn alt" href="/gallery">See more pages</a></p></div></section>

<section class="feat" id="ideas"><div class="w center">
  <div class="eyebrow">Ideas</div><h2>Anything with a story can tell it</h2>
  <p class="lead">Pages, frames, boxes, books and ornaments. Here are some favorite ways people use ${esc(app)}.</p>
  ${ideasGrid("", 4)}
  <p class="more-link"><a class="btn alt" href="/ideas">See all ideas</a></p>
</div></section>

${giftSection(true)}

${shopSection(env)}

${PROMPTS_CTA}

<section id="faq"><div class="w">
  <div class="center"><div class="eyebrow">Questions</div><h2>Good to know</h2></div>
  ${faqBlock(HOME_TOP_FAQ)}
  <p class="center more-link"><a class="btn alt" href="/faq">See all questions</a></p>
</div></section>
${havePack}`;
  return page(env, { title: `${app} | Story Coins You Tap With Your Phone to Hear the Story`, desc: `${app} are tap-with-your-phone audio story coins for scrapbooks, photos and keepsakes. Record a story once, and anyone who taps it with a phone hears it in your voice. No app.`, body, banner: joinedBanner(url), path: "/", ld: [faqLd(HOME_TOP_FAQ)] });
}

export async function industryPage(req, env, slug) {
  const ind = bySlug(slug);
  if (!ind) return null;
  const url = new URL(req.url);
  const app = env.APP_NAME || "Story Pips";
  const waitlist = ind.product === "waitlist";
  const faqs = [...ind.faqs, ["Do the people listening need an app?", "No. They tap with their phone and the story opens in the web browser."], ["How long can a story be?", "Up to 5 minutes per coin."]];
  const body = `
<header class="hero"><div class="w">
  <div>
    <div class="eyebrow" style="color:${ind.color}">${esc(ind.eyebrow)}</div>
    <h1>${ind.title}</h1>
    <p class="lead">${esc(ind.lead)}</p>
    <div class="actions">${waitlist ? `<a class="btn orange" href="#notify">Join the list</a><a class="btn alt" href="#shop">Shop the set</a>` : `<a class="btn orange" href="${PRE ? "#notify" : "#shop"}">${PRE ? "Join the launch list" : "Shop the set"}</a><a class="btn alt" href="#uses">See ideas</a>`}</div>
    <div class="trust"><span>No app to download</span><span>iPhone &amp; Android</span><span>No batteries</span></div>
    ${offerStrip(env)}
  </div>
  <div class="ind-art">${ideaArt(ind.slug, true)}</div>
</div></header>

<section id="uses" class="feat"><div class="w">
  <div class="center"><div class="eyebrow">Ways to use it</div><h2>${esc(ind.name)}</h2></div>
  <div class="uses">${ind.uses.map(([h, p], i) => `<div class="use" style="border-left-color:${["var(--teal)", "var(--orange)", "var(--green)", "var(--purple)", ind.color][i % 5]}"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>
  <div class="callout"><b>Good to know:</b> ${esc(ind.note)}</div>
  ${waitlist ? signupForm(ind.slug, ind.waitlistTitle, "Leave your email and we'll tell you the day they're available.") : ""}
  ${ind.bulk ? `<div class="callout"><b>Ordering for a community?</b> Email us about larger orders. ${env.SUPPORT_CONTACT ? `Contact ${esc(env.SUPPORT_CONTACT)}.` : `Leave your email below and we'll reach out.`}</div>${env.SUPPORT_CONTACT ? "" : signupForm("bulk-" + ind.slug, "Bulk and community pricing", "We'll get in touch about pricing for your community.")}` : ""}
</div></section>

<section><div class="w split">
  <div><div class="eyebrow">What to record</div><h2>Not sure what to say?</h2><p class="lead">Start with one of these. Talk like you're telling someone you love, sitting right next to you.</p></div>
  <ol class="prompts">${ind.prompts.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
</div></section>

${stepsSection(app)}

${shopSection(env, waitlist ? "" : ind.slug)}

${PROMPTS_CTA}

<section><div class="w">
  <div class="center"><div class="eyebrow">Questions</div><h2>Good to know</h2></div>
  ${faqBlock(faqs)}
</div></section>

<section class="feat"><div class="w center"><div class="eyebrow">More ideas</div><h2>Other ways to use ${esc(app)}</h2>${ideasGrid(ind.slug)}</div></section>
${havePack}`;
  const [st, sd] = SEO[ind.slug] || [`${app} for ${ind.name}`, ind.lead];
  return page(env, { title: `${st} | ${app}`, desc: sd, body, banner: joinedBanner(url), path: `/for/${ind.slug}`, ld: [faqLd(faqs)] });
}

export const STORY_PROMPTS = [
  "What is your earliest memory of your own mom or dad?",
  "How did you meet, and what did you think at first?",
  "What was the house you grew up in like?",
  "What job did you hate, and what did it teach you?",
  "What is the funniest thing that ever happened to our family?",
  "What recipe do you make that nobody else gets right? Walk me through it.",
  "What was the hardest year, and how did you get through it?",
  "What did you want to be when you were 10?",
  "What is something you have never told us about being young?",
  "What do you want the grandkids to know about you?",
];

function promptsPage(env) {
  const app = env.APP_NAME || "Story Pips";
  const body = `<section><div class="w" style="max-width:720px">
  <div class="center"><div class="eyebrow">Your free list</div><h1 style="font-size:40px">10 questions to ask Mom or Dad</h1>
  <p class="lead">Ask one at a time, let them wander, and press record. The best stories usually come after the first answer.</p></div>
  <ol class="plist">${STORY_PROMPTS.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
  <p class="center"><button class="btn alt" onclick="print()">Print this list</button> <a class="btn orange" href="/shop">Put their answers on a keepsake</a></p>
  <p class="note">Tip: you can upload a recording you made on your phone, so you don't need a coin to start asking.</p>
</div></section>`;
  return page(env, { title: `10 questions to ask Mom or Dad | ${app}`, desc: "Story prompts that get good answers.", body, path: "/notify" });
}

// onJoin(email, interest) sends the welcome email (see joinList in index.js).
export async function notify(req, env, onJoin) {
  const f = await req.formData();
  const email = String(f.get("email") || "").trim().toLowerCase().slice(0, 200);
  const interest = String(f.get("interest") || "general").replace(/[^a-z0-9-]/gi, "").slice(0, 40) || "general";
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS waitlist (email TEXT NOT NULL, interest TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (email, interest))").run();
    await env.DB.prepare("INSERT OR IGNORE INTO waitlist (email, interest, created_at) VALUES (?, ?, ?)").bind(email, interest, Date.now()).run();
    await onJoin(email, interest);
  }
  if (interest === "prompts") return promptsPage(env);
  // Signups from the ad landing page (src/funnel.js) go to its own thank-you page.
  if (/^ad(-|$)/.test(interest)) return new Response(null, { status: 303, headers: { Location: "/hear/thanks" } });
  const back = interest === "mosaic" ? "/mm" : interest.startsWith("shop-") ? "/shop" : bySlug(interest.replace(/^bulk-/, "")) ? `/for/${interest.replace(/^bulk-/, "")}` : "/";
  return new Response(null, { status: 303, headers: { Location: `${back}?joined=1` } });
}

// Printable large-print insert: two half-letter (5.5 x 8.5 in) guides per letter sheet.
export function insertSheet(req, env) {
  const app = esc(env.APP_NAME || "Story Pips");
  const host = esc(new URL(req.url).host);
  const one = `<div class="ins">
    <div class="top">${LOGO}<b>${app}</b><span>Every page has a story</span></div>
    <h1>Welcome! Here's how it works.</h1>
    <h2><i style="background:var(--orange)"></i>Record a story</h2>
    <ol>
      <li>Stick a ${app.replace(/s$/, "")} on your page or keepsake.</li>
      <li>Unlock your phone and hold it flat on the coin.<br><small>iPhone: use the top edge. Android: use the middle of the back.</small></li>
      <li>Tap the message that pops up.</li>
      <li>The first time only, type the code from your pack card. (Or point your camera at the square code on the card.)</li>
      <li>Give it a name. Press the <b>orange button</b>, tell the story, press it again to stop. Press <b>Save story</b>.</li>
    </ol>
    <h2><i style="background:var(--teal)"></i>Listen to a story</h2>
    <ol><li>Hold your phone on the coin, tap the message, and press the big play button. No app, no code.</li></ol>
    <h2><i style="background:var(--green)"></i>Nothing happens?</h2>
    <ul><li>Make sure the phone is unlocked. Hold still for 2 seconds.</li><li>Android: turn on <b>NFC</b> in Settings.</li></ul>
    <div class="tip"><b>Tip:</b> Tell it like you're showing the page to a grandchild. Who is in it? Where were you? Why does it matter? One to three minutes is perfect.</div>
    <div class="help"><b>Need help?</b> Visit <b>${host}/help</b><br><small>Keep your pack card somewhere safe. It's the key to changing your stories.</small></div>
  </div>`;
  const doc = `<!doctype html><html><head><meta charset="utf-8"><title>${app} pack insert</title>${FONTS}<style>
  :root{--teal:#1F3A5F;--teal-d:#152A46;--orange:#B08A3E;--green:#5E7A66;--purple:#3F5A4A}
  @page{size:letter landscape;margin:0}
  body{margin:0;font-family:Mulish,sans-serif;color:#2f3338}
  .sheet{width:11in;height:8.5in;display:flex}
  .ins{width:5.5in;height:8.5in;padding:.42in .45in;box-sizing:border-box;border-right:1px dashed #ccc;display:flex;flex-direction:column}
  .ins:last-child{border-right:0}
  .lg{display:inline-block;vertical-align:middle}
  .top{display:flex;align-items:center;gap:8px;font-size:15pt}.top span{margin-left:auto;font-size:9pt;color:#6a6f76}
  h1{font-weight:300;font-size:23pt;line-height:1.15;margin:12px 0 4px}
  h2{font-size:15.5pt;margin:12px 0 4px;display:flex;align-items:center;gap:8px}h2 i{width:14px;height:14px;border-radius:4px;display:inline-block}
  ol,ul{margin:0;padding-left:24px;font-size:13.5pt;line-height:1.36}li{margin:3px 0}small{font-size:10pt;color:#5b6068}
  .tip{background:#fbf8f3;border-radius:10px;padding:9px 12px;font-size:12pt;margin-top:12px;line-height:1.35}
  .help{margin-top:auto;border-top:2px solid #e7e9ec;padding-top:10px;font-size:12.5pt;line-height:1.35}
  .bar{padding:12px;font-family:Mulish}.bar button{font:700 15px Mulish;padding:10px 18px;border:0;border-radius:99px;background:var(--teal);color:#fff}
  @media print{.bar{display:none}}
  </style></head><body><div class="bar">Prints 2 inserts per letter sheet (landscape). Cut down the middle. <button onclick="print()">Print</button></div>
  <div class="sheet">${one}${one}</div></body></html>`;
  return new Response(doc, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// ---------------- policy pages ----------------
const LEGAL = {
  privacy: ["Privacy policy", (app, mail) => `
    <p>${app} lets you attach recorded stories to coins that anyone can tap with a phone to listen. This page explains what we keep and why, in plain language.</p>
    <h3>What we collect</h3>
    <ul>
      <li><b>Your stories.</b> The audio you record or upload, plus the title and "told by" name you type in.</li>
      <li><b>Your email and sign-in.</b> When you save a story, we ask for your email and send a code to confirm it. That email is your account, so you can find your stories on any phone. We save a small cookie on your phone so you stay signed in.</li>
      <li><b>Your email,</b> if you join our launch list or email us. We only use it to reply and to send Story Pips news, and you can unsubscribe anytime.</li>
      <li><b>Order details,</b> like your name and shipping address, when you buy. Payments are handled by our payment processor. We never see or store your full card number.</li>
      <li><b>Basic technical logs</b> kept by our hosting provider to keep the service running and secure, and a simple count of how many times each story is played.</li>
    </ul>
    <h3>Who can hear your stories</h3>
    <p><b>Anyone who taps the coin, or has its web link, can listen.</b> That's how ${app} works without an app. Please don't record anything you want kept private. Saved stories lock 24 hours after saving, and then no one can change them.</p>
    <h3>How we use it</h3>
    <p>To run ${app}: storing and playing your stories, shipping your order, and answering your questions. We don't sell your information.</p>
    <h3 id="cookies">Analytics and ads cookies</h3>
    <p>On our shop pages (not on story pages), we ask before using Google Analytics and the Meta (Facebook) Pixel. If you tap OK, they set cookies that tell us which pages and ads bring visitors, and let us show Story Pips ads to people who visited. If you tap No thanks, they don't load. You can change your choice anytime with "Cookie settings" at the bottom of any shop page. Story pages and the recorder never load these tools.</p>
    <h3>Where it's stored</h3>
    <p>Stories and account information are stored with our cloud hosting provider, Cloudflare, in the United States.</p>
    <h3>Removing your stories</h3>
    <p>To delete a story or your account, email ${mail} from the email address your stories are saved to, and tell us which stories.</p>
    <h3>Children</h3>
    <p>${app} is meant to be purchased and used by adults. Recordings may include children's voices when an adult chooses to include them. If you believe a child has given us information without a parent's permission, email ${mail} and we'll delete it.</p>
    <h3>Questions</h3>
    <p>Email ${mail}. If this policy changes, we'll update the date at the top of this page.</p>`],
  terms: ["Terms of use", (app, mail) => `
    <p>By using ${app} coins and this website, you agree to these terms.</p>
    <h3>Your stories are yours</h3>
    <p>You own what you record. You give us permission to store your recordings and play them for anyone who taps your coins or visits their links. That's the service you're buying.</p>
    <h3>What you can record</h3>
    <p>You're responsible for what you upload. Only record or upload audio you have the right to share, and get permission from the people you record when you can. Don't upload anything illegal, hateful, threatening, or sexually explicit. We may remove content that breaks these rules.</p>
    <h3>Reporting a story</h3>
    <p>If you hear a story that breaks these rules, uses your voice or recording without permission, or infringes your copyright, tap "Report this story" under the player or email ${mail} with the story's web address. We'll review it, usually within 2 business days, and may take it down while we look into it. If we remove a story, we'll let its owner know by email.</p>
    <h3>Who can record</h3>
    <p>You must be at least 18 to buy coins and save stories, or have a parent or guardian do it with you. Children's voices are welcome in stories when a parent or guardian chooses to include them.</p>
    <h3>Owning a coin</h3>
    <p>Each coin holds one story. Whoever first saves a story on a coin owns it, and it's linked to their email. The owner can redo a story for 24 hours after first saving it. After that it is locked and can't be recorded over or replaced. If you give someone a blank coin, it becomes theirs when they save a story on it. Keep your email account secure, since it's how you sign in to see your stories.</p>
    <h3>Keeping stories available</h3>
    <p>We work hard to keep your stories playing for years to come, but no online service can promise it will never go down or change. If we ever plan to shut ${app} down, we'll post a notice on this website and email customers we have addresses for, with as much advance notice as we reasonably can.</p>
    <h3>Phones and coins</h3>
    <p>Coins work with most recent iPhones and Android phones. Metal, thick cases and some surfaces can block them. See our <a href="/help">help page</a> for tips.</p>
    <h3>Limits</h3>
    <p>${app} is provided as is. To the fullest extent the law allows, our total responsibility for any claim is limited to what you paid for your keepsake set.</p>
    <h3>Law</h3>
    <p>These terms are governed by the laws of the State of Arizona.</p>
    <h3>Questions</h3>
    <p>Email ${mail}.</p>`],
  shipping: ["Shipping & returns", (app, mail) => `
    <h3>Shipping</h3>
    <ul>
      <li>We ship within the United States from Arizona, by USPS.</li>
      <li>Shipping is free. Orders ship the same or next business day (Monday to Friday, Arizona time), then USPS delivers in 3 to 7 business days.</li>
      ${holidayCutoff() ? `<li><b>Christmas:</b> order by ${holidayCutoff().day}, 11:59 pm Arizona time, for delivery before Christmas. USPS sets delivery times, so we cannot promise a date, but orders placed by then have the full 3 to 7 business days to arrive.</li>` : ""}
      <li>Sending a gift? Enter the recipient's name and address as the shipping address at checkout.</li>
    </ul>
    <h3>Returns</h3>
    <ul>
      <li>Unopened keepsake sets can be returned within 30 days of delivery for a full refund of the purchase price. Email ${mail} to start a return.</li>
      <li>Once a story has been saved on any coin in a set, the sale is final.</li>
    </ul>
    <h3>Coins that don't work</h3>
    <p>If a coin doesn't open a page when tapped, email ${mail} with a photo of the coin and the email your stories are saved to. We'll mail a free replacement.</p>
    <h3>Lost or damaged packages</h3>
    <p>If your package doesn't arrive or arrives damaged, email ${mail} and we'll make it right.</p>`],
};

export function legalPage(req, env, which) {
  const app = esc(env.APP_NAME || "Story Pips");
  const contact = env.SUPPORT_CONTACT || "help@storypips.com";
  const mail = `<a href="mailto:${esc(contact)}">${esc(contact)}</a>`;
  const [title, body] = LEGAL[which];
  return page(env, {
    title: `${title} | ${env.APP_NAME || "Story Pips"}`, desc: `${title} for ${env.APP_NAME || "Story Pips"} audio story coins you tap with your phone.`, path: `/${which}`,
    body: `<section style="padding-top:56px"><div class="w legal" style="max-width:760px">
      <div class="eyebrow">${app}</div><h1 style="font-size:44px">${esc(title)}</h1>
      <p class="muted" style="color:var(--muted)">Last updated December 9, 2026</p>${body(app, mail)}</div></section>
      <style>.legal h3{margin:30px 0 8px}.legal ul{padding-left:22px}.legal li{margin:6px 0}.legal p,.legal li{font-size:18px}</style>`,
  });
}

// Stripe payment links redirect here after payment: /thanks?packs=1|2|3
export function thanksPage(req, env) {
  const n = Math.max(1, Math.min(3, parseInt(new URL(req.url).searchParams.get("packs") || "1", 10) || 1));
  const price = parseFloat(setOptions(env)[n - 1].price).toFixed(2);
  const body = `<section><div class="w center" style="max-width:640px">
  <div class="eyebrow">Order received</div><h1 style="font-size:40px">Thank you!</h1>
  <p class="lead">Your ${n === 1 ? "keepsake set ships" : `${n} keepsake sets ship`} the same or next business day by USPS. Stripe is emailing your receipt now.</p>
  <p class="lead">While you wait, pick the first few stories you want to capture.</p>
  <p><a class="btn orange" href="/notify-prompts">See 10 story prompts</a></p>
</div></section>`;
  const track = `var k="ts_thanks_"+location.search;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,1)}catch(e){}tsTrack("Purchase","purchase",{value:${parseFloat(price)},packs:${n}});`;
  return page(env, { title: "Thank you | Story Pips", desc: "Order received.", body, path: "/thanks", track });
}
export function promptsList(env) { return promptsPage(env); }


/* ---------------- Bulk: one voice, many coins ---------------- */
const BULK_TIERS = [
  { qty: 100, each: 1.00 },
  { qty: 250, each: 0.95 },
  { qty: 500, each: 0.90, best: true },
  { qty: 1000, each: 0.85 },
  { qty: 2000, each: 0.75 },
];
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const BULK_CSS = `.btiers{display:grid;grid-template-columns:repeat(5,1fr);gap:16px;margin-top:40px}
@media(max-width:980px){.btiers{grid-template-columns:repeat(2,1fr)}}@media(max-width:520px){.btiers{grid-template-columns:1fr}}
.btier{background:#fff;border:2px solid var(--line);border-radius:20px;padding:22px 18px;position:relative;text-align:center}
.btier.best{border-color:var(--burgundy,#1F3A5F)}
.btier .q{font-family:Fraunces,serif;font-size:34px;font-weight:700;color:var(--ink)}.btier .q span{display:block;font-family:Mulish,sans-serif;font-size:15px;font-weight:600;color:var(--muted)}
.btier .e{font-size:26px;font-weight:800;color:#1F3A5F;margin-top:12px}.btier .e span{font-size:15px;font-weight:600;color:var(--muted)}
.btier .t{color:var(--muted);margin-top:4px;font-size:16px}
.btier .badge{position:absolute;top:-13px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:12px;padding:4px 10px}
.bex{display:grid;grid-template-columns:1.1fr 1fr;gap:28px;align-items:center;background:#fff;border:2px solid var(--line);border-radius:24px;padding:32px;margin-top:20px;text-align:left}
@media(max-width:820px){.bex{grid-template-columns:1fr}}
.bex table{width:100%;border-collapse:collapse;font-size:18px}.bex td{padding:10px 0;border-bottom:1px solid var(--line)}.bex td:last-child{text-align:right;font-weight:700}
.bex tr.tot td{border-bottom:0;font-size:22px;color:#1F3A5F}
.buses{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:34px;text-align:left}@media(max-width:900px){.buses{grid-template-columns:1fr 1fr}}@media(max-width:520px){.buses{grid-template-columns:1fr}}
.buses.two-ways{grid-template-columns:1fr 1fr;max-width:900px;margin-left:auto;margin-right:auto}@media(max-width:620px){.buses.two-ways{grid-template-columns:1fr}}
.buse{background:#fff;border-radius:18px;padding:22px;border:1px solid var(--line)}.buse b{display:block;font-size:19px;margin-bottom:6px}.buse p{margin:0;color:var(--muted);font-size:16px}
.bform{max-width:620px;margin:30px auto 0;text-align:left;background:#fff;border:2px solid var(--line);border-radius:22px;padding:28px}
.bform label{display:block;font-weight:700;margin:14px 0 6px}.bform input,.bform select,.bform textarea{width:100%;font:inherit;font-size:17px;padding:12px 14px;border:2px solid var(--line);border-radius:12px;background:#fff;box-sizing:border-box}
.bform textarea{min-height:96px}.bform .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:520px){.bform .two{grid-template-columns:1fr}}`;

const BULK_FAQ = [
  ["Do I record a separate story for each coin?", "No. You record or upload one story, and tapping any coin in your order plays it on the phone."],
  ["Can I use a recording I already have?", "Yes. Upload an audio file from a studio session, an audiobook clip, or a voice memo from your phone. Up to 5 minutes."],
  ["Can I change the recording later?", "Yes. Record a new version anytime and every coin updates at once, even ones already given out."],
  ["Do listeners need an app or an account?", "No. They hold their phone on the coin and the story plays in the phone's web browser. iPhone and Android."],
  ["How do the coins come?", "On their backing, packed in a box, ready to peel and stick inside a book cover, on a card, a program or a product."],
  ["Can different groups hear different messages?", "Yes, as a custom order. For example, one message for VIP copies and another for everyone else."],
];

export function bulkPage(req, env) {
  const url = new URL(req.url);
  const app = env.APP_NAME || "Story Pips";
  const sent = url.searchParams.has("sent");
  const tiers = BULK_TIERS.map((t) => `<div class="btier${t.best ? " best" : ""}">${t.best ? `<div class="badge">Popular</div>` : ""}<div class="q">${t.qty.toLocaleString("en-US")}<span>coins</span></div><div class="e">$${t.each.toFixed(2)}<span> each</span></div><div class="t">${money(t.qty * t.each)} total</div></div>`).join("");
  const ex = BULK_TIERS.find((t) => t.qty === 500);
  const regular = Math.round((ex.qty / 30) * parseFloat(env.PRICE_30 || "59.99"));
  const body = `
  <section><div class="w center">
    <div class="eyebrow">Bulk orders</div>
    <h1 style="font-size:48px;max-width:860px;margin-left:auto;margin-right:auto">One voice. Hundreds of coins.</h1>
    <p class="lead" style="max-width:720px;margin-left:auto;margin-right:auto">Record your message once and we put it on every coin. An author reading the first page, a thank-you from the couple, a founder's welcome. Anyone who taps hears you.</p>
    <p style="margin-top:22px"><a class="btn orange" href="#quote">Get bulk pricing</a></p>
  </div></section>

  <section style="padding-top:0"><div class="w center">
    <h2>Two ways to buy</h2>
    <div class="buses two-ways">
      <div class="buse"><b>Individual packs: 10, 20 or 30 coins</b><p>For families and personal keepsakes. Give every coin its own story, or put the same story on all of them. From $2.00 a coin. <a href="/#shop">See packs</a></p></div>
      <div class="buse" style="border-color:#1F3A5F"><b>Bulk: 100 to 2,000+ coins, one story</b><p>For authors, events, businesses and groups. Tap any coin and the same recording plays on your phone. From $0.75 a coin.</p></div>
    </div>
  </div></section>

  <section style="padding-top:0"><div class="w center">
    <div class="eyebrow">Bulk pricing</div><h2>The more you order, the less each one costs</h2>
    <p class="lead">Regular packs work out to $2.00 to $2.50 a coin. Bulk orders start at $1.00 and drop to $0.75.</p>
    <div class="btiers">${tiers}</div>
    <p class="note" style="margin-top:16px">Prices include one recording on every coin, changes anytime, unlimited listening and free US shipping.</p>
  </div></section>

  <section style="padding-top:0"><div class="w center">
    <div class="eyebrow">Example</div><h2>An author's book launch</h2>
    <div class="bex">
      <div><p style="font-size:19px;margin-top:0">An author is giving signed copies to the first 500 readers. She records herself reading the prologue and a short thank-you, once. Every copy gets a coin inside the front cover.</p>
      <p style="font-size:19px">Readers tap the coin and hear her voice. If she wants to add a note when the sequel comes out, she records a new version and anyone who taps one of the 500 coins hears it on their phone.</p></div>
      <table>
        <tr><td>Coins</td><td>500</td></tr>
        <tr><td>Bulk price each</td><td>$${ex.each.toFixed(2)}</td></tr>
        <tr><td>Recordings needed</td><td>1</td></tr>
        <tr><td>Same coins in regular packs</td><td style="text-decoration:line-through;color:var(--muted)">about ${money(regular)}</td></tr>
        <tr class="tot"><td>Bulk total</td><td>${money(ex.qty * ex.each)}</td></tr>
      </table>
    </div>
  </div></section>

  <section style="padding-top:0"><div class="w center">
    <h2>How bulk orders work</h2>
    <div class="buses">
      <div class="buse"><b>1. Pick a size</b><p>Choose a quantity below and tell us about your project.</p></div>
      <div class="buse"><b>2. Record it once</b><p>Record on your phone, or upload a file you already have. Up to 5 minutes.</p></div>
      <div class="buse"><b>3. We ship them ready</b><p>Every coin is set to open your one story on any phone that taps it, boxed and ready to stick.</p></div>
      <div class="buse"><b>4. Update anytime</b><p>Record a new version and every coin opens it, even ones already given out.</p></div>
    </div>
  </div></section>

  <section style="padding-top:0"><div class="w center">
    <h2>Who it's for</h2>
    <div class="buses">
      <div class="buse"><b>📚 Authors</b><p>Read the first page or a personal note, inside every signed copy.</p></div>
      <div class="buse"><b>💍 Weddings and events</b><p>A thank-you in your own voices on every favor or program.</p></div>
      <div class="buse"><b>🏪 Businesses</b><p>The story behind your product, on every box or bottle.</p></div>
      <div class="buse"><b>🕊️ Memorials and churches</b><p>A tribute or message on every program, card or keepsake.</p></div>
    </div>
  </div></section>

  <section style="padding-top:0"><div class="w center">
    <div class="callout" style="max-width:820px;margin:0 auto;text-align:left"><h3 style="margin-top:0">Custom orders</h3>
    <p style="margin:0">Need more than 2,000, a coin printed with your own logo or book cover, or different messages for different groups? Tell us what you have in mind below and we'll send a custom quote.</p></div>
  </div></section>

  <section id="quote" style="padding-top:0"><div class="w center">
    <h2>Get bulk pricing</h2>
    ${sent ? `<div class="ok" style="max-width:620px;margin:20px auto 0">Thank you! We got your request and will email you back with a quote.</div>` : `
    <p class="lead">Tell us a little about your project and we'll email you a quote and an order link.</p>
    <form class="bform" method="post" action="/bulk">
      <div class="two"><div><label for="bn">Your name</label><input id="bn" name="name" maxlength="80" required></div>
      <div><label for="be">Email</label><input id="be" type="email" name="email" maxlength="200" required></div></div>
      <div class="two"><div><label for="bq">How many coins?</label><select id="bq" name="qty">${BULK_TIERS.map((t) => `<option value="${t.qty}"${t.best ? " selected" : ""}>${t.qty.toLocaleString("en-US")} · ${money(t.qty * t.each)}</option>`).join("")}<option value="custom">More than 2,000 or custom</option></select></div>
      <div><label for="bd">Needed by <span class="muted" style="font-weight:400">(optional)</span></label><input id="bd" type="date" name="needed"></div></div>
      <label for="bu">What is it for?</label><select id="bu" name="use"><option>Book or author</option><option>Wedding or event</option><option>Business or product</option><option>Memorial or church</option><option>School or group</option><option>Something else</option></select>
      <label for="bx">Anything else we should know? <span class="muted" style="font-weight:400">(optional)</span></label><textarea id="bx" name="notes" maxlength="1000" placeholder="e.g. 500 signed copies, launching March 1"></textarea>
      <input type="text" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
      <div style="height:18px"></div><button class="btn orange" style="width:100%">Send my request</button>
    </form>`}
    ${faqBlock(BULK_FAQ)}
  </div></section>`;
  return page(env, { title: `Bulk audio story coins: one recording on every coin | ${app}`, desc: "Record one message and put it on 100 to 2,000+ tap-to-hear coins. For authors, events, businesses and memorials. From $0.75 a coin.", body: `<style>${BULK_CSS}</style>` + body, path: "/bulk", ld: [faqLd(BULK_FAQ)], track: sent ? `tsTrack("Lead","generate_lead");` : "" });
}

export async function bulkQuote(req, env) {
  const f = await req.formData();
  if (String(f.get("website") || "")) return new Response(null, { status: 303, headers: { Location: "/bulk?sent=1#quote" } });
  const g = (k, n) => String(f.get(k) || "").trim().slice(0, n);
  const email = g("email", 200).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return new Response(null, { status: 303, headers: { Location: "/bulk#quote" } });
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS bulk_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL,
    name TEXT, email TEXT, qty TEXT, use TEXT, needed TEXT, notes TEXT)`).run();
  await env.DB.prepare("INSERT INTO bulk_requests (created_at, name, email, qty, use, needed, notes) VALUES (?,?,?,?,?,?,?)")
    .bind(Date.now(), g("name", 80), email, g("qty", 20), g("use", 40), g("needed", 20), g("notes", 1000)).run();
  return new Response(null, { status: 303, headers: { Location: "/bulk?sent=1#quote" } });
}

// Landing page for the Mosaic Moments insert cards and emails: storypips.com/mm
export function mosaicPage(req, env) {
  const url = new URL(req.url);
  const app = env.APP_NAME || "Story Pips";
  const code = env.MOSAIC_CODE || "MOSAIC20";
  const body = `
<header class="hero"><div class="w">
  <div>
    <div class="eyebrow">For Mosaic Moments scrapbookers</div>
    <h1>Your pages already tell the story. <b>Now they can say it out loud.</b></h1>
    <p class="lead">${esc(app)} story coins sit right on a Mosaic Moments page. Tap one with any phone and hear Grandma tell the story behind the photo, in her own voice. No app needed.</p>
    <div class="codebox"><span>Your Mosaic Moments code</span><b>${esc(code)}</b><small>${PRE ? "Save it for launch day this spring" : "Use it at checkout"}</small></div>
    <div class="actions"><a class="btn orange" href="${PRE ? "#notify" : "#shop"}">${PRE ? "Join the launch list" : "Shop the set"}</a><a class="btn alt" href="#how">See how it works</a></div>
    <div class="trust"><span>Thin enough for album pages</span><span>Photo-safe, acid-free adhesive</span><span>No batteries</span></div>
  </div>
  <div class="hero-photo"><picture><source srcset="/img/coin-in-hand.webp" type="image/webp"><img src="/img/coin-in-hand.jpg" alt="Inside the Story Pips folder with 10 Story Pips and 2 album labels" width="1000" height="750"></picture></div>
</div></header>

<section class="feat" id="watch"><div class="w center"><div class="eyebrow">See it work</div><h2>Peel, place, tap, listen</h2>
  ${watchPicture()}
</div></section>

${stepsSection(app)}

<section><div class="w center"><div class="eyebrow">On your pages</div><h2>Made to fit a Mosaic Moments layout</h2>
  <p class="lead">Put a coin in a grid square beside the photo, or on the title block of a two-page spread. Use the album label coins on the cover so everyone knows the stories are there.</p>
  ${gallery(3)}
</div></section>

${shopSection(env, "")}

${PRE ? signupForm("mosaic", "Get your Mosaic Moments discount at launch", `Join the list and we'll email you the day sets are available. Your code ${code} will be waiting.`) : ""}
`;
  return page(env, { title: `${app} for Mosaic Moments scrapbookers`, desc: `Add a recorded voice to your Mosaic Moments pages. Tap a ${app} story coin with any phone to hear the story. Code ${code}.`, body, banner: joinedBanner(url), path: "/mm" });
}

// Shared with the ad landing page in funnel.js (its other imports are exported where they are defined).
export { LOGO };
