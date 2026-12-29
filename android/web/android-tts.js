// Android app only (added to every page by android/build-apk.sh).
// Android's WebView has no window.speechSynthesis. The letter and matra games
// (lib/tts.ts) and the TB game (lib/tb/speech.ts) use it for sounds that have no
// recording, so provide a small stand-in that speaks through the phone's own
// TextToSpeech engine via the AndroidTts bridge (MainActivity.java).
(function () {
  var bridge = window.AndroidTts;
  if (!bridge || window.speechSynthesis) return;

  var nextId = 1;
  var live = {}; // id -> utterance
  var voices = [
    { name: "Android Hindi", lang: "hi-IN", localService: true, default: true, voiceURI: "android-hi-IN" },
    { name: "Android Indian English", lang: "en-IN", localService: true, default: false, voiceURI: "android-en-IN" },
  ];

  function emit(u, type) {
    var ev = { type: type, utterance: u, target: u, elapsedTime: 0, charIndex: 0 };
    if (type === "error") ev.error = "synthesis-failed";
    try {
      if (typeof u["on" + type] === "function") u["on" + type](ev);
    } catch (e) {}
    var list = (u._l && u._l[type]) || [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](ev); } catch (e) {}
    }
  }

  function Utterance(text) {
    this.text = text == null ? "" : String(text);
    this.lang = "hi-IN";
    this.voice = null;
    this.rate = 1;
    this.pitch = 1;
    this.volume = 1;
    this.onstart = this.onend = this.onerror = null;
    this._l = {};
  }
  Utterance.prototype.addEventListener = function (t, fn) {
    (this._l[t] = this._l[t] || []).push(fn);
  };
  Utterance.prototype.removeEventListener = function (t, fn) {
    var l = this._l[t] || [];
    var i = l.indexOf(fn);
    if (i >= 0) l.splice(i, 1);
  };

  window.__androidTtsEvent = function (id, type) {
    var u = live[id];
    if (!u) return;
    if (type === "start") {
      synth.speaking = true;
      emit(u, "start");
      return;
    }
    delete live[id];
    if (Object.keys(live).length === 0) synth.speaking = synth.pending = false;
    emit(u, type === "error" ? "error" : "end");
  };

  var synth = {
    speaking: false,
    pending: false,
    paused: false,
    onvoiceschanged: null,
    getVoices: function () { return voices.slice(); },
    speak: function (u) {
      var id = "u" + nextId++;
      var lang = (u.voice && u.voice.lang) || u.lang || "hi-IN";
      // A silent "priming" utterance (volume 0) needs no speech.
      if (u.volume === 0 || !String(u.text).trim()) {
        setTimeout(function () { emit(u, "end"); }, 0);
        return;
      }
      live[id] = u;
      synth.pending = true;
      try {
        bridge.speak(u.text, lang, Number(u.rate) || 1, id);
      } catch (e) {
        window.__androidTtsEvent(id, "error");
      }
    },
    cancel: function () {
      var gone = live;
      live = {};
      synth.speaking = synth.pending = false;
      try { bridge.cancel(); } catch (e) {}
      // As in browsers, a cancelled utterance reports an error ("interrupted").
      Object.keys(gone).forEach(function (id) {
        setTimeout(function () { emit(gone[id], "error"); }, 0);
      });
    },
    pause: function () {},
    resume: function () {},
    addEventListener: function () {},
    removeEventListener: function () {},
  };

  window.SpeechSynthesisUtterance = Utterance;
  window.speechSynthesis = synth;
})();
