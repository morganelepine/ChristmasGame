"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

const MIN_SCALE = 0.4;

// Shrinks its content (never enlarges) so it fits the available height, e.g. many answers on the TV.
// transform doesn't affect layout, so the natural height can be measured without feedback loops.
export function FitToHeight({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    const outerRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);

    useLayoutEffect(() => {
        const outer = outerRef.current;
        const inner = innerRef.current;
        if (!outer || !inner) return;
        const fit = () => {
            const natural = inner.offsetHeight;
            setScale(
                natural
                    ? Math.max(
                          MIN_SCALE,
                          Math.min(1, outer.clientHeight / natural),
                      )
                    : 1,
            );
        };
        const observer = new ResizeObserver(fit);
        observer.observe(outer);
        observer.observe(inner);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={outerRef} className={`min-h-0 overflow-hidden ${className}`}>
            <div
                ref={innerRef}
                style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "top center",
                }}
            >
                {children}
            </div>
        </div>
    );
}
