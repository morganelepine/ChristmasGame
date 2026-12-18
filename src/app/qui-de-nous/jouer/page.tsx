import {
    SingleGamePlayPage,
    singleGamePlayMetadata,
} from "../../SingleGamePlayPage";

export const metadata = singleGamePlayMetadata("who");

export default function PlayPage() {
    return <SingleGamePlayPage game="who" />;
}
