let audioContext = null;
let muted = false;

function getContext() {
  if (muted || typeof window === 'undefined') return null;
  const AudioClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioClass) return null;
  if (!audioContext) audioContext = new AudioClass();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function tone(frequency, duration, type = 'sine', volume = 0.035, offset = 0) {
  const context = getContext();
  if (!context) return;
  const now = context.currentTime + offset;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.03);
}

function noise(duration, volume) {
  const context = getContext();
  if (!context) return;
  const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(gain).connect(context.destination);
  source.start();
}

export function createAudio() {
  return {
    toggleMute() { muted = !muted; return muted; },
    pickup() { tone(720, 0.12, 'sine', 0.025); tone(1040, 0.16, 'sine', 0.02, 0.06); },
    chop() { noise(0.08, 0.025); tone(120, 0.09, 'square', 0.018); },
    craft() { tone(280, 0.13, 'triangle', 0.025); tone(420, 0.2, 'triangle', 0.02, 0.08); },
    growl() { tone(75, 0.32, 'sawtooth', 0.035); },
    fire() { noise(0.18, 0.012); tone(190, 0.2, 'triangle', 0.02); },
    footstep() { noise(0.035, 0.004); },
    wave() { noise(0.85, 0.0025); },
    win() { tone(392, 0.22, 'sine', 0.03); tone(523, 0.26, 'sine', 0.03, 0.12); tone(659, 0.5, 'sine', 0.04, 0.25); },
    lose() { tone(220, 0.3, 'sine', 0.025); tone(130, 0.5, 'sine', 0.025, 0.2); },
    isMuted() { return muted; },
  };
}
