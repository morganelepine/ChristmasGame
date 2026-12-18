import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    cacheComponents: true,
    // The board game used to live under /plateau: keeps shared links and QR codes working.
    async redirects() {
        return [
            { source: "/plateau", destination: "/board", permanent: true },
            {
                source: "/plateau/:path*",
                destination: "/board/:path*",
                permanent: true,
            },
        ];
    },
    partialPrefetching: true,
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

export default nextConfig;
