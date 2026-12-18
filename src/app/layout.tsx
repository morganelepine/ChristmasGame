import type { Metadata, Viewport } from "next";
import { Jost, Londrina_Solid } from "next/font/google";
import "./globals.css";

const jost = Jost({
    variable: "--font-jost",
    subsets: ["latin"],
});

const londrinaSolid = Londrina_Solid({
    variable: "--font-londrina",
    weight: ["400", "900"],
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Les Esprits de Noël",
    description:
        "Un jeu de plateau pour les fêtes, à jouer sur la TV avec son téléphone, et en option des cadeaux à échanger.",
};

export const viewport: Viewport = {
    themeColor: "#fbefeb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="fr"
            className={`${jost.variable} ${londrinaSolid.variable} h-full antialiased`}
        >
            <body className="flex min-h-full flex-col font-sans">
                {children}
            </body>
        </html>
    );
}
