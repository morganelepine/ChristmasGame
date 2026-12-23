import type { ReactNode } from "react";

export type AnswerChipItem = {
    id: string;
    done: boolean;
    dimmed?: boolean;
    label: ReactNode;
};

const SIZES = {
    tv: { list: "gap-3 text-2xl", chip: "px-5 py-2" },
    phone: { list: "gap-2", chip: "px-3 py-1" },
} as const;

// Who has answered: each chip lights up and bounces once its player or team has answered.
export function AnswerChipList({
    label,
    items,
    centered = false,
    size = "tv",
}: {
    label: string;
    items: AnswerChipItem[];
    centered?: boolean;
    size?: keyof typeof SIZES;
}) {
    return (
        <ul
            className={`flex flex-wrap ${SIZES[size].list} ${centered ? "justify-center" : ""}`}
            aria-label={label}
        >
            {items.map(({ id, done, dimmed = false, label }) => (
                <li
                    key={id}
                    className={`pop-in rounded-full ${SIZES[size].chip} ${done ? "chip-done bg-yellow text-ink" : "surface"} ${dimmed ? "opacity-50" : ""}`}
                >
                    {label}
                </li>
            ))}
        </ul>
    );
}
