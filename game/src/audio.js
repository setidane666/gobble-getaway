// WebAudio synth only — no sound files, no network. Every sound is a tiny oscillator
// envelope, created lazily on the first user gesture so browsers allow it.
export function createAudio() {
  let context = null;
  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch { context = null; }
    return context;
  }
  function tone(freq, seconds, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
    amp.gain.setValueAtTime(gain || 0.12, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
  }
  return {
    unlock() { ensure(); },
    click() { tone(660, 0.07, 'square', 0.06); },
    jump() { tone(280, 0.16, 'sine', 0.1, 620); },
    gobble() { tone(180, 0.09, 'sawtooth', 0.08, 120); tone(150, 0.09, 'sawtooth', 0.07, 90); },
    pickup() { tone(880, 0.1, 'sine', 0.1); setTimeout(() => tone(1320, 0.12, 'sine', 0.1), 70); },
    hit() { tone(140, 0.25, 'sawtooth', 0.16, 60); },
    stage() { tone(523, 0.12, 'triangle', 0.1); setTimeout(() => tone(784, 0.16, 'triangle', 0.1), 110); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 130)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sawtooth', 0.09), i * 150)); },
  };
}
