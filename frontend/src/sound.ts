let audio: HTMLAudioElement | null = null;

/** Plays the app's real HUSS HUSS HUSS sound. */
export function playHuss(): void {
  audio ??= new Audio("/huss_huss_huss.mp3");
  audio.currentTime = 0;
  void audio.play().catch(() => {});
}
