/**
 * AudioWorkletProcessor untuk mengubah audio mikrofon (sample rate native)
 * menjadi potongan PCM 16-bit signed little-endian mono 16 kHz (PRD 19.6).
 */
class PcmProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = (options && options.processorOptions) || {};
    this.targetRate = opts.targetRate || 16000;
    this.chunkSeconds = opts.chunkSeconds || 3;
    this.chunkSamples = this.targetRate * this.chunkSeconds;
    this.buffer = new Int16Array(this.chunkSamples);
    this.offset = 0;
    this.ratio = sampleRate / this.targetRate;
    this.pos = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];

    while (this.pos < channel.length) {
      const idx = Math.floor(this.pos);
      const frac = this.pos - idx;
      const s0 = channel[idx] || 0;
      const s1 = idx + 1 < channel.length ? channel[idx + 1] : s0;
      const sample = s0 + (s1 - s0) * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      this.buffer[this.offset++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;

      if (this.offset >= this.chunkSamples) {
        const out = new Int16Array(this.buffer);
        this.port.postMessage(out.buffer, [out.buffer]);
        this.offset = 0;
      }
      this.pos += this.ratio;
    }
    this.pos -= channel.length;
    return true;
  }
}

registerProcessor("pcm-processor", PcmProcessor);
