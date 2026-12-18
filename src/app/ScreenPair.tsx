import type { StaticImageData } from "next/image";
import { ZoomableImage } from "./ZoomableImage";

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
                imageClassName="aspect-[5/8] object-cover object-top"
            />
        </div>
    );
}
