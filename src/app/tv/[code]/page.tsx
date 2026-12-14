import { Suspense } from "react";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { normalizeRoomCode } from "@/lib/room";
import { TvScreen } from "../TvScreen";

async function TvRoute({
    params,
}: {
    params: PageProps<"/tv/[code]">["params"];
}) {
    const { code } = await params;
    return <TvScreen code={normalizeRoomCode(code)} />;
}

export default function TvPage({ params }: PageProps<"/tv/[code]">) {
    return (
        <Suspense fallback={<RoomStatusScreen state={{ status: "loading" }} />}>
            <TvRoute params={params} />
        </Suspense>
    );
}
