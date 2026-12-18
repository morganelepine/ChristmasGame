import {
    SingleGamePlayPage,
    singleGamePlayMetadata,
} from "../../SingleGamePlayPage";

export const metadata = singleGamePlayMetadata("mime");

export default function PlayPage() {
    return <SingleGamePlayPage game="mime" />;
}
