// Synthesized sounds, no files. Audio starts with the first click.
export function createSound() {
  let ctx, master, noise;
  function wake() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = .35;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function fade(gain, length, delay = 0) {
    const g = ctx.createGain(), t = ctx.currentTime + delay;
    g.gain.setValueAtTime(.0001, ctx.currentTime);
    g.gain.setValueAtTime(Math.max(.0001, gain), t);
    g.gain.exponentialRampToValueAtTime(.0001, t + length);
    g.connect(master);
    return g;
  }
  function tone(from, to, length, gain, type = 'triangle', delay = 0) {
    const o = ctx.createOscillator(), t = ctx.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.connect(fade(gain, length, delay));
    o.start(t);
    o.stop(t + length);
  }
  function burst(frequency, length, gain, kind = 'lowpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noise;
    f.type = kind;
    f.frequency.value = frequency;
    s.connect(f).connect(fade(gain, length));
    s.start(0, Math.random() * .5);
    s.stop(ctx.currentTime + length);
  }
  // The value is the volume, or the pitch of the robot's voice.
  const effects = {
    key: k => burst(3400 + Math.random() * 1500, .022, .16 * k, 'bandpass'),
    whoosh: () => burst(700, .14, .3, 'bandpass'),
    slap: () => { burst(2600, .06, .9); tone(210, 80, .09, .5, 'square'); },
    crash: k => { burst(900, .28, .9 * k); tone(130, 45, .2, .6 * k, 'sine'); for (let i = 0; i < 4; i++) tone(900 + Math.random() * 1400, 400, .06, .12 * k, 'square', .05 + i * .06); },
    babble: k => { for (let i = 0; i < 9; i++) { const f = (260 + Math.random() * 300) * k; tone(f, f * (.8 + Math.random() * .5), .07, .13, 'square', i * .085); } }
  };
  return {wake, play(name, value = 1) { if (ctx) effects[name]?.(value); }};
}
