const tones = {
  launch: [146, 221], scan: [302, 571], discovery: [392, 523, 659], hit: [104, 61]
};

export function createFlightAudio() {
  let context;
  let muted = false;
  function unlock() {
    if (muted) return;
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return;
      context ??= new Audio();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {}
  }
  function play(name) {
    if (muted || !context || context.state !== 'running') return;
    try {
      tones[name].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const at = context.currentTime + 0.075 * index;
        oscillator.type = name === 'hit' ? 'triangle' : 'sine';
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.09, at + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.25);
      });
    } catch {}
  }
  return { unlock, play, toggle: () => (muted = !muted) };
}
