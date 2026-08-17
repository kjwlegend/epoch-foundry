export type RandomSource = () => number;

/**
 * Presentation-only shuffle bag. A fresh bag contains every track once and
 * the previous track is excluded when a new bag is drawn, when possible.
 */
export class GeneralBackgroundMusicPlaylist<T extends { readonly trackId: string }> {
  private bag: T[] = [];
  private previousTrackId: string | null = null;

  constructor(
    private readonly tracks: readonly T[],
    private readonly random: RandomSource = Math.random
  ) {}

  next(): T | null {
    if (this.tracks.length === 0) return null;
    if (this.bag.length === 0) this.refill();
    const next = this.bag.shift() ?? null;
    if (next) this.previousTrackId = next.trackId;
    return next;
  }

  reset(): void {
    this.bag = [];
    this.previousTrackId = null;
  }

  private refill(): void {
    const pool = [...this.tracks];
    while (pool.length > 0) {
      const index = Math.min(
        pool.length - 1,
        Math.max(0, Math.floor(this.random() * pool.length))
      );
      const next = pool.splice(index, 1)[0];
      if (next) this.bag.push(next);
    }
    if (this.bag.length > 1 && this.bag[0]?.trackId === this.previousTrackId) {
      const swapIndex = this.bag.findIndex(
        (track) => track.trackId !== this.previousTrackId
      );
      if (swapIndex > 0) {
        const first = this.bag[0];
        const replacement = this.bag[swapIndex];
        if (first && replacement) {
          this.bag[0] = replacement;
          this.bag[swapIndex] = first;
        }
      }
    }
  }
}
