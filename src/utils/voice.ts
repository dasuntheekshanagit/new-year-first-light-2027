/* Simple single-channel voiceover player. Plays one line at a time and cleans up cleanly. */

let currentAudio: HTMLAudioElement | null = null;

export function stopVoice() {
  if (!currentAudio) return;
  try {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  } catch {
    // ignore audio teardown errors
  }
  currentAudio = null;
}

export function playVoice(src: string | undefined, volume = 1): void {
  if (!src || typeof Audio === 'undefined') return;
  stopVoice();
  try {
    const audio = new Audio(src);
    audio.volume = volume;
    currentAudio = audio;
    audio.addEventListener('ended', () => {
      if (currentAudio === audio) currentAudio = null;
    });
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay may be blocked until first user gesture; fail silently
      });
    }
  } catch {
    currentAudio = null;
  }
}
