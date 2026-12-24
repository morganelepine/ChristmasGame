import { TextLink } from "@/components/TextLink";
import { IMPOSTOR_MIN_PLAYERS, MAX_PLAYERS, SPACE_LABELS } from "@/data/board";
import { isCardGame, type SingleGame } from "@/lib/games";
import { HowToPlay } from "./HowToPlay";
import { PlayLink } from "./PlayLink";
import { PhonePair, type PhoneShot } from "./ScreenPair";
import { SetupList } from "./SetupList";
import { SingleGameRules } from "./SingleGameRules";

const FROM_TWO = `De 2 à ${MAX_PLAYERS} personnes`;
// Playable with two, but the answers then hardly ever match.
const IDEALLY_THREE = `Idéalement à partir de 3 personnes, ${MAX_PLAYERS} au plus`;

const PLAYER_COUNTS: Record<SingleGame, string> = {
    quiz: FROM_TWO,
    mime: FROM_TWO,
    list: FROM_TWO,
    impostor: `De ${IMPOSTOR_MIN_PLAYERS} à ${MAX_PLAYERS} personnes`,
    common: IDEALLY_THREE,
    who: IDEALLY_THREE,
};

// Rules page of a game played alone, without the board.
export function SingleGamePage({
    game,
    tagline,
    screens,
}: {
    game: SingleGame;
    tagline: string;
    // Playing, then the results.
    screens: [PhoneShot, PhoneShot];
}) {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 pt-16 pb-12 md:gap-24 md:px-10 md:py-20">
            <div className="flex flex-col gap-6">
                <TextLink href="/">Accueil</TextLink>
                <div className="grid items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
                    <div className="flex flex-col items-start gap-6">
                        <h1 className="text-6xl font-bold text-balance lg:text-7xl">
                            {SPACE_LABELS[game]}
                        </h1>
                        <p className="text-2xl text-balance">{tagline}</p>
                        <PlayLink game={game} />
                        <SetupList players={`${PLAYER_COUNTS[game]}`} />
                    </div>
                    <PhonePair shots={screens} eager />
                </div>
            </div>
            {isCardGame(game) ? (
                <HowToPlay game={game} />
            ) : (
                <SingleGameRules game={game} />
            )}
            <div className="flex flex-col items-center border-t border-ink/15 pt-12 text-lg">
                <PlayLink game={game} />
            </div>
        </main>
    );
}
