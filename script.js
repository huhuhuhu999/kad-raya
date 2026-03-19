const card = document.getElementById("greetingCard");
const openButton = document.getElementById("openButton");
const closeButton = document.getElementById("closeCard");
const audio = document.getElementById("rayaAudio");
const audioNote = document.getElementById("audioNote");

let audioContext;
let fallbackTimers = [];
let fallbackMasterGain;
let fallbackStarted = false;

function isAudioFileAvailable() {
  const sources = audio.querySelectorAll("source");
  const hasSource = Array.from(sources).some((source) => source.getAttribute("src"));
  return hasSource && audio.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE;
}

function clearFallbackMelody() {
  fallbackTimers.forEach((timer) => window.clearTimeout(timer));
  fallbackTimers = [];

  if (fallbackMasterGain) {
    fallbackMasterGain.gain.cancelScheduledValues(audioContext.currentTime);
    fallbackMasterGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.18);
  }

  fallbackStarted = false;
}

function playBellNote(note, startTime, duration, volume) {
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(note, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(fallbackMasterGain);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.06);
}

function startFallbackMelody() {
  if (fallbackStarted) {
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    audioNote.textContent = "Browser ini tidak menyokong audio automatik.";
    return;
  }

  audioContext = audioContext || new AudioContextClass();
  fallbackMasterGain = fallbackMasterGain || audioContext.createGain();
  fallbackMasterGain.gain.value = 0.18;
  fallbackMasterGain.connect(audioContext.destination);

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  fallbackStarted = true;
  audioNote.textContent =
    "Fail lagu-raya.mp3 belum ada, jadi kad ini menggunakan melodi lembut sebagai ganti.";

  const sequence = [523.25, 659.25, 783.99, 659.25, 698.46, 587.33, 523.25];
  const gap = 0.32;
  const loopDelay = 4300;

  const scheduleLoop = () => {
    const start = audioContext.currentTime + 0.08;

    sequence.forEach((note, index) => {
      playBellNote(note, start + index * gap, 0.62, 0.1);
    });

    fallbackTimers.push(window.setTimeout(scheduleLoop, loopDelay));
  };

  scheduleLoop();
}

async function playAudio() {
  if (isAudioFileAvailable()) {
    try {
      audio.currentTime = 0;
      await audio.play();
      audioNote.textContent = "Lagu raya sedang dimainkan bersama ucapan ini.";
      clearFallbackMelody();
      return;
    } catch (error) {
      startFallbackMelody();
      return;
    }
  }

  startFallbackMelody();
}

function stopAudio() {
  audio.pause();
  audio.currentTime = 0;

  if (audioContext && fallbackStarted) {
    clearFallbackMelody();
  }

  audioNote.textContent =
    "Audio akan dimainkan bila kad dibuka. Untuk lagu sendiri, letakkan fail lagu-raya.mp3 dalam folder ini.";
}

function openCard() {
  card.classList.add("opened");
  playAudio();
}

function closeCard() {
  card.classList.remove("opened");
  stopAudio();
}

openButton.addEventListener("click", openCard);
closeButton.addEventListener("click", closeCard);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && card.classList.contains("opened")) {
    closeCard();
  }
});
