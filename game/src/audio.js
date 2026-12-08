// audio.js — all sounds are synthesised with WebAudio: no audio files,
// no network, no timers. Notes are scheduled on the audio clock itself
// (currentTime + offset), so the game uses no timers anywhere.
// Created lazily on the first user gesture; silent when the context is
// unavailable (headless screenshots) or muted.

export function makeAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (audio.ctx) return audio.ctx;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audio.ctx = new AC();
      } catch (e) {
        audio.ctx = null;
      }
      return audio.ctx;
    },
    tone(freq, dur, type, vol, slideTo, delay) {
      if (audio.muted) return;
      const ctx = audio.ensure();
      if (!ctx) return;
      try {
        const t0 = ctx.currentTime + (delay || 0);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
        gain.gain.setValueAtTime(vol || 0.08, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      } catch (e) {
        // Audio is decoration; a failure never breaks the game.
      }
    },
    bumper() { audio.tone(180, 0.09, 'square', 0.09, 520); },
    sling() { audio.tone(320, 0.06, 'triangle', 0.07, 180); },
    flipper() { audio.tone(520, 0.04, 'square', 0.04, 700); },
    lane() { audio.tone(660, 0.08, 'sine', 0.08, 880); },
    target() { audio.tone(440, 0.07, 'square', 0.07, 660); },
    ramp() {
      audio.tone(523, 0.09, 'sine', 0.08, 523, 0);
      audio.tone(659, 0.09, 'sine', 0.08, 659, 0.07);
      audio.tone(784, 0.12, 'sine', 0.08, 784, 0.14);
    },
    launch() { audio.tone(140, 0.18, 'sawtooth', 0.06, 420); },
    drain() { audio.tone(392, 0.16, 'sawtooth', 0.07, 110); },
    bonus() { audio.tone(880, 0.1, 'sine', 0.08, 1320); },
    gameOver() {
      audio.tone(330, 0.2, 'triangle', 0.08, 220, 0);
      audio.tone(220, 0.3, 'triangle', 0.08, 110, 0.18);
    },
  };
  return audio;
}
