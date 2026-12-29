# French Quiz Live
Express + WebSocket server for the French verb quiz.

**Play with friends:** open the "Play with friends" tab, type your name and press **Create a new game**.
Send the 5-letter code (or the invite link) to your friends. They enter it and press **Join game**.
You see each friend appear in the lobby; the **Start quiz** button unlocks once at least one friend has joined.
Live scoreboard, highest score wins, and the next round pulls everyone in automatically.

- **Valid codes only:** the server creates every game code and keeps it in memory. Joining a code it never
  created (a typo or random text) is refused with "No game found". An empty game is forgotten after 1 hour,
  and all games are cleared if the server restarts (for example after a deploy).
- **Timer:** the host picks 10, 15, 20 or 30 seconds per question. The countdown turns red for the last 5 seconds.
- **Sound effects:** countdown, last-seconds ticks, correct, wrong, time up, a friend joining, and win/lose.
  Generated in the browser (no audio files). Use the Sound on/off button to mute; the choice is remembered.

Run: `npm install && npm start` (PORT env var supported). Health check: /healthz. Tests: `npm test`.

## Listening practice
Practice → **🎧 Listening** trains your ear, so you recognise verbs when someone says them (nothing is written until you answer):
- **Which verb?** hear a form such as "nous venons" and pick the infinitive.
- **Write what you hear:** dictation; the pronoun is optional.
- **Teacher asks:** hear "venir… nous" and type the conjugated form.

Works for present, past and future, with the same verb filters as the other modes. **▶ Listen** replays and **🐢 Slow** speaks slowly.
In Play with friends, the host can choose **🎧 Listening** or **Mixed with listening** questions.
**Tap to hear:** in the Cheat sheet and the past-tense Memory map, tap any verb, conjugated form or participle to hear it ("venons" plays "nous venons").
Speech uses the browser's built-in French voice (no audio files). If a device has no French voice, the page says how to install one.

## Speaking practice
Practice → **🎤 Speaking** trains you to *say* each verb in the chosen tense, out loud. Tap 🎤, speak, pause:
- **Say the form:** see "aller · nous" (futur simple) and say "nous irons".
- **English → say it:** see "we will go" and say "nous irons".
- **Repeat after me:** a French neural voice says it, you repeat it.

Your answer is checked (capitals, punctuation and accents ignored; *elle/on* count as *il*; the gérondif works with or without *en*).
Azure first recognises what you said, without scoring, and that alone decides right or wrong. A right answer is then replayed to Azure for a **pronunciation score** (accuracy, fluency, completeness) with each word coloured green / amber / red.
(Scoring is told the answer and tends to "hear" it, so it must not decide.)
Only the first try is scored; tap 🎤 again to practise. Works with every tense and the same verb filters as the other modes.

**Azure Speech setup.** The server swaps the key for a 10-minute token at `/api/speech/token`, so the key never reaches the browser.
Set these environment variables on the host (Render → Environment):

| Variable | Example |
|---|---|
| `AZURE_SPEECH_KEY` | key 1 of the Speech resource |
| `AZURE_SPEECH_REGION` | `centralindia` |

Get the key with `az cognitiveservices account keys list -n speech-learn-french -g rg-learn-french --query key1 -o tsv`.
Without them, Speaking still works in browsers with built-in speech recognition (Chrome, Edge, Safari), without pronunciation scores.
The Speech SDK is loaded from jsDelivr (pinned version with an integrity hash) once per page, right after the page launches; the token is fetched when Speaking is opened.

## Tenses
Nine tenses, each with regular and irregular verb groups, a cheat sheet, and a **💡 Rules and memory trick** box
(when to use it, how to form it, the irregular verbs, and a memory trick):

| Tense | Meaning | How it is built |
|---|---|---|
| Présent | I speak | endings by verb group |
| Passé composé | I spoke | avoir/être (present) + participle |
| Futur simple | I will speak | infinitive/stem + ai, as, a, ons, ez, ont |
| Futur proche | I am going to speak | aller (present) + infinitive |
| Passé récent | I have just spoken | venir (present) + de/d' + infinitive |
| Impératif | Speak! | present tu/nous/vous without the pronoun; -er verbs drop the s (parle); sois, aie, sache, veuille |
| Imparfait | I was speaking / used to | nous stem + ais, ais, ait, ions, iez, aient (only être is irregular: ét-) |
| Conditionnel présent | I would speak | future stem + imparfait endings |
| Gérondif | while speaking | en + nous stem + ant (étant, ayant, sachant) |

**Verbs:** about 130 verbs, including every verb from the class's "Top 100" and "75 most common" lists (with reflexive verbs such as se lever, s'asseoir, se souvenir, and stem-change verbs such as acheter, appeler, préférer).
Futur proche and passé récent have no irregular verbs, so they show every verb without Irregular/Regular tabs. Cheat sheets show the rules first, then irregular verbs, then regular verbs.

The newer tenses are generated from the present and future data with these rules plus explicit tables for the
irregular verbs. The browser tests check them against known correct conjugations.
All tenses work in every practice mode, in Listening, and in Play with friends.

## Verb by verb
The **Verb by verb** tab shows one verb in every tense on a single table: rows are the tenses (présent, passé composé,
imparfait, futur simple, futur proche, passé récent, conditionnel, *could* = pouvoir + infinitive, impératif, gérondif),
columns are je … ils/elles, and every box has the French form and its English meaning (I go, I went, I was going,
I will go, I am going to go, I have just gone, I would go, I could go, let's go!, while going). Irregular verbs come first (the teacher's advice), in class order with families kept together (venir → revenir, devenir…); **Irregular first / Regular / All verbs** buttons choose the set. Tap a form to hear it,
search by French or English, step through verbs with ◀ ▶, and use **Test yourself** to hide the French and reveal
one box at a time. Links like `/#verb-Aller` open a verb directly.

## Verb by verb in Play with friends
Choose **📖 Verb by verb** as the question type in the lobby, then the verbs to play: all irregular verbs (the default),
être/avoir/aller/faire, the regular verbs, or one specific verb. Each question gives an English meaning in some tense
(e.g. "I would go") and everyone picks the right French form (j'irais); the wrong answers are the same verb in other
tenses, so you have to know the tense. The tense is shown only after answering, and the answer is read out.

## Numbers
The **Numbers** tab teaches French numbers: 0–20, 21–69, 70–99, 0–100, 100–999 and years. Modes: Number → French
(type the words; spaces, hyphens and the 1990 all-hyphens spelling are accepted, with hints for the missing *s* in
quatre-vingts / deux cents and the missing *et* in vingt et un), French → number, 🎧 Listening (hear it, type the
digits), 🎤 Say it (scored for pronunciation by Azure Speech when it is configured) and a tap-to-hear cheat sheet.
A rules box explains the patterns and the tricks: 70 = 60 + 10, 80 = four twenties, 90 = four twenties + 10.
Link: `/#numbers`.

## Numbers in Play with friends
Choose **🔢 Numbers** as the question type in the lobby, pick a range (0–20, 21–69, 70–99, 0–100, 100–999, years)
and a style: see the number → pick the French, see the French → pick the number, 🎧 listen → pick the number, or mixed.
Wrong answers are numbers that are easy to mix up (72 · 92 · 62 · 12) and classic spelling traps (quatre-vingt without
the s, vingt-un without et). After answering, the number is shown in words and read out.

## Exam topics (in Play with friends)
In **Play with friends**, choose **📝 Exam topics** and one topic or the whole class worksheet mixed: numbers, formal
and informal time, days, months & seasons, infinitives, sentences in présent / passé composé / futur simple, identify
the tense, BRAGS adjectives, comparatives and superlatives, ce / cet / cette / ces, and 50 nouns with their article.
The worksheet's own questions come first; every answer has an explanation. The questions live in `public/topics.js`;
the browser tests check all 155 worksheet answers against a hand-written answer key.

## Vocabulary (800 words)
The **Vocabulary** tab has the 800 words of the class handout "800 Essential French Vocabulary by Topic (DELF A1, A2,
B1)": 10 topics × 80 words (48 nouns, 16 verbs, 16 adjectives). Filter by topic and word type, then practise French →
English, English → French (nouns need their article; la / une and either form of a pair count), le or la?, and
🎧 Listening, or open the tap-to-hear cheat sheet. In **Play with friends**, choose **📚 Vocabulary**, a topic and a
question style. The words are in `public/vocab-data.js`, generated from the handout's text. Link: `/#vocab`.

## Adjectives
The **Adjectives** tab follows the class handout "Adjective (Describes the noun)": where adjectives go (BRAGS before
the noun, most after), masculine → feminine rules, irregular adjectives (beau / bel / belle …), 10 BRAGS examples per
letter, adjectives by topic, the 12 that change meaning with their position, and 100 opposites. Practise
**Masculine → feminine**, **Fill the gap**, **Before or after?**, **Meaning**, **Opposites** and **Position changes
meaning** (or Mixed), or open the tap-to-hear cheat sheet. In **Play with friends**, choose **🎨 Adjectives**. The
content is in `public/adjectives-data.js` (a few of the handout's example sentences are corrected; the cheat sheet
lists them). Link: `/#adjectives`.

## Time & dates
The **Time & dates** tab covers telling the time (formal 24 h: *Il est treize heures quarante-cinq*; informal 12 h:
*six heures moins le quart du soir*), days of the week (and *lundi* vs *le lundi*), months, dates (*le premier mai*,
*le quatorze juillet*) and seasons (*au printemps*, *en été*). Each has typed and multiple-choice questions, listening,
and a tap-to-hear cheat sheet; **Mixed** combines them. In **Play with friends**, choose **🕒 Time & dates**. The
questions are in `public/timedates.js` (built on the makers in `public/topics.js`). Link: `/#time`.

## Nouns & articles
The **Nouns & articles** tab follows the class handout "Basic Grammar to handle Nouns in French": masculine or feminine (by
ending: -age, -isme, -é masculine; -tion, -sion, -té, consonant + e feminine, with exceptions), definite articles
(le, la, l', les), indefinite articles (un, une, des), possessive adjectives (mon / ma / mes … leur / leurs) and
demonstratives (ce, cet, cette, ces). Every answer is explained with the handout's elimination steps (singular or
plural? → vowel? → masculine or feminine?). Nouns come from the handout and the 800-word list. Also in **Play with
friends** as **📦 Nouns & articles**. The code is in `public/nouns.js`. Link: `/#nouns`.

## Play with friends: several topics in one game
In the lobby, **Topics** is a multi-select: pick any of Verb tenses, Verb by verb, Numbers, Time & dates, Vocabulary,
Nouns & articles, Adjectives and Exam topics, or **All topics**. Each picked topic shows its own settings (tenses,
vocabulary topic, question style …). The questions are shared out evenly between the picked topics and mixed; every
player gets the same ones.
