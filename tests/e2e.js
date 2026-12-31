// Browser tests: lobby, game codes, timer, full group game, listening practice and listening game.
// Run: npm run test:e2e   (needs the "playwright" package and Chromium)
const { chromium } = require("playwright");
process.env.PORT = process.env.PORT || "3918";
const { server } = require("../server.js");
const URL = "http://localhost:" + process.env.PORT + "/";

// the class worksheet's answers (written by hand), plus right answers that must be accepted and wrong ones that must be refused
const KEY = {
 numbers:["quatorze","vingt-sept","trente-huit","quarante-cinq","cinquante et un","soixante-trois","soixante-douze","quatre-vingts","quatre-vingt-quatorze","cent"],
 time24:["Il est huit heures quinze.","Il est treize heures quarante-cinq.","Il est seize heures vingt.","Il est dix-neuf heures cinquante.","Il est vingt-deux heures cinq."],
 time12:["Il est sept heures et quart du matin.","Il est deux heures et demie de l'après-midi.","Il est six heures moins le quart du soir.","Il est midi.","Il est minuit."],
 days:["mardi, jeudi","samedi, dimanche","mercredi","dimanche"],
 months:["le printemps","l'été","l'automne","l'hiver","février, avril","juillet, septembre","décembre"],
 inf:["lire","écrire","aller","venir","faire","prendre","boire","voir","vouloir","pouvoir"],
 sentences:["Je viens de l'école.","J'écris dans mon livre.","Elle va au marché.","Nous faisons nos devoirs.","Vous prenez le bus.","Ils boivent de l'eau.","Il lit un journal.","Je vois mon ami.",
   "Je suis venu de l'école.","J'ai écrit dans mon livre.","Elle est allée au marché.","Nous avons fait nos devoirs.","Vous avez pris le bus.","Ils ont bu de l'eau.","Il a lu un journal.","J'ai vu mon ami.",
   "Je viendrai de l'école.","J'écrirai dans mon livre.","Elle ira au marché.","Nous ferons nos devoirs.","Vous prendrez le bus.","Ils boiront de l'eau.","Il lira un journal.","Je verrai mon ami."],
 tense:["présent","passé composé","futur simple","passé composé","présent","futur simple","passé composé","futur simple","présent","passé composé"],
 adj:["un petit garçon","une voiture rouge","une belle fleur","un film ennuyeux","une vieille dame","un étudiant intelligent","une bonne idée","le premier chapitre","une robe chère","de nouveaux amis"],
 comp:["plus rapide que","aussi intelligente que","moins chaud que","le meilleur","plus chères que","moins rapide que","la plus intelligente","meilleur que","aussi faciles que","la plus grande"],
 dem:["cette","ce","cet","ces","cet","cette","cet","ces","cet","cette"],
 vocab:["la chambre","la cuisine","la salle de bain","le salon","la porte","la fenêtre","la table","le lit","la voiture","le train","le bus","l'avion","le vélo","la gare","l'aéroport",
   "le magasin","le supermarché","la boulangerie","l'argent","le prix","le sac","le cadeau","la plage","la mer","la montagne","l'hôtel","la valise","le passeport","le voyage",
   "le père","la mère","le frère","la sœur","le fils","la fille","le grand-père","le professeur","le médecin","l'étudiante","le boulanger","le serveur","l'infirmière","l'ingénieur",
   "un Français","une Française","un Indien","une Indienne","un Américain","une Canadienne","un Anglais"]};
// a few other right answers the checker must accept, and wrong ones it must refuse
const ACCEPT = {sentences:[[8,"Je suis venue de l'école."],[15,"J'ai vu mon amie."]],adj:[[9,"des nouveaux amis"]],comp:[[6,"la fille la plus intelligente"]],time12:[[1,"deux heures et demie de l'après-midi"]],vocab:[[11,"un avion"],[0,"une chambre"],[10,"l'autobus"]],months:[[0,"printemps"]]};
const REFUSE = {sentences:[[10,"Elle a allé au marché."],[10,"Elle est allé au marché."]],adj:[[0,"un garçon petit"],[2,"une beau fleur"]],comp:[[7,"plus bon que"]],vocab:[[0,"le chambre"],[11,"la avion"]],time12:[[2,"Il est cinq heures quarante-cinq du soir."]],dem:[[2,"ce"]]};

// Play with friends: play just one topic (the topic buttons are a multi-select)
async function onlyKind(pg, k) { await pg.click("#cKOne"); if (k !== "verbs") { await pg.click("#cK-" + k); await pg.click("#cK-verbs"); } }

let failed = 0;
const ok = (c, msg) => { console.log((c ? "PASS " : "FAIL ") + msg); if (!c) failed++; };

// Replace the browser's speech engine with a recorder, so tests can check what would be said.
const mockSpeech = () => {
  window.__said = [];
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    speaking: false, pending: false, getVoices: () => [{ name: "Test français", lang: "fr-FR" }],
    speak: (u) => { if (u.text.trim()) window.__said.push({ t: u.text, rate: u.rate, lang: u.lang }); },
    cancel() {}, addEventListener() {} } });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  // Where Azure speech is set up (the live site), the app speaks with Azure instead of the browser:
  // record those too, as soon as the page creates window.AZ, then let Azure speak as normal.
  let az;
  Object.defineProperty(window, "AZ", { configurable: true, get: () => az, set: (v) => {
    if (v && typeof v.say === "function" && !v.say.__rec) { const orig = v.say;
      v.say = function (t, slow) { if (String(t || "").trim()) window.__said.push({ t, rate: slow ? "slow" : 1, lang: "azure" }); return orig.apply(this, arguments); };
      v.say.__rec = true; }
    az = v; } });
};

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(mockSpeech);
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(name + ": " + e.message));
    await p.goto(URL);
    return p;
  };
  const lastSaid = (p) => p.evaluate(() => (window.__said[window.__said.length - 1] || {}).t);
  try {
    // ---- lobby + game codes ----
    const host = await newPage("host");
    await host.click("#aPlay"); await host.fill("#gName", "Deepak"); await host.click("#gCreateBtn");
    await host.waitForSelector("#gLobby:not([hidden])");
    const code = (await host.textContent("#gRoomCode")).trim();
    ok(/^[A-HJKMNP-Z2-9]{5}$/.test(code), "host gets a 5-character code (" + code + ")");
    ok(await host.isDisabled("#gStart"), "start is disabled until a friend joins");

    const amy = await newPage("amy");
    await amy.click("#aPlay"); await amy.fill("#gName", "Amy");
    for (const bad of ["paris7", code.slice(0, 4) + (code[4] === "A" ? "B" : "A")]) {
      await amy.fill("#gCode", bad); await amy.click("#gJoinBtn");
      await amy.waitForFunction(() => /not a valid|No game found/.test(document.getElementById("gMsg").textContent));
      ok(await amy.isVisible("#gJoin"), "wrong code '" + bad + "' is refused");
    }
    await amy.fill("#gCode", code.toLowerCase());
    // record every time the host controls are shown or hidden on Amy's screen, to catch a brief flash
    await amy.evaluate(() => { window.__cfgShown = false; new MutationObserver(() => { if (!document.getElementById("gCfg").hidden) window.__cfgShown = true; }).observe(document.getElementById("gCfg"), { attributes: true }); });
    await amy.click("#gJoinBtn");
    await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    ok(/2 players/.test(await host.textContent("#gStart")), "start unlocks when a friend joins");
    await amy.waitForFunction(() => document.getElementById("gPlayers").children.length === 2);
    ok(await amy.isHidden("#gCfg"), "only the host can start");
    ok(!(await amy.evaluate(() => window.__cfgShown)), "a friend never sees the host controls, even briefly while joining");

    // ---- full game with timer ----
    await host.selectOption("#cQt", "10");
    await host.click("#gStart");
    for (const p of [host, amy]) await p.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const t1 = parseInt(await host.textContent("#gTime"), 10);
    await host.waitForTimeout(1500);
    const t2 = parseInt(await host.textContent("#gTime"), 10);
    ok(t1 <= 10 && t2 < t1, "timer counts down (" + t1 + "s -> " + t2 + "s)");
    const n = await host.evaluate(() => window.__gs.n);
    for (let q = 0; q < n; q++) for (const p of [host, amy]) {
      await p.waitForFunction((qq) => window.__gs.i === qq && !window.__gs.answered, q, { timeout: 20000 });
      await p.locator("#gOpts button").first().click();
    }
    for (const p of [host, amy]) await p.waitForFunction(() => window.__gs.screen === "end", null, { timeout: 10000 });
    await host.waitForFunction(() => /win|tie/i.test(document.getElementById("gWin").textContent));
    await amy.waitForFunction(() => /win|tie/i.test(document.getElementById("gWin").textContent), null, { timeout: 10000 });
    ok(true, "two players finish a " + n + "-question game together");

    // ---- listening group game ----
    await host.click("#gBack"); await host.selectOption("#cKind", "listen"); await host.click("#gStart");
    for (const p of [host, amy]) await p.waitForFunction(() => window.__gs.i === 0 && window.__gs.cfg.kind === "listen", null, { timeout: 15000 });
    await amy.waitForTimeout(200);
    const hs = await lastSaid(host), as = await lastSaid(amy);
    ok(hs && hs === as, "both players hear the same French form (" + hs + ")");
    const ans = await amy.evaluate(() => window.__gs.qs[0].ans);
    await amy.locator("#gOpts button").nth(ans).click();
    ok(/You heard/.test(await amy.textContent("#gEng")), "after answering, the spoken form is shown");

    // ---- several tenses in one game ----
    await host.waitForFunction(() => window.__gs.screen === "play");
    await host.evaluate(() => { document.getElementById("gLeave").click(); });
    await host.waitForSelector("#gJoin:not([hidden])");
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code2 = (await host.textContent("#gRoomCode")).trim();
    await amy.evaluate(() => { document.getElementById("gLeave").click(); }).catch(() => {});
    await amy.waitForSelector("#gJoin:not([hidden])");
    await amy.fill("#gCode", code2); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await host.click("#cTnOne");
    for (const t of ["Imparfait", "Impératif", "Passé composé"]) await host.locator("#cTns button", { hasText: new RegExp("^" + t + "$") }).click();
    ok((await host.locator("#cTns button.on").allTextContents()).join(",") === "Présent,Passé composé,Impératif,Imparfait", "host can pick several tenses");
    await host.selectOption("#cKind", "form"); await host.selectOption("#cN", "20"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const hq = await host.evaluate(() => window.__gs.qs.map((q) => q.tn + ":" + q.verb + ":" + q.opts[q.ans]));
    const aq = await amy.evaluate(() => window.__gs.qs.map((q) => q.tn + ":" + q.verb + ":" + q.opts[q.ans]));
    const used = new Set(hq.map((x) => x.split(":")[0]));
    ok(JSON.stringify(hq) === JSON.stringify(aq), "both players get the same mixed-tense questions");
    ok(used.size === 4 && [...used].every((t) => ["pres", "past", "impv", "imp"].includes(t)), "questions come from all the picked tenses and only those (" + [...used].join(", ") + ")");
    ok((await amy.textContent("#gTense")).length > 0 && !(await amy.isHidden("#gTense")), "each question shows its tense (" + (await amy.textContent("#gTense")) + ")");

    // ---- Verb by verb game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code3 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code3); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "vbv");
    ok(await host.isVisible("#cVerbF") && await host.isHidden("#cTnF") && await host.isHidden("#cSetF"), "Verb by verb shows the verb picker instead of tenses");
    ok((await host.inputValue("#cVerb")) === "irr", "Verb by verb defaults to the irregular verbs");
    await host.selectOption("#cVerb", "Aller"); await host.selectOption("#cN", "10"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const hv = await host.evaluate(() => window.__gs.qs.map((q) => q.prompt + "=" + q.opts[q.ans]));
    const av = await amy.evaluate(() => window.__gs.qs.map((q) => q.prompt + "=" + q.opts[q.ans]));
    ok(JSON.stringify(hv) === JSON.stringify(av) && hv.length === 10, "both players get the same Verb by verb questions");
    ok(await amy.evaluate(() => window.__gs.qs.every((q) => q.t === "vbv" && q.verb === "Aller" && q.opts.length === 4 && new Set(q.opts).size === 4)), "every question is about aller, with 4 different answers");
    ok(/How do you say/.test(await amy.textContent("#gAsk")) && (await amy.textContent("#gVerb")) === "Aller", "question shows the English to translate (" + (await amy.textContent("#gAsk")) + ")");
    ok(await amy.isHidden("#gTense"), "the tense is hidden until you answer (no give-away)");
    const vans = await amy.evaluate(() => window.__gs.qs[0].ans);
    await amy.locator("#gOpts button").nth(vans).click();
    ok(/Correct/.test(await amy.textContent("#gFb")) && / = /.test(await amy.textContent("#gEng")), "right answer accepted and shown with its English (" + (await amy.textContent("#gEng")) + ")");
    ok(await amy.isVisible("#gTense"), "the tense is shown after answering (" + (await amy.textContent("#gTense")) + ")");
    const vq = await host.evaluate(() => { const out = []; for (let s = 1; s <= 300; s++) { const q = window.__vbv.build({ kind: "vbv", vb: "irr", n: 1, seed: s })[0];
      const cells = window.__vbv.cells(q.verb); if (new Set(q.opts).size !== 4 || q.ans < 0 || q.opts.some((o, i) => i !== q.ans && cells.some((c) => c.fr === o && c.en === q.prompt))) out.push(q.verb + ": " + q.prompt); } return out; });
    const mix = await host.evaluate(() => { let imp = 0, ger = 0; for (let s = 1; s <= 100; s++) { const qs = window.__vbv.build({ kind: "vbv", vb: "irr", n: 10, seed: s });
      if (qs.some((q) => q.tn === "impv")) imp++; if (qs.some((q) => q.tn === "ger")) ger++; } return { imp, ger }; });
    ok(mix.imp >= 80 && mix.ger >= 90, "impératif and gérondif come up in nearly every 10-question game (" + mix.imp + "% / " + mix.ger + "%)");
    ok(vq.length === 0, "300 irregular-verb questions: no duplicate or double-correct answers" + (vq.length ? ": " + vq.slice(0, 3).join("; ") : ""));

    // ---- Numbers game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code4 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code4); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "num");
    ok(await host.isVisible("#cNumF") && await host.isHidden("#cTnF") && await host.isHidden("#cVerbF"), "Numbers shows the number settings instead of tenses or verbs");
    await host.selectOption("#cNumR", "70-99"); await host.selectOption("#cNumS", "lis"); await host.selectOption("#cN", "10"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const hn = await host.evaluate(() => window.__gs.qs.map((q) => q.n + ":" + q.opts.join(",")));
    const an = await amy.evaluate(() => window.__gs.qs.map((q) => q.n + ":" + q.opts.join(",")));
    ok(JSON.stringify(hn) === JSON.stringify(an) && hn.length === 10, "both players get the same number questions");
    ok(await amy.evaluate(() => window.__gs.qs.every((q) => q.t === "num" && q.n >= 70 && q.n <= 99 && new Set(q.opts).size === 4)), "every question is a number from 70 to 99, with 4 different answers");
    await amy.waitForTimeout(200);
    const n0 = await amy.evaluate(() => window.__gs.qs[0].n);
    ok((await lastSaid(amy)) === (await amy.evaluate((x) => frNum(x), n0)) && await amy.isVisible("#gPlay") && /did you hear/.test(await amy.textContent("#gAsk")), "listening question reads the number aloud (" + (await lastSaid(amy)) + ")");
    await amy.locator("#gOpts button").nth(await amy.evaluate(() => window.__gs.qs[0].ans)).click();
    ok(/Correct/.test(await amy.textContent("#gFb")) && (await amy.textContent("#gEng")) === n0 + " = " + (await amy.evaluate((x) => frNum(x), n0)), "right answer accepted and shown in words (" + (await amy.textContent("#gEng")) + ")");
    const nq = await host.evaluate(() => { const out = [], valid = {}; for (let i = 0; i <= 2100; i++) valid[frNum(i)] = i;
      for (const nr of ["0-20", "70-99", "0-100", "years"]) for (let s = 1; s <= 40; s++) window.__vbv.build({ kind: "num", nr, ns: "mix", n: 10, seed: s }).forEach((q) => {
        if (new Set(q.opts).size !== 4 || q.ans < 0 || (q.style === "n2f" && q.opts.some((o, i) => i !== q.ans && valid[o] === q.n))) out.push(nr + " " + q.n); }); return out; });
    ok(nq.length === 0, "1,600 number questions: 4 different answers, exactly one right" + (nq.length ? ": " + nq.slice(0, 3).join("; ") : ""));

    // ---- Exam topics game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code5 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code5); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "topic");
    ok(await host.isVisible("#cTopF") && await host.isHidden("#cTnF") && (await host.locator("#cTop option").count()) === 13, "Exam topics game shows a topic picker (whole worksheet or one topic)");
    await host.selectOption("#cTop", "all"); await host.selectOption("#cN", "20"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const ht = await host.evaluate(() => window.__gs.qs.map((q) => q.topic + "|" + q.verb + "|" + q.opts[q.ans]));
    const at = await amy.evaluate(() => window.__gs.qs.map((q) => q.topic + "|" + q.verb + "|" + q.opts[q.ans]));
    ok(JSON.stringify(ht) === JSON.stringify(at) && new Set(ht.map((x) => x.split("|")[0])).size >= 10, "both players get the same questions, mixed across the worksheet's topics");
    await amy.locator("#gOpts button").nth(await amy.evaluate(() => window.__gs.qs[0].ans)).click();
    ok(/Correct/.test(await amy.textContent("#gFb")) && (await amy.textContent("#gEng")).trim().length > 0 && await amy.isVisible("#gTense"), "right answer accepted, with the topic name and an explanation");

    // ---- Vocabulary game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code6 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code6); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "vocab");
    ok(await host.isVisible("#cVocF") && (await host.locator("#cVocT option").count()) === 11, "Vocabulary game: pick one of the 10 topics or all of them");
    await host.selectOption("#cVocT", "3"); await host.selectOption("#cVocS", "listen"); await host.selectOption("#cN", "10"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const hv2 = await host.evaluate(() => window.__gs.qs.map((q) => q.say + "|" + q.opts[q.ans])), av2 = await amy.evaluate(() => window.__gs.qs.map((q) => q.say + "|" + q.opts[q.ans]));
    await amy.waitForTimeout(200);
    ok(JSON.stringify(hv2) === JSON.stringify(av2) && (await amy.textContent("#gVerb")) === "🎧 Listen" && (await lastSaid(amy)) === (await amy.evaluate(() => window.__gs.qs[0].say)), "both players hear the same words from the chosen topic");

    // ---- Adjectives game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code7 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code7); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "adj");
    ok(await host.isVisible("#cAdjF") && await host.isHidden("#cTnF"), "Adjectives game: pick the question style");
    await host.selectOption("#cAdjS", "mix"); await host.selectOption("#cN", "20"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const ha = await host.evaluate(() => window.__gs.qs.map((q) => q.verb + "|" + q.opts[q.ans])), aa = await amy.evaluate(() => window.__gs.qs.map((q) => q.verb + "|" + q.opts[q.ans]));
    ok(JSON.stringify(ha) === JSON.stringify(aa) && new Set(await amy.evaluate(() => window.__gs.qs.map((q) => q.tname))).size === 6, "both players get the same adjective questions, all six kinds");

    // ---- Time & dates game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code8 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code8); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "time");
    ok(await host.isVisible("#cTimeF") && await host.isHidden("#cTnF"), "Time & dates game: pick a topic or mixed");
    await host.selectOption("#cTimeT", "mix"); await host.selectOption("#cN", "20"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const ht2 = await host.evaluate(() => window.__gs.qs.map((q) => q.say + "|" + q.opts[q.ans])), at2 = await amy.evaluate(() => window.__gs.qs.map((q) => q.say + "|" + q.opts[q.ans]));
    ok(JSON.stringify(ht2) === JSON.stringify(at2) && new Set(await amy.evaluate(() => window.__gs.qs.map((q) => q.tname))).size === 5, "both players get the same questions from all five topics");

    // ---- Nouns game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code9 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code9); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await onlyKind(host, "noun");
    ok(await host.isVisible("#cNounF") && await host.isHidden("#cTnF"), "Nouns game: pick the question type or mixed");
    await host.selectOption("#cNounS", "mix"); await host.selectOption("#cN", "20"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const hNoun = await host.evaluate(() => window.__gs.qs.map((q) => q.say + "|" + q.opts[q.ans])), aNoun = await amy.evaluate(() => window.__gs.qs.map((q) => q.say + "|" + q.opts[q.ans]));
    ok(JSON.stringify(hNoun) === JSON.stringify(aNoun) && new Set(await amy.evaluate(() => window.__gs.qs.map((q) => q.tname))).size === 5, "both players get the same noun questions, all five kinds");

    // ---- several topics in one game ----
    for (const pg of [host, amy]) { await pg.evaluate(() => { document.getElementById("gLeave").click(); }); await pg.waitForSelector("#gJoin:not([hidden])"); }
    await host.click("#gCreateBtn"); await host.waitForSelector("#gLobby:not([hidden])");
    const code10 = (await host.textContent("#gRoomCode")).trim();
    await amy.fill("#gCode", code10); await amy.click("#gJoinBtn"); await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    await host.click("#cKAll");
    ok((await host.locator("#cKinds button.on").count()) === 8 && await host.isVisible("#cTnF") && await host.isVisible("#cNumF") && await host.isVisible("#cVocF") && await host.isVisible("#cNounF") && /8 topics/.test(await host.textContent("#cKHint")),
      "All topics: every topic is picked and each topic's settings are shown");
    await host.click("#cK-vbv"); await host.click("#cK-topic");
    ok((await host.locator("#cKinds button.on").count()) === 6 && await host.isHidden("#cVerbF") && await host.isHidden("#cTopF"), "topics can be unpicked one by one (their settings hide)");
    await host.selectOption("#cNounS", "dem"); await host.selectOption("#cNumS", "f2n");
    await host.selectOption("#cN", "20"); await host.click("#gStart");
    for (const pg of [host, amy]) await pg.waitForFunction(() => window.__gs.i === 0, null, { timeout: 15000 });
    const hm = await host.evaluate(() => window.__gs.qs.map((q) => q.kind + "|" + (q.say || q.verb) + "|" + q.opts[q.ans])), am = await amy.evaluate(() => window.__gs.qs.map((q) => q.kind + "|" + (q.say || q.verb) + "|" + q.opts[q.ans]));
    const mk = await amy.evaluate(() => { const qs = window.__gs.qs, c = {}; qs.forEach((q) => { c[q.kind] = (c[q.kind] || 0) + 1; });
      return { counts: Object.values(c), kinds: Object.keys(c).sort().join(), nouns: qs.filter((q) => q.kind === "noun").every((q) => q.tname === "ce / cet / cette / ces"), ok: qs.every((q) => q.opts && q.opts.length >= 2 && q.ans >= 0) }; });
    ok(JSON.stringify(hm) === JSON.stringify(am) && hm.length === 20, "both players get the same 20 questions");
    ok(mk.kinds === "adj,noun,num,time,verbs,vocab" && Math.max(...mk.counts) - Math.min(...mk.counts) <= 1 && mk.ok, "questions are shared out evenly over the 6 picked topics (" + mk.counts.join("/") + ")");
    ok(mk.nouns, "each topic keeps its own setting (Nouns: only ce / cet / cette / ces)");

    // ---- listening practice ----
    const p = await newPage("practice");
    await p.click("#tListen"); await p.waitForTimeout(500);
    const said = await lastSaid(p);
    ok(!!said, "opening Listening speaks a form (" + said + ")");
    ok(!(await p.textContent("#listen")).includes(said), "the form is not written before answering");
    const verb = await p.evaluate(() => DS()[L.cur.v][0]);
    await p.locator("#lm button", { hasText: new RegExp("^" + verb + "$") }).click();
    ok(/Correct/.test(await p.textContent("#lfb")), "Which verb? accepts the right verb");
    await p.click("#lkConj"); await p.waitForTimeout(300);
    await p.evaluate(() => { L.cur = { v: DS().findIndex((d) => d[0] === "Venir"), p: 3 }; L.done = false; $("la").readOnly = false; lPlay(false); });
    ok((await lastSaid(p)) === "venir… nous", "Teacher asks says 'venir… nous'");
    await p.fill("#la", "venons"); await p.press("#la", "Enter");
    ok(/Correct/.test(await p.textContent("#lfb")), "Teacher asks accepts 'venons'");
    await p.press("#la", "Enter");
    ok(!(await p.evaluate(() => L.done)), "Enter moves on to the next question");

    // ---- tap to hear: cheat sheet and memory map ----
    const tap = async (sel, text) => { await p.locator(sel, { hasText: text }).first().click(); return lastSaid(p); };
    await p.click("#tRef"); await p.click("#sAll");
    ok((await tap("#rt .say", /^Venir$/)) === "venir", "cheat sheet: tapping Venir says 'venir'");
    ok((await tap("#rt .say", /^venons$/)) === "nous venons", "cheat sheet: tapping venons says 'nous venons'");
    ok((await tap("#rt .say", /^viennent$/)) === "ils viennent", "cheat sheet: tapping viennent says 'ils viennent'");
    ok((await tap("#rt .say", /^ai$/)) === "j'ai", "cheat sheet: elision j'ai");
    await p.locator("#rt .say", { hasText: /^vais$/ }).first().focus(); await p.keyboard.press("Enter");
    const entSaid = await lastSaid(p), entFocus = await p.evaluate(() => document.activeElement && (document.activeElement.className + ":" + document.activeElement.textContent));
    ok(entSaid === "je vais", "cheat sheet: Enter key on a form plays it" + (entSaid === "je vais" ? "" : " (said " + entSaid + ", focus " + entFocus + ")"));
    await p.click("#nFut"); await p.click("#tRef");
    ok((await tap("#rt .say", /^viendrons$/)) === "nous viendrons", "cheat sheet (future): 'nous viendrons'");
    await p.click("#nPast"); await p.click("#tMap");
    ok(await p.isVisible("#map .saytip"), "memory map shows the tap-to-hear hint");
    ok((await tap("#map .say", /^venir$/)) === "venir", "memory map: tapping venir says 'venir'");
    ok((await tap("#map .pp .say", /^venu$/)) === "venu, je suis venu", "memory map: être verb says 'venu, je suis venu'");
    ok((await tap("#map .pp .say", /^pris$/)) === "pris", "memory map: irregular participle 'pris'");
    ok((await tap("#map .say", /^allées$/)) === "nous sommes allées", "memory map: agreement example plays");
    ok((await tap("#map .pp .say", /^parler → parlé$/)) === "parler, parlé", "memory map: regular example plays");

    // ---- the extra tenses: futur proche, passé récent, impératif, imparfait, conditionnel, gérondif ----
    const EXP = {
      fpro: { Manger: "vais manger|vas manger|va manger|allons manger|allez manger|vont manger", Pleuvoir: "-|-|va pleuvoir|-|-|-" },
      prec: { Manger: "viens de manger|viens de manger|vient de manger|venons de manger|venez de manger|viennent de manger", Aimer: "viens d’aimer|-|-|-|-|viennent d’aimer" },
      impv: { Parler: "-|parle|-|parlons|parlez|-", Aller: "-|va|-|allons|allez|-", Être: "-|sois|-|soyons|soyez|-", Avoir: "-|aie|-|ayons|ayez|-",
        Savoir: "-|sache|-|sachons|sachez|-", Vouloir: "-|veuille|-|veuillons|veuillez|-", Faire: "-|fais|-|faisons|faites|-", Ouvrir: "-|ouvre|-|ouvrons|ouvrez|-",
        Finir: "-|finis|-|finissons|finissez|-", Commencer: "-|commence|-|commençons|commencez|-" },
      imp: { Être: "étais|étais|était|étions|étiez|étaient", Venir: "venais|venais|venait|venions|veniez|venaient", Boire: "buvais|-|-|buvions|-|buvaient",
        Commencer: "commençais|-|-|commencions|commenciez|commençaient", Manger: "mangeais|-|-|mangions|mangiez|-", Pleuvoir: "-|-|pleuvait|-|-|-" },
      cond: { Être: "serais|serais|serait|serions|seriez|seraient", Aller: "irais|-|irait|-|-|iraient", Venir: "viendrais|-|-|viendrions|-|-",
        Vendre: "vendrais|-|-|-|-|vendraient", Nettoyer: "nettoierais|-|-|-|-|-", Falloir: "-|-|faudrait|-|-|-" },
      ger: { Parler: "parlant", Être: "étant", Avoir: "ayant", Savoir: "sachant", Faire: "faisant", Finir: "finissant", Commencer: "commençant", Manger: "mangeant", Boire: "buvant" } };
    const wrong = await p.evaluate((EXP) => { const out = [];
      for (const t in EXP) for (const v in EXP[t]) { const row = D[t].find((r) => r[0] === v); if (!row) { out.push(t + " " + v + " missing"); continue; }
        EXP[t][v].split("|").forEach((f, k) => { if (f !== "-" && !row[2][k].split("/").includes(f)) out.push(t + " " + v + " " + k + ": " + row[2][k] + " ≠ " + f); }); }
      return out; }, EXP);
    ok(wrong.length === 0, "extra tenses conjugate correctly" + (wrong.length ? ": " + wrong.join("; ") : ""));
    ok((await p.evaluate(() => TENSES.join(","))) === "pres,past,fut,fpro,prec,impv,imp,cond,ger", "the 9 tenses are present, in order");
    for (const t of ["Fpro", "Prec", "Impv", "Imp", "Cond", "Ger"]) {
      await p.click("#n" + t);
      ok(/Memory trick/.test(await p.textContent("#tbody")), t + ": shows rules and a memory trick");
      for (const m of ["#tQuick", "#tTable", "#tFr2en", "#tEn2fr", "#tListen", "#tRef", "#tMap"]) if (await p.isVisible(m)) await p.click(m);
    }
    ok(errors.length === 0, "every tense opens in every mode without errors");
    await p.click("#nImpv"); await p.click("#tRef"); await p.click("#sAll");
    ok((await p.locator("#rt tr").first().textContent()).replace(/\s+/g, "") === "Verb(tu)(nous)(vous)", "impératif cheat sheet has only tu, nous, vous");
    ok((await tap("#rt .say", /^parle$/)) === "parle", "impératif is spoken without a pronoun");
    await p.click("#nGer"); await p.click("#tQuick");
    const gv = await p.evaluate(() => DS()[cur.v][2][0]);
    await p.fill("#ans", "en " + gv); await p.press("#ans", "Enter");
    ok(/Correct/.test(await p.textContent("#fb")), "gérondif accepts the answer with 'en' (" + gv + ")");
    await p.click("#nPrec"); await p.click("#tRef");
    ok(/Only venir changes/.test(await p.textContent("#rpre")), "passé récent cheat sheet shows the venir table");
    ok(await p.evaluate(() => window.spoken(1, "parle", false, "impv")) === "parle" && await p.evaluate(() => window.spoken(0, "parlant", false, "ger")) === "en parlant", "group listening speaks impératif and gérondif correctly");

    // ---- verbs from the class lists, cheat sheet order, verb-set tabs ----
    const IMG = ["aller","avoir","être","faire","dire","pouvoir","voir","vouloir","savoir","venir","prendre","mettre","donner","parler","trouver","aimer","passer","penser","croire","demander","tenir","comprendre","rester","sortir","arriver","entrer","appeler","travailler","attendre","chercher","tomber","rendre","écrire","lire",
      "jouer","partir","ouvrir","finir","manger","vivre","commencer","suivre","perdre","recevoir","répondre","connaître","se lever","écouter","acheter","apprendre","choisir","courir","boire","parvenir","envoyer","montrer","rire","utiliser","offrir","descendre","monter","se rappeler","dormir","servir","obtenir","sentir","se souvenir","permettre",
      "revenir","remettre","devenir","appartenir","reconnaître","plaire","falloir","valoir","naître","mourir","sourire","appuyer","payer","essayer","préférer","espérer","lancer","tuer","sauver","placer","garder","compter","tirer","ramener","porter","habiter","cacher","arrêter","gagner","envahir","occuper","proposer","accepter","refuser",
      "devoir","s'asseoir","regarder","oublier","fermer","changer","se coucher","s'habiller","étudier","pleurer","réfléchir"];
    const missing = await p.evaluate((IMG) => { const out = []; for (const t of TENSES) { const have = new Set(D[t].map((d) => d[0].toLowerCase()));
      IMG.forEach((v) => { const skip = (t === "impv" && ["pouvoir", "devoir", "naître", "valoir", "falloir"].includes(v)) || (t === "ger" && v === "falloir") || (t === "prec" && v === "falloir"); if (!skip && !have.has(v)) out.push(t + ":" + v); }); } return out; }, IMG);
    ok(missing.length === 0, "every verb from the class lists is in every tense" + (missing.length ? ": " + missing.slice(0, 10).join(", ") : ""));
    const RX = { pres: { "Se lever": "me lève|te lèves|se lève|nous levons|vous levez|se lèvent", Acheter: "achète|achètes|achète|achetons|achetez|achètent", "S'asseoir": "m’assieds|-|s’assied|nous asseyons|-|-" },
      past: { "Se lever": "me suis levé|t’es levé|s’est levé|nous sommes levés|vous êtes levé|se sont levés", "S'asseoir": "-|-|-|-|-|se sont assis", Vivre: "ai vécu|-|-|-|-|-", Rester: "suis resté|-|-|-|-|-" },
      fut: { Acheter: "achèterai|-|-|-|-|-", Appeler: "appellerai|-|-|-|-|-", "Se souvenir": "me souviendrai|-|-|-|-|-" },
      fpro: { "Se lever": "vais me lever|vas te lever|va se lever|allons nous lever|allez vous lever|vont se lever" },
      impv: { "Se lever": "-|lève-toi|-|levons-nous|levez-vous|-", "S'asseoir": "-|assieds-toi|-|asseyons-nous|asseyez-vous|-" },
      imp: { Rire: "riais|-|-|riions|-|-", Étudier: "-|-|-|étudiions|-|-" },
      ger: { "Se lever": "se levant", "S'habiller": "s’habillant" } };
    const wrong2 = await p.evaluate((EXP) => { const out = [];
      for (const t in EXP) for (const v in EXP[t]) { const row = D[t].find((r) => r[0] === v); if (!row) { out.push(t + " " + v + " missing"); continue; }
        EXP[t][v].split("|").forEach((f, k) => { if (f !== "-" && !row[2][k].split("/").includes(f)) out.push(t + " " + v + " " + k + ": " + row[2][k] + " ≠ " + f); }); }
      return out; }, RX);
    ok(wrong2.length === 0, "reflexive and stem-change verbs conjugate correctly" + (wrong2.length ? ": " + wrong2.join("; ") : ""));
    await p.click("#nPres"); await p.click("#tRef"); await p.click("#sAll");
    ok(await p.evaluate(() => { const r = document.getElementById("rpre"), t = document.getElementById("rt"); return !!r.querySelector(".rulebox") && (r.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; }), "cheat sheet shows the rules first");
    const secs = await p.evaluate(() => [...document.querySelectorAll("#rt td.gh")].map((t) => t.textContent));
    ok(secs[0] === "Special" && secs.indexOf("Regular -er") > secs.indexOf("Extra"), "cheat sheet lists irregular verbs before regular ones");
    for (const t of ["Fpro", "Prec"]) { await p.click("#n" + t); ok(await p.isHidden("#sets") && (await p.locator("#chips button").count()) > 100, t + ": no Irregular/Regular tabs, every verb shown"); }
    await p.click("#nImp"); await p.click("#sIrr");
    ok((await p.locator("#chips button").allTextContents()).join(",") === "Être", "imparfait: only être is irregular");
    await p.click("#nImpv");
    ok((await p.locator("#chips button").allTextContents()).join(",") === "Être,Avoir,Savoir,Vouloir", "impératif: only sois, aie, sache, veuille are irregular");
    await p.click("#nPres");
    ok(await p.isVisible("#sets"), "present still has Irregular/Regular/Combined");

    // ---- Verb by verb page ----
    await p.click("#aVerb");
    ok(await p.isVisible("#verbs") && (await p.textContent("#vName")) === "Être" && /Irregular/.test(await p.textContent("#vInfo")), "Verb by verb opens on the irregular verbs, starting with être");
    const irrList = await p.evaluate(() => [...document.querySelectorAll("#vSel option")].map((o) => o.value));
    const allIrr = await p.evaluate((l) => l.every((n) => vIsIrr(n)), irrList);
    ok(irrList.slice(0, 4).join(",") === "Être,Avoir,Aller,Faire" && irrList.length === 53 && allIrr, "irregular verbs first, in class order (" + irrList.length + " verbs)");
    ok(irrList.indexOf("Revenir") === irrList.indexOf("Venir") + 1 && irrList.indexOf("Obtenir") === irrList.indexOf("Tenir") + 1 && irrList.indexOf("Comprendre") === irrList.indexOf("Apprendre") + 1, "verb families stay together (venir → revenir, tenir → obtenir)");
    for (let i = 0; i < 3; i++) await p.click("#vNext");
    ok((await p.textContent("#vName")) === "Faire" && /4 of 53/.test(await p.textContent("#vInfo")), "◀ ▶ steps through the irregular verbs");
    await p.click("#vsReg");
    ok(/Regular/.test(await p.textContent("#vInfo")) && (await p.locator("#vSel option").count()) === 76, "Regular button lists the regular verbs");
    await p.click("#vsIrr");
    await p.selectOption("#vSel", "Aller");
    const cell = async (row, col) => p.evaluate(([r, c]) => { const tr = document.querySelectorAll("#vt tr")[r]; const td = tr.children[c];
      return (td.querySelector(".fr") ? td.querySelector(".fr").textContent : td.textContent) + " = " + (td.querySelector(".en") ? td.querySelector(".en").textContent : ""); }, [row, col]);
    const want = [[1, 1, "vais = I go"], [2, 1, "suis allé(e) = I went"], [3, 3, "allait = he/she was going"], [4, 1, "irai = I will go"], [5, 4, "allons aller = we are going to go"],
      [6, 1, "viens d’aller = I have just gone"], [7, 1, "irais = I would go"], [8, 1, "pourrais aller = I could go"], [9, 4, "allons = let's go!"], [10, 1, "en allant = while going"]];
    const bad = []; for (const [r, c, w] of want) { const got = await cell(r, c); if (got !== w) bad.push(got + " (expected " + w + ")"); }
    ok(bad.length === 0, "aller table: French and English for every tense" + (bad.length ? ": " + bad.join("; ") : ""));
    await p.fill("#vFind", "get up"); await p.click("#vFindBtn");
    ok((await p.textContent("#vName")) === "Se lever", "search by English finds se lever");
    ok((await cell(2, 1)) === "me suis levé(e) = I got up" && (await cell(9, 2)) === "lève-toi = Get up!", "reflexive verb table (me suis levé(e), lève-toi)");
    const engBad = await p.evaluate(() => { const out = []; VB.forEach((d) => { VROWS.forEach((r) => { const row = vRow(r[0], d[0]); if (!row) return;
      [0, 1, 2, 3, 4, 5].forEach((k) => { if (!row[2][k]) return; const e = enForm(row, r[0], k); if (!e || /undefined|just bed\b|ERR/.test(e)) out.push(d[0] + " " + r[0] + " " + k + ": " + e); }); }); }); return out; });
    ok(engBad.length === 0, "English is generated for every verb and tense" + (engBad.length ? ": " + engBad.slice(0, 5).join("; ") : ""));
    await p.click("#vNext");
    ok((await p.textContent("#vName")) !== "Se lever" && /#verb-/.test(p.url()), "next button moves on and the address links to the verb");
    await p.check("#vHide");
    ok(await p.evaluate(() => getComputedStyle(document.querySelector("#vt .fr")).color === "rgba(0, 0, 0, 0)"), "test-yourself mode hides the French");
    await p.locator("#vt tr").nth(1).locator("td").first().click();
    ok(await p.evaluate(() => document.querySelector("#vt tr:nth-child(2) td .fr").classList.contains("shown")), "tapping a box reveals it");
    await p.uncheck("#vHide"); await p.click("#aPrac");

    // ---- speaking practice (the microphone is replaced by a stub that "hears" a given sentence) ----
    const sdkTags = () => p.evaluate(() => document.querySelectorAll('script[src*="cognitiveservices-speech-sdk"]').length);
    await p.waitForFunction(() => !!window.SpeechSDK, null, { timeout: 30000 });
    ok((await sdkTags()) === 1, "speech SDK is loaded at page launch, before Speaking is opened");
    ok(await p.evaluate(async () => { const a = window.SpeechSDK; await Promise.all([AZ.preload(), AZ.preload(), AZ.prepare()]); return a === window.SpeechSDK; }) && (await sdkTags()) === 1, "speech SDK is a singleton: later calls reuse it");
    await p.click("#nFut"); await p.click("#tSpeak");
    ok(await p.isVisible("#speak") && !(await p.isVisible("#listen")), "speaking practice opens");
    ok(/futur simple/i.test(await p.textContent("#sq")) && (await p.textContent("#se")).includes("…"), "say-the-form prompt names the tense and the person");
    const hearAs = (text, pa) => p.evaluate(([t, a]) => { MIC.listen = () => Promise.resolve({ text: t, score: () => Promise.resolve(a) }); }, [text, pa || null]);
    let exp = await p.evaluate(() => sExp());
    ok(exp.length > 0 && !exp.some((x) => /undefined/.test(x)), "expected spoken answer is built (" + exp.join(" / ") + ")");
    await hearAs(exp[0].charAt(0).toUpperCase() + exp[0].slice(1) + ".", { score: 86, acc: 90, flu: 80, comp: 100, words: exp[0].split(" ").map((w) => ({ w, acc: 90, err: "None" })) });
    await p.click("#smic");
    await p.waitForFunction(() => /Correct/.test(document.getElementById("sfb").textContent));
    ok((await p.textContent("#ss")) === "1" && (await p.textContent("#stt")) === "1", "saying the right form (capitals and full stop ignored) scores a point");
    await p.waitForSelector(".pscore");
    ok(await p.isVisible(".pscore") && (await p.locator(".pwords span").count()) === exp[0].split(" ").length, "pronunciation score and word-by-word colours are shown");
    ok((await p.textContent("#sskip")) === "Next" && (await p.textContent("#smic")).includes("Try again"), "after answering: Next, and the mic offers a practice try");
    await p.click("#sskip");
    await hearAs("Je mange une pomme.");
    await p.click("#smic");
    await p.waitForFunction(() => /Not quite/.test(document.getElementById("sfb").textContent));
    ok((await p.textContent("#ss")) === "1" && (await p.textContent("#stt")) === "2" && (await p.textContent("#sk")) === "0", "a wrong sentence is marked wrong and breaks the streak");
    ok((await p.textContent("#sshow")).includes("Answer:"), "the right answer is shown after a wrong try");
    // scoring is told the answer and tends to "hear" it, so it must never decide right or wrong
    await p.click("#sskip");
    await p.evaluate(() => { SP.cur = { v: DS().findIndex((d) => d[0] === "Aller"), p: 4 }; });
    await hearAs("Nous irons.", { score: 90, acc: 90, flu: 90, comp: 100, words: [{ w: "vous", acc: 90, err: "None" }, { w: "irez", acc: 90, err: "None" }] });
    await p.click("#smic");
    await p.waitForFunction(() => /Correct|Not quite/.test(document.getElementById("sfb").textContent));
    ok(/Not quite/.test(await p.textContent("#sfb")) && !(await p.isVisible(".pscore")), "'nous irons' for 'vous irez' is wrong, even with a high pronunciation score");
    const same = await p.evaluate(() => sKey("Soit.") === sKey("sois") && sKey("il peut") === sKey("il peux") && sKey("je parlerai") !== sKey("je parlerais") && sKey("nous irons") !== sKey("vous irez") && sKey("il finit") !== sKey("il finira"));
    ok(same, "spellings that sound the same are accepted; different tenses and persons are not");
    const elle = await p.evaluate(() => sNorm("Elle ira.") === sNorm("il ira") && sNorm("Elles iront !") === sNorm("ils iront") && sNorm("J’ irai") === sNorm("j'irai"));
    ok(elle, "elle/elles count as il/ils, and apostrophes and punctuation are ignored");
    await p.click("#skEn");
    ok(/ will /.test(await p.textContent("#sv")) && !(await p.isVisible("#shear")), "English prompt (future: 'will') and no answer button before answering");
    await p.click("#skRep");
    await p.waitForTimeout(400);
    ok((await lastSaid(p)) === (await p.textContent("#sv")) && (await p.isVisible("#shear")), "repeat-after-me reads the sentence aloud");
    await p.click("#nImpv");
    exp = await p.evaluate(() => sExp());
    ok(exp.every((x) => !/^(tu|nous|vous) /.test(x)), "impératif answers have no pronoun (" + exp.join(" / ") + ")");
    await p.click("#nGer"); await p.click("#skConj");
    exp = await p.evaluate(() => sExp());
    await hearAs(exp[0].replace(/^en /, ""));
    await p.click("#smic");
    await p.waitForFunction(() => /Correct|Not quite/.test(document.getElementById("sfb").textContent));
    ok(/Correct/.test(await p.textContent("#sfb")), "gérondif: the answer is accepted with or without 'en'");
    await p.click("#tQuick"); await p.click("#nPres");

    // ---- Numbers ----
    await p.click("#aNum");
    ok(await p.isVisible("#numbers") && /#numbers$/.test(p.url()), "Numbers tab opens (and has its own link)");
    const NW = { 0: "zéro", 16: "seize", 17: "dix-sept", 21: "vingt et un", 22: "vingt-deux", 31: "trente et un", 70: "soixante-dix", 71: "soixante et onze", 72: "soixante-douze",
      79: "soixante-dix-neuf", 80: "quatre-vingts", 81: "quatre-vingt-un", 90: "quatre-vingt-dix", 91: "quatre-vingt-onze", 99: "quatre-vingt-dix-neuf", 100: "cent", 101: "cent un",
      180: "cent quatre-vingts", 200: "deux cents", 201: "deux cent un", 1000: "mille", 1980: "mille neuf cent quatre-vingts", 2000: "deux mille", 2026: "deux mille vingt-six", 80000: "quatre-vingt mille" };
    const nwrong = await p.evaluate((W) => Object.keys(W).filter((n) => frNum(+n) !== W[n]).map((n) => n + ": " + frNum(+n)), NW);
    ok(nwrong.length === 0, "French number spelling is right (soixante et onze, quatre-vingts, deux cent un…)" + (nwrong.length ? ": " + nwrong.join("; ") : ""));
    const nTry = async (n, typed) => { await p.evaluate((x) => { NUM.cur = x; NUM.done = false; $("na").readOnly = false; $("na").value = ""; }, n); await p.fill("#na", typed); await p.press("#na", "Enter"); return p.textContent("#nfb"); };
    ok(/Correct/.test(await nTry(72, "soixante douze")) && /Correct/.test(await nTry(21, "vingt-et-un")), "accepts spaces or hyphens, and the 1990 spelling");
    ok(/check the s/.test(await nTry(80, "quatre-vingt")) && /use “et”/.test(await nTry(21, "vingt-un")), "gives a hint for the missing s and the missing et");
    await p.click("#nm-lis"); await p.waitForTimeout(300);
    const nl = await p.evaluate(() => NUM.cur);
    ok((await lastSaid(p)) === (await p.evaluate((x) => frNum(x), nl)) && !(await p.textContent("#nbig")).includes(String(nl)), "Listening speaks the number without showing it");
    await p.fill("#na", String(nl)); await p.press("#na", "Enter");
    ok(/Correct/.test(await p.textContent("#nfb")), "Listening accepts the typed number");
    await p.click("#nm-say");
    await p.evaluate(() => { NUM.cur = 71; MIC.start = () => null; MIC.listen = () => Promise.resolve({ text: "71", alts: [], score: null }); });
    await p.click("#nmic"); await p.waitForTimeout(200);
    const say1 = await p.textContent("#nfb");
    await p.click("#nnext"); await p.evaluate(() => { NUM.cur = 71; MIC.listen = () => Promise.resolve({ text: "soixante-onze", alts: [], score: null }); });
    await p.click("#nmic"); await p.waitForTimeout(200);
    ok(/Correct/.test(say1) && /Not quite/.test(await p.textContent("#nfb")), "Say it: 71 heard as digits is right, “soixante-onze” is wrong");
    await p.click("#nm-n2f"); await p.click("#nr-70-99");
    const inR = []; for (let i = 0; i < 30; i++) { inR.push(await p.evaluate(() => NUM.cur)); await p.click("#nnext"); }
    ok(inR.every((n) => n >= 70 && n <= 99), "70–99 range only asks 70–99");
    await p.click("#nm-ref");
    ok((await p.locator("#nref .ncell").count()) > 100 && /Rules and memory tricks/.test(await p.textContent("#ntrick summary")), "numbers cheat sheet and memory tricks are shown");
    ok((await tap("#nref .say", /^71 /)) === "soixante et onze", "tapping 71 on the cheat sheet says “soixante et onze”");
    await p.click("#aPrac");

    // ---- Exam topics ----
    const keyRes = await p.evaluate(([KEY, ACCEPT, REFUSE]) => { const out = { n: 0, bad: [] }, R = Math.random, ok = (q, a) => q.accept.some((x) => topicNorm(x) === topicNorm(a));
      for (const id of TOPIC_ORDER) { const items = TOPICS[id].exam(R); if (items.length !== KEY[id].length) out.bad.push(id + " has " + items.length + " questions");
        items.forEach((q, i) => { out.n++; if (topicNorm(q.ans) !== topicNorm(KEY[id][i])) out.bad.push(id + " #" + (i + 1) + ": " + q.ans + " ≠ " + KEY[id][i]);
          if (q.opts.indexOf(q.ans) < 0 || new Set(q.opts.map(topicNorm)).size !== q.opts.length || q.opts.some((o) => o !== q.ans && ok(q, o))) out.bad.push(id + " #" + (i + 1) + " choices"); });
        (ACCEPT[id] || []).forEach(([i, a]) => { if (!ok(items[i], a)) out.bad.push(id + " #" + (i + 1) + " should accept " + a); });
        (REFUSE[id] || []).forEach(([i, a]) => { if (ok(items[i], a)) out.bad.push(id + " #" + (i + 1) + " should refuse " + a); }); }
      return out; }, [KEY, ACCEPT, REFUSE]);
    const noWhy = await p.evaluate(() => { const out = []; for (const id of TOPIC_ORDER) { TOPICS[id].exam(Math.random).concat([...Array(300)].map(() => TOPICS[id].gen(Math.random))).forEach((q) => { if (!String(q.explain || "").trim()) out.push(id + ": " + q.prompt); }); }
      for (let s = 1; s < 60; s++) [vocabGame(0, "mix", 10, s), adjGame("mix", 10, s), timeGame("mix", 10, s), nounGame("mix", 10, s)].forEach((qs) => qs.forEach((q) => { if (!String(q.explain || "").trim()) out.push(q.tname + ": " + q.prompt); }));
      return out; });
    const stale = await p.evaluate(async () => { const was = MIC.engine; MIC.engine = "azure"; window.__said = [];
      sSay("un"); sSay("deux"); sSay("trois"); await new Promise((r) => setTimeout(r, 2500)); MIC.engine = was;
      return { browser: window.__said.filter((x) => x.lang !== "azure").map((x) => x.t), azure: window.__said.filter((x) => x.lang === "azure").map((x) => x.t) }; });
    // where Azure works (the live site) nothing falls back; where it can't (no key), only the latest word may: never an older one
    ok(stale.azure.join() === "un,deux,trois" && stale.browser.every((t) => t === "trois"), "an older word is never read out by the fallback voice (fallback said: " + (stale.browser.join() || "nothing") + ")");
    ok(noWhy.length === 0, "every worksheet, practice and game question comes with an explanation" + (noWhy.length ? ": " + noWhy.slice(0, 3).join("; ") : ""));
    ok(keyRes.bad.length === 0 && keyRes.n === 155, "all " + keyRes.n + " worksheet answers match the answer key" + (keyRes.bad.length ? ": " + keyRes.bad.slice(0, 5).join("; ") : ""));
    const genBad = await p.evaluate(() => { const out = []; for (const id of TOPIC_ORDER) for (let i = 0; i < 300; i++) { const q = TOPICS[id].gen(Math.random), need = /tense is/.test(q.ask) ? 3 : /masculine or feminine/.test(q.ask) ? 2 : 4;
        if (q.opts.length !== need || new Set(q.opts.map(topicNorm)).size !== need || q.opts.indexOf(q.ans) < 0 || /undefined|NaN/.test(q.prompt + q.ans) || q.opts.some((o) => o !== q.ans && q.accept.some((a) => topicNorm(a) === topicNorm(o)))) out.push(id + ": " + q.prompt); } return out; });
    ok(genBad.length === 0, "3,600 More-practice questions are well formed" + (genBad.length ? ": " + genBad.slice(0, 3).join("; ") : ""));
    ok(await p.locator("#aTop, #topics").count() === 0, "no Exam topics tab (its questions are in Play with friends)");

    // ---- Vocabulary (800 words) ----
    await p.click("#aVoc");
    const vd = await p.evaluate(() => { const W = __vocab.W, by = (n) => W.find((w) => w.n === n), acc = (n, a) => __vocab.accepted(by(n)).some((x) => topicNorm(x) === topicNorm(a));
      return { count: W.length, per: [...Array(10)].map((_, i) => W.filter((w) => w.t === i + 1).length).every((c) => c === 80),
        kinds: [...Array(10)].every((_, i) => W.filter((w) => w.t === i + 1 && w.k === "n").length === 48 && W.filter((w) => w.t === i + 1 && w.k === "v").length === 16),
        spot: [by(1).fr + "=" + by(1).en, by(109).fr + "=" + by(109).g, by(400).fr, by(800).fr].join(" | "),
        acc: [acc(92, "la chambre"), acc(92, "une chambre"), acc(109, "une armoire"), acc(206, "le menu"), acc(66, "vieille"), acc(49, "s'appeler")].every(Boolean),
        ref: [acc(92, "le chambre"), acc(109, "un armoire"), acc(92, "chambre")].some(Boolean) }; });
    ok(vd.count === 800 && vd.per && vd.kinds, "800 words: 10 topics × 80 (48 nouns, 16 verbs, 16 adjectives)");
    ok(vd.spot === "le nom=last name | l'armoire=f. | contagieux / contagieuse | mondial / mondiale", "entries match the handout (" + vd.spot + ")");
    ok(vd.acc && !vd.ref, "English → French accepts la / une and either form, refuses the wrong article");
    await p.click("#vct-2"); await p.click("#vck-n"); await p.click("#vcm-en2fr");
    await p.evaluate(() => { const w = __vocab.W.find((x) => x.n === 109); __vc.w = w; __vc.cur = __vocab.qOf(w, "en2fr", Math.random); __vc.done = false; $("vcin").readOnly = false; });
    await p.fill("#vcin", "armoire"); await p.press("#vcin", "Enter");
    ok(/with its article/.test(await p.textContent("#vcfb")), "a noun without its article gets a reminder");
    await p.click("#vcm-listen"); await p.waitForTimeout(400);
    ok((await p.textContent("#vcprompt")) === "🎧 Listen" && (await lastSaid(p)) === (await p.evaluate(() => __vc.cur.say)), "Listening reads the word without showing it");
    await p.click("#vcm-gender");
    ok((await p.locator("#vcopts button").count()) === 2 && /le \/ la/.test(await p.textContent("#vccount")), "le or la? asks the gender of nouns");
    await p.click("#vcm-ref");
    ok((await p.locator("#vcref tr").count()) === 48, "cheat sheet lists the topic's words");
    const vg = await p.evaluate(() => { const out = []; for (let s = 1; s <= 60; s++) vocabGame(s % 11, "mix", 10, s).forEach((q) => {
      const need = /le or la/.test(q.ask) ? 2 : 4; if (q.opts.length !== need || new Set(q.opts.map(topicNorm)).size !== need || q.opts.indexOf(q.ans) < 0) out.push(q.prompt); }); return out; });
    ok(vg.length === 0, "600 vocabulary game questions have the right number of different choices" + (vg.length ? ": " + vg.slice(0, 3).join("; ") : ""));
    await p.click("#vcm-fr2en"); await p.click("#vct-0"); await p.click("#vck-all"); await p.click("#aPrac");

    // ---- Adjectives ----
    await p.click("#aAdj");
    ok(await p.isVisible("#adjectives") && /#adjectives$/.test(p.url()), "Adjectives tab opens");
    const ad = await p.evaluate(() => { const J = __adj, bad = [];
      for (const st of ["fem", "gap", "pos", "mean", "opp", "both"]) for (let i = 0; i < 500; i++) { const q = J.make(st, Math.random), need = st === "pos" || st === "both" ? 2 : 4;
        if (q.opts.length !== need || new Set(q.opts.map(topicNorm)).size !== need || q.opts.indexOf(q.ans) < 0 || /undefined|NaN/.test(q.prompt + q.ans + q.explain) || (st === "gap" && q.prompt.split("……").length !== 2)) bad.push(st + ": " + q.prompt); }
      const f = (m) => J.LIST.find((x) => x.m === m).f;
      return { bad, forms: [f("heureux"), f("blanc"), f("cher"), f("actif"), f("cruel"), f("bon"), f("canadien"), f("beau"), f("vieux"), f("frais"), f("long"), f("gentil"), f("facile")].join(" "),
        opp: J.OPP["grand"].join() + "|" + J.OPP["facile"].join(), n: [J.LIST.length, J.SENT.length, J.POS.length].join() }; });
    ok(ad.bad.length === 0, "3,000 adjective questions: right number of different choices, one right" + (ad.bad.length ? ": " + ad.bad.slice(0, 3).join("; ") : ""));
    ok(ad.forms === "heureuse blanche chère active cruelle bonne canadienne belle vieille fraîche longue gentille facile", "feminine forms follow the handout's rules (" + ad.forms + ")");
    ok(ad.opp === "petit|difficile,compliqué", "opposites from the handout (both opposites of facile count)");
    await p.click("#adm-gap");
    await p.evaluate(() => { const st = __adj.state; st.cur = __adj.make("gap", () => 0); st.done = false; $("adprompt").textContent = st.cur.prompt; $("adin").readOnly = false; });
    const gq = await p.evaluate(() => __adj.state.cur);
    await p.fill("#adin", gq.ans); await p.press("#adin", "Enter");
    ok(/Correct/.test(await p.textContent("#adfb")) && (await lastSaid(p)) === gq.say, "fill the gap: typed answer checked, sentence read aloud (" + gq.prompt + " → " + gq.ans + ")");
    await p.click("#adm-pos");
    ok((await p.locator("#adopts button").count()) === 2, "before or after? gives two choices");
    await p.locator("#adopts button").nth(await p.evaluate(() => __adj.state.cur.opts.indexOf(__adj.state.cur.ans))).click();
    ok(/Correct/.test(await p.textContent("#adfb")) && (await p.textContent("#adwhy")).length > 10, "the right order is accepted, with the reason");
    await p.click("#adm-ref");
    const rt = await p.textContent("#adref");
    ok(/BRAGS/.test(rt) && /Irregular/.test(rt) && /100 opposites/.test(rt) && (await p.locator("#adref table").count()) >= 15, "cheat sheet: rules, irregular forms, BRAGS, topics, meaning changes, 100 opposites");
    await p.click("#adm-fem"); await p.click("#aPrac");

    // ---- Time & dates ----
    await p.click("#aTime");
    ok(await p.isVisible("#timedates") && /#time$/.test(p.url()), "Time & dates tab opens");
    const tdBad = await p.evaluate(() => { const out = []; for (const t of ["time", "days", "months", "dates", "seasons"]) for (let i = 0; i < 600; i++) { const q = __time.make(t, Math.random), need = /this |every /.test(q.opts.join()) ? 2 : 4;
      if (q.opts.length !== need || new Set(q.opts.map(topicNorm)).size !== need || q.opts.indexOf(q.ans) < 0 || /undefined|NaN/.test(q.prompt + q.ans + q.say + q.explain) || q.opts.some((o) => o !== q.ans && q.accept.some((x) => topicNorm(x) === topicNorm(o)))) out.push(t + ": " + q.prompt); } return out; });
    ok(tdBad.length === 0, "3,000 time & date questions: right number of different choices, exactly one right" + (tdBad.length ? ": " + tdBad.slice(0, 3).join("; ") : ""));
    ok((await p.evaluate(() => [[1, 4], [14, 6], [21, 2], [31, 9]].map((x) => __time.dateFr(x[0], x[1])).join("; "))) === "le premier mai; le quatorze juillet; le vingt et un mars; le trente et un octobre", "dates: le premier, then plain numbers");
    await p.click("#tdt-dates"); await p.click("#tdm-q");
    await p.evaluate(() => { const s = __time.state; let q; do { q = __time.make("dates", Math.random); } while (q.type !== "type"); s.cur = q; s.done = false; $("tdprompt").textContent = q.prompt; $("tdin").hidden = false; $("tdin").readOnly = false; });
    const dq = await p.evaluate(() => __time.state.cur);
    await p.fill("#tdin", dq.ans); await p.press("#tdin", "Enter");
    ok(/Correct/.test(await p.textContent("#tdfb")) && (await lastSaid(p)) === dq.say, "typed date checked and read aloud (" + dq.prompt + " → " + dq.ans + ")");
    await p.click("#tdt-time");
    await p.evaluate(() => { const s = __time.state; let q; do { q = __time.make("time", Math.random); } while (!q.listen); s.cur = q; s.done = false; $("tdplay").hidden = false; });
    await p.click("#tdhear");
    ok((await lastSaid(p)) === (await p.evaluate(() => __time.state.cur.say)), "listening: hear the time again");
    await p.click("#tdt-mix"); await p.click("#tdm-ref");
    const tr = await p.textContent("#tdref");
    ok(/moins le quart/.test(tr) && /mercredi/.test(tr) && /premier/.test(tr) && /au printemps/.test(tr) && (await p.locator("#tdref table").count()) >= 8, "cheat sheet: time, days, months, dates and seasons");
    await p.click("#tdm-q"); await p.click("#tdt-time"); await p.click("#aPrac");

    // ---- Nouns ----
    await p.click("#aNoun");
    ok(await p.isVisible("#nouns") && /#nouns$/.test(p.url()) && (await p.textContent("#aNoun")) === "Nouns & articles", "Nouns & articles tab opens");
    const nb = await p.evaluate(() => { const N = __noun, bad = []; for (const st of ["gender", "def", "indef", "poss", "dem"]) for (let i = 0; i < 600; i++) { const q = N.make(st, Math.random), need = st === "gender" ? 2 : 4;
      if (q.opts.length !== need || new Set(q.opts.map(topicNorm)).size !== need || q.opts.indexOf(q.ans) < 0 || /undefined|NaN/.test(q.prompt + q.ans + q.hint + q.explain)) bad.push(st + ": " + q.prompt); }
      const f = (w) => N.SING.find((n) => n.w === w), x = (w, pl) => ({ n: f(w), pl: !!pl });
      return { bad, n: N.NOUNS.length, check: [N.def(x("avion")), N.def(x("chaise")), N.def(x("sac")), N.def(x("chaise", 1)), N.indef(x("amie")), N.indef(x("table", 1)), N.dem(x("oiseau")), N.dem(x("hôtel")), N.dem(x("sac")), N.dem(x("amie")), N.dem(x("chaise", 1)),
        N.poss(x("amie"), N.OWNERS[0]), N.poss(x("chaise"), N.OWNERS[0]), N.poss(x("école"), N.OWNERS[2]), N.poss(x("sac"), N.OWNERS[3]), N.poss(x("chaise", 1), N.OWNERS[5])].join(" "),
        pl: ["table", "bras", "prix", "oiseau", "jeu", "cheval", "hôpital", "genou"].map(N.plural).join(" "), g: ["voyage", "nation", "tourisme", "santé", "café", "chaise", "sac"].map((w) => N.genderRule(w)[0]).join("") }; });
    ok(nb.bad.length === 0 && nb.n > 400, "3,000 noun questions over " + nb.n + " nouns: right number of different choices, one right" + (nb.bad.length ? ": " + nb.bad.slice(0, 3).join("; ") : ""));
    ok(nb.check === "l' la le les une des cet cet ce cette ces mon ma son notre leurs", "articles, demonstratives and possessives follow the handout (" + nb.check + ")");
    ok(nb.pl === "tables bras prix oiseaux jeux chevaux hôpitaux genoux" && nb.g === "mfmfmfm", "plurals and the gender-by-ending rules");
    await p.click("#nnm-dem");
    await p.locator("#nnopts button").nth(await p.evaluate(() => __noun.state.cur.opts.indexOf(__noun.state.cur.ans))).click();
    ok(/Correct/.test(await p.textContent("#nnfb")) && /1\. Singular or plural\?/.test(await p.textContent("#nnwhy")) && (await lastSaid(p)) === (await p.evaluate(() => __noun.state.cur.say)), "answer explained with the elimination steps and read aloud");
    await p.click("#nnm-ref");
    const nr = await p.textContent("#nnref");
    ok(/Elimination/.test(nr) && /son \/ sa \/ ses/.test(nr) && /cet oiseau/.test(nr) && (await p.locator("#nnref table").count()) >= 6, "cheat sheet: gender, articles, possessives, demonstratives, plurals");
    await p.click("#nnm-def"); await p.click("#aPrac");

    // ---- Speaking with Azure (a stand-in SDK with realistic delays, and Chromium's fake microphone) ----
    {
      const sb = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
      const sc = await sb.newContext({ permissions: ["microphone"] }); await sc.addInitScript(require("./fake-azure.js"));
      await sc.route("**/api/speech/token", (r) => r.fulfill({ json: { token: "t", region: "centralindia", expiresInSec: 540 } }));
      const sp = await sc.newPage(); sp.on("pageerror", (e) => errors.push("speak: " + e.message));
      await sp.goto(URL); await sp.click("#tSpeak"); await sp.waitForFunction(() => MIC.engine === "azure"); await sp.waitForTimeout(800);
      ok((await sp.evaluate(() => __az.opened)) >= 2 && (await sp.evaluate(() => __az.gum)) === 0, "Speaking: Azure connections are opened before the first tap (the mic only on the tap)");
      const tries = [];
      for (let i = 0; i < 2; i++) { const t0 = Date.now(); await sp.click("#smic");
        await sp.waitForFunction(() => /Correct|Not quite/.test(document.getElementById("sfb").textContent), null, { timeout: 20000 }); const ta = Date.now() - t0;
        await sp.waitForFunction(() => /\d/.test(document.getElementById("sscore").textContent) && !/Scoring/.test(document.getElementById("sscore").textContent), null, { timeout: 20000 });
        tries.push([ta, Date.now() - t0]); await sp.waitForTimeout(500); }
      ok(/Correct/.test(await sp.textContent("#sfb")) && tries.every((t) => t[1] - t[0] < 250), "the pronunciation score arrives with the answer, not after it (" + tries.map((t) => (t[0] / 1000).toFixed(1) + " s / " + (t[1] / 1000).toFixed(1) + " s").join(", ") + ")");
      ok((await sp.evaluate(() => __az.gum)) === 1, "Try again reuses the open microphone (asked for once in 2 tries)");
      const closed = await sp.evaluate(async () => { const live = () => __az.streams.some((st) => st.getTracks().some((t) => t.readyState === "live"));
        const before = live(); Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange"));
        delete document.hidden; return before && !live(); });
      ok(closed, "the waiting microphone is switched off when the page is hidden");
      await sp.click("#sskip"); await sp.waitForTimeout(600);
      await sp.click("#smic"); await sp.waitForFunction(() => /Correct|Not quite/.test(document.getElementById("sfb").textContent), null, { timeout: 20000 });
      ok(/Correct/.test(await sp.textContent("#sfb")) && (await sp.evaluate(() => __az.gum)) === 2, "after that, the next tap opens the microphone again and works");
      await sb.close();
    }

    ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.join("; ") : ""));
  } catch (e) {
    console.log("FAIL " + e.message); failed++;
  }
  await browser.close();
  server.close();
  console.log(failed ? failed + " test(s) failed" : "All browser tests passed");
  process.exit(failed ? 1 : 0);
})();
