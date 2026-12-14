let context: AudioContext | null = null;

function getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    context ??= new AudioContext();
    return context;
}

// Browsers keep audio suspended until a user gesture: call this from a click.
export function unlockAudio() {
    void getContext()?.resume();
}

// Synthesized "tic" (high) / "tac" (low): no audio file to download.
export function playTick(high: boolean) {
    const audio = getContext();
    if (!audio || audio.state !== "running") return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = high ? 1600 : 1100;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.5, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.1);
}
