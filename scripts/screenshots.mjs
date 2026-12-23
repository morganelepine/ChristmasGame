// Screenshots of the games played alone, for their rules pages (src/app/screenshots).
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

async function newPage(kind) {
    const context = await browser.newContext(
        kind === "tv"
            ? { viewport: { width: 1920, height: 1080 }, locale: "fr-FR" }
            : {
                  viewport: { width: 375, height: 720 },
                  deviceScaleFactor: 2,
                  isMobile: true,
                  hasTouch: true,
                  locale: "fr-FR",
              },
    );
    return context.newPage();
}

// One device (one anonymous user) each for the whole run: Supabase limits anonymous
// sign-ups per IP, and the same people can play several rooms in a row.
const tvPage = await newPage("tv");
const phones = Object.fromEntries(
    await Promise.all(
        NAMES.map(async (name) => [name, await newPage("phone")]),
    ),
);

async function shot(page, name) {
    // Next.js's dev indicator.
    await page.addStyleTag({
        content: "nextjs-portal { display: none !important; }",
    });
    const png = await page.screenshot();
    await sharp(png)
        .webp({ quality: 80 })
        .toFile(fileURLToPath(new URL(`${name}.webp`, OUT_DIR)));
    console.log(`  ${name}.webp`);
}

const button = (page, name) => page.getByRole("button", { name });

// The shared screen creates the room from the game's home page.
async function createRoom(homePath) {
    const tv = tvPage;
    await tv.goto(BASE_URL + homePath);
    await button(tv, /Créer une partie/).click();
    await tv.waitForURL(/\/[A-Z]{4}$/);
    return { tv, code: tv.url().slice(-4) };
}

// The first name sets the game up, the others join in this order (their turns on the board).
async function joinPlayers(playPath, code, names, setUp) {
    for (const [i, name] of names.entries()) {
        const page = phones[name];
        await page.goto(`${BASE_URL}${playPath}/${code}`);
        await page.getByLabel("Votre prénom").fill(name);
        if (i === 0) {
            await setUp?.(page);
            await button(page, "Créer la partie").click();
            await button(page, "Lancer la partie").waitFor();
        } else {
            await button(page, "Rejoindre").click();
            await page.getByText(name, { exact: true }).first().waitFor();
        }
    }
    return phones[names[0]];
}

async function cardGame(homePath, setUp) {
    const { tv, code } = await createRoom(homePath);
    const host = await joinPlayers("/play", code, NAMES, setUp);
    return { tv, host };
}

const pickCard = (prompt) => async (page) => {
    await page.getByText(/^Cartes :/).click();
    await button(page, "Aucune").click();
    await page.getByLabel(prompt).check();
};

const next = /Carte suivante|Voir le classement final/;

// Each answers in this order; the shared screen is shot after the first four.
async function answerAll(tv, answers, fill, questionShot) {
    for (const [i, [name, answer]] of Object.entries(answers).entries()) {
        const phone = phones[name];
        await fill(phone, answer);
        if (i === 0) {
            // Without the focus ring of the last field filled.
            await phone.evaluate(() => document.activeElement?.blur());
            await shot(phone, questionShot.phone);
        }
        await button(phone, "Valider mes réponses").click();
        await phone
            .getByText("Réponses verrouillées", { exact: true })
            .waitFor();
        if (i === 3) await shot(tv, questionShot.tv);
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

async function common() {
    const { tv, host } = await cardGame(
        "/esprit-commun/jouer",
        pickCard("Un dessert de Noël"),
    );
    await shot(tv, "tv-lobby");
    await button(host, "Lancer la partie").click();
    await answerAll(
        tv,
        COMMON_ANSWERS,
        async (phone, [most, least]) => {
            await phone.getByLabel("La plus citée").fill(most);
            await phone.getByLabel("La moins citée").fill(least);
        },
        { phone: "phone-common", tv: "tv-question-common" },
    );
    // The host could merge answers written differently first.
    await button(host, "Afficher les scores").click();
    await button(host, next).waitFor();
    await tv.waitForTimeout(SETTLE_MS);
    await shot(tv, "tv-reveal-common");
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
    const { tv, host } = await cardGame(
        "/qui-de-nous/jouer",
        pickCard("Pleurer devant un film de Noël"),
    );
    await button(host, "Lancer la partie").click();
    await answerAll(
        tv,
        WHO_VOTES,
        async (phone, [most, least]) => {
            await phone
                .getByLabel("Le ou la plus susceptible")
                .selectOption(most);
            await phone
                .getByLabel("Le ou la moins susceptible")
                .selectOption(least);
        },
        { phone: "phone-who", tv: "tv-question-who" },
    );
    await button(host, next).waitFor();
    await tv.waitForTimeout(SETTLE_MS);
    await shot(tv, "tv-reveal-who");
}

async function boardGame(game, names = NAMES) {
    const { tv, code } = await createRoom(`/${game}/jouer`);
    const host = await joinPlayers("/board/play", code, names);
    await button(host, "Lancer la partie").click();
    return { tv, host };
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
    const { tv, host } = await boardGame("culture-g");
    await button(host, /^A\. /).waitFor();
    await shot(phones.Roxane, "quiz-phone");
    const right = quizAnswer(await host.locator("h1").innerText());
    const rightChoice = (page) =>
        button(page, new RegExp(`^[A-D]\\. ${escape(right)}$`)).click();
    const wrongChoice = (page) =>
        page
            .getByRole("button", { name: /^[A-D]\. / })
            .filter({ hasNotText: new RegExp(`^[A-D]\\. ${escape(right)}$`) })
            .first()
            .click();
    await rightChoice(phones.Kiwi);
    await rightChoice(phones.Morgane);
    await rightChoice(phones.Arthur);
    for (const name of ["Roxane", "Bruno", "Catherine"]) {
        await wrongChoice(phones[name]);
    }
    await button(host, next).waitFor();
    await tv.waitForTimeout(SETTLE_MS);
    await shot(tv, "quiz-tv-reveal");
}

// Kiwi joins first: the host, who mimes first and answers first at Cite 5.
const KIWI_FIRST = ["Kiwi", ...NAMES.filter((name) => name !== "Kiwi")];

async function mime() {
    const { tv, host } = await boardGame("mime", KIWI_FIRST);
    await button(host, "Lancer le chrono").click();
    await tv.getByText("Mime !").waitFor();
    await tv.waitForTimeout(SETTLE_MS);
    await shot(tv, "mime-tv");
    await shot(host, "mime-phone");
}

async function list() {
    const { tv, host } = await boardGame("cite-5", KIWI_FIRST);
    await tv.getByText(/répond à voix haute/).waitFor();
    await tv.waitForTimeout(SETTLE_MS);
    await shot(tv, "list-tv");
    await shot(host, "list-phone");
}

// Everyone votes on their phone, the impostor too.
async function voteAll(suspectOf) {
    for (const name of NAMES) {
        const phone = phones[name];
        await phone
            .getByLabel("Qui est l'imposteur·ice ?")
            .selectOption({ label: suspectOf(name) });
        await button(phone, "Valider mon vote").click();
    }
}

// The impostor changes at each card, without repeat until everyone had a turn: the cards
// go on (the others unmask the impostor) until it is Kiwi, who gets away with it and wins.
async function impostor() {
    const { tv, host } = await boardGame("imposteur");
    for (let card = 1; card <= NAMES.length; card++) {
        await tv.getByText(new RegExp(`carte ${card}/`)).waitFor();
        await tv.getByText("Imposteur !").waitFor();
        const words = {};
        for (const name of NAMES) {
            await phones[name].getByText("Votre mot :").waitFor();
            words[name] = await phones[name].locator("h1").innerText();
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
            await tv.getByText(/L'imposteur était/).waitFor();
            await tv.waitForTimeout(SETTLE_MS);
            await shot(tv, "impostor-tv-reveal");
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
        await button(host, "Carte suivante").click();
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
