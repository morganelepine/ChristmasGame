import {
    SingleGamePlayPage,
    singleGamePlayMetadata,
} from "../../SingleGamePlayPage";

export const metadata = singleGamePlayMetadata("common");

export default function PlayPage() {
    return <SingleGamePlayPage game="common" />;
}
