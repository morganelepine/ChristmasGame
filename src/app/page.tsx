import { HomeActions } from "./HomeActions";

export default function Home() {
    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 p-6">
            <h1 className="text-center text-5xl font-bold">
                Les Esprits de Noël
            </h1>
            <HomeActions />
        </main>
    );
}
