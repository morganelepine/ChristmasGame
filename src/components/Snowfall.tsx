const FLAKE_COUNT = 45;
const RED_EVERY = 7;

// Seeded so server and client render the same flakes (no hydration mismatch).
function seededRandom(seed: number) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const random = seededRandom(2512);
const FLAKES = Array.from({ length: FLAKE_COUNT }, (_, index) => {
    const duration = 10 + random() * 14;
    return {
        left: `${random() * 100}%`,
        size: `${3 + random() * 6}px`,
        duration: `${duration}s`,
        // Negative delay: flakes are already spread over the screen on load.
        delay: `${-random() * duration}s`,
        opacity: 0.35 + random() * 0.5,
        red: index % RED_EVERY === 0,
    };
});

// CSS-only (transform + opacity) so it stays on the GPU and costs nothing to React.
export function Snowfall() {
    return (
        <div aria-hidden className="snowfall pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            {FLAKES.map((flake, index) => (
                <span
                    key={index}
                    className={`snowflake ${flake.red ? "bg-berry-500" : "bg-snow-50"}`}
                    style={{
                        left: flake.left,
                        width: flake.size,
                        height: flake.size,
                        opacity: flake.opacity,
                        animationDuration: flake.duration,
                        animationDelay: flake.delay,
                    }}
                />
            ))}
        </div>
    );
}
