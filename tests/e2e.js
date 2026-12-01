// Browser tests: lobby, game codes, timer, full group game, listening practice and listening game.
// Run: npm run test:e2e   (needs the "playwright" package and Chromium)
const { chromium } = require("playwright");
process.env.PORT = process.env.PORT || "3918";
const { server } = require("../server.js");
const URL = "http://localhost:" + process.env.PORT + "/";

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
    await amy.fill("#gCode", code.toLowerCase()); await amy.click("#gJoinBtn");
    await amy.waitForSelector("#gLobby:not([hidden])");
    await host.waitForFunction(() => !document.getElementById("gStart").disabled);
    ok(/2 players/.test(await host.textContent("#gStart")), "start unlocks when a friend joins");
    ok(await amy.isHidden("#gCfg"), "only the host can start");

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
    ok((await lastSaid(p)) === "je vais", "cheat sheet: Enter key on a form plays it");
    await p.click("#nFut"); await p.click("#tRef");
    ok((await tap("#rt .say", /^viendrons$/)) === "nous viendrons", "cheat sheet (future): 'nous viendrons'");
    await p.click("#nPast"); await p.click("#tMap");
    ok(await p.isVisible("#map .saytip"), "memory map shows the tap-to-hear hint");
    ok((await tap("#map .say", /^venir$/)) === "venir", "memory map: tapping venir says 'venir'");
    ok((await tap("#map .pp .say", /^venu$/)) === "venu, je suis venu", "memory map: être verb says 'venu, je suis venu'");
    ok((await tap("#map .pp .say", /^pris$/)) === "pris", "memory map: irregular participle 'pris'");
    ok((await tap("#map .say", /^allées$/)) === "nous sommes allées", "memory map: agreement example plays");
    ok((await tap("#map .pp .say", /^parler → parlé$/)) === "parler, parlé", "memory map: regular example plays");

    // ---- six more tenses ----
    const EXP = {
      imp: { Être: "étais étais était étions étiez étaient", Venir: "venais venais venait venions veniez venaient", Boire: "buvais buvais buvait buvions buviez buvaient",
        Commencer: "commençais commençais commençait commencions commenciez commençaient", Manger: "mangeais mangeais mangeait mangions mangiez mangeaient",
        Finir: "finissais finissais finissait finissions finissiez finissaient", Pleuvoir: "- - pleuvait - - -" },
      cond: { Être: "serais serais serait serions seriez seraient", Aller: "irais irais irait irions iriez iraient", Venir: "viendrais viendrais viendrait viendrions viendriez viendraient",
        Vendre: "vendrais vendrais vendrait vendrions vendriez vendraient", Nettoyer: "nettoierais nettoierais nettoierait nettoierions nettoieriez nettoieraient", Falloir: "- - faudrait - - -" },
      subj: { Être: "sois sois soit soyons soyez soient", Avoir: "aie aies ait ayons ayez aient", Aller: "aille ailles aille allions alliez aillent", Faire: "fasse fasses fasse fassions fassiez fassent",
        Vouloir: "veuille veuilles veuille voulions vouliez veuillent", Venir: "vienne viennes vienne venions veniez viennent", Boire: "boive boives boive buvions buviez boivent",
        Recevoir: "reçoive reçoives reçoive recevions receviez reçoivent", Voir: "voie voies voie voyions voyiez voient", Commencer: "commence commences commence commencions commenciez commencent",
        Mourir: "meure meures meure mourions mouriez meurent", Pleuvoir: "- - pleuve - - -" },
      pqp: { Manger: "avais mangé|avais mangé|avait mangé|avions mangé|aviez mangé|avaient mangé", Aller: "étais allé|étais allé|était allé|étions allés|étiez allé|étaient allés" },
      fant: { Finir: "aurai fini|auras fini|aura fini|aurons fini|aurez fini|auront fini", Venir: "serai venu|seras venu|sera venu|serons venus|serez venu|seront venus" },
      cpas: { Voir: "aurais vu|aurais vu|aurait vu|aurions vu|auriez vu|auraient vu", Partir: "serais parti|serais parti|serait parti|serions partis|seriez parti|seraient partis" } };
    const wrong = await p.evaluate((EXP) => { const out = [];
      for (const t in EXP) for (const v in EXP[t]) { const row = D[t].find((r) => r[0] === v); if (!row) { out.push(t + " " + v + " missing"); continue; }
        const e = EXP[t][v].includes("|") ? EXP[t][v].split("|") : EXP[t][v].split(" ");
        e.forEach((f, k) => { if (f !== "-" && !row[2][k].split("/").includes(f)) out.push(t + " " + v + " " + k + ": " + row[2][k] + " ≠ " + f); }); }
      return out; }, EXP);
    ok(wrong.length === 0, "new tenses conjugate correctly" + (wrong.length ? ": " + wrong.join("; ") : ""));
    for (const t of ["Imp", "Pqp", "Fant", "Cond", "Cpas", "Subj"]) {
      await p.click("#n" + t);
      for (const m of ["#tQuick", "#tTable", "#tFr2en", "#tEn2fr", "#tListen", "#tRef", "#tMap"]) if (await p.isVisible(m)) await p.click(m);
    }
    ok(errors.length === 0, "every new tense opens in every mode without errors");
    await p.click("#nSubj");
    ok(/WEIRDO/.test(await p.textContent("#tbody")) && /Subjonctif/.test(await p.textContent("#tsum")), "subjonctif shows its rules and memory trick");
    await p.click("#nImp");
    ok(/NOUS is the key/.test(await p.textContent("#tbody")), "imparfait shows its memory trick");
    await p.click("#nSubj"); await p.click("#tRef"); await p.click("#sAll");
    ok((await tap("#rt .say", /^venions$/)) === "que nous venions", "subjonctif cheat sheet says 'que nous venions'");
    ok((await tap("#rt .say", /^aie$/)) === "que j'aie", "subjonctif cheat sheet elides 'que j'aie'");
    await p.click("#tListen"); await p.click("#lkConj"); await p.waitForTimeout(300);
    await p.evaluate(() => { L.cur = { v: DS().findIndex((d) => d[0] === "Venir"), p: 3 }; L.done = false; $("la").readOnly = false; lPlay(false); });
    ok((await lastSaid(p)) === "venir… que nous", "Teacher asks in the subjonctif says 'venir… que nous'");
    await p.fill("#la", "que nous venions"); await p.press("#la", "Enter");
    ok(/Correct/.test(await p.textContent("#lfb")), "subjonctif answer is accepted with 'que nous'");
    ok(await p.evaluate(() => window.spoken(5, "viennent", false, "subj")) === "qu'ils viennent", "group listening says 'qu'ils viennent' in the subjonctif");

    ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.join("; ") : ""));
  } catch (e) {
    console.log("FAIL " + e.message); failed++;
  }
  await browser.close();
  server.close();
  console.log(failed ? failed + " test(s) failed" : "All browser tests passed");
  process.exit(failed ? 1 : 0);
})();
