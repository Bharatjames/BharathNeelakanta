const audioConfig = {
  hover: { type: "triangle", frequency: 760, duration: 0.08, gain: 0.18 },
  click: { type: "sawtooth", frequency: 220, duration: 0.12, gain: 0.22 },
  loading: { type: "square", frequency: 420, duration: 0.3, gain: 0.12 },
  music: {
    tempo: 86,
    pattern: [
      { interval: 0, frequency: 220, duration: 0.45 },
      { interval: 0.5, frequency: 277, duration: 0.4 },
      { interval: 1, frequency: 196, duration: 0.5 },
      { interval: 1.6, frequency: 247, duration: 0.35 },
      { interval: 2.1, frequency: 175, duration: 0.6 },
    ],
  },
  tips: [
    "Keep client comms short, punchy, and respectful.",
    "Always double-check charge codes before approving time.",
    "No mission succeeds without tight AR/AP rituals.",
    "Plot risks like a heist board—strings and all.",
    "Stakeholder trust is the ultimate XP multiplier.",
  ],
};

const loadingScreen = document.querySelector("[data-loading-screen]");
const loadingTip = document.querySelector("[data-loading-tip]");
const randomTip = document.querySelector("[data-random-tip]");
const menuButtons = document.querySelectorAll("[data-target]");
const statBars = document.querySelectorAll(".stat-bar");
const toast = document.querySelector("[data-toast]");
const toastText = document.querySelector("[data-toast-text]");
const contactForm = document.querySelector("[data-contact]");
const menuActions = document.querySelectorAll(".menu-action");
const parallaxLayers = document.querySelectorAll("[data-parallax]");
const sfxTriggers = document.querySelectorAll("[data-sfx]");
const yearSpans = document.querySelectorAll("[data-year]");

let audioCtx;
let musicInterval;
let musicRunning = false;

const ensureAudioCtx = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
};

const playTone = (settings = {}) => {
  if (!settings) return;
  ensureAudioCtx();
  const { type = "sine", frequency = 440, duration = 0.2, gain = 0.2 } =
    settings;
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gainNode.gain.value = gain;
  osc.connect(gainNode).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
};

const playSfx = (name) => {
  if (!audioConfig || !audioConfig[name]) return;
  playTone(audioConfig[name]);
};

const startMusic = () => {
  if (!audioConfig || musicRunning) return;
  ensureAudioCtx();
  const pattern = audioConfig.music?.pattern || [];
  const tempo = audioConfig.music?.tempo || 80;
  const beat = 60 / tempo;

  const schedule = () => {
    pattern.forEach((note) => {
      const startTime = audioCtx.currentTime + note.interval * beat;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.value = note.frequency;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.08, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + note.duration
      );
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + note.duration + 0.05);
    });
  };

  schedule();
  musicInterval = setInterval(schedule, beat * 8 * 1000);
  musicRunning = true;
};

const stopMusic = () => {
  clearInterval(musicInterval);
  musicRunning = false;
};

const showToast = (message) => {
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.dataset.visible = "true";
  setTimeout(() => {
    toast.dataset.visible = "false";
  }, 2600);
};

const handleNavigation = (targetId) => {
  const target = document.getElementById(targetId);
  if (!target) return;
  document.body.classList.add("is-transitioning");
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => document.body.classList.remove("is-transitioning"), 700);
};

const setupMenuButtons = () => {
  menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.target;
      playSfx("click");
      handleNavigation(target);
    });
  });
};

const setupSfxTriggers = () => {
  sfxTriggers.forEach((el) => {
    el.addEventListener("mouseenter", () => playSfx("hover"));
    el.addEventListener("click", () => playSfx("click"));
  });
};

const setupStatBars = () => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const value = parseInt(entry.target.dataset.value || "70", 10);
        entry.target.querySelector("span").style.width = `${value}%`;
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );
  statBars.forEach((bar) => observer.observe(bar));
};

const setupParallax = () => {
  const handle = () => {
    const scrollY = window.scrollY;
    parallaxLayers.forEach((layer) => {
      const speed = parseFloat(layer.dataset.parallax || "0.1");
      layer.style.transform = `translateY(${scrollY * speed * -1}px)`;
    });
  };
  window.addEventListener("scroll", handle);
  handle();
};

const setupTips = () => {
  const tips = audioConfig.tips || [];
  if (!tips.length) return;
  const random = () => tips[Math.floor(Math.random() * tips.length)];
  if (loadingTip) loadingTip.textContent = random();
  if (randomTip) randomTip.textContent = random();
  setInterval(() => {
    if (randomTip) randomTip.textContent = random();
  }, 5000);
};

const setupContactForm = () => {
  if (!contactForm) return;
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!contactForm.checkValidity()) {
      playSfx("loading");
      showToast("Police alert: complete the intel form!");
      return;
    }
    contactForm.reset();
    playSfx("hover");
    showToast("Mission transmitted. Await HQ response.");
  });
};

const setupMenuActions = () => {
  menuActions.forEach((action) => {
    action.addEventListener("click", () => {
      playSfx("click");
      const trigger = action.dataset.trigger;
      if (trigger === "music") {
        if (musicRunning) {
          stopMusic();
          action.textContent = "Play Music";
        } else {
          startMusic();
          action.textContent = "Mute Music";
        }
      }
      if (trigger === "scanline") {
        document.body.classList.toggle("scanlines-off");
      }
    });
  });
};

const hideLoadingScreen = () => {
  playSfx("loading");
  setTimeout(() => {
    if (loadingScreen) loadingScreen.hidden = true;
    document.body.classList.remove("scene-loading");
    startMusic();
  }, 2600);
};

const setYear = () => {
  yearSpans.forEach((span) => (span.textContent = new Date().getFullYear()));
};

const init = () => {
  setYear();
  setupTips();
  setupMenuButtons();
  setupSfxTriggers();
  setupStatBars();
  setupParallax();
  setupContactForm();
  setupMenuActions();
  hideLoadingScreen();
};

document.addEventListener("DOMContentLoaded", init);
