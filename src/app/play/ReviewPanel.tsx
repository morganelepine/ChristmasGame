"use client";

import { useId, useState } from "react";
import { Button, PENDING_CLASS } from "@/components/Button";
import { updateReview } from "@/lib/room";
import {
    listReviewItems,
    mergeKeys,
    toggleRejected,
    type Column,
} from "@/lib/scoring";
import type { Answer, Room } from "@/lib/types";

const COLUMN_TITLES: Record<Column, string> = {
    most: "Le plus cité",
    least: "Le moins cité",
};

type Props = {
    room: Room;
    answers: Answer[];
    run: (action: () => Promise<unknown>) => Promise<boolean>;
    busy: boolean;
};

function ColumnReview({
    column,
    room,
    answers,
    run,
    busy,
}: Props & { column: Column }) {
    const [selected, setSelected] = useState<string[]>([]);
    const titleId = useId();
    const items = listReviewItems(answers, room, column);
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
        const merges = mergeKeys(room.merges, validSelection);
        if (await run(() => updateReview(room, { merges }))) setSelected([]);
    };

    if (items.length === 0) return null;

    return (
        <section
            aria-labelledby={titleId}
            className="flex flex-col gap-2 border-t border-snow-300/20 pt-3"
        >
            <h4 id={titleId} className="font-display text-2xl text-gold-300">
                {COLUMN_TITLES[column]}
            </h4>
            <ul className="flex flex-col gap-1">
                {items.map((item) => (
                    <li key={item.key} className="flex items-center gap-2">
                        <label className="flex min-h-11 flex-1 items-center gap-3 rounded-lg px-2 hover:bg-pine-700">
                            <input
                                type="checkbox"
                                className="size-5 accent-gold-300"
                                checked={validSelection.includes(item.key)}
                                onChange={() => toggleSelected(item.key)}
                            />
                            <span
                                className={
                                    item.rejected
                                        ? "text-snow-300 line-through"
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
                                    updateReview(room, {
                                        rejected: toggleRejected(
                                            room,
                                            item.key,
                                        ),
                                    }),
                                )
                            }
                            className={`min-h-11 rounded-full px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-gold-300 ${PENDING_CLASS} ${item.rejected ? "bg-berry-500 text-white" : "border border-snow-300/40"}`}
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
    const { room, run, busy } = props;
    const titleId = useId();
    const hasChanges =
        Object.keys(room.merges).length > 0 || room.rejected.length > 0;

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
            <p className="text-sm text-snow-300">
                Cochez les réponses qui veulent dire la même chose pour les
                fusionner. Refusez celles qui ne répondent pas à la question :
                elles rapportent 0 point.
            </p>
            <ColumnReview column="most" {...props} />
            <ColumnReview column="least" {...props} />
            {hasChanges && (
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() =>
                        void run(() =>
                            updateReview(room, { merges: {}, rejected: [] }),
                        )
                    }
                >
                    Tout réinitialiser
                </Button>
            )}
        </div>
    );
}
