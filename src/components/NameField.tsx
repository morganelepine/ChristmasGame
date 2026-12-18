"use client";

import { randomNickname } from "@/lib/nicknames";
import { Button } from "./Button";
import { TextField } from "./TextField";

// Name input with a random nickname suggestion; taken names are never suggested.
export function NameField({
    value,
    onChange,
    taken,
}: {
    value: string;
    onChange: (name: string) => void;
    taken: string[];
}) {
    return (
        <div className="flex flex-col gap-3">
            <TextField
                label="Votre prénom"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                maxLength={30}
                enterKeyHint="go"
            />
            <Button
                variant="secondary"
                onClick={() => onChange(randomNickname(taken))}
            >
                Proposer un surnom
            </Button>
        </div>
    );
}
