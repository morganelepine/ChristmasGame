import { Button } from "./Button";

// For the host, in both games: ends the game after a confirmation.
export function EndGameButton({
    busy,
    onEnd,
}: {
    busy: boolean;
    onEnd: () => void;
}) {
    return (
        <Button
            variant="secondary"
            pending={busy}
            onClick={() => {
                if (
                    window.confirm(
                        "Terminer la partie et afficher le classement ?",
                    )
                )
                    onEnd();
            }}
        >
            Terminer la partie
        </Button>
    );
}
