import type { ReactNode } from "react";

// Lights up and bounces once its player or team has answered (TV).
export function AnswerChip({
    done,
    dimmed = false,
    children,
}: {
    done: boolean;
    dimmed?: boolean;
    children: ReactNode;
}) {
    return (
        <li
            className={`pop-in rounded-full px-5 py-2 ${done ? "chip-done bg-gold-300 text-pine-950" : "surface"} ${dimmed ? "opacity-50" : ""}`}
        >
            {children}
        </li>
    );
}
