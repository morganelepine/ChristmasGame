"use client";

import { useId, useState, type FormEvent } from "react";
import { Button, PENDING_CLASS } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { NameField } from "@/components/NameField";
import { SelectField } from "@/components/SelectField";
import { useAction } from "@/hooks/useAction";
import {
    chooseTeam,
    joinBoardRoom,
    setBoardGifts,
    setBoardMode,
    setBoardRounds,
    setBoardTimer,
} from "@/lib/board";
import type { BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { randomNickname } from "@/lib/nicknames";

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
    gifts: boolean;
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
    const giftsTitleId = useId();
    const giftsHintId = useId();
    return (
        <div className="flex flex-col gap-4">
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
            {/* The whole block toggles the box; only the title names it. */}
            <label className="flex flex-col gap-1 text-left">
                <span id={giftsTitleId} className="font-semibold">
                    Échanger des cadeaux
                </span>
                <span className="flex min-h-11 items-center gap-3">
                    <input
                        type="checkbox"
                        checked={value.gifts}
                        aria-labelledby={giftsTitleId}
                        aria-describedby={giftsHintId}
                        aria-disabled={busy || undefined}
                        onChange={(event) =>
                            busy || onChange({ gifts: event.target.checked })
                        }
                        className={`size-5 shrink-0 accent-red ${PENDING_CLASS}`}
                    />
                    <span id={giftsHintId} className="text-ink-muted">
                        Chacun·e apporte un cadeau emballé, que les cartes Coup
                        du sort font circuler.
                    </span>
                </span>
            </label>
        </div>
    );
}

export function saveBoardSettings(
    room: BoardRoom,
    change: Partial<BoardSettingsValue>,
) {
    return Promise.all([
        change.solo !== undefined && setBoardMode(room, change.solo),
        change.gifts !== undefined && setBoardGifts(room, change.gifts),
        change.rounds !== undefined && setBoardRounds(room, change.rounds),
        change.seconds !== undefined && setBoardTimer(room, change.seconds),
    ]);
}

// Each group of fields in its own box: name and game settings (also in the lobby).
export const PANEL_CLASS = "rounded-2xl surface p-5 text-left";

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
    const [settings, setSettings] = useState<BoardSettingsValue>({
        solo: room.solo,
        gifts: room.gifts,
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
                // Always the first team: the server renumbers teams 1..n at the
                // start, so any other choice could rename the host's team.
                !settings.solo && chooseTeam(room, 1),
            ]);
        });
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">Vous êtes l&apos;hôte·sse</h1>
            <p className="text-ink-muted">
                Réglez la partie, puis créez-la : l&apos;écran principal
                affichera ensuite le QR code pour les autres joueur·euse·s.
            </p>
            <div className={PANEL_CLASS}>
                <NameField value={name} onChange={setName} taken={taken} />
            </div>
            <div className={PANEL_CLASS}>
                <BoardSettingsFields
                    value={settings}
                    onChange={(change) =>
                        setSettings((current) => ({ ...current, ...change }))
                    }
                />
            </div>
            <Button type="submit" pending={busy} className="mt-2">
                {busy ? "Création…" : "Créer la partie"}
            </Button>
            <ErrorMessage message={error} />
        </form>
    );
}
