import {
    SingleGamePlayPage,
    singleGamePlayMetadata,
} from "../../SingleGamePlayPage";

export const metadata = singleGamePlayMetadata("impostor");

export default function PlayPage() {
    return <SingleGamePlayPage game="impostor" />;
}
