import Link from "next/link";
import { buttonClass } from "@/components/Button";

export function PlayLink() {
    return (
        <Link
            href="/jouer"
            className={`${buttonClass("primary", "md")} inline-block min-w-48 text-center`}
        >
            Jouer
        </Link>
    );
}
