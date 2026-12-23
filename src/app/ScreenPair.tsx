import type { StaticImageData } from "next/image";
import { ZoomableImage } from "./ZoomableImage";

// Phone screenshots are cropped to their top, where the action is.
export const PHONE_CROP = "aspect-[5/8] object-cover object-top";

export type PhoneShot = { src: StaticImageData; alt: string };

// Two phone screenshots side by side, the second one lower, for the games played on phones.
export function PhonePair({
    shots,
    eager = false,
}: {
    shots: [PhoneShot, PhoneShot];
    eager?: boolean;
}) {
    return (
        <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-6 pb-12">
            {shots.map(({ src, alt }, index) => (
                <ZoomableImage
                    key={src.src}
                    src={src}
                    alt={alt}
                    sizes="(min-width: 640px) 280px, 50vw"
                    loading={eager ? "eager" : undefined}
                    className={index === 1 ? "translate-y-12" : ""}
                    imageClassName={PHONE_CROP}
                />
            ))}
        </div>
    );
}

// A TV screenshot with a phone screenshot overlapping its bottom-right corner.
// tvOnlyOnMobile drops the phone below lg, where it would be too small to read.
export function ScreenPair({
    tv,
    tvAlt,
    phone,
    phoneAlt,
    eager = false,
    tvOnlyOnMobile = false,
}: {
    tv: StaticImageData;
    tvAlt: string;
    phone: StaticImageData;
    phoneAlt: string;
    eager?: boolean;
    tvOnlyOnMobile?: boolean;
}) {
    const loading = eager ? "eager" : undefined;
    return (
        <div
            className={`relative ${tvOnlyOnMobile ? "lg:pr-6 lg:pb-12" : "pr-6 pb-12"}`}
        >
            <ZoomableImage
                src={tv}
                alt={tvAlt}
                sizes="(min-width: 1024px) 680px, 100vw"
                loading={loading}
            />
            <ZoomableImage
                src={phone}
                alt={phoneAlt}
                sizes="(min-width: 1024px) 170px, 25vw"
                // A hidden lazy image is never fetched.
                loading={tvOnlyOnMobile ? "lazy" : loading}
                className={`absolute right-0 bottom-0 w-1/4 ${tvOnlyOnMobile ? "max-lg:hidden" : ""}`}
                imageClassName={PHONE_CROP}
            />
        </div>
    );
}
