// Screenshots of the games played alone, for their rules pages (src/app/screenshots).
// They are played on phones only: the host's phone creates the room, the others join it.
// Plays real games, so it needs the app running (npm run dev) against an up-to-date
// database: BASE_URL=http://localhost:3000 npm run screenshots [game…]
// Each game creates a room, removed by the weekly cleanup.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
// Installed with Next.js, which uses it for images.
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT_DIR = new URL("../src/app/screenshots/", import.meta.url);
// The host first; Kiwi wins the games shown with scores.
const NAMES = ["Morgane", "Roxane", "Arthur", "Bruno", "Catherine", "Kiwi"];
// Long enough for the score animations to finish.
const SETTLE_MS = 4000;

const browser = await chromium.launch();

// One phone (one anonymous user) each for the whole run: Supabase limits anonymous
// sign-ups per IP, and the same people can play several rooms in a row.
const phones = Object.fromEntries(
    await Promise.all(
        NAMES.map(async (name) => {
            const context = await browser.newContext({
                viewport: { width: 375, height: 720 },
                deviceScaleFactor: 2,
                isMobile: true,
                hasTouch: true,
                locale: "fr-FR",
            });
            return [name, await context.newPage()];
        }),
    ),
);

// from: shown at the top of the screen (results further down the page).
async function shot(page, name, from) {
    // Next.js's dev indicator.
    await page.addStyleTag({
        content: "nextjs-portal { display: none !important; }",
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    if (from)
        await from.evaluate((element) => {
            element.scrollIntoView({ block: "start" });
            window.scrollBy(0, -16);
        });
    // Not mid-bounce: a chip that just turned yellow is still scaling.
    await page.evaluate(() =>
        Promise.all(
            document
                .getAnimations()
                .filter(
                    (animation) =>
                        animation.effect?.getTiming().iterations !== Infinity,
                )
                .map((animation) => animation.finished),
        ),
    );
    const png = await page.screenshot();
    await sharp(png)
        .webp({ quality: 80 })
        .toFile(fileURLToPath(new URL(`${name}.webp`, OUT_DIR)));
    console.log(`  ${name}.webp`);
}

const button = (page, name) => page.getByRole("button", { name });

// A name among the choices of a question (ChoiceField).
const pick = (page, question, name) =>
    page
        .getByRole("group", { name: question })
        .getByText(name, { exact: true })
        .click();

// The first name creates the room from the game's home page on their phone and sets it
// up; the others join in this order (their turns at Mime and Cite 5).
// prepare: run on the host's phone before creating, setUp: on the settings form.
async function playGame(homePath, names = NAMES, { prepare, setUp } = {}) {
    const host = phones[names[0]];
    await host.goto(BASE_URL + homePath);
    await prepare?.(host);
    await button(host, /Créer une partie/).click();
    await host.waitForURL(/\/[A-Z]{4}$/);
    const playUrl = host.url();
    await host.getByLabel("Votre prénom").fill(names[0]);
    await setUp?.(host);
    await button(host, "Créer la partie").click();
    await button(host, "Lancer la partie").waitFor();
    for (const name of names.slice(1)) {
        const page = phones[name];
        await page.goto(playUrl);
        await page.getByLabel("Votre prénom").fill(name);
        await button(page, "Rejoindre").click();
        await page.getByText(name, { exact: true }).first().waitFor();
    }
    return host;
}

const CARDS_SOURCE = readFileSync(
    new URL("../src/data/cards.ts", import.meta.url),
    "utf8",
);

// Prompts of a card game, in the order of their ids (common-1, common-2…).
function cardPrompts(game) {
    const start = CARDS_SOURCE.indexOf(`const ${game} = [`);
    const block = CARDS_SOURCE.slice(start, CARDS_SOURCE.indexOf("];", start));
    return [...block.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) =>
        JSON.parse(`"${match[1]}"`),
    );
}

// The cards are drawn at random, those never played on the host's phone first: marking
// all the others as played makes this one the first card.
const firstCard = (game, prompt) => async (page) => {
    const prompts = cardPrompts(game);
    if (!prompts.includes(prompt)) throw new Error(`Unknown card: ${prompt}`);
    const played = Object.fromEntries(
        prompts.flatMap((other, i) =>
            other === prompt
                ? []
                : [[`${game}-${i + 1}`, new Date().toISOString()]],
        ),
    );
    await page.evaluate(
        (value) => localStorage.setItem("christmas-game:played-cards", value),
        JSON.stringify(played),
    );
};

const next = /Carte suivante|Voir le classement final/;

// Each answers in this order. The first one is shot on the form, then once four have
// answered, with who has answered.
async function answerAll(answers, fill, shots) {
    const [first] = Object.keys(answers);
    for (const [i, [name, answer]] of Object.entries(answers).entries()) {
        const phone = phones[name];
        await fill(phone, answer);
        if (i === 0) {
            // Without the focus ring of the last field filled.
            await phone.evaluate(() => document.activeElement?.blur());
            await shot(phone, shots.form);
        }
        await button(phone, "Valider mes réponses").click();
        await phone
            .getByText("Réponses verrouillées", { exact: true })
            .waitFor();
        if (i === 3) {
            // Realtime reaches the first phone a moment later.
            await phones[first].getByText("(4/6)", { exact: false }).waitFor();
            await shot(phones[first], shots.answered);
        }
    }
}

// Kiwi alone finds an answer nobody else gives, and wins.
const COMMON_ANSWERS = {
    Kiwi: ["Bûche", "Panettone"],
    Morgane: ["Bûche", "Pavlova"],
    Roxane: ["Bûche", "Nougat"],
    Arthur: ["Bûche", "Pavlova"],
    Bruno: ["Pavlova", "Nougat"],
    Catherine: ["Bûche", "Nougat"],
};

// The results of a card on Kiwi's phone, from the first column of answers.
async function cardReveal(host, name) {
    await button(host, next).waitFor();
    await phones.Kiwi.waitForTimeout(SETTLE_MS);
    await shot(
        phones.Kiwi,
        name,
        phones.Kiwi.getByRole("heading", { level: 3 }).first(),
    );
}

async function common() {
    const host = await playGame("/esprit-commun/jouer", NAMES, {
        prepare: firstCard("common", "Un dessert de Noël"),
    });
    await shot(host, "phone-lobby");
    await button(host, "Lancer la partie").click();
    await answerAll(
        COMMON_ANSWERS,
        async (phone, [most, least]) => {
            await phone.getByLabel("La plus citée").fill(most);
            await phone.getByLabel("La moins citée").fill(least);
        },
        { form: "phone-common", answered: "phone-answered-common" },
    );
    // The host could merge answers written differently first.
    await button(host, "Afficher les scores").click();
    await cardReveal(host, "phone-reveal-common");
}

// Only men designated the most likely to cry, to avoid the cliché. Arthur the most
// likely, Kiwi the least: Kiwi alone votes like the majority twice and wins.
const WHO_VOTES = {
    Kiwi: ["Arthur", "Kiwi"],
    Morgane: ["Bruno", "Kiwi"],
    Roxane: ["Arthur", "Bruno"],
    Arthur: ["Bruno", "Kiwi"],
    Bruno: ["Arthur", "Roxane"],
    Catherine: ["Arthur", "Bruno"],
};

async function who() {
    const host = await playGame("/qui-de-nous/jouer", NAMES, {
        prepare: firstCard("who", "Pleurer devant un film de Noël"),
    });
    await button(host, "Lancer la partie").click();
    await answerAll(
        WHO_VOTES,
        async (phone, [most, least]) => {
            await pick(phone, "Le ou la plus susceptible", most);
            await pick(phone, "Le ou la moins susceptible", least);
        },
        { form: "phone-who", answered: "phone-answered-who" },
    );
    await cardReveal(host, "phone-reveal-who");
}

async function boardGame(game, names = NAMES, options) {
    const host = await playGame(`/${game}/jouer`, names, options);
    await button(host, "Lancer la partie").click();
    return host;
}

// The results of a card without the board, on a phone other than the host's: its only
// level-2 heading is the card (the host's also has "Vous êtes l'hôte·sse").
async function boardReveal(phone, name) {
    await phone.waitForTimeout(SETTLE_MS);
    await shot(phone, name, phone.getByRole("heading", { level: 2 }).first());
}

const QUIZ_SOURCE = readFileSync(
    new URL("../src/data/board.ts", import.meta.url),
    "utf8",
);

// The right choice of a Culture G question, read from the data.
function quizAnswer(prompt) {
    const start = QUIZ_SOURCE.indexOf(JSON.stringify(prompt));
    const block = QUIZ_SOURCE.slice(
        QUIZ_SOURCE.indexOf("choices:", start),
        QUIZ_SOURCE.indexOf("answer:", start) + 10,
    );
    const choices = [...block.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) =>
        JSON.parse(`"${match[1]}"`),
    );
    return choices[Number(/answer: (\d)/.exec(block)[1])];
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Kiwi answers right first; Morgane and Arthur right but slower; the others wrong.
async function quiz() {
    const host = await boardGame("culture-g");
    await host.getByText(/^A\. /).waitFor();
    await shot(phones.Roxane, "quiz-phone");
    const right = quizAnswer(await host.locator("h1:visible").innerText());
    const rightLabel = new RegExp(`^[A-D]\\. ${escape(right)}$`);
    const answer = async (page, choice) => {
        await choice.click();
        await button(page, "Valider ma réponse").click();
    };
    const rightChoice = (page) => answer(page, page.getByText(rightLabel));
    const wrongChoice = (page) =>
        answer(
            page,
            page
                .getByText(/^[A-D]\. /)
                .filter({ hasNotText: rightLabel })
                .first(),
        );
    await rightChoice(phones.Kiwi);
    await rightChoice(phones.Morgane);
    await rightChoice(phones.Arthur);
    for (const name of ["Roxane", "Bruno", "Catherine"]) {
        await wrongChoice(phones[name]);
    }
    await button(host, next).waitFor();
    await boardReveal(phones.Kiwi, "quiz-phone-reveal");
}

// Kiwi joins first: the host, who mimes first and answers first at Cite 5.
const KIWI_FIRST = ["Kiwi", ...NAMES.filter((name) => name !== "Kiwi")];

// Kiwi mimes, Roxane guesses and finds it.
async function mime() {
    const host = await boardGame("mime", KIWI_FIRST);
    await button(host, "Lancer le chrono").click();
    await phones.Roxane.getByText(/Devinez à voix haute/).waitFor();
    await shot(host, "mime-phone");
    await pick(host, "Qui a trouvé ?", "Roxane");
    await button(host, "Valider le résultat").click();
    await phones.Roxane.getByText(/Trouvé par/).waitFor();
    await boardReveal(phones.Roxane, "mime-phone-reveal");
}

// Kiwi gives the 5 answers.
async function list() {
    const host = await boardGame("cite-5", KIWI_FIRST);
    await button(host, "Lancer le chrono").click();
    await phones.Roxane.getByText(/répond à voix haute/).waitFor();
    await shot(host, "list-phone");
    await pick(host, "Combien de bonnes réponses ?", "5");
    await button(host, "Valider le résultat").click();
    await phones.Roxane.getByText(/5 bonnes réponses/).waitFor();
    await boardReveal(phones.Roxane, "list-phone-reveal");
}

// Everyone votes on their phone, the impostor too.
async function voteAll(suspectOf) {
    for (const name of NAMES) {
        const phone = phones[name];
        await pick(phone, "Qui est l'imposteur·ice ?", suspectOf(name));
        await button(phone, "Valider mon vote").click();
    }
}

// All of them (src/data/board.ts).
const IMPOSTOR_CARDS = 20;

// The impostor is drawn again at each card, past ones included: the cards go on (the others
// unmask the impostor) until it is Kiwi, who gets away with it and wins. With all the cards,
// Kiwi is almost certain to be picked; otherwise, run it again.
async function impostor() {
    const host = await boardGame("imposteur", NAMES, {
        setUp: (page) =>
            page
                .getByLabel("Nombre de cartes")
                .selectOption({ label: `Toutes (${IMPOSTOR_CARDS})` }),
    });
    for (let card = 1; card <= IMPOSTOR_CARDS; card++) {
        const words = {};
        for (const name of NAMES) {
            await phones[name].getByText("Votre mot :").waitFor();
            words[name] = await phones[name].locator("h1:visible").innerText();
        }
        const kiwiAlone = NAMES.every(
            (name) => name === "Kiwi" || words[name] !== words.Kiwi,
        );
        if (kiwiAlone) {
            await shot(phones.Roxane, "impostor-phone");
            // Morgane is wrongly suspected, so Kiwi gets away with it.
            await voteAll((name) =>
                name === "Morgane" ? "Roxane" : "Morgane",
            );
            await phones.Kiwi.getByText(/L'imposteur était/).waitFor();
            await boardReveal(phones.Kiwi, "impostor-phone-reveal");
            return;
        }
        const impostor = NAMES.find((name) =>
            NAMES.every(
                (other) => other === name || words[other] !== words[name],
            ),
        );
        await voteAll((name) =>
            name === impostor
                ? NAMES.find((other) => other !== name)
                : impostor,
        );
        if (card === IMPOSTOR_CARDS) break;
        await button(host, "Carte suivante").click();
        // The words of the next card replace the results.
        await host.getByText(/L'imposteur était/).waitFor({ state: "hidden" });
    }
    throw new Error("Kiwi was never the impostor.");
}
const GAMES = { common, who, quiz, mime, list, impostor };
const chosen = process.argv.slice(2);

try {
    for (const [name, run] of Object.entries(GAMES)) {
        if (chosen.length && !chosen.includes(name)) continue;
        console.log(name);
        await run();
    }
} finally {
    await browser.close();
}
