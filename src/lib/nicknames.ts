const CHARACTERS = [
    "Krampus",
    "Cindy Lou",
    "Buddy",
    "Scrooge",
    "Klaus",
    "Jesper",
    "Mariah",
    "Olaf",
    "Frosty",
    "Noëlle",
    "Saint Nicolas",
    "Rudolph",
    "Tornade",
    "Danseur",
    "Comète",
    "Cupidon",
    "Tonnerre",
    "Éclair",
    "Fringant",
    "Furie",
    "Jack Frost",
    "Casse-Noisette",
];

const shuffled = <T>(list: readonly T[]) =>
    list
        .map((item) => ({ item, key: Math.random() }))
        .sort((a, b) => a.key - b.key)
        .map(({ item }) => item);

// A free character name; once all are taken (up to 50 players), a number keeps it unique.
export function randomNickname(taken: string[] = []): string {
    const used = new Set(taken.map((name) => name.toLowerCase()));
    for (let round = 1; ; round++) {
        const free = shuffled(CHARACTERS)
            .map((name) => (round === 1 ? name : `${name} ${round}`))
            .find((name) => !used.has(name.toLowerCase()));
        if (free) return free;
    }
}

// The name typed by the player, or a free nickname when left empty.
export const chosenName = (name: string, taken: string[]) =>
    name.trim() || randomNickname(taken);
