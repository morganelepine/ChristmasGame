import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
    primary: "bg-berry-500 text-white hover:bg-berry-600",
    secondary:
        "border border-snow-300/40 bg-pine-800 text-snow-50 hover:bg-pine-700",
} as const;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof VARIANTS;
};

export function Button({
    variant = "primary",
    className = "",
    type = "button",
    ...props
}: Props) {
    return (
        <button
            type={type}
            className={`min-h-12 rounded-full px-6 py-3 text-lg font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-300 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
            {...props}
        />
    );
}
