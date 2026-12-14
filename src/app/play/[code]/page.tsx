import { Suspense } from "react";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { normalizeRoomCode } from "@/lib/room";
import { PlayScreen } from "../PlayScreen";

async function PlayRoute({
    params,
}: {
    params: PageProps<"/play/[code]">["params"];
}) {
    const { code } = await params;
    return <PlayScreen code={normalizeRoomCode(code)} />;
}

export default function PlayPage({ params }: PageProps<"/play/[code]">) {
    return (
        <Suspense fallback={<RoomStatusScreen state={{ status: "loading" }} />}>
            <PlayRoute params={params} />
        </Suspense>
    );
}
