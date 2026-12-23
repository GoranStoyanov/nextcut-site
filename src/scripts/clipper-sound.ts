/** The clipper and scissors sounds, synthesised in the browser: a 100 Hz motor and a little blade noise. No files. */
let ctx: AudioContext | undefined;
let out: GainNode;
let cut: GainNode;
let motor: OscillatorNode;
let noise: AudioBuffer;
let stopTimer = 0;

function setup() {
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = 0;
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 2600;
  soft.connect(out).connect(ctx.destination);

  motor = ctx.createOscillator();
  motor.type = 'sawtooth';
  motor.frequency.value = 100;
  const second = ctx.createOscillator();
  second.type = 'square';
  second.frequency.value = 201;
  const secondGain = ctx.createGain();
  secondGain.gain.value = 0.25;
  motor.connect(soft);
  second.connect(secondGain).connect(soft);

  const hiss = ctx.createBufferSource();
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  hiss.buffer = noise;
  hiss.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 3800;
  cut = ctx.createGain();
  cut.gain.value = 0.1;
  hiss.connect(band).connect(cut).connect(out);

  for (const node of [motor, second, hiss]) node.start();
}

/** Only called from a press: otherwise the browser blocks sound, and it would be rude anyway. */
export function clipperOn() {
  try {
    if (!ctx) setup();
    clearTimeout(stopTimer);
    ctx!.resume();
    out.gain.setTargetAtTime(0.07, ctx!.currentTime, 0.02);
  } catch {
    /* no sound */
  }
}

/** Scissors: two short snips, the second one a little higher. */
export function snip() {
  try {
    if (!ctx) setup();
    clearTimeout(stopTimer);
    ctx!.resume();
    for (const [after, pitch] of [[0.02, 5200], [0.19, 6400]]) {
      const at = ctx!.currentTime + after;
      const hiss = ctx!.createBufferSource();
      hiss.buffer = noise;
      const band = ctx!.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(pitch * 0.6, at);
      band.frequency.exponentialRampToValueAtTime(pitch, at + 0.07);
      band.Q.value = 2.5;
      const level = ctx!.createGain();
      level.gain.setValueAtTime(0.0001, at);
      level.gain.exponentialRampToValueAtTime(0.16, at + 0.06);
      level.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
      hiss.connect(band).connect(level).connect(ctx!.destination);
      hiss.start(at, Math.random() * 0.8, 0.12);
    }
    stopTimer = window.setTimeout(() => ctx?.suspend(), 700);
  } catch {
    /* no sound */
  }
}

/** When the blade meets hair, the motor drops and the noise gets louder. */
export function clipperCutting(yes: boolean) {
  if (!ctx) return;
  motor.frequency.setTargetAtTime(yes ? 88 : 100, ctx.currentTime, 0.03);
  cut.gain.setTargetAtTime(yes ? 1.1 : 0.1, ctx.currentTime, 0.03);
}

export function clipperOff() {
  if (!ctx) return;
  clipperCutting(false);
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  clearTimeout(stopTimer);
  stopTimer = window.setTimeout(() => ctx?.suspend(), 400);
}
