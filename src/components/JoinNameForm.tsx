"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { useAction } from "@/hooks/useAction";
import { chosenName } from "@/lib/nicknames";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { NameField } from "./NameField";

type Props = {
    code: string;
    taken: string[];
    join: (name: string) => Promise<unknown>;
    // Owned by the parent so that its extra actions (children) share the busy state.
    action: ReturnType<typeof useAction>;
    children?: ReactNode;
};

// Join a game under a name, or a free nickname when left empty (both games).
export function JoinNameForm({ code, taken, join, action, children }: Props) {
    const [name, setName] = useState("");
    const { run, busy, error } = action;

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        void run(() => join(chosenName(name, taken)));
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">
                Rejoindre la partie « {code} »
            </h1>
            <NameField value={name} onChange={setName} taken={taken} />
            <Button type="submit" pending={busy}>
                {busy ? "Connexion…" : "Rejoindre"}
            </Button>
            <ErrorMessage message={error} />
            {children}
        </form>
    );
}
