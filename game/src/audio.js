// All sound is synthesised here with WebAudio: no files, no network, no samples.
// The context is created only after a real key or click, so headless screenshots
// and offline file:// loads never produce an audio error.

export function createAudio() {
  let ctx = null;
  let engineGain = null;
  let engineOsc = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (ctx || muted) return;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      ctx = new Audio();
      const master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);

      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 90;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(master);
      engineOsc.start();

      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      let seed = 1234567;
      for (let i = 0; i < data.length; i += 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[i] = (seed / 2147483648) - 1;
      }
      const wind = ctx.createBufferSource();
      wind.buffer = noise;
      wind.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 620;
      band.Q.value = 0.4;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      wind.connect(band).connect(windGain).connect(master);
      wind.start();
    } catch {
      ctx = null;
    }
  }

  function tone(freq, duration, type = 'sine', volume = 0.5, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  return {
    start,
    resume() { if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); },
    update(speedKt, throttle) {
      if (!ctx || muted || !engineOsc) return;
      engineOsc.frequency.setTargetAtTime(68 + speedKt * 0.85 + throttle * 26, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.10 + throttle * 0.13, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(Math.min(0.22, speedKt / 900), ctx.currentTime, 0.15);
    },
    ring() { tone(660, 0.16, 'sine', 0.35); tone(990, 0.22, 'sine', 0.25, 0.07); },
    landing() { tone(120, 0.35, 'triangle', 0.5); tone(180, 0.2, 'sine', 0.2, 0.1); },
    crash() { tone(80, 0.5, 'sawtooth', 0.4); tone(52, 0.65, 'triangle', 0.35, 0.07); },
    toggleMute() {
      muted = !muted;
      if (engineGain && ctx) engineGain.gain.setTargetAtTime(muted ? 0 : 0.15, ctx.currentTime, 0.05);
      return muted;
    },
    get muted() { return muted; },
  };
}
