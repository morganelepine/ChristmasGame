import { useId, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
    label?: string;
    hint?: string;
};

export function TextField({ label, hint, className = "", ...props }: Props) {
    const id = useId();
    const hintId = `${id}-hint`;
    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label htmlFor={id} className="font-semibold">
                    {label}
                </label>
            )}
            {hint && (
                <p id={hintId} className="text-sm text-snow-300">
                    {hint}
                </p>
            )}
            <input
                id={id}
                aria-label={label ? undefined : props.placeholder}
                aria-describedby={hint ? hintId : undefined}
                autoComplete="off"
                className={`min-h-12 rounded-xl border border-snow-300/40 bg-pine-950 px-4 text-lg text-snow-50 placeholder:text-snow-300/70 focus-visible:outline-3 focus-visible:outline-gold-300 disabled:opacity-60 ${className}`}
                {...props}
            />
        </div>
    );
}
