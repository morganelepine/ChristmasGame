import { Suspense } from "react";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { normalizeRoomCode } from "@/lib/room";
import { BoardPlayScreen } from "../../BoardPlayScreen";

async function BoardPlayRoute({
    params,
}: {
    params: PageProps<"/plateau/play/[code]">["params"];
}) {
    const { code } = await params;
    return <BoardPlayScreen code={normalizeRoomCode(code)} />;
}

export default function BoardPlayPage({
    params,
}: PageProps<"/plateau/play/[code]">) {
    return (
        <Suspense fallback={<RoomStatusScreen state={{ status: "loading" }} />}>
            <BoardPlayRoute params={params} />
        </Suspense>
    );
}
