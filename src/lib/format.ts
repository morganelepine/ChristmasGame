// French plural, singular below 2: "0 case", "1 case", "2 cases".
export const plural = (count: number, word: string, many = `${word}s`) =>
    count > 1 ? many : word;

export const countOf = (count: number, word: string, many?: string) =>
    `${count} ${plural(count, word, many)}`;
