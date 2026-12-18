import type { ReactNode } from "react";

export type AnswerChipItem = {
    id: string;
    done: boolean;
    dimmed?: boolean;
    label: ReactNode;
};

// Who has answered (TV): each chip lights up and bounces once its player or team has answered.
export function AnswerChipList({
    label,
    items,
    centered = false,
}: {
    label: string;
    items: AnswerChipItem[];
    centered?: boolean;
}) {
    return (
        <ul
            className={`flex flex-wrap gap-3 text-2xl ${centered ? "justify-center" : ""}`}
            aria-label={label}
        >
            {items.map(({ id, done, dimmed = false, label }) => (
                <li
                    key={id}
                    className={`pop-in rounded-full px-5 py-2 ${done ? "chip-done bg-yellow text-ink" : "surface"} ${dimmed ? "opacity-50" : ""}`}
                >
                    {label}
                </li>
            ))}
        </ul>
    );
}
