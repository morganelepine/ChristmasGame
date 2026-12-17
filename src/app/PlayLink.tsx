import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";

export function PlayLink({
    href = "/jouer",
    children = "Jouer",
}: {
    href?: string;
    children?: ReactNode;
}) {
    return (
        <Link
            href={href}
            className={`${buttonClass("primary", "md")} inline-block min-w-48 text-center`}
        >
            {children}
        </Link>
    );
}
