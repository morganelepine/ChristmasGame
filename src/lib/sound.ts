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

// The first tap or key press anywhere on the page unlocks it (joining, answering…).
// Returns the cleanup that removes the listeners.
export function unlockAudioOnFirstGesture() {
    const events = ["pointerdown", "keydown"] as const;
    const stop = () => {
        for (const event of events) document.removeEventListener(event, unlock);
    };
    const unlock = () => {
        unlockAudio();
        stop();
    };
    for (const event of events) document.addEventListener(event, unlock);
    return stop;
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
