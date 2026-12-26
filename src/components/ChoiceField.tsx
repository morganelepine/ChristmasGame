import { useId } from "react";
import { FieldHint, hintIdOf } from "./TextField";

// Players' names, alphabetically: the answer to pick must match them.
export const nameOptions = (players: { name: string }[]) =>
    players
        .map((player) => player.name)
        .sort((a, b) => a.localeCompare(b, "fr"))
        .map((name) => ({ value: name, label: name }));

const LAYOUTS = {
    // Short labels, such as names.
    chips: { list: "flex-wrap justify-center", option: "rounded-full" },
    // Labels that can take several lines.
    list: { list: "flex-col", option: "rounded-2xl" },
} as const;

// Choices to tap, in place of a select: on iOS, a select's choice only counts once its
// picker is closed with « OK », which people miss.
export function ChoiceField<T extends string | number>({
    label,
    hint,
    value,
    options,
    onChange,
    layout = "chips",
    disabled = false,
}: {
    label: string;
    hint?: string;
    // null: nothing picked yet.
    value: T | null;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    layout?: keyof typeof LAYOUTS;
    disabled?: boolean;
}) {
    const id = useId();
    return (
        <fieldset
            disabled={disabled}
            aria-describedby={hint ? hintIdOf(id) : undefined}
            className="flex flex-col gap-1"
        >
            <legend className="mb-1 font-semibold">{label}</legend>
            <FieldHint id={id} hint={hint} />
            <div className={`mt-1 flex gap-2 ${LAYOUTS[layout].list}`}>
                {options.map((option) => (
                    <label
                        key={option.value}
                        className={`border border-ink-muted bg-white px-4 py-2 text-lg has-checked:border-accent has-checked:bg-yellow has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${LAYOUTS[layout].option} ${disabled ? "cursor-not-allowed not-has-checked:opacity-50" : "cursor-pointer hover:bg-cream"}`}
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
