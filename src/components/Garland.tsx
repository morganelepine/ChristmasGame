const BULBS = 24;
const PHONE_BULBS = 12;
const COLORS = [
    "text-berry-500 bg-berry-500",
    "text-gold-300 bg-gold-300",
    "text-snow-50 bg-snow-50",
];

// String of lights along the top of the page: each bulb hangs at the bottom of its own arc of wire.
export function Garland() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 flex"
        >
            {Array.from({ length: BULBS }, (_, index) => (
                <div
                    key={index}
                    className={`relative h-9 flex-1 ${index < PHONE_BULBS ? "" : "max-md:hidden"}`}
                >
                    <div className="absolute inset-x-0 -top-3 h-8 rounded-b-full border-b-2 border-pine-700" />
                    <span
                        className={`garland-bulb absolute top-5 left-1/2 block h-4 w-3 -translate-x-1/2 rounded-b-full ${COLORS[index % COLORS.length]}`}
                        style={{ animationDelay: `${(index % 2) * 0.8}s` }}
                    />
                </div>
            ))}
        </div>
    );
}
