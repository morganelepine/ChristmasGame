import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { GAME_PATHS, type Game } from "@/lib/games";

// Button-styled link to a game's home page.
export function PlayLink({ game }: { game: Game }) {
    return (
        <Link
            href={GAME_PATHS[game].home}
            className={`${buttonClass("primary", "md")} inline-block min-w-48 text-center`}
        >
            Jouer
        </Link>
    );
}
