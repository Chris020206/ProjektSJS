import { add } from "./counter";

// Dollar per miljon tokens, in / ut. Källa: priserna i README.
const PRICES: [string, number, number][] = [
  ["haiku-5-5", 0.1, 0.5],
  ["sonnet-5-6", 2, 10],
  ["opus-5-6", 4, 20],
];
const DAY = 86_400;

export type Usage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

/** Ungefärlig kostnad i miljondels dollar. Okända modeller räknas som den dyraste. */
export function cost(model: string, u: Usage): number {
  const [, input, output] = PRICES.find(([name]) => model.includes(name)) ?? PRICES[PRICES.length - 1];
  const written = u.cache_creation_input_tokens ?? 0;
  const read = u.cache_read_input_tokens ?? 0;
  const long = model.includes("haiku-5-5") && u.input_tokens + written + read > 100_000 ? 5 : 1;
  return Math.ceil(long * (input * (u.input_tokens + written * 1.25 + read * 0.1) + output * u.output_tokens));
}

/** Högsta kostnad per dygn (UTC) i miljondels dollar. */
export function dailyBudget(): number {
  const raw = process.env.DAILY_BUDGET_USD?.trim().replace(",", ".");
  const value = raw ? Number(raw) : NaN;
  return Math.round((Number.isFinite(value) && value >= 0 ? value : 0.5) * 1_000_000);
}

const key = () => `kostnad:${new Date().toISOString().slice(0, 10)}`;

export const spend = (amount: number) => add(key(), amount, 2 * DAY);
export const budgetSpent = async () => (await add(key(), 0, 2 * DAY)) >= dailyBudget();
