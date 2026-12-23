"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { useAction } from "@/hooks/useAction";
import { chosenName } from "@/lib/nicknames";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { NameField } from "./NameField";

type Props = {
    taken: string[];
    // Joins under this name, then saves the settings: joining first makes this
    // phone the host, allowed to save them.
    create: (name: string) => Promise<unknown>;
    // Owned by the parent so that its settings fields share the busy state.
    action: ReturnType<typeof useAction>;
    canCreate?: boolean;
    nameClassName?: string;
    // false: this phone shows the QR code itself.
    sharedScreen?: boolean;
    // The game's settings, kept on the phone until "Créer la partie".
    children: ReactNode;
};

// First phone to scan the shared screen's QR code, in both games; the shared screen
// then shows the QR code for the other players.
export function HostSetupFrame({
    taken,
    create,
    action,
    canCreate = true,
    nameClassName,
    sharedScreen = true,
    children,
}: Props) {
    const [name, setName] = useState("");
    const { run, busy, error } = action;

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        void run(() => create(chosenName(name, taken)));
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">Vous êtes l&apos;hôte·sse</h1>
            <p className="text-ink-muted">
                Réglez la partie, puis créez-la :{" "}
                {sharedScreen ? "l'écran partagé" : "ce téléphone"} affichera
                ensuite le QR code pour les autres joueur·euse·s.
            </p>
            <div className={nameClassName}>
                <NameField value={name} onChange={setName} taken={taken} />
            </div>
            {children}
            <Button type="submit" pending={busy} disabled={!canCreate}>
                {busy ? "Création…" : "Créer la partie"}
            </Button>
            <ErrorMessage message={error} />
        </form>
    );
}
