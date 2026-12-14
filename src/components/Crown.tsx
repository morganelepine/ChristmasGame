export function Crown({ className = "" }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 64 48" className={className}>
            <path
                d="M4 14 L18 28 L32 6 L46 28 L60 14 L54 42 H10 Z"
                fill="#f3c969"
                stroke="#b8902f"
                strokeWidth="2"
                strokeLinejoin="round"
            />
            <circle cx="4" cy="14" r="4" fill="#f3c969" />
            <circle cx="32" cy="6" r="4" fill="#f3c969" />
            <circle cx="60" cy="14" r="4" fill="#f3c969" />
            <circle cx="32" cy="32" r="4" fill="#d6334a" />
        </svg>
    );
}
