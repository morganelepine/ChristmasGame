import type { ButtonHTMLAttributes, MouseEvent } from "react";

const VARIANTS = {
    primary: "bg-berry-500 text-white hover:bg-berry-600",
    secondary:
        "border border-snow-300/40 bg-pine-800 text-snow-50 hover:bg-pine-700",
} as const;

const SIZES = {
    md: "min-h-12 px-6 py-3 text-lg",
    sm: "min-h-11 px-2 py-2 text-base",
} as const;

// Shared by Button and the other controls that ignore input while an action runs.
export const PENDING_CLASS =
    "aria-disabled:cursor-wait aria-disabled:opacity-50";

// Also used by links that look like buttons.
export const buttonClass = (
    variant: keyof typeof VARIANTS,
    size: keyof typeof SIZES,
) =>
    `rounded-full font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-300 ${SIZES[size]} ${VARIANTS[variant]}`;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof VARIANTS;
    size?: keyof typeof SIZES;
    // While an action runs: inert but still focusable. A native `disabled`
    // would drop keyboard / screen reader focus back to the top of the page.
    pending?: boolean;
};

export function Button({
    variant = "primary",
    size = "md",
    className = "",
    type = "button",
    pending = false,
    onClick,
    ...props
}: Props) {
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        if (pending) event.preventDefault();
        else onClick?.(event);
    };
    return (
        <button
            type={type}
            aria-disabled={pending || undefined}
            onClick={handleClick}
            className={`${buttonClass(variant, size)} disabled:cursor-not-allowed disabled:opacity-50 ${PENDING_CLASS} ${className}`}
            {...props}
        />
    );
}
