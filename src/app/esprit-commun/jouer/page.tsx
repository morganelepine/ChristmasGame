import { CardGamePlayPage, cardGamePlayMetadata } from "../../CardGamePlayPage";

export const metadata = cardGamePlayMetadata("common");

export default function PlayPage() {
    return <CardGamePlayPage game="common" />;
}
