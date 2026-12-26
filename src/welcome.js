// The welcome email for launch-list and story-prompt signups: subject, plain text and HTML.
// Keep it a delivery of the prompts, not a sales pitch. Launch news goes out separately.
import { STORY_PROMPTS } from "./marketing.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function welcomeEmail(env, { origin, unsubUrl, interest }) {
  const pre = String(env.PRELAUNCH || "") === "1";
  const address = env.MAILING_ADDRESS || "";
  const printUrl = `${origin}/notify-prompts`;
  const subject = "Your 10 questions to ask Mom or Dad";
  const intro = "Thank you for signing up for Story Pips. Here are 10 questions that tend to bring out the good stories.";
  const how = "Pick one. Ask it, then let them wander. The best stories usually come after the first answer.";
  const tip = "You don't need anything from us to start. Open the voice recorder on your phone, press record, and ask. You can add that recording to a Story Pip later.";
  const next = pre ? "Story Pips aren't for sale yet. We'll email you the day they're ready." : "";
  const code = interest === "mosaic" ? `Your Mosaic Moments code is ${env.MOSAIC_CODE || "MOSAIC20"}. Save this email so you have it${pre ? " on launch day" : " at checkout"}.` : "";
  const reply = "Questions? Just reply to this email.";
  const why = "You're getting this because this address was entered at storypips.com.";

  const text = [intro, how, STORY_PROMPTS.map((q, i) => `${i + 1}. ${q}`).join("\n\n"), `Print the list: ${printUrl}`, tip, code, next, reply, "Story Pips\nA story in every heart.",
    `--\n${why}\nUnsubscribe: ${unsubUrl}${address ? `\nStory Pips, ${address}` : ""}`].filter(Boolean).join("\n\n");

  const p = (s, style = "") => s ? `<p style="margin:0 0 18px;${style}">${esc(s)}</p>` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#FAF4E6">
<div style="display:none;max-height:0;overflow:hidden">Pick one, press record, and let them wander.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF4E6"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #E9DFC8;border-radius:16px">
<tr><td align="center" style="padding:32px 28px 0;font-family:Georgia,'Times New Roman',serif;color:#1F3A5F"><div style="font-size:30px;font-style:italic;font-weight:bold">Story Pips</div><div style="font-size:16px;color:#7A5F26;padding-top:4px">A story in every heart.</div></td></tr>
<tr><td style="padding:26px 28px 8px;font-family:Arial,Helvetica,sans-serif;font-size:18px;line-height:1.6;color:#2f3338">
<h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:1.25;color:#1F3A5F">10 questions to ask Mom or Dad</h1>
${p(intro)}${p(how)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${STORY_PROMPTS.map((q, i) => `<tr><td valign="top" width="38" style="padding:10px 0;font:bold 20px Georgia,serif;color:#7A5F26;border-top:1px solid #EFE7D4">${i + 1}</td><td style="padding:10px 0;font-family:Arial,Helvetica,sans-serif;font-size:18px;line-height:1.5;color:#2f3338;border-top:1px solid #EFE7D4">${esc(q)}</td></tr>`).join("")}</table>
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:22px auto 26px"><tr><td style="background:#1F3A5F;border-radius:99px"><a href="${esc(printUrl)}" style="display:inline-block;padding:15px 30px;font:bold 18px Arial,Helvetica,sans-serif;color:#ffffff;text-decoration:none">Print this list</a></td></tr></table>
${p(tip)}${p(code, "font-weight:bold")}${p(next)}${p(reply)}
</td></tr></table>
<div style="max-width:560px;padding:18px 12px;font:14px/1.6 Arial,Helvetica,sans-serif;color:#5b6068">${esc(why)}<br><a href="${esc(unsubUrl)}" style="color:#1F3A5F">Unsubscribe</a>${address ? `<br>Story Pips, ${esc(address)}` : ""}</div>
</td></tr></table></body></html>`;
  return { subject, text, html };
}
