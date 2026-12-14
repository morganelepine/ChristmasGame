const MIN_VH = 2;
const MAX_VH = 9;

// Snow piling up at the bottom of the TV as the game progresses (progress from 0 to 1).
export function SnowBank({ progress }: { progress: number }) {
    const height =
        MIN_VH + (MAX_VH - MIN_VH) * Math.min(1, Math.max(0, progress));
    return (
        <div
            aria-hidden
            className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 transition-[height] duration-[2s] ease-out"
            style={{ height: `${height}vh` }}
        >
            <svg
                className="size-full"
                preserveAspectRatio="none"
                viewBox="0 0 100 20"
            >
                <path
                    d="M0 8 C 8 2, 16 2, 24 6 S 40 12, 50 6 S 66 0, 76 5 S 92 10, 100 4 L 100 20 L 0 20 Z"
                    fill="#f7f4ee"
                    opacity="0.92"
                />
            </svg>
        </div>
    );
}
