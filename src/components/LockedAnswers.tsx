import type { ReactNode, Ref } from "react";
import type { Column } from "@/lib/scoring";

type Props = {
    title: string;
    labels: Record<Column, { title: string }>;
    answer: Record<Column, string>;
    // Given when focus must move here once the form that sent the answer is gone.
    ref?: Ref<HTMLDivElement>;
    children?: ReactNode;
};

// Answers sent from this phone, which can no longer be changed (both games).
export function LockedAnswers({ title, labels, answer, ref, children }: Props) {
    return (
        <div
            ref={ref}
            tabIndex={ref ? -1 : undefined}
            className="flex flex-col gap-2 rounded-2xl surface p-5 focus:outline-none"
        >
            <p className="font-semibold text-accent">{title}</p>
            {(["most", "least"] as const).map((column) => (
                <p key={column}>
                    {labels[column].title} :{" "}
                    <strong>{answer[column] || "—"}</strong>
                </p>
            ))}
            {children}
        </div>
    );
}
