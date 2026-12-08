export class StreamSound {
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private enabled = false;
  private volume = 0.6;
  private amount = 0;
  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    this.level(this.amount);
  }
  async enable(value: boolean) {
    this.enabled = value;
    if (!value) {
      this.level(0);
      return;
    }
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const data = buffer.getChannelData(0);
      let previous = 0;
      for (let i = 0; i < data.length; i++) {
        previous = (previous + (Math.random() * 2 - 1) * 0.03) / 1.03;
        data[i] = previous * 5;
      }
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1300;
      this.gain = context.createGain();
      this.gain.gain.value = 0;
      this.source = context.createBufferSource();
      this.source.buffer = buffer;
      this.source.loop = true;
      this.source.connect(filter).connect(this.gain).connect(context.destination);
      this.source.start();
    }
    await this.context.resume();
  }
  level(amount: number) {
    this.amount = amount;
    if (this.context && this.gain)
      this.gain.gain.setTargetAtTime(
        this.enabled ? amount * 0.08 * this.volume : 0,
        this.context.currentTime,
        0.35,
      );
  }
  impact() {
    if (!this.context || !this.enabled || this.volume === 0) return;
    const context = this.context,
      oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(190, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(65, context.currentTime + 0.12);
    gain.gain.setValueAtTime(0.006 * this.volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001 * this.volume, context.currentTime + 0.16);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.18);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
  dispose() {
    this.source?.stop();
    this.source?.disconnect();
    if (this.context) void this.context.close();
  }
}
