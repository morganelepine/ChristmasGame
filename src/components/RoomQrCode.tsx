"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

// forHost: shown before the host has joined, without the URL so guests can't join first.
// path: the phone page of the game ("/play" for the card game, "/plateau/play" for the board).
export function RoomQrCode({
    code,
    forHost = false,
    path = "/play",
}: {
    code: string;
    forHost?: boolean;
    path?: string;
}) {
    const [qr, setQr] = useState<{ url: string; image: string } | null>(null);

    useEffect(() => {
        const url = `${window.location.origin}${path}/${code}`;
        let cancelled = false;
        void QRCode.toDataURL(url, { width: 320, margin: 2 }).then((image) => {
            if (!cancelled) setQr({ url, image });
        });
        return () => {
            cancelled = true;
        };
    }, [code, path]);

    if (!qr)
        return (
            <div className="size-80 rounded-2xl bg-snow-50/10" aria-hidden />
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
                className="rounded-2xl"
            />
            {!forHost && (
                <figcaption className="text-xl text-snow-300">
                    {qr.url.replace(/^https?:\/\//, "")}
                </figcaption>
            )}
        </figure>
    );
}
