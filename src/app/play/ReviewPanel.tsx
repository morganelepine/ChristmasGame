"use client";

import { useId, useState } from "react";
import { Button, PENDING_CLASS } from "@/components/Button";
import { COLUMN_LABELS } from "@/data/cards";
import {
    listReviewItems,
    mergeKeys,
    toggleRejected,
    type Column,
    type Review,
} from "@/lib/scoring";
import type { Answer } from "@/lib/types";

// Shared by the card game and the board game: each saves the review in its own table.
type Props = {
    review: Review;
    onChange: (review: Partial<Review>) => Promise<unknown>;
    answers: Answer[];
    run: (action: () => Promise<unknown>) => Promise<boolean>;
    busy: boolean;
};

function ColumnReview({
    column,
    review,
    onChange,
    answers,
    run,
    busy,
}: Props & { column: Column }) {
    const [selected, setSelected] = useState<string[]>([]);
    const titleId = useId();
    const items = listReviewItems(answers, review, column);
    const validSelection = selected.filter((key) =>
        items.some((item) => item.key === key),
    );

    const toggleSelected = (key: string) =>
        setSelected((current) =>
            current.includes(key)
                ? current.filter((k) => k !== key)
                : [...current, key],
        );

    const merge = async () => {
        const merges = mergeKeys(review.merges, validSelection);
        if (await run(() => onChange({ merges }))) setSelected([]);
    };

    if (items.length === 0) return null;

    return (
        <section
            aria-labelledby={titleId}
            className="flex flex-col gap-2 border-t border-ink/15 pt-3"
        >
            <h4 id={titleId} className="font-display text-2xl text-accent">
                {COLUMN_LABELS.common[column].title}
            </h4>
            <ul className="flex flex-col gap-1">
                {items.map((item) => (
                    <li key={item.key} className="flex items-center gap-2">
                        <label className="flex min-h-11 flex-1 items-center gap-3 rounded-lg px-2 hover:bg-cream">
                            <input
                                type="checkbox"
                                className="size-5 accent-red"
                                checked={validSelection.includes(item.key)}
                                onChange={() => toggleSelected(item.key)}
                            />
                            <span
                                className={
                                    item.rejected
                                        ? "text-ink-muted line-through"
                                        : undefined
                                }
                            >
                                {item.label}
                            </span>
                        </label>
                        <button
                            type="button"
                            aria-pressed={item.rejected}
                            aria-disabled={busy || undefined}
                            onClick={() =>
                                busy ||
                                void run(() =>
                                    onChange({
                                        rejected: toggleRejected(
                                            review,
                                            item.key,
                                        ),
                                    }),
                                )
                            }
                            className={`min-h-11 rounded-full px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-accent ${PENDING_CLASS} ${item.rejected ? "bg-red text-white" : "border border-ink-muted"}`}
                        >
                            {item.rejected && <span aria-hidden>✓ </span>}
                            Refuser
                            <span className="sr-only"> « {item.label} »</span>
                        </button>
                    </li>
                ))}
            </ul>
            {items.length > 1 && (
                <Button
                    variant="secondary"
                    disabled={validSelection.length < 2}
                    pending={busy}
                    onClick={() => void merge()}
                >
                    Fusionner ({validSelection.length})
                </Button>
            )}
        </section>
    );
}

export function ReviewPanel(props: Props) {
    const { review, onChange, run, busy } = props;
    const titleId = useId();
    const hasChanges =
        Object.keys(review.merges).length > 0 || review.rejected.length > 0;

    if (props.answers.length === 0) return null;

    return (
        <div
            role="group"
            aria-labelledby={titleId}
            className="flex flex-col gap-3 rounded-2xl surface p-4"
        >
            <h3 id={titleId} className="text-xl">
                Vérifier les réponses
            </h3>
            <p className="text-sm text-ink-muted">
                Cochez les réponses qui veulent dire la même chose pour les
                fusionner. Refusez celles qui ne répondent pas à la question.
            </p>
            <ColumnReview column="most" {...props} />
            <ColumnReview column="least" {...props} />
            {hasChanges && (
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() =>
                        void run(() => onChange({ merges: {}, rejected: [] }))
                    }
                >
                    Tout réinitialiser
                </Button>
            )}
        </div>
    );
}
