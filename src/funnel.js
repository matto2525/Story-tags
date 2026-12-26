// Landing page for ads: storypips.com/hear. One page, one next step, no site menu.
// While PRELAUNCH = "1" the next step is joining the email list. With PRELAUNCH = "" the same page sells
// the sets through the Stripe links in wrangler.toml, so ads never need a new address.
//
// Point each ad at /hear?utm_source=facebook&utm_content=<ad name>. Signups are saved with the interest
// "ad-<ad name>", so the admin page counts them per ad even when a visitor declines cookies.
import { esc, page, getDemo, phoneMockup, setOptions, faqBlock, HOME_FAQ, STORY_PROMPTS, LOGO, PRE } from "./marketing.js";

const CSS = `<style>
.lp section{padding:72px 0}
.lp-top{display:flex;align-items:center;justify-content:center;height:60px;background:#fff;border-bottom:1px solid var(--line)}
.lp-hero{background:var(--cream)}
.lp-hero .in{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:1fr 1.05fr;align-items:center}
.lp-copy{padding:48px 52px 48px 22px}
.lp h1{font-size:clamp(34px,4.3vw,54px);color:#1F3A5F;margin-bottom:16px;text-wrap:balance}
.lp h2{color:#1F3A5F;text-wrap:balance}
.lp-copy .lead{font-size:20px;color:var(--ink);margin:0 0 22px}
.lp-pic img{display:block;width:100%;height:auto}
.lp-form label{display:block;font-weight:800;font-size:18px;margin-bottom:8px}
.lp-form .row{display:flex;gap:10px;max-width:520px}
.lp-form input[type=email]{flex:1;min-width:0;font:18px Mulish,sans-serif;padding:15px 18px;border:2px solid #8b929b;border-radius:14px;background:#fff;color:var(--ink)}
.lp-form .btn,.lp-buy{border-radius:14px}
.lp-form p,.lp-fine{font-size:16px;line-height:1.5;color:#4c5159;margin:12px 0 0;max-width:520px}
.lp a:focus-visible,.lp button:focus-visible,.lp input:focus-visible{outline:3px solid #B08A3E;outline-offset:2px}
.lp-how{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.lp-how img,.lp-set img{display:block;width:100%;height:auto;border-radius:16px}
.lp-steps{list-style:none;margin:26px 0 0;padding:0;counter-reset:s}
.lp-steps li{counter-increment:s;position:relative;padding:0 0 24px 62px}
.lp-steps li::before{content:counter(s);position:absolute;left:0;top:0;width:42px;height:42px;border-radius:50%;border:2px solid #B08A3E;color:#1F3A5F;font:600 21px/38px Fraunces,Georgia,serif;text-align:center}
.lp-steps b{display:block;font-size:21px;line-height:1.3}
.lp-pages{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin:34px 0 0}
.lp-pages figure{margin:0}.lp-pages img{display:block;width:100%;height:auto;border-radius:12px}
.lp-pages figcaption{font-size:18px;line-height:1.4;margin-top:12px}
.lp-demo .in{display:grid;grid-template-columns:1fr 300px;gap:48px;align-items:center;max-width:860px;margin:0 auto}
.lp-demo .phone{position:relative;width:260px;margin:0 auto;transform:none}
.lp-set{display:grid;grid-template-columns:1.1fr .9fr;gap:52px;align-items:center}
.lp-price{font:600 34px/1.2 Fraunces,Georgia,serif;color:#1F3A5F;margin:18px 0 4px}
.lp-set ul{margin:16px 0 24px;padding-left:22px}.lp-set li{margin:6px 0}
.lp-opts{display:grid;gap:12px;margin:22px 0 0}
.lp-opts a{display:flex;justify-content:space-between;gap:14px;align-items:center;padding:16px 20px;border:2px solid #1F3A5F;border-radius:14px;text-decoration:none;color:#1F3A5F;font-weight:800;font-size:19px;background:#fff}
.lp-opts a.best{background:#1F3A5F;color:#fff}.lp-opts small{display:block;font-weight:600;font-size:16px}
.lp-end{background:#1F3A5F;color:#fff}.lp-end h2,.lp-end p,.lp-end label{color:#fff!important}
.lp-end .in{max-width:620px;margin:0 auto}.lp-end .btn{background:#fff;color:#1F3A5F}
@media(max-width:860px){
.lp section{padding:54px 0}
.lp-hero .in,.lp-how,.lp-set,.lp-demo .in{grid-template-columns:1fr;gap:28px}
.lp-hero .in{gap:0}.lp-pic{order:-1}.lp-pic img{aspect-ratio:900/486}
.lp-copy{padding:24px 22px 36px}
.lp-copy .lead{font-size:18px;line-height:1.5;margin-bottom:18px}
.lp-pages{grid-template-columns:1fr}
/* keep the cookie question to a slim strip so it doesn't cover the signup */
.ck{left:0;right:0;bottom:0;border-radius:0;border-width:1px 0 0;padding:10px 16px;gap:10px;flex-wrap:nowrap}
.ck p{font-size:14px;line-height:1.35;flex:1 1 auto}.ck div{flex:none}.ck .btn{padding:8px 12px;font-size:14px;min-height:44px}
}
@media(max-width:480px){.lp-form .row{flex-direction:column}.lp-form .btn{width:100%}}
</style>`;

const TOP = (app) => `<div class="lp-top"><span class="brand">${LOGO}${esc(app)}</span></div>`;

// "Grandma Video #2" -> "ad-grandma-video-2". Falls back to the campaign, then to plain "ad".
function adTag(url) {
  const raw = url.searchParams.get("utm_content") || url.searchParams.get("utm_campaign") || "";
  const slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 36).replace(/^-+|-+$/g, "");
  return slug ? `ad-${slug}` : "ad";
}

function joinForm(tag, id) {
  return `<form class="lp-form" method="post" action="/notify" data-lead-later>
    <input type="hidden" name="interest" value="${esc(tag)}">
    <label for="${id}">Be first to know when they're ready</label>
    <div class="row"><input id="${id}" type="email" name="email" placeholder="you@email.com" autocomplete="email" required pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Enter an email like you@email.com"><button class="btn">Join the list</button></div>
    <p>Right after you join, you'll get 10 questions to ask Mom or Dad, free. No payment now, and you can unsubscribe anytime.</p></form>`;
}

function buyOptions(env, tag) {
  const opts = setOptions(env).filter((o) => o.link);
  return `<div class="lp-opts">${opts.map((o) => {
    const link = new URL(o.link);
    link.searchParams.set("client_reference_id", tag); // shows which ad led to the order, in Stripe
    return `<a href="${esc(link)}" class="${o.n === 2 ? "best" : ""}" data-buy="${o.n}" data-price="${esc(o.price)}"><span>Buy ${o.name.toLowerCase()}<small>${o.n * 10} coins${o.n === 2 ? ", one for each grandparent" : ""}</small></span><span>$${esc(o.price)}</span></a>`;
  }).join("")}</div>`;
}

const PAGES = [
  ["thanksgiving", "The secret to his strawberry crepes, in his own words"],
  ["first-christmas", "Grandma telling the story of the morning"],
  ["blessing-day", "A message from Mom and Dad on her big day"],
];
const FAQ = ["Do the people listening need an app?", "Which phones work?", "Can I change a story later?", "How long will my stories stay online?", "Can I keep my own copy of a story?", "Who can hear my stories?"];

export async function adPage(req, env) {
  const url = new URL(req.url);
  const app = env.APP_NAME || "Story Pips";
  const tag = adTag(url);
  const demo = await getDemo(env);
  const selling = !PRE && setOptions(env).some((o) => o.link);
  const price = esc(env.PRICE_SET || "34.99");
  const heroAction = selling
    ? `<a class="btn lp-buy" href="#set">Choose your set</a><p class="lp-fine">10 coins for $${price}. Free US shipping.</p>`
    : joinForm(tag, "e1");
  const faqs = FAQ.map((q) => HOME_FAQ.find((f) => f[0] === q)).filter(Boolean);
  const body = `${CSS}<div class="lp">${TOP(app)}<main>
<div class="lp-hero"><div class="in">
  <div class="lp-copy"><h1>Tap the coin. Hear Grandma tell the story.</h1>
    <p class="lead">Stick a Story Pip beside a photo and record the story once. Anyone who holds a phone to it hears the story on that phone, in her voice. No app.</p>
    ${heroAction}</div>
  <div class="lp-pic"><picture><source media="(max-width:860px)" srcset="/img/hear-hero-m.webp" type="image/webp"><source media="(max-width:860px)" srcset="/img/hear-hero-m.jpg"><source srcset="/img/hear-hero.webp" type="image/webp"><img src="/img/hear-hero.jpg" alt="An open family album with a Story Pip coin beside an old photo, a phone playing the story, and the floral Story Pips folder" width="1400" height="1125" fetchpriority="high"></picture></div>
</div></div>

${demo ? `<section class="lp-demo"><div class="w"><div class="in"><div><h2>Hear one now</h2><p class="lead">Press play. This is what your family hears when they hold a phone to the coin.</p></div>${phoneMockup(demo)}</div></div></section>` : ""}

<section><div class="w lp-how">
  <picture><source srcset="/img/coins-closeup-sm.webp 640w, /img/coins-closeup.webp 1200w" sizes="(max-width:860px) 92vw, 510px" type="image/webp"><img src="/img/coins-closeup-sm.jpg" alt="Ivory Story Pips coins with a gold heart, one turned over to show the peel-off backing" width="1200" height="1200" loading="lazy"></picture>
  <div><h2>If she can answer the phone, she can do this</h2>
  <ol class="lp-steps">
    <li><b>Hold a phone to a coin</b>The recorder opens by itself. There is no app and no code to type.</li>
    <li><b>Press the big button and talk</b>Up to 5 minutes. Listen back, redo it if you like, and save it with your email.</li>
    <li><b>Stick the coin beside the photo</b>Now anyone who holds a phone to it hears that story.</li>
  </ol></div>
</div></section>

<section class="feat"><div class="w"><h2>The photo shows the day. The voice tells you what happened.</h2>
  <div class="lp-pages">${PAGES.map(([k, c]) => `<figure><img src="/gallery/${k}-sm.jpg" alt="Scrapbook page with a Story Pip on it and a phone playing the story" width="520" height="520" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join("")}</div>
  <p class="lp-fine">Example pages by Mosaic Moments, with a Story Pip added.</p>
</div></section>

<section id="set"><div class="w lp-set">
  <picture><source srcset="/img/folder-open-sm.webp 760w, /img/folder-open.webp 1500w" sizes="(max-width:860px) 92vw, 580px" type="image/webp"><img src="/img/folder-open-sm.jpg" alt="The open keepsake folder: five simple steps on the left, 10 story coins and 2 album labels on the right" width="1500" height="1000" loading="lazy"></picture>
  <div><h2>Ten stories in one keepsake folder</h2>
    <div class="lp-price">$${price}</div>
    <ul><li>10 story coins</li><li>2 labels that tell people the album has stories to hear</li><li>The steps printed inside the folder</li><li>Free US shipping and no monthly fees</li></ul>
    ${selling ? buyOptions(env, tag) : `<a class="btn lp-buy" href="#join">Join the list</a>`}
    <p class="lp-fine">${selling ? "Sales tax is added at checkout where required." : "Pictures show the design. Finished sets may look slightly different."} Small parts: not for children under 3.</p></div>
</div></section>

<section class="feat"><div class="w"><h2 class="center">Before you ask</h2>${faqBlock(faqs)}</div></section>

<section class="lp-end" id="join"><div class="w"><div class="in"><h2>Whose voice do you want to keep?</h2>
  ${selling ? `<p>Start with one story. The coins will be there for the rest.</p><p style="margin-top:22px"><a class="btn lp-buy" href="#set">Choose your set</a></p>` : joinForm(tag, "e2")}
</div></div></section>
</main></div>`;
  return page(env, { title: `Hear the story behind the photo | ${app}`, desc: "Stick a Story Pip beside a photo, record the story, and anyone can hear it by holding a phone to it. No app needed.", body, path: "/hear", minimal: true });
}

export function adThanks(req, env) {
  const app = env.APP_NAME || "Story Pips";
  const body = `${CSS}<div class="lp">${TOP(app)}<main><section><div class="w" style="max-width:720px">
  <h1>You're on the list</h1>
  <p class="lead">We'll email you the day Story Pips sets are ready. You can start now, though. Here are your 10 questions to ask Mom or Dad, and we're emailing you a copy too.</p>
  <ol class="plist">${STORY_PROMPTS.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
  <p><button type="button" class="btn lp-buy" onclick="print()">Print the questions</button></p>
  <p class="lp-fine">Record the answers on your phone now. You can put those recordings on your coins later.</p>
</div></section></main></div>`;
  // The signup counts as a lead here, once per visit, because an event sent while the form page is closing can get lost.
  const track = `try{if(sessionStorage.getItem("ts_ad_lead"))return;sessionStorage.setItem("ts_ad_lead",1)}catch(e){}tsTrack("Lead","generate_lead");`;
  return page(env, { title: `You're on the list | ${app}`, desc: "Thanks for joining the Story Pips list.", body, path: "/hear/thanks", track, minimal: true });
}
