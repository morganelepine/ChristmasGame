"use client";

import { useId } from "react";
import { useAction } from "@/hooks/useAction";
import { answerClaim } from "@/lib/room";
import type { Player } from "@/lib/types";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";

// Shown to the host and on the TV when someone wants their seat back from another device.
export function ClaimRequests({ players }: { players: Player[] }) {
    const titleId = useId();
    const { run, busy, error } = useAction();
    const claimed = players.filter((player) => player.claimed_by);

    return (
        // Stays mounted so that screen readers announce new requests; sr-only while empty
        // so it takes no room (and no gap) in the page's flex column.
        <div role="status" className={claimed.length ? undefined : "sr-only"}>
            {claimed.length > 0 && (
                <section
                    aria-labelledby={titleId}
                    className="surface flex flex-col gap-3 rounded-2xl p-4"
                >
                    <h2 id={titleId} className="text-xl">
                        Changement d&apos;appareil
                    </h2>
                    <ul className="flex flex-col gap-3">
                        {claimed.map((player) => (
                            <li key={player.id} className="flex flex-col gap-2">
                                <p>
                                    Un autre appareil veut jouer en tant que{" "}
                                    <strong>{player.name}</strong>.
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                    {[true, false].map((accept) => (
                                        <Button
                                            key={String(accept)}
                                            variant={
                                                accept ? "primary" : "secondary"
                                            }
                                            size="sm"
                                            pending={busy}
                                            onClick={() =>
                                                void run(() =>
                                                    answerClaim(
                                                        player.id,
                                                        accept,
                                                    ),
                                                )
                                            }
                                        >
                                            {accept ? "Accepter" : "Refuser"}
                                            <span className="sr-only">
                                                {" "}
                                                pour {player.name}
                                            </span>
                                        </Button>
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ul>
                    <ErrorMessage message={error} />
                </section>
            )}
        </div>
    );
}
