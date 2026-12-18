import type { CSSProperties } from "react";

// Shown instead of the points of an answer the host refused, in both games.
export function RejectedBadge({
    className = "",
    style,
}: {
    className?: string;
    style?: CSSProperties;
}) {
    return (
        <span
            className={`rounded-full bg-red px-4 py-1 text-xl font-semibold text-white ${className}`}
            style={style}
        >
            Refusée
        </span>
    );
}
