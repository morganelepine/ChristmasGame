import type { ReactNode } from "react";

// What you need to play, under the play button of each game page.
export function SetupList({ players }: { players: ReactNode }) {
    return (
        <ul className="list-disc pl-5 text-ink-muted marker:text-accent">
            <li>Un téléphone par personne et un grand écran commun</li>
            <li>{players}</li>
            <li>Pas de compte, rien à installer</li>
        </ul>
    );
}
