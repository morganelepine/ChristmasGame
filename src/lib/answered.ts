export const answeredIds = (answers: { player_id: string }[]) =>
    new Set(answers.map((answer) => answer.player_id));

export type IsAbsent = (playerId: string) => boolean;

// Everyone has answered, apart from absent players (phone off for a while).
export function allAnswered(
    players: { id: string }[],
    answers: { player_id: string }[],
    isAbsent: IsAbsent,
): boolean {
    const answered = answeredIds(answers);
    return (
        answers.length > 0 &&
        players.every(
            (player) => answered.has(player.id) || isAbsent(player.id),
        )
    );
}
