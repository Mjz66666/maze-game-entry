const cues = {
  step: [[160, 0.055, 0.022]],
  bump: [[85, 0.10, 0.052]],
  dead: [[240, 0.08, 0.040], [160, 0.15, 0.035]],
  vent: [[106, 0.18, 0.065], [71, 0.22, 0.055]],
  cut: [[160, 0.10, 0.045], [520, 0.11, 0.045]],
  air: [[440, 0.08, 0.040], [659, 0.13, 0.042]],
  clear: [[392, 0.11, 0.045], [523, 0.11, 0.045], [659, 0.11, 0.045], [784, 0.38, 0.055]],
  lost: [[293, 0.13, 0.052], [220, 0.13, 0.050], [110, 0.42, 0.055]],
};

export function createAudio() {
  let context;
  let muted = false;
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; },
    unlock() {
      if (!window.AudioContext) return;
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    },
    play(cue) {
      if (muted || !context || !cues[cue]) return;
      let time = context.currentTime;
      for (const [frequency, duration, volume] of cues[cue]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = cue === 'vent' || cue === 'bump' ? 'triangle' : 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(time);
        oscillator.stop(time + duration);
        time += duration * 0.82;
      }
    },
  };
}
