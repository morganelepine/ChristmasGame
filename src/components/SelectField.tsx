import { useId } from "react";
import { PENDING_CLASS } from "./Button";
import { FIELD_CLASS, FieldHint, hintIdOf } from "./TextField";

export const PLACEHOLDER_OPTION = { value: "", label: "Choisir…" };

// Players' names, alphabetically, after the placeholder: the answer to pick must match them.
export const nameOptions = (players: { name: string }[]) => [
    PLACEHOLDER_OPTION,
    ...players
        .map((player) => player.name)
        .sort((a, b) => a.localeCompare(b, "fr"))
        .map((name) => ({ value: name, label: name })),
];

type Props<T extends string | number> = {
    label: string;
    hint?: string;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    // Ignores changes while an action runs, without dropping focus (see Button).
    pending?: boolean;
};

export function SelectField<T extends string | number>({
    label,
    hint,
    value,
    options,
    onChange,
    pending = false,
}: Props<T>) {
    const id = useId();
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="font-semibold">
                {label}
            </label>
            <FieldHint id={id} hint={hint} />
            <select
                id={id}
                value={value}
                aria-disabled={pending || undefined}
                aria-describedby={hint ? hintIdOf(id) : undefined}
                onChange={(event) =>
                    pending ||
                    onChange(options[event.target.selectedIndex].value)
                }
                className={`${FIELD_CLASS} ${PENDING_CLASS}`}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
