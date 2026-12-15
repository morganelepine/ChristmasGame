import Link from "next/link";
import type { ReactNode } from "react";

export function TextLink({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    return (
        <Link
            href={href}
            className="rounded font-semibold text-gold-300 underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-gold-300"
        >
            {children}
        </Link>
    );
}
