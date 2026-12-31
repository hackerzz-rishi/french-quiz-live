// Used by tests/e2e.js (Speaking with Azure). Injected into the page with addInitScript.
// A stand-in for the Azure Speech SDK with realistic delays: connecting 500 ms, the speaker talks for 1 s,
// Azure waits for 1 s of silence, then answers after 300 ms. Records what the app does.
module.exports = () => {
  const CONNECT = 500, SPEECH_BYTES = 32000, SILENCE = 1000, PROCESS = 300;
  const log = window.__az = { connects: 0, opened: 0, recs: 0, gum: 0 };
  const md = navigator.mediaDevices; if (md && md.getUserMedia) { const g = md.getUserMedia.bind(md); md.getUserMedia = (c) => { log.gum++; return g(c).then((st) => { (log.streams = log.streams || []).push(st); return st; }); }; }
  const RR = { NoMatch: 0, Canceled: 1, RecognizedSpeech: 3 };
  function Push() { this.bytes = 0; this.closed = false; this.w = []; }
  Push.prototype.write = function (b) { this.bytes += b.byteLength; this.w.forEach((f) => f()); };
  Push.prototype.close = function () { this.closed = true; this.w.forEach((f) => f()); };
  function Rec(c, ac) { log.recs++; this.push = ac.push; this.phrases = []; this.pa = null; this.conn = null; this.internalData = { speechContext: { setPronunciationAssessmentParams() {} } }; }
  Rec.prototype.connect = function () { if (!this.conn) { log.connects++; this.conn = new Promise((r) => setTimeout(r, CONNECT)); } return this.conn; };
  Rec.prototype.recognizeOnceAsync = function (ok, err) { const me = this, p = this.push;
    this.connect().then(() => new Promise((res) => { let heard = 0, t = null;
      const check = () => { if (p.closed) return finish(); if (p.bytes >= SPEECH_BYTES && !t) t = setTimeout(finish, SILENCE); };
      const finish = () => { if (heard++) return; clearTimeout(t); setTimeout(res, PROCESS); };
      p.w.push(check); check(); })).then(() => ok(p.bytes ? { reason: RR.RecognizedSpeech, text: me.phrases[0] || "nous allons", pa: me.pa } : { reason: RR.NoMatch }));
  };
  Rec.prototype.close = function () {};
  window.SpeechSDK = {
    SpeechConfig: { fromAuthorizationToken: () => ({ setProperty() {}, speechRecognitionLanguage: "" }) },
    PropertyId: { Speech_SegmentationSilenceTimeoutMs: 1 }, ResultReason: RR, CancellationDetails: { fromResult: () => ({}) },
    AudioInputStream: { createPushStream: () => new Push() }, AudioStreamFormat: { getWaveFormatPCM: () => ({}) },
    AudioConfig: { fromStreamInput: (push) => ({ push }) }, SpeechRecognizer: Rec,
    Connection: { fromRecognizer: (rec) => ({ openConnection() { log.opened++; rec.connect(); } }) },
    PhraseListGrammar: { fromRecognizer: (rec) => ({ addPhrase: (x) => rec.phrases.push(x) }) },
    PronunciationAssessmentGradingSystem: { HundredMark: 1 }, PronunciationAssessmentGranularity: { Word: 1 },
    PronunciationAssessmentConfig: function (ref) { this.applyTo = (rec) => { rec.pa = ref; }; },
    PronunciationAssessmentResult: { fromResult: (r) => ({ pronunciationScore: 88, accuracyScore: 90, fluencyScore: 85, completenessScore: 100, detailResult: { Words: [] } }) },
    SpeechSynthesisOutputFormat: {}, SpeechSynthesizer: function () { this.speakSsmlAsync = (s, ok) => ok({ audioData: new ArrayBuffer(0), errorDetails: "test" }); this.close = () => {}; },
  };
};
