import type { CSSProperties } from "react";

const RAYS = 10;

// Burst of golden stars around its parent (which must be position: relative).
export function Sparkles({ delayMs }: { delayMs: number }) {
    return (
        <span aria-hidden className="pointer-events-none absolute inset-0">
            {Array.from({ length: RAYS }, (_, index) => (
                <span
                    key={index}
                    className="sparkle absolute top-1/2 left-1/2 size-2.5 rotate-45 bg-gold-300 opacity-0"
                    style={
                        {
                            "--angle": `${(360 / RAYS) * index}deg`,
                            "--distance": `${index % 2 ? 48 : 70}px`,
                            animationDelay: `${delayMs}ms`,
                        } as CSSProperties
                    }
                />
            ))}
        </span>
    );
}
