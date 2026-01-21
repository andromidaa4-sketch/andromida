// Sound utility for coin sound effect
// Note: For full functionality, add use-sound hook support if needed
// For now, using a simple fallback

export function playCoinSoundFallback() {
  if (typeof window !== 'undefined' && 'Audio' in window) {
    try {
      const audio = new Audio('/sounds/coin.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {
        // Silently fail if sound can't play (file doesn't exist or browser blocks)
      });
    } catch (error) {
      // Silently fail
    }
  }
}

// Hook version using use-sound (optional, requires sound file)
export function useCoinSound() {
  // This is a placeholder - in production, you'd use:
  // const [play] = useSound('/sounds/coin.mp3', { volume: 0.5, interrupt: true });
  // return play;
  return playCoinSoundFallback;
}
