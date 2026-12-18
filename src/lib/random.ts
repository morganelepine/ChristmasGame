// Fisher-Yates; pass a seeded random for a shuffle that every screen can repeat.
export function shuffle<T>(
    items: readonly T[],
    random: () => number = Math.random,
): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Random deck that uses cards not played yet first, then the others.
export function drawDeck(
    ids: readonly string[],
    size: number,
    playedIds: ReadonlySet<string> = new Set(),
): string[] {
    const fresh = shuffle(ids.filter((id) => !playedIds.has(id)));
    const played = shuffle(ids.filter((id) => playedIds.has(id)));
    return [...fresh, ...played].slice(0, size);
}
