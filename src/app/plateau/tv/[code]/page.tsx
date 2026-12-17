import { Suspense } from "react";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { normalizeRoomCode } from "@/lib/room";
import { BoardTvScreen } from "../../BoardTvScreen";

async function BoardTvRoute({
    params,
}: {
    params: PageProps<"/plateau/tv/[code]">["params"];
}) {
    const { code } = await params;
    return <BoardTvScreen code={normalizeRoomCode(code)} />;
}

export default function BoardTvPage({
    params,
}: PageProps<"/plateau/tv/[code]">) {
    return (
        <Suspense fallback={<RoomStatusScreen state={{ status: "loading" }} />}>
            <BoardTvRoute params={params} />
        </Suspense>
    );
}
