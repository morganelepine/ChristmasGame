"use client";

import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
} from "react";
import { Button } from "@/components/Button";
import { CardPrompt } from "@/components/CardPrompt";
import { Countdown } from "@/components/Countdown";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextField } from "@/components/TextField";
import { useAction } from "@/hooks/useAction";
import { useSecondsLeft } from "@/hooks/useServerClock";
import { submitAnswer } from "@/lib/room";
import type { Answer, Player, Room } from "@/lib/types";

type Props = {
    room: Room;
    me: Player;
    players: Player[];
    answers: Answer[];
    offset: number;
};

const MAX_LENGTH = 60;

export function AnswerForm({ room, me, players, answers, offset }: Props) {
    const [most, setMost] = useState("");
    const [least, setLeast] = useState("");
    const { run, busy, error } = useAction();
    const secondsLeft = useSecondsLeft(room.round_ends_at, offset);
    const myAnswer = answers.find((answer) => answer.player_id === me.id);
    const timeUp = secondsLeft === 0;

    const leastRef = useRef<HTMLInputElement>(null);
    const lockedRef = useRef<HTMLDivElement>(null);
    const hasAnswered = Boolean(myAnswer);

    // The form (and its focused button) disappears once sent: keep focus on the result.
    useEffect(() => {
        if (hasAnswered && document.activeElement === document.body) {
            lockedRef.current?.focus();
        }
    }, [hasAnswered]);

    // Enter (the keyboard's "Next"/"OK" key) must never submit: answers are final once sent.
    const onMostKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        leastRef.current?.focus();
    };
    const onLeastKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        event.currentTarget.blur();
    };

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        void run(() => submitAnswer(room, me.id, most, least));
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col items-center gap-4 text-center">
                <Countdown
                    endsAt={room.round_ends_at}
                    offset={offset}
                    size="phone"
                />
                <CardPrompt room={room} size="phone" showLabel={false} />
            </div>

            {myAnswer ? (
                <div
                    ref={lockedRef}
                    tabIndex={-1}
                    className="flex flex-col gap-3 rounded-2xl surface p-5 focus:outline-none"
                >
                    <p className="font-semibold text-gold-300">
                        Réponses verrouillées
                    </p>
                    <p>
                        Le plus cité : <strong>{myAnswer.most || "—"}</strong>
                    </p>
                    <p>
                        Le moins cité : <strong>{myAnswer.least || "—"}</strong>
                    </p>
                    <p className="text-snow-300">
                        En attente des autres ({answers.length}/{players.length}
                        )…
                    </p>
                </div>
            ) : timeUp ? (
                <p className="rounded-2xl surface p-5 text-lg">
                    Temps écoulé : pas de réponse pour cette carte.
                </p>
            ) : (
                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <TextField
                        label="Le plus cité"
                        hint="La réponse que la majorité va donner."
                        value={most}
                        onChange={(event) => setMost(event.target.value)}
                        maxLength={MAX_LENGTH}
                        enterKeyHint="next"
                        onKeyDown={onMostKeyDown}
                    />
                    <TextField
                        label="Le moins cité"
                        hint="Une réponse valable que personne d'autre ne donnera."
                        value={least}
                        onChange={(event) => setLeast(event.target.value)}
                        maxLength={MAX_LENGTH}
                        enterKeyHint="done"
                        onKeyDown={onLeastKeyDown}
                        ref={leastRef}
                    />
                    <Button type="submit" pending={busy}>
                        {busy ? "Envoi…" : "Valider mes réponses"}
                    </Button>
                    <p className="text-sm text-snow-300">
                        Une fois validées, les réponses ne peuvent plus être
                        modifiées.
                    </p>
                    <ErrorMessage message={error} />
                </form>
            )}
        </div>
    );
}
