import {
    SingleGamePlayPage,
    singleGamePlayMetadata,
} from "../../SingleGamePlayPage";

export const metadata = singleGamePlayMetadata("quiz");

export default function PlayPage() {
    return <SingleGamePlayPage game="quiz" />;
}
