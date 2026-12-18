// Decorative band of small squares in the board's space colours, along the top of a page.
export function ColorStrip({ className = "" }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={`color-strip m-1 h-3 shrink-0 ${className}`}
        />
    );
}
