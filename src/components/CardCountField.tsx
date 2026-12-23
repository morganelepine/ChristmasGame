import { SelectField } from "./SelectField";

// Games played alone draw this many cards at random: a list to tick would spoil the
// cards to the host, who plays too.
const DEFAULT_COUNT = 10;

export const defaultCardCount = (total: number) =>
    Math.min(DEFAULT_COUNT, total);

function countOptions(total: number) {
    const counts = [5, 10, 15, 20, 30].filter((count) => count < total);
    return [...counts, total].map((count) => ({
        value: count,
        label: count === total ? `Toutes (${total})` : `${count} cartes`,
    }));
}

export function CardCountField({
    total,
    value,
    onChange,
    hint = "Les cartes jamais jouées sur ce téléphone passent en premier.",
    pending,
}: {
    total: number;
    value: number;
    onChange: (count: number) => void;
    hint?: string;
    pending?: boolean;
}) {
    return (
        <SelectField
            label="Nombre de cartes"
            hint={hint}
            value={value}
            options={countOptions(total)}
            pending={pending}
            onChange={onChange}
        />
    );
}
