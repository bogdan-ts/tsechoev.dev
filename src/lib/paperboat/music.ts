export const MUSIC_TRACKS = [
  "Flourish",
  "Bloom",
  "Wild Strawberry",
  "Spring Showers",
  "Green Tea",
  "Equinox",
  "Forget-Me-Not",
  "Frolic",
  "Wishing Well",
  "Lullaby",
] as const;
export type MusicElement = Pick<
  HTMLAudioElement,
  "src" | "volume" | "preload" | "play" | "pause" | "load" | "removeAttribute"
> & {
  addEventListener(type: "ended" | "error", listener: () => void): void;
  removeEventListener(type: "ended" | "error", listener: () => void): void;
};

export class PaperboatMusic {
  private audio: MusicElement | null = null;
  private enabled = false;
  private disposed = false;
  private generation = 0;
  private queue: number[] = [];
  private current = -1;
  private volume = 0.6;
  constructor(
    private readonly onError: (message: string) => void,
    private readonly onTrack: (title: string) => void = () => {},
    private readonly create: () => MusicElement = () => new Audio(),
    private readonly random: () => number = Math.random,
  ) {}
  private next() {
    if (!this.queue.length) {
      this.queue = MUSIC_TRACKS.map((_, i) => i);
      for (let i = this.queue.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
      }
      if (this.queue[this.queue.length - 1] === this.current)
        [this.queue[0], this.queue[this.queue.length - 1]] = [
          this.queue[this.queue.length - 1],
          this.queue[0],
        ];
    }
    this.current = this.queue.pop() ?? 0;
    const title = MUSIC_TRACKS[this.current];
    if (this.audio) this.audio.src = `https://lofi.radio/songs/${encodeURIComponent(title)}.mp3`;
    this.onTrack(title);
  }
  private ended = () => {
    if (!this.enabled || this.disposed) return;
    this.next();
    void this.play().catch(this.failed);
  };
  private failed = () => {
    if (!this.enabled || this.disposed) return;
    this.enabled = false;
    this.generation++;
    this.release();
    this.onError("Music could not play. Try the sound button again.");
  };
  private release() {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute("src");
      this.audio.load();
    }
  }
  private async play() {
    const token = this.generation;
    try {
      await this.audio?.play();
    } catch (error) {
      if (token !== this.generation || !this.enabled || this.disposed) return;
      throw error;
    }
  }
  async enable(value: boolean) {
    if (this.disposed) return;
    this.enabled = value;
    this.generation++;
    if (!value) {
      this.audio?.pause();
      return;
    }
    if (!this.audio) {
      this.audio = this.create();
      this.audio.volume = 0.4 * this.volume;
      this.audio.preload = "none";
      this.audio.addEventListener("ended", this.ended);
      this.audio.addEventListener("error", this.failed);
    }
    if (!this.audio.src) this.next();
    await this.play();
  }
  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.audio) this.audio.volume = 0.4 * this.volume;
  }
  dispose() {
    this.disposed = true;
    this.enabled = false;
    this.generation++;
    this.release();
    this.audio?.removeEventListener("ended", this.ended);
    this.audio?.removeEventListener("error", this.failed);
    this.audio = null;
  }
}
