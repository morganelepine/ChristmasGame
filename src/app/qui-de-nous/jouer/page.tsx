import { CardGamePlayPage, cardGamePlayMetadata } from "../../CardGamePlayPage";

export const metadata = cardGamePlayMetadata("who");

export default function PlayPage() {
    return <CardGamePlayPage game="who" />;
}
