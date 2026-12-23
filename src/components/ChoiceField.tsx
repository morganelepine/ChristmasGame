import { useId } from "react";
import { FieldHint, hintIdOf } from "./TextField";

// Players' names, alphabetically: the answer to pick must match them.
export const nameOptions = (players: { name: string }[]) =>
    players
        .map((player) => player.name)
        .sort((a, b) => a.localeCompare(b, "fr"))
        .map((name) => ({ value: name, label: name }));

// Names to tap, in place of a select: on iOS, a select's choice only counts once its
// picker is closed with « OK », which people miss.
export function ChoiceField<T extends string>({
    label,
    hint,
    value,
    options,
    onChange,
}: {
    label: string;
    hint?: string;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
}) {
    const id = useId();
    return (
        <fieldset
            aria-describedby={hint ? hintIdOf(id) : undefined}
            className="flex flex-col gap-1"
        >
            <legend className="mb-1 font-semibold">{label}</legend>
            <FieldHint id={id} hint={hint} />
            <div className="mt-1 flex flex-wrap justify-center gap-2">
                {options.map((option) => (
                    <label
                        key={option.value}
                        className="cursor-pointer rounded-full border border-ink-muted bg-white px-4 py-2 text-lg hover:bg-cream has-checked:border-accent has-checked:bg-yellow has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                    >
                        <input
                            type="radio"
                            name={id}
                            value={option.value}
                            checked={value === option.value}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        {option.label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
