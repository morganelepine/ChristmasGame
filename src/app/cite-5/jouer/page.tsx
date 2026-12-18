import {
    SingleGamePlayPage,
    singleGamePlayMetadata,
} from "../../SingleGamePlayPage";

export const metadata = singleGamePlayMetadata("list");

export default function PlayPage() {
    return <SingleGamePlayPage game="list" />;
}
