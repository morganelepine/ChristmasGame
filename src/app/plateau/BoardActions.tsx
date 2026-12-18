"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { RoomCodeForm } from "@/components/RoomCodeForm";
import { useAction } from "@/hooks/useAction";
import { createBoardRoom } from "@/lib/board";

export function BoardActions() {
    const router = useRouter();
    const { run, busy, error } = useAction();

    const onCreate = () =>
        void run(async () =>
            router.push(`/plateau/tv/${(await createBoardRoom()).code}`),
        );

    return (
        <div className="grid w-full gap-8 md:grid-cols-2 md:gap-12">
            <RoomCodeForm playPath="/plateau/play" />

            <div className="flex flex-col gap-3 border-t border-ink/15 pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-12">
                <p className="text-ink-muted">
                    Sur l&apos;écran partagé (TV, ordinateur) :
                </p>
                <Button variant="secondary" pending={busy} onClick={onCreate}>
                    {busy ? "Création…" : "Créer une partie"}
                </Button>
                <ErrorMessage message={error} />
            </div>
        </div>
    );
}
