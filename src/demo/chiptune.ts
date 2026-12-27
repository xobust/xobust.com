/**
 * A tiny Web Audio sequencer: square-wave arpeggio, triangle bass, kick and hi-hat.
 * Am, G, F, G at 125 BPM.
 */
export const BPM = 125;
const STEP_SECONDS = 60 / BPM / 4; // sixteenth notes
const CHORDS = [[57, 60, 64], [55, 59, 62], [53, 57, 60], [55, 59, 62]]; // MIDI notes

const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

class Chiptune {
  private ctx = new AudioContext();
  private master = this.ctx.createGain();
  private noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
  private timer = 0;
  private step = 0;
  private nextStepTime = 0;
  private startTime = 0;

  constructor() {
    this.master.gain.value = 0.15;
    this.master.connect(this.ctx.destination);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  get playing() { return this.timer !== 0; }

  /** Seconds since the music started, on the audio clock, so visuals stay in sync. */
  get elapsed() { return Math.max(0, this.ctx.currentTime - this.startTime); }

  start() {
    void this.ctx.resume();
    this.step = 0;
    this.startTime = this.nextStepTime = this.ctx.currentTime + 0.05;
    this.schedule();
  }

  stop() {
    clearTimeout(this.timer);
    this.timer = 0;
    void this.ctx.suspend();
  }

  // Look-ahead scheduler: queue notes slightly ahead of the audio clock.
  // Background tabs throttle timers to about 1 s, hence the longer look-ahead there.
  private schedule = () => {
    const lookAhead = document.hidden ? 1.5 : 0.15;
    while (this.nextStepTime < this.ctx.currentTime + lookAhead) {
      this.playStep(this.step++, this.nextStepTime);
      this.nextStepTime += STEP_SECONDS;
    }
    this.timer = window.setTimeout(this.schedule, 25);
  };

  private playStep(step: number, time: number) {
    const chord = CHORDS[Math.floor(step / 16) % CHORDS.length];
    this.tone(midiToHz(chord[step % 3] + 12), time, STEP_SECONDS * 0.9, 'square', 0.12); // arpeggio
    if (step % 2 === 0) this.tone(midiToHz(chord[0] - 24), time, STEP_SECONDS * 1.8, 'triangle', 0.5); // bass
    if (step % 4 === 0) this.tone(150, time, 0.18, 'sine', 0.9, 40); // kick
    if (step % 4 === 2) this.hat(time);
  }

  private envelope(time: number, duration: number, volume: number) {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    gain.connect(this.master);
    return gain;
  }

  private tone(hz: number, time: number, duration: number, type: OscillatorType, volume: number, slideTo?: number) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, time);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, time + duration);
    osc.connect(this.envelope(time, duration, volume));
    osc.start(time);
    osc.stop(time + duration);
  }

  private hat(time: number) {
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    source.buffer = this.noise;
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    source.connect(filter).connect(this.envelope(time, 0.05, 0.25));
    source.start(time);
    source.stop(time + 0.05);
  }
}

export type { Chiptune };
export const createChiptune = () => new Chiptune();
