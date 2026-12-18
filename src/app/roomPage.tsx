import { Suspense, type ComponentType } from "react";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import type { Game } from "@/lib/games";
import { normalizeRoomCode } from "@/lib/room";

type Props = { params: Promise<{ code: string }> };

// Page of a [code] route (TV or phone, both games): the screen gets the cleaned-up code.
export function roomPage(
    game: Game | null,
    Screen: ComponentType<{ code: string }>,
) {
    async function RoomRoute({ params }: Props) {
        const { code } = await params;
        return <Screen code={normalizeRoomCode(code)} />;
    }

    return function RoomPage({ params }: Props) {
        return (
            <Suspense
                fallback={
                    <RoomStatusScreen
                        state={{ status: "loading" }}
                        game={game}
                    />
                }
            >
                <RoomRoute params={params} />
            </Suspense>
        );
    };
}
