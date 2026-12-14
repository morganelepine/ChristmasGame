import { useId } from "react";
import { PENDING_CLASS } from "./Button";

type Props = {
    label: string;
    value: number;
    options: { value: number; label: string }[];
    onChange: (value: number) => void;
    // Ignores changes while an action runs, without dropping focus (see Button).
    pending?: boolean;
};

export function SelectField({
    label,
    value,
    options,
    onChange,
    pending = false,
}: Props) {
    const id = useId();
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="font-semibold">
                {label}
            </label>
            <select
                id={id}
                value={value}
                aria-disabled={pending || undefined}
                onChange={(event) =>
                    pending || onChange(Number(event.target.value))
                }
                className={`min-h-12 rounded-xl border border-snow-300/40 bg-pine-950 px-4 text-lg text-snow-50 focus-visible:outline-3 focus-visible:outline-gold-300 ${PENDING_CLASS}`}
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
