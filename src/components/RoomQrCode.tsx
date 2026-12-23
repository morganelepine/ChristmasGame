"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { roomPath, type Game } from "@/lib/games";

// forHost: shown before the host has joined, without the URL so guests can't join first.
export function RoomQrCode({
    game,
    code,
    forHost = false,
}: {
    game: Game;
    code: string;
    forHost?: boolean;
}) {
    const [qr, setQr] = useState<{ url: string; image: string } | null>(null);

    useEffect(() => {
        const url = `${window.location.origin}${roomPath(game, "play", code)}`;
        let cancelled = false;
        void QRCode.toDataURL(url, { width: 320, margin: 2 }).then((image) => {
            if (!cancelled) setQr({ url, image });
        });
        return () => {
            cancelled = true;
        };
    }, [game, code]);

    if (!qr)
        return (
            <div
                className="aspect-square w-80 max-w-full rounded-2xl bg-ink/10"
                aria-hidden
            />
        );
    return (
        <figure className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL, nothing for next/image to optimize */}
            <img
                src={qr.image}
                alt={
                    forHost
                        ? "QR code réservé à l'hôte·sse"
                        : `QR code pour rejoindre la partie : ${qr.url}`
                }
                width={320}
                height={320}
                className="h-auto max-w-full rounded-2xl"
            />
            {!forHost && (
                <figcaption className="text-xl text-ink-muted">
                    {qr.url.replace(/^https?:\/\//, "")}
                </figcaption>
            )}
        </figure>
    );
}
