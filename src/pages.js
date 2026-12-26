// Subpages of the store website: /shop, /how-it-works, /ideas, /gifts, /faq.
// Shared pieces (page shell, steps, gallery, gift block, FAQ text) live in marketing.js.
import {
  esc, page, PRE, HOME_FAQ, setOptions, joinedBanner, holidayNote, safeBlock, giftSection, faqBlock, faqLd,
  stepsSection, watchPicture, featuresGrid, ideasGrid, ideaArt, getDemo, phoneMockup, PROMPTS_CTA,
} from "./marketing.js";
import { bySlug } from "./industries.js";

const PAGES_CSS = `<style>
.phead{background:url(/img/sprig-l.webp) left top/190px auto no-repeat,url(/img/sprig-r.webp) right top/190px auto no-repeat,linear-gradient(180deg,var(--cream),#fff);padding:64px 0 34px}.phead h1{font-size:clamp(34px,5vw,50px);margin-bottom:14px}
@media(max-width:900px){.phead{background-size:104px auto,104px auto,auto;padding:70px 0 20px}}
.phead+section{padding-top:44px}
.pd{display:grid;grid-template-columns:1.1fr .9fr;gap:44px;align-items:start}@media(max-width:900px){.pd{grid-template-columns:minmax(0,1fr);gap:24px}}
.pd-main{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:contain;border-radius:18px;background:var(--cream);box-shadow:0 14px 40px rgba(60,40,30,.12)}
.pd-th{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.pd-th button{all:unset;cursor:pointer;border-radius:12px;overflow:hidden;border:3px solid transparent}.pd-th button[aria-pressed=true]{border-color:var(--teal)}.pd-th button:focus-visible{outline:3px solid var(--orange);outline-offset:2px}.pd-th img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover}
.pd h1{font-size:clamp(32px,4vw,42px);margin-bottom:10px}.pd .lead{font-size:18px}
.pick{border:0;padding:0;margin:20px 0 0;display:grid;gap:12px}.pick legend{font-weight:800;font-size:17px;padding:0;margin-bottom:10px}
.pick label{position:relative;display:grid;grid-template-columns:24px 1fr auto;gap:2px 12px;align-items:center;border:2px solid var(--line);border-radius:16px;padding:14px 16px;cursor:pointer;background:#fff}
.pick label:has(input:checked){border-color:var(--teal);background:var(--cream)}.pick label:has(input:focus-visible){outline:3px solid var(--orange);outline-offset:2px}
.pick input{width:22px;height:22px;margin:0;accent-color:var(--teal);grid-row:1/3}.pick b{font-size:18px;line-height:1.3}.pick b i{font-style:normal;font-size:13px;font-weight:800;background:var(--teal);color:#fff;border-radius:99px;padding:3px 10px;margin-left:8px;white-space:nowrap}
.pick small{grid-column:2;font-size:15px;color:var(--muted);line-height:1.35}.pick .pr{grid-column:3;grid-row:1/3;font-weight:800;font-size:22px}
.buy{margin-top:18px}.buy .btn{width:100%}.buy label.em{display:block;font-weight:800;font-size:17px;margin-bottom:6px}.buy input[type=email]{width:100%;font:18px Mulish,sans-serif;padding:15px 18px;border:2px solid #9aa1a8;border-radius:14px;margin-bottom:10px}
.buy .fine{font-size:15px;color:var(--muted);margin:10px 0 0}
.ticks{list-style:none;padding:0;margin:18px 0 0}.ticks li{padding:4px 0 4px 28px;position:relative;font-size:17px}.ticks li::before{content:"✓";position:absolute;left:0;color:var(--green);font-weight:800}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:32px;text-align:left}@media(max-width:820px){.three{grid-template-columns:1fr}}.three .f{border:1px solid var(--line)}
.two2{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:32px;text-align:left}@media(max-width:820px){.two2{grid-template-columns:1fr}}.two2 .f{border:1px solid var(--line)}.two2 ul{margin:8px 0 0;padding-left:20px;color:var(--muted);font-size:17px}
.demo{position:relative;height:460px;width:230px;margin:26px auto 0}.demo .phone{position:static;width:100%;transform:none}
.faqs h2{font-size:28px;margin:44px 0 0}.faqs .faq{margin-top:8px}.jump{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:20px}.jump a{border:2px solid var(--line);background:#fff;border-radius:99px;padding:10px 18px;font-weight:700;font-size:16px;text-decoration:none}
</style>`;

const head = (eyebrow, title, lead, extra = "") => `<header class="phead"><div class="w center"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="lead">${lead}</p>${extra}</div></header>`;

const faq = (...starts) => starts.map((s) => HOME_FAQ.find(([q]) => q.startsWith(s))).filter(Boolean);

// The closing band on every subpage: one next step, straight to the shop page.
const cta = (env, title = "Ready to save a story?") => `<section><div class="w"><div class="have">
  <div><h2>${title}</h2><p>10 story coins and 2 album labels in a blue floral keepsake folder. $${esc(setOptions(env)[0].price)} with free US shipping.</p></div>
  <a class="btn" href="/shop">${PRE ? "See the set" : "Shop the set"}</a></div></div></section>`;

const SHOTS = [
  ["/img/folder-open", "-sm", "webp", "The open keepsake folder: five simple steps on the left, 10 story coins and 2 album labels on the right"],
  ["/img/coins-closeup", "-sm", "webp", "Four ivory story coins with a gold heart, one turned over to show its peel-off backing"],
  ["/img/album-gift", "-sm", "webp", "Three floral Story Pips folders on an open family album beside a phone playing a story"],
  ["/gallery/thanksgiving", "-sm", "jpg", "A Thanksgiving scrapbook page with a story coin beside the photos"],
];

export function shopPage(req, env) {
  const app = env.APP_NAME || "Story Pips", opts = setOptions(env), one = parseFloat(opts[0].price);
  const live = !PRE && opts.every((o) => o.link);
  const pick = `<fieldset class="pick"><legend>How many sets?</legend>${opts.map((o, i) => {
    const save = Math.round(one * o.n - parseFloat(o.price));
    return `<label><input type="radio" name="interest" value="shop-${o.n}-set${o.n > 1 ? "s" : ""}"${i ? "" : " checked"} data-n="${o.n}" data-price="${esc(o.price)}" data-link="${live ? esc(o.link) : ""}"><b>${o.name}${save > 0 ? ` <i>Save $${save}</i>` : ""}</b><small>${o.n * 10} stories${o.n > 1 ? ` · ${esc(o.sub.toLowerCase())}` : ""}</small><span class="pr">$${esc(o.price)}</span></label>`;
  }).join("")}</fieldset>`;
  const buy = live
    ? `<div class="buy">${pick}<div style="height:16px"></div><a class="btn orange" id="buyBtn" href="${esc(opts[0].link)}" data-buy="1" data-price="${esc(opts[0].price)}">Buy one set · $${esc(opts[0].price)}</a>
       <p class="fine">Secure checkout by Stripe. Ships the same or next business day. Sales tax is added where required.</p></div>${holidayNote()}`
    : `<form class="buy" id="notify" method="post" action="/notify">${pick}<div style="height:18px"></div>
       <label class="em" for="shopEmail">We're almost ready. Want the first email?</label><input type="email" id="shopEmail" name="email" placeholder="you@email.com" autocomplete="email" required>
       <button class="btn orange">Join the launch list</button><p class="fine">No payment today. We'll email you the day sets are ready.</p></form>`;
  const shot = ([p, s, x]) => `${p}${s}.${x}`;
  const faqs = faq("Which phones", "What can I stick", "How long will my", "Can I send a set", "How fast", "What is your return", "What if a coin", "Are the coins safe");
  const body = `${PAGES_CSS}
<section style="padding-top:40px"><div class="w pd">
  <div><img class="pd-main" id="pdMain" src="/img/folder-open.webp" alt="${esc(SHOTS[0][3])}" width="1500" height="1000" fetchpriority="high">
    <div class="pd-th">${SHOTS.map((s, i) => `<button type="button" aria-pressed="${!i}" aria-label="Photo ${i + 1}: ${esc(s[3])}" data-full="${s[0]}.${s[2]}" data-alt="${esc(s[3])}"><img src="${shot(s)}" alt="" width="200" height="150"></button>`).join("")}</div></div>
  <div><h1>The ${esc(app)} Keepsake Set</h1>
    <p class="lead">Put a coin beside a photo. Anyone who taps it with a phone hears the story, in the voice of the person who told it.</p>
    ${buy}
    <ul class="ticks"><li>Free US shipping</li><li>No app and no monthly fees</li><li>Works with iPhone and Android</li><li>Unopened sets can be returned within 30 days</li></ul></div>
</div></section>
<section class="feat"><div class="w center"><h2>What's in each set</h2>
  <div class="three"><div class="f"><h3>10 story coins</h3><p>Each one holds a story up to 5 minutes long. Peel the back and press it beside a photo or on a keepsake.</p></div>
  <div class="f"><h3>2 album labels</h3><p>Put one on the cover, so everyone who opens the album knows it has stories to hear.</p></div>
  <div class="f"><h3>A keepsake folder</h3><p>Blue florals outside, five printed steps inside. Ready to give, with no wrapping needed.</p></div></div>
  <p style="margin-top:28px"><a href="/how-it-works"><b>See how it works</b></a> &nbsp;·&nbsp; <a href="/gifts"><b>Giving it as a gift?</b></a></p>
</div></section>
<section><div class="w">${safeBlock()}</div></section>
<section style="padding-top:0"><div class="w"><div class="center"><h2>Before you buy</h2></div>${faqBlock(faqs)}
  <p class="center" style="margin-top:26px"><a href="/faq"><b>See all questions</b></a> &nbsp;·&nbsp; <a href="/shipping"><b>Shipping &amp; returns</b></a></p></div></section>
<script>(function(){var m=document.getElementById("pdMain"),t=document.querySelectorAll(".pd-th button");t.forEach(function(b){b.onclick=function(){m.src=b.dataset.full;m.alt=b.dataset.alt;t.forEach(function(x){x.setAttribute("aria-pressed",x===b)})}});
var a=document.getElementById("buyBtn");if(!a)return;function set(){var r=document.querySelector(".pick input:checked");if(!r)return;a.href=r.dataset.link;a.setAttribute("data-buy",r.dataset.n);a.setAttribute("data-price",r.dataset.price);a.textContent="Buy "+(r.dataset.n==="1"?"one set":r.dataset.n+" sets")+" · $"+r.dataset.price}
document.querySelectorAll(".pick input").forEach(function(r){r.onchange=set});set();window.addEventListener("pageshow",set)})();</script>`;
  const base = `https://${env.CANONICAL_HOST || "storypips.com"}`;
  const product = live ? [{ "@context": "https://schema.org", "@type": "Product", name: `${app} Keepsake Set`, image: `${base}/img/folder-open.jpg`, description: "10 story coins and 2 album labels in a blue floral keepsake folder.", brand: { "@type": "Brand", name: app },
    offers: { "@type": "Offer", price: opts[0].price, priceCurrency: "USD", availability: "https://schema.org/InStock", url: `${base}/shop` } }] : [];
  return page(env, { title: `Shop the Keepsake Set | ${app}`, desc: `10 story coins and 2 album labels in a blue floral keepsake folder. $${opts[0].price} with free US shipping. No app, no monthly fees.`, body, banner: joinedBanner(new URL(req.url)), path: "/shop", ld: [...product, faqLd(faqs)] });
}

export async function howPage(req, env) {
  const app = env.APP_NAME || "Story Pips", demo = await getDemo(env);
  const body = `${PAGES_CSS}
${head("How it works", "Tap a coin. Hear the story.", "Someone you love tells the story once. After that, anyone can hear it by holding a phone to the coin.")}
<section style="padding-top:20px"><div class="w center">${watchPicture()}</div></section>
${demo ? `<section class="feat"><div class="w center"><h2>Hear one now</h2><p class="lead">This is what people see and hear when they tap.</p><div class="demo">${phoneMockup(demo)}</div></div></section>` : ""}
${stepsSection(app, "Recording a story", "Your turn. If you can take a phone call, you can record a story. Big buttons, simple steps, nothing to install.")}
<section class="feat"><div class="w center"><h2>Where to hold the phone</h2><p class="lead">Unlock the phone, hold it flat on the coin for two seconds, then tap the message that pops up.</p>
  <div class="two2"><div class="f"><h3>iPhone</h3><p>Use the <b>top edge</b> of the phone.</p><ul><li>iPhone XS and newer work right away.</li><li>On iPhone 7, 8 and X, open Control Center and tap the NFC Tag Reader first.</li></ul></div>
  <div class="f"><h3>Android</h3><p>Use the <b>middle of the back</b>.</p><ul><li>Works on most Android phones from the last several years.</li><li>If nothing happens, open Settings, search for NFC and turn it on.</li></ul></div></div>
  <div class="callout" style="text-align:left"><b>Keep coins off metal.</b> Metal blocks the signal, and so can foil and thick or metal phone cases. Paper, wood, plastic and glass all work well.</div>
  <p style="margin-top:24px"><a href="/help"><b>Open the full step-by-step guide</b></a></p></div></section>
<section><div class="w center"><h2>Simple on purpose</h2>${featuresGrid()}</div></section>
${cta(env)}`;
  return page(env, { title: `How It Works: Tap, Talk, Done | ${app}`, desc: "Tap a coin with your phone, tell the story, and place it by a photo. Anyone who taps it hears the story. No app, no batteries, works with iPhone and Android.", body, path: "/how-it-works" });
}

export function ideasPage(req, env) {
  const app = env.APP_NAME || "Story Pips";
  const body = `${PAGES_CSS}
${head("Ideas", "Anything with a story can tell it", "Pages, frames, boxes, books and ornaments. Pick one to see ways to use it and what to record.")}
<section style="padding-top:0"><div class="w">${ideasGrid()}</div></section>
${PROMPTS_CTA}
${cta(env)}`;
  return page(env, { title: `Ideas for Scrapbooks, Heirlooms, Memorials & Gifts | ${app}`, desc: "Ways to use audio story coins: scrapbooks, memorials, heirlooms, baby books, ornaments, wedding albums and more, with prompts for what to record.", body, path: "/ideas" });
}

export function giftsPage(req, env) {
  const app = env.APP_NAME || "Story Pips";
  const occ = ["family", "holidays", "baby-books", "weddings"].map(bySlug).filter(Boolean);
  const faqs = faq("Can I give coins", "Can I send a set", "Do the people", "Can I change", "What is your return");
  const body = `${PAGES_CSS}
${head("Gifts", "Give the stories, not just the photos", "A keepsake folder that's ready to hand over, and simple enough for grandparents to use on their own.", `<p style="margin:22px 0 0"><a class="btn orange" href="/shop">${PRE ? "See the set" : "Shop the set"}</a></p>`)}
${giftSection()}
<section><div class="w center"><h2>How many sets do you need?</h2>
  <div class="three"><div class="f"><h3>One person</h3><p><b>One set.</b> Ten stories is plenty to start one album.</p></div><div class="f"><h3>Both sides of the family</h3><p><b>Two sets.</b> One for each grandparent.</p></div><div class="f"><h3>Siblings or the whole family</h3><p><b>Three sets.</b> Everyone saves their own side of the story.</p></div></div></div></section>
<section class="feat"><div class="w center"><h2>Gifts by occasion</h2><div class="ideas-grid">${occ.map((i) => `<a class="idea" href="/for/${i.slug}"><div class="idea-art">${ideaArt(i.slug)}</div><div class="idea-body"><h3>${esc(i.name)}</h3><p>${esc(i.short)}</p><span class="more" style="color:var(--teal)">See ideas →</span></div></a>`).join("")}</div></div></section>
<section style="padding-bottom:0"><div class="w"><div class="center"><h2>Gift questions</h2></div>${faqBlock(faqs)}</div></section>
${cta(env, "Ready to give one?")}`;
  return page(env, { title: `Gifts for Mom, Dad & Grandparents | ${app}`, desc: "A keepsake gift that saves their stories in their own voice. Give blank coins for them to record, or record a message first. No app needed.", body, path: "/gifts", ld: [faqLd(faqs)] });
}

const FAQ_GROUPS = [
  ["phones", "Phones and coins", ["Do the people", "Which phones", "Do the coins need", "What can I stick", "What if a coin", "Are the coins safe"]],
  ["recording", "Recording", ["How long can a story", "Can I change", "What if I get a new phone"]],
  ["keeping", "Keeping stories safe", ["How long will my", "Can I keep my own", "What happens if", "Who can hear"]],
  ["ordering", "Ordering and gifts", ["Can I give coins", "Can I send a set", "How fast", "What is your return"]],
];
export function faqPage(req, env) {
  const app = env.APP_NAME || "Story Pips", mail = env.SUPPORT_CONTACT || "help@storypips.com";
  const body = `${PAGES_CSS}
${head("Questions", "Good to know", `Can't find yours? Email <a href="mailto:${esc(mail)}">${esc(mail)}</a>.`, `<div class="jump">${FAQ_GROUPS.map(([id, n]) => `<a href="#${id}">${n}</a>`).join("")}</div>`)}
<section style="padding:0 0 10px"><div class="w faqs" style="max-width:820px">${FAQ_GROUPS.map(([id, n, qs]) => `<div id="${id}"><h2>${n}</h2>${faqBlock(faq(...qs))}</div>`).join("")}
<p class="center" style="margin-top:34px">Having trouble with a coin? <a href="/help"><b>Open the step-by-step guide</b></a></p></div></section>
${cta(env)}`;
  return page(env, { title: `Questions & Answers | ${app}`, desc: "Which phones work, how long stories last, gifts, shipping and returns for Story Pips audio story coins.", body, path: "/faq", ld: [faqLd(HOME_FAQ)] });
}
