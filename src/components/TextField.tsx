import { useId, type ComponentProps } from "react";

type Props = ComponentProps<"input"> & {
    label?: string;
    hint?: string;
};

export const FIELD_CLASS =
    "min-h-12 rounded-xl border border-snow-300/40 bg-pine-950 px-4 text-lg text-snow-50 focus-visible:outline-3 focus-visible:outline-gold-300";

export const hintIdOf = (id: string) => `${id}-hint`;

export function FieldHint({ id, hint }: { id: string; hint?: string }) {
    if (!hint) return null;
    return (
        <p id={hintIdOf(id)} className="text-sm text-snow-300">
            {hint}
        </p>
    );
}

export function TextField({ label, hint, className = "", ...props }: Props) {
    const id = useId();
    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label htmlFor={id} className="font-semibold">
                    {label}
                </label>
            )}
            <FieldHint id={id} hint={hint} />
            <input
                id={id}
                aria-label={label ? undefined : props.placeholder}
                aria-describedby={hint ? hintIdOf(id) : undefined}
                autoComplete="off"
                className={`${FIELD_CLASS} placeholder:text-snow-300/70 disabled:opacity-60 ${className}`}
                {...props}
            />
        </div>
    );
}
