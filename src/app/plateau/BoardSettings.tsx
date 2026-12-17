"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { NameField } from "@/components/NameField";
import { SelectField } from "@/components/SelectField";
import { TEAMS } from "@/data/board";
import { useAction } from "@/hooks/useAction";
import {
    chooseTeam,
    joinBoardRoom,
    setBoardMode,
    setBoardRounds,
    setBoardTimer,
} from "@/lib/board";
import type { BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { randomNickname } from "@/lib/nicknames";

// Up to 8 people: teams of 2 by default, but a team can have 1 to 4 members.
export const TEAM_CHOICES = 4;

const MODE_OPTIONS = [
    { value: "teams", label: "En équipes" },
    { value: "solo", label: "Chacun pour soi (8 au plus)" },
];
const ROUND_OPTIONS = [2, 3, 4, 6, 8, 10].map((rounds) => ({
    value: rounds,
    label: `${rounds} tours`,
}));
const TIMER_OPTIONS = [20, 30, 45, 60].map((seconds) => ({
    value: seconds,
    label: `${seconds} secondes`,
}));

export type BoardSettingsValue = {
    solo: boolean;
    rounds: number;
    seconds: number;
};

// Same fields in the host setup form (kept on the phone) and in the lobby (saved at once).
export function BoardSettingsFields({
    value,
    onChange,
    busy = false,
}: {
    value: BoardSettingsValue;
    onChange: (change: Partial<BoardSettingsValue>) => void;
    busy?: boolean;
}) {
    return (
        <>
            <SelectField
                label="Mode de jeu"
                value={value.solo ? "solo" : "teams"}
                options={MODE_OPTIONS}
                pending={busy}
                onChange={(mode) => onChange({ solo: mode === "solo" })}
            />
            <SelectField
                label="Durée de la partie"
                value={value.rounds}
                options={ROUND_OPTIONS}
                pending={busy}
                onChange={(rounds) => onChange({ rounds })}
            />
            <SelectField
                label="Temps par question"
                value={value.seconds}
                options={TIMER_OPTIONS}
                pending={busy}
                onChange={(seconds) => onChange({ seconds })}
            />
        </>
    );
}

export function saveBoardSettings(
    room: BoardRoom,
    change: Partial<BoardSettingsValue>,
) {
    return Promise.all([
        change.solo !== undefined && setBoardMode(room, change.solo),
        change.rounds !== undefined && setBoardRounds(room, change.rounds),
        change.seconds !== undefined && setBoardTimer(room, change.seconds),
    ]);
}

const TEAM_OPTIONS = TEAMS.slice(0, TEAM_CHOICES).map(({ name }, i) => ({
    value: i + 1,
    label: name,
}));

// First phone to scan the TV's QR code: settings are kept here until "Créer la partie",
// then the TV shows the QR code for the other players.
export function BoardHostSetupForm({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const [name, setName] = useState("");
    const [team, setTeam] = useState(1);
    const [settings, setSettings] = useState<BoardSettingsValue>({
        solo: room.solo,
        rounds: room.rounds,
        seconds: room.timer_seconds,
    });
    const { run, busy, error } = useAction();
    const taken = players.map((player) => player.name);

    // Joining first makes this phone the host, allowed to save the settings.
    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        void run(async () => {
            await joinBoardRoom(room.id, name.trim() || randomNickname(taken));
            await Promise.all([
                saveBoardSettings(room, settings),
                !settings.solo && chooseTeam(room, team),
            ]);
        });
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">Vous êtes l&apos;hôte·sse</h1>
            <p className="text-ink-muted">
                Réglez la partie, puis créez-la : la TV affichera le QR code
                pour les autres joueur·euse·s.
            </p>
            <NameField value={name} onChange={setName} taken={taken} />
            <BoardSettingsFields
                value={settings}
                onChange={(change) =>
                    setSettings((current) => ({ ...current, ...change }))
                }
            />
            {!settings.solo && (
                <SelectField
                    label="Votre équipe"
                    value={team}
                    options={TEAM_OPTIONS}
                    onChange={setTeam}
                />
            )}
            <Button type="submit" pending={busy}>
                {busy ? "Création…" : "Créer la partie"}
            </Button>
            <ErrorMessage message={error} />
        </form>
    );
}
