"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import { Button } from "@/components/Button";

type Props = {
    src: StaticImageData;
    alt: string;
    sizes: string;
    // Position and size of the thumbnail.
    className?: string;
    imageClassName?: string;
    loading?: "eager" | "lazy";
};

// Thumbnail that opens full screen. The native dialog handles Escape, the focus trap
// and giving focus back to the thumbnail.
export function ZoomableImage({
    src,
    alt,
    sizes,
    className = "",
    imageClassName = "",
    loading,
}: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const landscape = src.width > src.height;

    return (
        <>
            <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => dialogRef.current?.showModal()}
                className={`block cursor-zoom-in overflow-hidden rounded-xl border border-snow-50/30 transition-colors hover:border-gold-300 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-300 ${className}`}
            >
                <span className="sr-only">Agrandir l&apos;image : </span>
                <Image
                    src={src}
                    alt={alt}
                    sizes={sizes}
                    loading={loading}
                    className={`w-full ${imageClassName}`}
                />
            </button>
            {/* A click anywhere closes it, including on the button. */}
            <dialog
                ref={dialogRef}
                aria-label={alt}
                onClick={() => dialogRef.current?.close()}
                className="m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out bg-pine-950/95 p-4 text-snow-50 open:flex open:flex-col open:gap-4"
            >
                <Button variant="secondary" size="sm" className="self-end px-5">
                    Fermer
                </Button>
                {/* TV screenshots stay wider than a phone so their text is readable: swipe to pan. */}
                <div className="flex min-h-0 flex-1 overflow-auto overscroll-contain">
                    <Image
                        src={src}
                        alt=""
                        sizes={
                            landscape
                                ? "(min-width: 768px) 100vw, 768px"
                                : "480px"
                        }
                        className={`m-auto rounded-xl border border-snow-50/30 ${landscape ? "w-192 max-w-none md:h-auto md:max-h-full md:w-auto md:max-w-full" : "max-h-full w-auto"}`}
                    />
                </div>
            </dialog>
        </>
    );
}
