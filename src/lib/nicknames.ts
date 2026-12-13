const NOUNS = [
    "Biscuit",
    "Sapin",
    "Cadeau",
    "Igloo",
    "Plaid",
    "Festin",
    "Givre",
    "Flocon",
    "Hiver",
    "Vent",
    "Houx",
    "Jouet",
    "Lutin",
    "Elfe",
    "Ruban",
    "Santon",
    "Renne",
];

const ADJECTIVES = [
    "Givré",
    "Enneigé",
    "Scintillant",
    "Doré",
    "Frileux",
    "Joyeux",
    "Glacé",
    "Étoilé",
    "Festif",
    "Malicieux",
    "Gourmand",
    "Polaire",
    "Argenté",
    "Féerique",
    "Rêveur",
];

const stem = (word: string) =>
    word
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .slice(0, 4);

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

// Avoids pairs like "Givre Givré" or "Hiver Hivernal".
export function randomNickname(taken: string[] = []): string {
    const used = new Set(taken.map((name) => name.toLowerCase()));
    let candidate = "";
    for (let attempt = 0; attempt < 100; attempt++) {
        const noun = pick(NOUNS);
        const adjective = pick(ADJECTIVES);
        if (stem(noun) === stem(adjective)) continue;
        candidate = `${noun} ${adjective}`;
        if (!used.has(candidate.toLowerCase())) return candidate;
    }
    return candidate;
}
