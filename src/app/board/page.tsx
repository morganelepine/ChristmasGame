import type { Metadata } from "next";
import { SITE_HOST } from "@/lib/site";
import { BoardActions } from "./BoardActions";

export const metadata: Metadata = {
    title: "Plateau ~ Les Esprits de Noël",
};

export default function BoardHomePage() {
    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 px-6 py-12 md:max-w-4xl">
            <div className="flex flex-col gap-3 text-center">
                <h1 className="text-5xl font-bold text-balance md:text-6xl">
                    Les Esprits de Noël
                </h1>
                <p className="text-lg text-ink-muted">
                    Seul·e ou en équipes, avec ou sans cadeaux à échanger.
                </p>
            </div>
            <BoardActions siteHost={SITE_HOST} />
        </main>
    );
}
