import { STICKER_FACE } from "./brand.js";
// Industry pages content + simple illustrations. Each page is built from one entry here.

const STK = (x, y, r = 16) => `<g transform="translate(${x},${y})">
  <circle r="${r + 6}" fill="none" stroke="#7B2D3B" stroke-width="2.5" opacity=".45"><animate attributeName="r" from="${r}" to="${r * 1.7}" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" from=".6" to="0" dur="2.2s" repeatCount="indefinite"/></circle>
  <g transform="translate(${-r},${-r}) scale(${(2 * r) / 260})">${STICKER_FACE(260).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</g>
</g>`;

const svg = (inner, bg = "#fbf8f3") => `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true"><rect width="400" height="300" rx="22" fill="${bg}"/>${inner}</svg>`;

export const ART = {
  scrapbooks: svg(`
    <g transform="rotate(-4 200 150)"><rect x="80" y="38" width="240" height="224" rx="6" fill="#fff" filter="drop-shadow(0 8px 14px rgba(0,0,0,.12))"/>
    <rect x="98" y="56" width="110" height="92" rx="3" fill="#c9a38a"/><path d="M98 120 L150 96 L208 128 L208 148 L98 148Z" fill="#b48a5a"/>
    <rect x="214" y="56" width="88" height="56" rx="3" fill="#f0b27a"/><rect x="214" y="118" width="40" height="30" rx="3" fill="#A87B3D"/><rect x="262" y="118" width="40" height="30" rx="3" fill="#7B2D3B"/>
    <rect x="98" y="154" width="64" height="44" rx="3" fill="#5E7A66"/><rect x="168" y="154" width="134" height="88" rx="3" fill="#e9c79c"/><rect x="98" y="204" width="64" height="38" rx="3" fill="#3F5A4A"/></g>
    ${STK(298, 238, 17)}`),
  memorials: svg(`
    <rect x="0" y="236" width="400" height="64" fill="#e9e2d8"/>
    <rect x="112" y="46" width="150" height="190" rx="6" fill="#b08a5a"/><rect x="124" y="58" width="126" height="166" rx="3" fill="#f3ede3"/>
    <circle cx="187" cy="120" r="30" fill="#b9c4cc"/><path d="M137 210 q50 -70 100 0Z" fill="#b9c4cc"/>
    <rect x="290" y="168" width="34" height="68" rx="4" fill="#fffaf0" stroke="#e6dccb" stroke-width="2"/><path d="M307 168 v-10" stroke="#5b4a3a" stroke-width="2"/>
    <path d="M307 156 q-8 -12 0 -24 q8 12 0 24z" fill="#f4b942"/>
    <circle cx="82" cy="214" r="12" fill="#f3d5d8"/><circle cx="66" cy="222" r="10" fill="#fff"/><circle cx="96" cy="226" r="10" fill="#e8c4c9"/><path d="M82 226 v14 M66 232 v8 M96 236 v4" stroke="#7da36b" stroke-width="3"/>
    ${STK(238, 206, 17)}`, "#f6f2ec"),
  heirlooms: svg(`
    <rect x="70" y="120" width="190" height="120" rx="8" fill="#b07a4a"/><rect x="70" y="120" width="190" height="22" rx="8" fill="#9a663a"/>
    <rect x="92" y="78" width="146" height="62" rx="4" fill="#fff" transform="rotate(-3 165 110)"/><text x="104" y="104" font-family="Caveat,cursive" font-size="20" fill="#5b4a3a" transform="rotate(-3 165 110)">Grandma's Apple Pie</text>
    <rect x="104" y="114" width="90" height="4" rx="2" fill="#d9cfc4" transform="rotate(-3 165 110)"/>
    <circle cx="310" cy="176" r="44" fill="#d9b25a"/><circle cx="310" cy="176" r="36" fill="#fffaf0"/><circle cx="310" cy="128" r="8" fill="none" stroke="#d9b25a" stroke-width="5"/>
    <path d="M310 176 V152 M310 176 L328 186" stroke="#5b4a3a" stroke-width="3.5" stroke-linecap="round"/>
    ${STK(165, 196, 18)}`),
  family: svg(`
    <rect x="62" y="64" width="150" height="190" rx="8" fill="#7B2D3B"/><rect x="62" y="64" width="16" height="190" fill="#5E1F2B"/>
    <circle cx="146" cy="128" r="30" fill="#f4c542"/><path d="M96 220 Q146 168 196 220Z" fill="#5E7A66"/><text x="92" y="98" font-family="Mulish,sans-serif" font-weight="800" font-size="15" fill="#fff">Goodnight, Moon Bear</text>
    <rect x="232" y="78" width="120" height="150" rx="4" fill="#fff" transform="rotate(5 292 153)"/>
    <g transform="rotate(5 292 153)"><circle cx="270" cy="118" r="16" fill="none" stroke="#A87B3D" stroke-width="5"/><path d="M262 160 l10 -26 l10 26 M290 120 h40 M300 104 l14 28" stroke="#3F5A4A" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M250 200 q40 -30 80 0" stroke="#5E7A66" stroke-width="6" fill="none" stroke-linecap="round"/></g>
    ${STK(186, 230, 17)}${STK(326, 214, 15)}`),
  weddings: svg(`
    <rect x="70" y="60" width="260" height="180" rx="10" fill="#fff" filter="drop-shadow(0 8px 14px rgba(0,0,0,.1))"/><rect x="198" y="60" width="4" height="180" fill="#eee7df"/>
    <rect x="88" y="78" width="96" height="110" rx="4" fill="#f3d5d8"/><circle cx="122" cy="122" r="16" fill="#fff"/><circle cx="152" cy="122" r="16" fill="#fff"/><path d="M104 188 q32 -40 64 0" fill="#fff"/>
    <text x="216" y="104" font-family="Caveat,cursive" font-size="26" fill="#8a5a62">Our Vows</text><rect x="218" y="118" width="94" height="5" rx="2.5" fill="#eadfe0"/><rect x="218" y="132" width="80" height="5" rx="2.5" fill="#eadfe0"/><rect x="218" y="146" width="88" height="5" rx="2.5" fill="#eadfe0"/>
    <circle cx="250" cy="196" r="14" fill="none" stroke="#d9b25a" stroke-width="5"/><circle cx="268" cy="196" r="14" fill="none" stroke="#d9b25a" stroke-width="5"/>
    ${STK(306, 210, 16)}`, "#fbf3f3"),
  "memory-care": svg(`
    <rect x="58" y="44" width="284" height="212" rx="10" fill="#c9a77c"/><rect x="70" y="56" width="260" height="188" rx="4" fill="#f6efe4"/>
    <rect x="86" y="72" width="70" height="56" rx="3" fill="#c9a38a"/><rect x="166" y="72" width="70" height="56" rx="3" fill="#f0b27a"/><rect x="246" y="72" width="68" height="56" rx="3" fill="#c2e3c5"/>
    <rect x="86" y="140" width="110" height="80" rx="3" fill="#e9c79c"/><text x="210" y="160" font-family="Caveat,cursive" font-size="24" fill="#5b4a3a">Ruth's family</text>
    <rect x="210" y="174" width="96" height="5" rx="2.5" fill="#dccfbd"/><rect x="210" y="188" width="80" height="5" rx="2.5" fill="#dccfbd"/>
    ${STK(121, 100, 12)}${STK(201, 100, 12)}${STK(280, 100, 12)}${STK(141, 180, 14)}`, "#f3f0fa"),
  holidays: svg(`
    <path d="M200 0 V70" stroke="#b3443a" stroke-width="3"/><rect x="186" y="66" width="28" height="18" rx="4" fill="#d9b25a"/>
    <circle cx="200" cy="160" r="80" fill="#c8453a"/><path d="M128 140 Q200 120 272 140" stroke="#f4d58a" stroke-width="8" fill="none"/><path d="M124 180 Q200 200 276 180" stroke="#f4d58a" stroke-width="8" fill="none"/>
    <circle cx="170" cy="122" r="12" fill="#e66a5d" opacity=".6"/>
    <text x="200" y="262" text-anchor="middle" font-family="Caveat,cursive" font-size="26" fill="#2f6b3a">Christmas 2026</text>
    <path d="M40 270 l14 -30 l14 30z M330 274 l16 -36 l16 36z" fill="#5E7A66"/>
    ${STK(200, 162, 20)}`, "#eef5ee"),
  "baby-books": svg(`
    <rect x="96" y="44" width="208" height="214" rx="10" fill="#f6d8c8" filter="drop-shadow(0 8px 14px rgba(0,0,0,.1))"/><rect x="96" y="44" width="18" height="214" rx="6" fill="#ecc0aa"/>
    <text x="136" y="92" font-family="Caveat,cursive" font-size="30" fill="#8a5a62">Baby's first year</text>
    <rect x="132" y="108" width="80" height="70" rx="4" fill="#fff"/><circle cx="172" cy="138" r="18" fill="#f3c9a8"/><path d="M146 178 q26 -28 52 0" fill="#c9a38a"/>
    <path d="M232 120 c10 -14 30 -14 30 4 c0 14 -30 30 -30 30 c0 0 -30 -16 -30 -30 c0 -18 20 -18 30 -4z" fill="#e86a9a" opacity=".8"/>
    <rect x="132" y="196" width="110" height="6" rx="3" fill="#e8b8a2"/><rect x="132" y="212" width="84" height="6" rx="3" fill="#e8b8a2"/>
    ${STK(262, 210, 17)}`, "#fdf3ee"),
  veterans: svg(`
    <rect x="70" y="40" width="260" height="220" rx="8" fill="#4a3a2c"/><rect x="84" y="54" width="232" height="192" rx="3" fill="#243447"/>
    <path d="M110 70 L250 70 L180 140Z" fill="#c8453a"/><path d="M120 74 L240 74 L180 130Z" fill="#fff" opacity=".9"/><path d="M134 80 L226 80 L180 122Z" fill="#2c4a7a"/>
    <circle cx="160" cy="98" r="2" fill="#fff"/><circle cx="180" cy="92" r="2" fill="#fff"/><circle cx="200" cy="98" r="2" fill="#fff"/><circle cx="180" cy="108" r="2" fill="#fff"/>
    <rect x="114" y="160" width="68" height="70" rx="3" fill="#d8cdb8"/><circle cx="148" cy="188" r="14" fill="#a89c84"/><path d="M126 230 q22 -26 44 0" fill="#a89c84"/>
    <rect x="216" y="160" width="14" height="22" fill="#2c4a7a"/><rect x="230" y="160" width="14" height="22" fill="#c8453a"/><circle cx="230" cy="198" r="14" fill="#d9b25a"/>
    <rect x="262" y="160" width="14" height="22" fill="#5E7A66"/><circle cx="269" cy="198" r="11" fill="#c9cfd4"/>
    ${STK(286, 226, 15)}`, "#eef1f5"),
};

export const INDUSTRIES = [
  {
    slug: "scrapbooks", name: "Scrapbooks & photo albums", color: "#7B2D3B", short: "Let every page tell the story behind the photos.",
    eyebrow: "For scrapbookers", title: "Let your pages <b>tell their stories</b>",
    lead: "Photos show what happened. Your voice tells why. Add a Tapsake to a finished page and record the story behind it, so anyone who taps it hears it from you.",
    uses: [["Family albums", "The people, the places, and the stories nobody wrote down."], ["Travel journals", "What it smelled like, what went wrong, and why you'd go back."], ["Heritage pages", "Explain old photos while you still remember who's who."], ["Yearbooks and memory books", "A message for each season, each year, each milestone."]],
    prompts: ["Who is in this photo, and how are they related to you?", "What happened just before or just after it was taken?", "What were you feeling that day?", "What do you want the person tapping this to know?"],
    note: "Use the regular Tapsakes stickers. They're thin and flat, so pages still close and stack.",
    faqs: [["Will it make my album bulky?", "No. Each sticker is a thin, flat circle, and it fits in a corner of a page."], ["Can I put one on every page?", "Yes. Each sticker plays its own story. A pack covers 10 pages, and you can get as many packs as you need."]],
    product: "stickers",
  },
  {
    slug: "memorials", name: "Memorials & remembrance", color: "#8a7a66", short: "Hear their story, or their voice, from a photo, urn or memory box.",
    eyebrow: "For remembering", title: "Remembered <b>in their own words</b>",
    lead: "A name and two dates can't hold a whole life. Add a Tapsake to a memorial photo, urn or memory box, and family can tap it to hear stories about the person, or their actual voice from a saved voicemail or video.",
    uses: [["Memorial photos and frames", "A sticker on the back of the frame, with their story or voice."], ["Urns and memory boxes", "A sticker inside the lid or on the base."], ["Funeral programs and guest books", "Let guests hear the eulogy again, or share their own memory."], ["Remembrance albums", "A page for each memory, told by the people who loved them."], ["Pet memorials", "For the friends who were family, too."]],
    prompts: ["Upload a saved voicemail, or the audio from a favorite video.", "Tell the story everyone always asked them to tell.", "What would they want people to remember?", "Invite family members to each record a short memory."],
    note: "Tapsakes stickers are made for indoor keepsakes. Place them on a flat, non-metal spot, like the back of a frame or the inside of a box lid.",
    faqs: [["Can I use a recording of their real voice?", "Yes. On the recording screen, choose Upload an audio file. Saved voicemails and the sound from phone videos both work."], ["Can I put one on a headstone?", "Not yet. Our stickers are made for indoor keepsakes and aren't built for sun and rain."], ["Can I change it later?", "You can redo it for 24 hours after saving. After that it's locked in for good, so no one can record over it."]],
    product: "stickers",
  },
  {
    slug: "heirlooms", name: "Heirlooms & family treasures", color: "#b07a4a", short: "Grandpa's watch, the quilt, the recipe box. Keep the story with the thing.",
    eyebrow: "For family treasures", title: "Every heirloom has a story. <b>Keep it attached.</b>",
    lead: "When things get passed down, the stories usually don't. Put a Tapsake under a chair seat, inside a jewelry box, or on the back of a frame, and the story travels with the treasure.",
    uses: [["Recipe boxes and cookbooks", "Grandma's pie recipe, in Grandma's voice, with her tips."], ["Quilts and handmade gifts", "Who made it, for whom, and what each fabric came from."], ["Furniture and tools", "The rocking chair three generations were rocked in."], ["Jewelry, watches and keepsakes", "Where it came from and why it matters."], ["Family Bibles and documents", "The family tree, read aloud by someone who knew them."]],
    prompts: ["Where did this come from, and who owned it first?", "What is your favorite memory involving it?", "Why should the family keep it?", "Is there anything special about how to care for it?"],
    note: "Place stickers somewhere flat and out of sight, like under a seat, inside a lid or on the back of a frame. Not for items that go through the washer.",
    faqs: [["Will the sticker damage my heirloom?", "Place it on a hidden, sturdy surface, or on a small card kept with the item, rather than directly on delicate finishes."], ["Does the item need to stay with me?", "No. Anyone who inherits it can tap and listen, no app or code needed."]],
    product: "stickers",
  },
  {
    slug: "family", name: "Grandparents & grandkids", color: "#5E7A66", short: "Bedtime stories in Grandma's voice, any night of the week.",
    eyebrow: "For families near and far", title: "Grandma's voice, <b>any night of the week</b>",
    lead: "Read a picture book aloud once and put a Tapsake inside the cover. Now your grandkids can hear you read it at bedtime, even from across the country.",
    uses: [["Bedtime storybooks", "Record yourself reading the whole book, page turns and all."], ["Kids' artwork", "Let your child explain their masterpiece in their own words."], ["Baby books", "First words, first laughs, and the story of the day they were born."], ["Letters for the future", "A message to open at graduation, a wedding, or their 18th birthday."]],
    prompts: ["Read the book slowly, and say \"turn the page\" when it's time.", "Tell them what you loved about this book as a child.", "Add a goodnight message at the end.", "Ask your grandchild to describe their drawing, and record them."],
    note: "Put the sticker inside the front cover of a book or on the back of artwork. Children can tap it themselves on a parent's phone.",
    faqs: [["Can kids use this on their own?", "On a parent's or grandparent's phone, yes. Tap, then press the big play button."], ["Can I record a long book?", "Each sticker holds up to 5 minutes, which covers most picture books."]],
    product: "stickers",
  },
  {
    slug: "weddings", name: "Weddings & celebrations", color: "#e86a9a", short: "Vows, toasts and blessings, right on the album page.",
    eyebrow: "For the big days", title: "Hear the vows <b>every time you open the album</b>",
    lead: "The photos capture how it looked. Tapsakes capture how it sounded: the vows, the toasts, Dad's blessing, and the guests' wishes.",
    uses: [["Wedding albums", "Your vows and the best toast, right next to the photos."], ["Audio guest books", "Guests record a short wish for the couple."], ["Anniversary books", "The story of how you met, told by both of you."], ["Milestone birthdays and retirements", "Messages from friends and family, one per page."]],
    prompts: ["Read your vows again, or upload the audio from the ceremony video.", "Tell the story of how you met.", "Ask each parent to record a blessing.", "What advice would you give a couple on their wedding day?"],
    note: "Regular Tapsakes stickers work in albums and guest books. For a guest book, get 2 or 3 packs.",
    faqs: [["Can I use audio from our wedding video?", "Yes. Save the audio from the video on your phone or computer, then choose Upload an audio file."], ["Can guests record at the reception?", "Yes. Set up a page with a sticker and your pack code, and guests can take turns."]],
    product: "stickers",
  },
  {
    slug: "memory-care", name: "Senior living & memory care", color: "#3F5A4A", short: "Familiar voices on photo boards, memory boxes and life-story books.",
    eyebrow: "For communities and caregivers", title: "Familiar voices, <b>right where they're needed</b>",
    lead: "Families can record a message, a favorite song or a shared memory, and residents and staff can tap to hear it any time. It needs no batteries, no charging and no device in the room.",
    uses: [["Photo and memory boards", "Each photo tells who's in it and why it matters."], ["Memory boxes by the door", "Help residents and staff recognize a room, with a familiar voice."], ["Life-story books", "Residents share their own stories for family to keep."], ["Activity programs", "Reminiscence sessions where residents record their memories."]],
    prompts: ["Say who you are and how you're related, by name.", "Share a happy memory you have together.", "Tell them what you're doing this week and when you'll visit.", "Record a favorite song or prayer you share."],
    note: "Families buy regular packs. Communities ordering for many residents can email us about larger orders.",
    faqs: [["Does the resident need a phone?", "No. Staff or visitors tap the tag with their own phone, and it plays right away."], ["Can families add new messages?", "Yes. Each coin holds one story, so add a new coin for each new message. A saved story can be redone for 24 hours, then it's locked in."]],
    product: "stickers", bulk: true,
  },
  {
    slug: "holidays", name: "Holidays & gifts", color: "#c8453a", short: "An ornament that says something new every year.",
    eyebrow: "For giving", title: "A gift that <b>says something</b>",
    lead: "Add a Tapsake to an ornament, a card or a gift tag and record a personal message. Ornaments are especially fun: record a new message every year and listen back each Christmas.",
    uses: [["Christmas ornaments", "A message from the year it was hung, to hear again every December."], ["Greeting cards", "Birthday songs, holiday wishes, or just I love you."], ["Gift tags", "Explain why you picked it, or the story behind a handmade gift."], ["Time capsules", "Messages to open years from now."]],
    prompts: ["What happened in our family this year?", "What are you thankful for?", "A message for whoever opens this ornament next year.", "Sing the song you always sing together."],
    note: "Stick the sticker on the back of an ornament or inside a card. Curved surfaces work if the sticker can lie mostly flat.",
    faqs: [["Can the person I give it to listen without an app?", "Yes. They just tap it with their phone and press play."], ["Can I keep adding messages each year?", "Use a new coin for each year's message. Saved stories are locked in after 24 hours, so every year stays safe."]],
    product: "stickers",
  },
  {
    slug: "baby-books", name: "Baby books & first years", color: "#e8906a", short: "Their first laugh, first words, and the stories you tell them.",
    eyebrow: "For new parents and grandparents", title: "Their first years, <b>out loud</b>",
    lead: "A baby book holds the dates and the photos. A Tapsake holds the sound: the first giggle, the lullaby you sang, or a message from Grandpa for when they're grown.",
    uses: [["Baby books", "First laugh, first word, first time they said your name."], ["Nursery frames", "A lullaby or bedtime blessing they can tap again and again."], ["Messages for later", "A letter in your voice, for them to hear at 18 or on their wedding day."], ["Grandparent welcomes", "Grandma and Grandpa say hello from the very first page."]],
    prompts: ["Tell the story of the day they were born.", "Sing the song you sing at bedtime.", "What do you hope for them?", "Record their own babbling or first words with your phone, then upload it."],
    note: "The stickers are thin and flat, so baby books still close. Keep them away from little mouths, like any sticker.",
    faqs: [["Can I upload a recording I already made?", "Yes. On the recording screen, choose Upload an audio file. The sound from a phone video works too."], ["Can I add more as they grow?", "Yes. Each sticker plays its own story, so use one per milestone. Get a couple of packs and you have a lot of firsts covered."]],
    product: "stickers",
  },
  {
    slug: "family-history", name: "Family history & genealogy", color: "#6B4F2E", short: "Your tree has names and dates. Give your ancestors' stories a voice.",
    eyebrow: "For family historians", title: "Give your family tree <b>a voice</b>",
    lead: "Records tell you who, when and where. The stories tell you why. Place a Tapsakes coin beside an ancestor's photo, a pedigree chart or a heritage page, and anyone who taps it with a phone hears the story, told by someone who knew it.",
    uses: [["Ancestor photos and heritage albums", "Who's in the photo, how they're related, and the story behind it."], ["Interviews with living relatives", "Record Grandma's memories now, then place them right next to her pages."], ["Pedigree charts and family group sheets", "A coin by each family line, telling where they came from."], ["Old voice recordings", "Upload a saved voicemail, cassette transfer or the sound from a home video."], ["Family reunions and history nights", "Let everyone hear the stories at the table, not just read them."]],
    prompts: ["What do you know about where this family came from, and why they left?", "Tell a story your parents or grandparents told you about their parents.", "What's a family saying, recipe or tradition, and who started it?", "Who in this photo do you remember, and what were they like?"],
    note: "Each set comes with 10 story coins and 2 album label coins. No app, no codes: tap a coin, record, and save it with your email. Already have family recordings? Upload them instead of recording new ones.",
    faqs: [["Do my relatives need an app or an account to listen?", "No. They hold any phone on the coin and the story opens in the web browser. Only the person saving a story needs an email."], ["Can I use recordings I already have?", "Yes. On the recording screen, choose Upload an audio file. Voicemails, transferred cassettes and the sound from phone videos all work."], ["How long can a story be?", "Up to 5 minutes per coin. You can listen back, trim and re-record before you save, and redo it for 24 hours after."], ["Can I keep my own copy?", "Yes. Every story can be downloaded from your My stories page, so you keep a copy with the rest of your family records."]],
    product: "stickers",
  },
  {
    slug: "veterans", name: "Veterans & military", color: "#2c4a7a", short: "Service stories on shadow boxes, flags and photos.",
    eyebrow: "For those who served", title: "Their service, <b>in their own words</b>",
    lead: "Medals and photos only say so much. Add a Tapsake to a shadow box, flag case or service photo and let the veteran, or the family, tell what it meant.",
    uses: [["Shadow boxes and flag cases", "What each medal and patch was for."], ["Service photos", "Who's in the photo, where it was, and what happened next."], ["Oral history projects", "Record veterans' stories before they're lost."], ["Memorial displays", "Remember those who served, in the voices of people who knew them."]],
    prompts: ["Where and when did you serve?", "Tell about someone you served with.", "What does this medal or patch mean to you?", "What do you want your grandchildren to understand?"],
    note: "Put the sticker on the back or inside of a shadow box or frame. It works through thin glass and wood.",
    faqs: [["Will it work through the glass of a shadow box?", "Usually, yes, for thin glass and wood. Metal frames can block it, so place it on the back instead."], ["Can someone else record for a veteran?", "Yes. Family members can record, or upload an existing interview recording."]],
    product: "stickers",
  },
];

ART["family-history"] = ART["family-history"] || ART.heirlooms;
export const bySlug = (s) => INDUSTRIES.find((i) => i.slug === s);
