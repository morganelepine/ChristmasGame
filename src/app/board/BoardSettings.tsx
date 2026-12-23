"use client";

import { useId, useState } from "react";
import { PENDING_CLASS } from "@/components/Button";
import { HostSetupFrame } from "@/components/HostSetupFrame";
import { SelectField } from "@/components/SelectField";
import { useAction } from "@/hooks/useAction";
import { usePlayedCards, type PlayedCards } from "@/hooks/usePlayedCards";
import {
    chooseTeam,
    joinBoardRoom,
    setBoardDeck,
    setBoardSettings,
} from "@/lib/board";
import {
    CARD_KINDS,
    dieKinds,
    SPACE_LABELS,
    type CardKind,
} from "@/data/board";
import { cardIdsOf } from "@/lib/boardRules";
import type { BoardPlayer, BoardRoom, SingleBoardGame } from "@/lib/boardTypes";
import { drawDeck } from "@/lib/random";
import { Term } from "@/app/HowToPlay";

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
    excluded_kinds: CardKind[];
    rounds: number;
    seconds: number;
};

function CardKindsField({
    excluded,
    onChange,
    busy,
}: {
    excluded: CardKind[];
    onChange: (change: Partial<BoardSettingsValue>) => void;
    busy: boolean;
}) {
    const hintId = useId();
    const toggle = (kind: CardKind) => {
        if (excluded.includes(kind)) {
            onChange({ excluded_kinds: excluded.filter((k) => k !== kind) });
            return;
        }
        onChange({
            excluded_kinds: [...excluded, kind],
            // Nothing would move the gifts any more.
            ...(kind === "fate" && { gifts: false }),
        });
    };
    return (
        <fieldset aria-describedby={hintId}>
            <legend className="font-semibold">Types de cartes</legend>
            <p id={hintId} className="text-sm text-ink-muted">
                Décochez ceux que vous ne voulez pas. Gardez au moins un jeu
                pour le dé.
            </p>
            <div className="grid grid-cols-2 gap-x-4">
                {CARD_KINDS.map((kind) => {
                    const checked = !excluded.includes(kind);
                    const lastOne =
                        checked &&
                        kind !== "fate" &&
                        dieKinds(excluded).length === 1;
                    return (
                        <label
                            key={kind}
                            className="flex min-h-11 items-center gap-3"
                        >
                            <input
                                type="checkbox"
                                checked={checked}
                                aria-disabled={busy || lastOne || undefined}
                                onChange={() => busy || lastOne || toggle(kind)}
                                className={`size-5 shrink-0 accent-red ${busy ? PENDING_CLASS : "aria-disabled:cursor-not-allowed aria-disabled:opacity-50"}`}
                            />
                            {SPACE_LABELS[kind]}
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}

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
            <CardKindsField
                excluded={value.excluded_kinds}
                onChange={onChange}
                busy={busy}
            />
            {/* Only the Coup du sort cards move the gifts. */}
            {!value.excluded_kinds.includes("fate") && (
                // The whole block toggles the box; only the title names it.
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
                                busy ||
                                onChange({ gifts: event.target.checked })
                            }
                            className={`size-5 shrink-0 accent-red ${PENDING_CLASS}`}
                        />
                        <span id={giftsHintId} className="text-ink-muted">
                            Chacun·e apporte un cadeau emballé, que les cartes
                            <Term>Coup du sort</Term> font circuler.
                        </span>
                    </span>
                </label>
            )}
        </div>
    );
}

// One update for all the changed fields.
export const saveBoardSettings = (
    room: BoardRoom,
    { seconds, ...change }: Partial<BoardSettingsValue>,
) =>
    setBoardSettings(
        room,
        seconds === undefined ? change : { ...change, timer_seconds: seconds },
    );

// Each group of fields in its own box: name and game settings (also in the lobby).
export const PANEL_CLASS = "rounded-2xl surface p-5 text-left";

// Games played without the board: a number of cards drawn at random (a list to tick would
// spoil the mimes, words and answers to the host, who plays too), and the time for Culture G.
export type SingleGameSettingsValue = { count: number; seconds: number };

const DEFAULT_COUNT = 10;

function countOptions(total: number) {
    const counts = [5, 10, 15, 20, 30].filter((count) => count < total);
    return [...counts, total].map((count) => ({
        value: count,
        label: count === total ? `Toutes (${total})` : `${count} cartes`,
    }));
}

export function singleGameSettings(
    room: BoardRoom & { game: SingleBoardGame },
): SingleGameSettingsValue {
    const total = cardIdsOf(room.game).length;
    return {
        count: room.deck.length || Math.min(DEFAULT_COUNT, total),
        seconds: room.timer_seconds,
    };
}

// Cards not played yet on this phone come first, as in the card games.
export function saveSingleGameSettings(
    room: BoardRoom & { game: SingleBoardGame },
    { count, seconds }: Partial<SingleGameSettingsValue>,
    played: PlayedCards,
) {
    return Promise.all([
        count !== undefined &&
            setBoardDeck(
                room,
                drawDeck(
                    cardIdsOf(room.game),
                    count,
                    new Set(Object.keys(played)),
                ),
            ),
        seconds !== undefined &&
            setBoardSettings(room, { timer_seconds: seconds }),
    ]);
}

export function SingleGameSettingsFields({
    game,
    value,
    onChange,
    busy = false,
}: {
    game: SingleBoardGame;
    value: SingleGameSettingsValue;
    onChange: (change: Partial<SingleGameSettingsValue>) => void;
    busy?: boolean;
}) {
    return (
        <div className="flex flex-col gap-4">
            <SelectField
                label="Nombre de cartes"
                hint={
                    game === "mime" || game === "list"
                        ? "Chacun·e joue à son tour : un multiple du nombre de joueur·euse·s fait jouer tout le monde autant."
                        : "Les cartes jamais jouées sur ce téléphone passent en premier."
                }
                value={value.count}
                options={countOptions(cardIdsOf(game).length)}
                pending={busy}
                onChange={(count) => onChange({ count })}
            />
            {game === "quiz" && (
                <SelectField
                    label="Temps par question"
                    value={value.seconds}
                    options={TIMER_OPTIONS}
                    pending={busy}
                    onChange={(seconds) => onChange({ seconds })}
                />
            )}
        </div>
    );
}

export function BoardHostSetupForm({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    if (room.game !== "board")
        return (
            <SingleGameHostSetupForm
                room={{ ...room, game: room.game }}
                players={players}
            />
        );
    return <BoardGameHostSetupForm room={room} players={players} />;
}

function SingleGameHostSetupForm({
    room,
    players,
}: {
    room: BoardRoom & { game: SingleBoardGame };
    players: BoardPlayer[];
}) {
    const [settings, setSettings] = useState(() => singleGameSettings(room));
    const { played } = usePlayedCards();
    const action = useAction();

    return (
        <HostSetupFrame
            taken={players.map((player) => player.name)}
            create={async (name) => {
                await joinBoardRoom(room.id, name);
                await saveSingleGameSettings(room, settings, played);
            }}
            action={action}
            nameClassName={PANEL_CLASS}
        >
            <div className={PANEL_CLASS}>
                <SingleGameSettingsFields
                    game={room.game}
                    value={settings}
                    onChange={(change) =>
                        setSettings((current) => ({ ...current, ...change }))
                    }
                />
            </div>
        </HostSetupFrame>
    );
}

function BoardGameHostSetupForm({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const [settings, setSettings] = useState<BoardSettingsValue>({
        solo: room.solo,
        gifts: room.gifts,
        excluded_kinds: room.excluded_kinds,
        rounds: room.rounds,
        seconds: room.timer_seconds,
    });
    const action = useAction();

    return (
        <HostSetupFrame
            taken={players.map((player) => player.name)}
            create={async (name) => {
                await joinBoardRoom(room.id, name);
                await Promise.all([
                    saveBoardSettings(room, settings),
                    // Always the first team: the server renumbers teams 1..n at the
                    // start, so any other choice could rename the host's team.
                    !settings.solo && chooseTeam(room, 1),
                ]);
            }}
            action={action}
            nameClassName={PANEL_CLASS}
        >
            <div className={PANEL_CLASS}>
                <BoardSettingsFields
                    value={settings}
                    onChange={(change) =>
                        setSettings((current) => ({ ...current, ...change }))
                    }
                />
            </div>
        </HostSetupFrame>
    );
}
