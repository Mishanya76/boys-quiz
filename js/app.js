/* ==========================================================================
   Boys Quiz — логика квиза
   ========================================================================== */

(function () {
  "use strict";

  const CONFIG = window.QUIZ_CONFIG || {};
  const DATA = window.QUIZ_DATA || [];
  const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];
  const EQ_HEIGHTS = [.38, .58, .45, .78, .5, .92, .62, .42, .72, .56, .84, .48, .66, .4, .88, .52, .74, .46, .6, .8, .55, .7, .44, .9, .64, .5, .76, .42, .68, .86];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    rounds: [],
    roundIdx: 0,
    qIdx: 0,
    score: 0,
    roundScores: [],
    total: 0,
    answered: false,
    selected: null,
    startedAt: 0,
    finishedAt: 0,
    navigating: false,
    tier: null
  };

  const TIERS = [
    {
      id: "god",
      min: .72,
      title: "БОГ КУЛУАРОВ",
      stamp: "УРОВЕНЬ: БОГ",
      subtitle: "Ты не гуглил — ты просто это знал. Снимаю шляпу, точнее, цилиндр. С тобой можно и в бар, и на трибуну, и на репетицию.",
      bonusTitle: "Тебе — королевская порция",
      bonusText: "Секретный бонус для тех, кто не дрогнул: −20% на первый заказ в баре «Кулуар» и крафт в подарок.",
      promo: "BOG20",
      color: "#A8FF3E"
    },
    {
      id: "regular",
      min: .4,
      title: "ЗАВСЕГДАТАЙ ПАБА",
      stamp: "УРОВЕНЬ: ЗАВСЕГДАТАЙ",
      subtitle: "Крепкая база. Ты в теме, но пара ответов явно прозвучала уже после третьего бокала. Есть куда расти — и чем закусывать.",
      bonusTitle: "Твоя скидка за стойкость",
      bonusText: "Секретный бонус: −15% на первый заказ в баре «Кулуар» и снек к пенному.",
      promo: "PAB15",
      color: "#FFB21E"
    },
    {
      id: "sofa",
      min: 0,
      title: "ДИВАННЫЙ ТАКТИК",
      stamp: "УРОВЕНЬ: ДИВАННЫЙ ТАКТИК",
      subtitle: "Теория хромает, но харизма — нет. Повод пересмотреть «Богемскую рапсодию» и финал Лиги чемпионов, а потом вернуться за реваншем.",
      bonusTitle: "Бонус за попытку",
      bonusText: "Секретный бонус: −10% на первый заказ в баре «Кулуар». Повод закрепить теорию практикой.",
      promo: "DIVAN10",
      color: "#FF7A70"
    }
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const dom = {
    screens: $$(".screen"),
    topbar: $("#topbar"),
    progressWrap: $("#progressWrap"),
    eq: $("#eq"),
    roundLabel: $("#roundLabel"),
    qCounter: $("#qCounter"),
    qTotal: $("#qTotal"),
    startBtn: $("#startBtn"),
    brandBtn: $("#brandBtn"),
    soundBtn: $("#soundBtn"),
    soundIcon: $("#soundIcon"),
    soundNote: $("#soundNote"),
    screenQuiz: $("#screen-quiz"),
    roundBadge: $("#roundBadge"),
    roundIcon: $("#roundIcon"),
    roundBadgeText: $("#roundBadgeText"),
    roundEyebrow: $("#roundEyebrow"),
    questionText: $("#questionText"),
    answers: $("#answers"),
    quizHint: $("#quizHint"),
    feedback: $("#feedback"),
    feedbackStatus: $("#feedbackStatus"),
    feedbackCorrect: $("#feedbackCorrect"),
    feedbackText: $("#feedbackText"),
    nextBtn: $("#nextBtn"),
    nextLabel: $("#nextLabel"),
    scoreMini: $("#scoreMini"),
    scoreValue: $("#scoreValue"),
    screenDivider: $("#screen-divider"),
    dividerKicker: $("#dividerKicker"),
    dividerGhost: $("#dividerGhost"),
    dividerArt: $("#dividerArt"),
    dividerTitle: $("#dividerTitle"),
    dividerText: $("#dividerText"),
    dividerScore: $("#dividerScore"),
    dividerMax: $("#dividerMax"),
    dividerNext: $("#dividerNext"),
    dividerBtn: $("#dividerBtn"),
    dividerBtnLabel: $("#dividerBtnLabel"),
    screenResult: $("#screen-result"),
    resultTitle: $("#resultTitle"),
    resultSubtitle: $("#resultSubtitle"),
    resultStamp: $("#resultStamp"),
    resultScore: $("#resultScore"),
    resultAccuracy: $("#resultAccuracy"),
    resultTime: $("#resultTime"),
    breakdown: $("#breakdown"),
    ring: $("#ring"),
    ringValue: $("#ringValue"),
    ringScore: $("#ringScore"),
    bonusTitle: $("#bonusTitle"),
    bonusText: $("#bonusText"),
    promoCode: $("#promoCode"),
    copyCodeBtn: $("#copyCodeBtn"),
    shareTg: $("#shareTg"),
    shareVk: $("#shareVk"),
    shareCopy: $("#shareCopy"),
    replayBtn: $("#replayBtn"),
    toast: $("#toast"),
    confetti: $("#confetti"),
    year: $("#year")
  };

  // ---------- утилиты ----------

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pad2(number) {
    return String(number).padStart(2, "0");
  }

  function perRound() {
    const requested = parseInt(CONFIG.questionsPerRound, 10);
    const safe = Number.isFinite(requested) && requested > 0 ? requested : 10;
    const maxPool = DATA.reduce((max, round) => Math.max(max, round.questions.length), 0);
    return Math.max(1, Math.min(safe, maxPool || 1));
  }

  function plannedTotal() {
    return DATA.reduce((sum, round) => sum + Math.min(perRound(), round.questions.length), 0);
  }

  function hexToRgba(hex, alpha) {
    const raw = String(hex).replace("#", "");
    const full = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw;
    const value = parseInt(full, 16);
    if (!Number.isFinite(value)) return `rgba(168, 255, 62, ${alpha})`;
    const r = (value >> 16) & 255;
    const g = (value >> 8) & 255;
    const b = value & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function setAccent(color) {
    document.documentElement.style.setProperty("--accent", color);
    document.documentElement.style.setProperty("--accent-dim", hexToRgba(color, .12));
  }

  function currentRound() {
    return state.rounds[state.roundIdx];
  }

  function currentQuestion() {
    const round = currentRound();
    return round ? round.questions[state.qIdx] : null;
  }

  function isQuizActive() {
    return dom.screenQuiz.classList.contains("is-active");
  }

  function updateTotalLabels() {
    const total = state.total || plannedTotal();
    $$("[data-total]").forEach((el) => { el.textContent = String(total); });
    dom.qTotal.textContent = String(total);
    dom.eq.setAttribute("aria-valuemax", String(total));
  }

  function vibrate(pattern) {
    if (reduceMotion) return;
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (error) { /* без вибрации */ }
    }
  }

  let toastTimer = 0;
  function showToast(message, duration = 2200) {
    dom.toast.textContent = message;
    dom.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => dom.toast.classList.remove("is-visible"), duration);
  }

  function icon(name) {
    return `<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* пробуем запасной вариант */ }

    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, area.value.length);
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  // ---------- звук ----------

  const Sound = {
    enabled: true,
    ctx: null,

    load() {
      try {
        const saved = localStorage.getItem("kuluar_sound");
        this.enabled = saved !== "0";
      } catch (error) {
        this.enabled = true;
      }
    },

    save() {
      try { localStorage.setItem("kuluar_sound", this.enabled ? "1" : "0"); } catch (error) { /* ignore */ }
    },

    init() {
      if (!this.enabled) return;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      try {
        if (!this.ctx) this.ctx = new AudioCtor();
        if (this.ctx.state === "suspended") this.ctx.resume();
      } catch (error) {
        this.ctx = null;
      }
    },

    setEnabled(value) {
      this.enabled = Boolean(value);
      this.save();
      if (this.enabled) {
        this.init();
        this.click();
      }
    },

    tone(freq, duration, options = {}) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime + (options.delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const volume = options.gain == null ? .04 : options.gain;

      osc.type = options.type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (options.slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.slideTo), now + duration);
      }

      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + .03);
    },

    noise(duration, options = {}) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime + (options.delay || 0);
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = options.type || "highpass";
      filter.frequency.setValueAtTime(options.freq || 2400, now);
      if (options.slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, options.slideTo), now + duration);
      filter.Q.value = options.q == null ? .8 : options.q;

      const gain = this.ctx.createGain();
      const volume = options.gain == null ? .04 : options.gain;
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + (options.attack || .008));
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(now);
      source.stop(now + duration + .02);
    },

    click() {
      this.init();
      this.tone(430, .035, { type: "square", gain: .018, slideTo: 560 });
    },

    start() {
      this.init();
      this.tone(220, .14, { type: "triangle", gain: .035, slideTo: 330 });
      this.tone(440, .18, { type: "triangle", gain: .03, delay: .09, slideTo: 660 });
    },

    canOpen() {
      this.noise(.06, { freq: 2800, gain: .07 });
      this.tone(1500, .1, { type: "sine", gain: .028, slideTo: 560 });
      this.noise(.42, { freq: 3600, gain: .025, delay: .02, slideTo: 5200 });
    },

    correct() {
      this.canOpen();
      this.tone(660, .16, { type: "triangle", gain: .045, delay: .11 });
      this.tone(990, .2, { type: "triangle", gain: .04, delay: .2 });
    },

    wrong() {
      this.tone(150, .26, { type: "sawtooth", gain: .04, slideTo: 70 });
      this.noise(.13, { type: "lowpass", freq: 420, gain: .04, delay: .01 });
    },

    finish() {
      this.canOpen();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
        this.tone(freq, .26, { type: "triangle", gain: .038, delay: .14 + index * .1 });
      });
    }
  };

  // ---------- конфетти ----------

  const Confetti = (() => {
    const canvas = dom.confetti;
    const ctx = canvas ? canvas.getContext("2d") : null;
    const colors = ["#A8FF3E", "#6FE51F", "#FFB21E", "#FF4A3D", "#F4F5F6"];
    let particles = [];
    let raf = 0;
    let dpr = 1;

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function add(x, y, count, options = {}) {
      if (!ctx || reduceMotion) return;
      const spread = options.spread == null ? 9 : options.spread;
      const upward = options.upward == null ? 7 : options.upward;
      const gravity = options.gravity == null ? .16 : options.gravity;

      for (let i = 0; i < count; i += 1) {
        const angle = options.direction == null
          ? Math.random() * Math.PI * 2
          : options.direction + (Math.random() - .5) * 1.7;
        const speed = Math.random() * spread + 2;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * upward,
          g: gravity + Math.random() * .08,
          size: 4 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - .5) * .35,
          life: 1,
          decay: .0035 + Math.random() * .005,
          shape: Math.random() > .32 ? "rect" : "circle"
        });
      }
      start();
    }

    function burst(element, count = 22) {
      if (!element || !ctx || reduceMotion) return;
      const rect = element.getBoundingClientRect();
      add(rect.left + rect.width / 2, rect.top + rect.height / 2, count, { spread: 8, upward: 5 });
    }

    function rain(count = 120) {
      if (!ctx || reduceMotion) return;
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: -20 - Math.random() * window.innerHeight * .35,
          vx: (Math.random() - .5) * 1.5,
          vy: 1.6 + Math.random() * 3.4,
          g: .035 + Math.random() * .03,
          size: 4 + Math.random() * 8,
          color: colors[Math.floor(Math.random() * colors.length)],
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - .5) * .24,
          life: 1.35,
          decay: .0025 + Math.random() * .0025,
          shape: Math.random() > .3 ? "rect" : "circle"
        });
      }
      start();
    }

    function start() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function tick() {
      raf = 0;
      if (!ctx) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 60);

      particles.forEach((p) => {
        p.vy += p.g;
        p.vx *= .994;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        p.life -= p.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .66);
        }
        ctx.restore();
      });

      if (particles.length) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }

    function stop() {
      particles = [];
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    resize();
    window.addEventListener("resize", resize);

    return { burst, rain, stop };
  })();

  // ---------- сборка забега ----------

  function prepareQuestion(question) {
    const options = question.options.map((text, index) => ({
      text,
      correct: index === question.correct
    }));
    const finalOptions = CONFIG.shuffleAnswers === false ? options : shuffle(options);
    return {
      q: question.q,
      fact: question.fact,
      options: finalOptions,
      correct: finalOptions.findIndex((option) => option.correct)
    };
  }

  function buildSession() {
    state.rounds = DATA.map((round) => {
      const pool = round.questions.map((question) => ({ question }));
      const ordered = CONFIG.shuffleQuestions === false ? pool : shuffle(pool);
      const picked = ordered.slice(0, Math.min(perRound(), pool.length));
      return {
        ...round,
        questions: picked.map((entry) => prepareQuestion(entry.question))
      };
    });

    state.roundScores = state.rounds.map(() => 0);
    state.roundIdx = 0;
    state.qIdx = 0;
    state.score = 0;
    state.answered = false;
    state.selected = null;
    state.navigating = false;
    state.total = state.rounds.reduce((sum, round) => sum + round.questions.length, 0);
    state.startedAt = Date.now();
    state.finishedAt = 0;
    state.tier = null;
  }

  // ---------- экраны ----------

  function showScreen(id) {
    dom.screens.forEach((screen) => {
      const active = screen.id === id;
      if (active) {
        screen.hidden = false;
        screen.classList.remove("is-active");
        void screen.offsetWidth;
        screen.classList.add("is-active");
      } else {
        screen.classList.remove("is-active");
        screen.hidden = true;
      }
    });

    const quiz = id === "screen-quiz";
    document.body.classList.toggle("is-quizzing", quiz);

    dom.progressWrap.hidden = !quiz;
    if (quiz) {
      void dom.progressWrap.offsetHeight;
      dom.progressWrap.classList.add("is-visible");
    } else {
      dom.progressWrap.classList.remove("is-visible");
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }

  function startQuiz() {
    Sound.init();
    Sound.start();
    buildSession();

    if (!state.total) {
      showToast("Вопросы не загрузились. Проверь js/questions.js");
      return;
    }

    updateTotalLabels();
    showScreen("screen-quiz");
    renderQuestion();
  }

  // ---------- вопрос ----------

  function renderQuestion() {
    const round = currentRound();
    const question = currentQuestion();
    if (!round || !question) return;

    setAccent(round.accent);
    state.answered = false;
    state.selected = null;

    dom.roundIcon.src = round.icon;
    dom.roundIcon.alt = "";
    dom.roundBadgeText.textContent = round.full;
    dom.roundBadge.setAttribute("aria-label", `Раунд ${round.num}: ${round.full}`);
    dom.roundEyebrow.textContent = `РАУНД ${round.num} · ${round.tagline.toUpperCase()}`;
    dom.questionText.textContent = question.q;
    dom.quizHint.textContent = round.hint;
    dom.scoreValue.textContent = String(state.score);
    dom.scoreMini.setAttribute("aria-label", `Правильных ответов: ${state.score}`);

    const fragment = document.createDocumentFragment();
    question.options.forEach((option, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer";
      button.dataset.index = String(index);

      const key = document.createElement("span");
      key.className = "answer__key";
      key.textContent = LETTERS[index] || String(index + 1);

      const text = document.createElement("span");
      text.className = "answer__text";
      text.textContent = option.text;

      const mark = document.createElement("span");
      mark.className = "answer__state";

      button.append(key, text, mark);
      fragment.appendChild(button);
    });

    dom.answers.replaceChildren(fragment);
    dom.feedback.hidden = true;
    dom.feedback.className = "feedback";
    dom.feedbackCorrect.hidden = true;
    dom.feedbackCorrect.replaceChildren();
    dom.feedbackText.textContent = "";
    dom.nextLabel.textContent = "Дальше";

    renderProgress();
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    window.requestAnimationFrame(() => {
      dom.questionText.setAttribute("tabindex", "-1");
      dom.questionText.focus({ preventScroll: true });
    });
  }

  function renderProgress() {
    if (!state.rounds.length) return;

    let globalIndex = 0;
    let currentGlobal = 1;
    let markup = "";

    state.rounds.forEach((round, roundIndex) => {
      round.questions.forEach((question, questionIndex) => {
        const isCurrent = roundIndex === state.roundIdx && questionIndex === state.qIdx;
        const isDone = roundIndex < state.roundIdx
          || (roundIndex === state.roundIdx && questionIndex < state.qIdx)
          || (isCurrent && state.answered);

        if (isCurrent) currentGlobal = globalIndex + 1;

        const classes = ["eq__bar"];
        if (isDone) classes.push("is-done");
        else if (isCurrent) classes.push("is-current");
        if (questionIndex === 0 && globalIndex > 0) classes.push("is-boundary");

        const height = EQ_HEIGHTS[globalIndex % EQ_HEIGHTS.length];
        markup += `<span class="${classes.join(" ")}" style="--h:${height};--c:${round.accent}"></span>`;
        globalIndex += 1;
      });
    });

    const round = currentRound();
    dom.eq.innerHTML = markup;
    dom.eq.setAttribute("aria-valuemax", String(state.total));
    dom.eq.setAttribute("aria-valuenow", String(currentGlobal));
    dom.qCounter.textContent = pad2(currentGlobal);
    dom.qTotal.textContent = String(state.total);
    dom.roundLabel.textContent = `РАУНД ${round.num} · ${round.name}`;
  }

  function getNextLabel() {
    const round = currentRound();
    const lastQuestion = state.qIdx >= round.questions.length - 1;
    const lastRound = state.roundIdx >= state.rounds.length - 1;
    if (!lastQuestion) return "Дальше";
    if (!lastRound) return "Итоги раунда";
    return "К результату";
  }

  function selectAnswer(index) {
    if (state.answered || !isQuizActive()) return;

    const round = currentRound();
    const question = currentQuestion();
    if (!round || !question) return;

    Sound.init();
    state.answered = true;
    state.selected = index;

    const correct = question.correct;
    const isCorrect = index === correct;
    const buttons = Array.from(dom.answers.children);

    buttons.forEach((button, buttonIndex) => {
      button.disabled = true;
      const mark = button.querySelector(".answer__state");
      if (buttonIndex === correct) {
        button.classList.add("is-correct");
        if (mark) mark.innerHTML = icon("check");
      } else if (buttonIndex === index) {
        button.classList.add("is-wrong");
        if (mark) mark.innerHTML = icon("x");
      } else {
        button.classList.add("is-dimmed");
      }
    });

    dom.feedback.hidden = false;
    dom.feedback.className = `feedback ${isCorrect ? "is-correct" : "is-wrong"}`;
    dom.feedbackStatus.textContent = isCorrect ? "Верно, +1" : "Мимо";
    dom.feedbackText.textContent = question.fact;
    dom.feedbackCorrect.hidden = isCorrect;
    if (!isCorrect) {
      const answer = document.createElement("strong");
      answer.textContent = question.options[correct].text;
      dom.feedbackCorrect.replaceChildren(document.createTextNode("Правильный ответ: "), answer);
    } else {
      dom.feedbackCorrect.replaceChildren();
    }
    dom.nextLabel.textContent = getNextLabel();

    if (isCorrect) {
      state.score += 1;
      state.roundScores[state.roundIdx] += 1;
      dom.scoreValue.textContent = String(state.score);
      dom.scoreMini.setAttribute("aria-label", `Правильных ответов: ${state.score}`);
      dom.scoreMini.classList.remove("is-bumped");
      void dom.scoreMini.offsetWidth;
      dom.scoreMini.classList.add("is-bumped");
      Sound.correct();
      vibrate(18);
      Confetti.burst(buttons[index], 24);
    } else {
      Sound.wrong();
      vibrate([55, 35, 55]);
    }

    renderProgress();
    window.setTimeout(() => ensureVisible(dom.feedback), 150);
  }

  function ensureVisible(element) {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const topLimit = dom.topbar.offsetHeight + 12;
    const bottomLimit = window.innerHeight - 18;
    if (rect.top < topLimit || rect.bottom > bottomLimit) {
      const target = window.scrollY + rect.top - dom.topbar.offsetHeight - 12;
      window.scrollTo({ top: Math.max(0, target), behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  function nextStep() {
    if (!state.answered || state.navigating) return;

    state.navigating = true;
    Sound.click();

    const round = currentRound();
    if (state.qIdx < round.questions.length - 1) {
      state.qIdx += 1;
      renderQuestion();
      window.setTimeout(() => { state.navigating = false; }, 360);
      return;
    }

    if (state.roundIdx < state.rounds.length - 1) {
      showDivider();
      return;
    }

    showResult();
  }

  // ---------- разделитель ----------

  function showDivider() {
    const completed = currentRound();
    const next = state.rounds[state.roundIdx + 1];
    if (!completed || !next) return;

    Sound.start();
    setAccent(next.accent);

    dom.dividerKicker.textContent = `РАУНД ${completed.num} ПРОЙДЕН`;
    dom.dividerGhost.textContent = pad2(completed.num);
    dom.dividerArt.src = next.icon;
    dom.dividerArt.alt = "";
    dom.dividerTitle.textContent = `${completed.name} ПРОЙДЕН.`;
    dom.dividerText.innerHTML = completed.dividerText || `Готов к раунду «${next.name}»?`;
    dom.dividerScore.textContent = String(state.roundScores[state.roundIdx]);
    dom.dividerMax.textContent = String(completed.questions.length);
    dom.dividerNext.textContent = `РАУНД ${next.num} · ${next.name}`;
    dom.dividerBtnLabel.textContent = `В раунд ${next.num}`;

    showScreen("screen-divider");
    state.navigating = false;

    window.requestAnimationFrame(() => {
      dom.dividerTitle.setAttribute("tabindex", "-1");
      dom.dividerTitle.focus({ preventScroll: true });
    });
  }

  function advanceRound() {
    if (state.roundIdx >= state.rounds.length - 1) return;
    state.roundIdx += 1;
    state.qIdx = 0;
    state.answered = false;
    state.selected = null;
    state.navigating = false;

    Sound.start();
    showScreen("screen-quiz");
    renderQuestion();
  }

  // ---------- результат ----------

  function getTier(score, total) {
    const ratio = total > 0 ? score / total : 0;
    return TIERS.find((tier) => ratio >= tier.min) || TIERS[TIERS.length - 1];
  }

  function formatDuration(ms) {
    const seconds = Math.max(1, Math.round(ms / 1000));
    if (seconds < 60) return `${seconds} сек`;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return rest ? `${minutes} мин ${rest} сек` : `${minutes} мин`;
  }

  function animateNumber(element, target, duration = 900) {
    if (!element) return;
    if (reduceMotion) {
      element.textContent = String(target);
      return;
    }

    const start = performance.now();
    element.textContent = "0";

    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function renderBreakdown() {
    dom.breakdown.replaceChildren();
    const fills = [];

    state.rounds.forEach((round, index) => {
      const row = document.createElement("div");
      row.className = "breakdown__row";

      const img = document.createElement("img");
      img.src = round.icon;
      img.alt = "";
      img.width = 24;
      img.height = 24;

      const name = document.createElement("span");
      name.className = "breakdown__name";
      name.textContent = round.name;

      const score = document.createElement("span");
      score.className = "breakdown__score";
      const strong = document.createElement("strong");
      strong.textContent = String(state.roundScores[index]);
      score.append(strong, document.createTextNode(`/${round.questions.length}`));

      const bar = document.createElement("span");
      bar.className = "breakdown__bar";
      const fill = document.createElement("i");
      fill.style.setProperty("--bar", round.accent);
      fill.style.background = round.accent;
      bar.appendChild(fill);

      row.append(img, name, score, bar);
      dom.breakdown.appendChild(row);

      const percent = round.questions.length
        ? Math.round((state.roundScores[index] / round.questions.length) * 100)
        : 0;
      fills.push({ fill, percent });
    });

    window.setTimeout(() => {
      fills.forEach(({ fill, percent }) => { fill.style.width = `${percent}%`; });
    }, 180);
  }

  function showResult() {
    Sound.init();
    state.finishedAt = Date.now();
    state.navigating = false;

    const total = state.total;
    const tier = getTier(state.score, total);
    state.tier = tier;
    setAccent(tier.color);

    dom.screenResult.classList.remove("tier-god", "tier-regular", "tier-sofa");
    dom.screenResult.classList.add(`tier-${tier.id}`);

    dom.resultTitle.textContent = tier.title;
    dom.resultSubtitle.textContent = tier.subtitle;
    dom.resultStamp.textContent = tier.stamp;
    dom.resultScore.textContent = String(state.score);

    const accuracy = total > 0 ? Math.round((state.score / total) * 100) : 0;
    dom.resultAccuracy.textContent = `${accuracy}% точности`;
    dom.resultTime.textContent = `за ${formatDuration(state.finishedAt - state.startedAt)}`;

    dom.bonusTitle.textContent = tier.bonusTitle;
    dom.bonusText.textContent = tier.bonusText;
    dom.promoCode.textContent = tier.promo;
    dom.copyCodeBtn.classList.remove("is-copied");
    const copyLabel = dom.copyCodeBtn.querySelector("span");
    if (copyLabel) copyLabel.textContent = "копировать";

    renderBreakdown();

    const circumference = 2 * Math.PI * 58;
    dom.ringValue.style.transition = "none";
    dom.ringValue.style.strokeDasharray = String(circumference);
    dom.ringValue.style.strokeDashoffset = String(circumference);
    dom.ring.setAttribute("aria-label", `Набрано ${state.score} из ${total}`);

    showScreen("screen-result");
    animateNumber(dom.resultScore, state.score, 650);
    document.title = `${tier.title} — Boys Quiz`;

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        dom.ringValue.style.transition = "";
        dom.ringValue.style.strokeDashoffset = String(circumference * (1 - (total ? state.score / total : 0)));
        animateNumber(dom.ringScore, state.score, 1000);
      });
    });

    const confettiCount = tier.id === "god" ? 170 : tier.id === "regular" ? 110 : 60;
    window.setTimeout(() => Confetti.rain(confettiCount), 260);
    if (tier.id === "god") {
      window.setTimeout(() => Confetti.burst(dom.resultTitle, 60), 820);
    }
    window.setTimeout(() => Sound.finish(), 330);

    window.setTimeout(() => {
      dom.resultTitle.setAttribute("tabindex", "-1");
      dom.resultTitle.focus({ preventScroll: true });
    }, 110);
  }

  function resetTitle() {
    document.title = "Boys Quiz — мужской квиз: рок, футбол, пиво";
  }

  function goHome(force = false) {
    const active = dom.screens.find((screen) => screen.classList.contains("is-active"));
    const inQuiz = active && active.id === "screen-quiz";

    if (inQuiz && !force) {
      const leave = window.confirm("Выйти из квиза? Прогресс сгорит, как гитара Хендрикса.");
      if (!leave) return;
    }

    Confetti.stop();
    state.navigating = false;
    dom.screenResult.classList.remove("tier-god", "tier-regular", "tier-sofa");
    setAccent("#A8FF3E");
    resetTitle();
    showScreen("screen-intro");
  }

  function replay() {
    Sound.init();
    Sound.start();
    Confetti.stop();
    resetTitle();
    buildSession();

    if (!state.total) {
      showToast("Вопросы не загрузились. Проверь js/questions.js");
      return;
    }

    updateTotalLabels();
    showScreen("screen-quiz");
    renderQuestion();
  }

  // ---------- шаринг ----------

  function getShareData() {
    const tier = state.tier || getTier(state.score, state.total);
    const url = CONFIG.shareUrl || window.location.href.split("#")[0];
    const text = `Я — ${tier.title} в мужском квизе «Boys Quiz»: ${state.score} из ${state.total}. Рок, футбол, пиво — проверь свою эрудицию!`;
    return { url, text, tier };
  }

  function shareTelegram() {
    const { url, text } = getShareData();
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  function shareVk() {
    const { url, text } = getShareData();
    const shareUrl = `https://vk.com/share.php?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  async function shareCopy() {
    const { url, text } = getShareData();
    const ok = await copyText(`${text}\n${url}`);
    showToast(ok ? "Результат скопирован" : "Не удалось скопировать");
    if (ok) Confetti.burst(dom.shareCopy, 14);
  }

  async function copyPromo() {
    const code = dom.promoCode.textContent.trim();
    const ok = await copyText(code);
    if (!ok) {
      showToast("Не вышло скопировать. Выдели код вручную.");
      return;
    }

    Sound.click();
    dom.copyCodeBtn.classList.add("is-copied");
    const label = dom.copyCodeBtn.querySelector("span");
    if (label) label.textContent = "готово";
    showToast(`Промокод ${code} скопирован`);
    Confetti.burst(dom.copyCodeBtn, 16);

    window.setTimeout(() => {
      dom.copyCodeBtn.classList.remove("is-copied");
      if (label) label.textContent = "копировать";
    }, 1800);
  }

  // ---------- инициализация ----------

  function updateSoundUI() {
    const use = dom.soundIcon ? dom.soundIcon.querySelector("use") : null;
    if (use) use.setAttribute("href", Sound.enabled ? "#i-sound" : "#i-mute");
    dom.soundBtn.classList.toggle("is-muted", !Sound.enabled);
    dom.soundBtn.setAttribute("aria-pressed", String(Sound.enabled));
    dom.soundBtn.setAttribute("aria-label", Sound.enabled ? "Выключить звук" : "Включить звук");
    if (dom.soundNote) dom.soundNote.textContent = Sound.enabled ? "звук вкл" : "звук выкл";
  }

  function attachSwipe(element, callback) {
    if (!element) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;

    element.addEventListener("touchstart", (event) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
    }, { passive: true });

    element.addEventListener("touchend", (event) => {
      if (!tracking) return;
      tracking = false;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (dx < -70 && Math.abs(dx) > Math.abs(dy) * 1.35) callback();
    }, { passive: true });
  }

  function bindEvents() {
    dom.startBtn.addEventListener("click", startQuiz);
    dom.nextBtn.addEventListener("click", nextStep);
    dom.dividerBtn.addEventListener("click", advanceRound);
    dom.replayBtn.addEventListener("click", replay);
    dom.copyCodeBtn.addEventListener("click", copyPromo);
    dom.shareTg.addEventListener("click", shareTelegram);
    dom.shareVk.addEventListener("click", shareVk);
    dom.shareCopy.addEventListener("click", shareCopy);

    dom.brandBtn.addEventListener("click", () => {
      Sound.click();
      goHome();
    });

    dom.soundBtn.addEventListener("click", () => {
      Sound.setEnabled(!Sound.enabled);
      updateSoundUI();
    });

    dom.answers.addEventListener("click", (event) => {
      const button = event.target.closest(".answer");
      if (!button || state.answered) return;
      selectAnswer(Number(button.dataset.index));
    });

    attachSwipe(dom.screenQuiz, () => {
      if (state.answered) nextStep();
    });

    attachSwipe(dom.screenDivider, advanceRound);

    document.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (isQuizActive()) {
        if (!state.answered && /^[1-4]$/.test(event.key)) {
          const index = Number(event.key) - 1;
          const question = currentQuestion();
          if (question && index < question.options.length) {
            event.preventDefault();
            selectAnswer(index);
          }
        } else if (state.answered && (event.key === "Enter" || event.key === "ArrowRight")) {
          event.preventDefault();
          nextStep();
        }
      } else if (dom.screenDivider.classList.contains("is-active")
        && (event.key === "Enter" || event.key === "ArrowRight")) {
        event.preventDefault();
        advanceRound();
      }
    });
  }

  function init() {
    if (!DATA.length) {
      showToast("Нет данных вопросов. Проверь js/questions.js");
      return;
    }

    if (dom.year) dom.year.textContent = String(new Date().getFullYear());

    state.total = plannedTotal();
    updateTotalLabels();

    Sound.load();
    updateSoundUI();
    bindEvents();

    DATA.forEach((round) => {
      const image = new Image();
      image.src = round.icon;
    });
  }

  init();
})();
