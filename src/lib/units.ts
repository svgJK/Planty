export type Units = "metric" | "imperial";
const round = (n: number) => Math.round(n * 10) / 10;

/* Storage is always metric; these convert at the edges. */
export const toCm = (value: number, units: Units) => (units === "imperial" ? value * 2.54 : value);
export const fromCm = (cm: number, units: Units) => round(units === "imperial" ? cm / 2.54 : cm);
export const toCelsius = (value: number, units: Units) => (units === "imperial" ? ((value - 32) * 5) / 9 : value);
export const fromCelsius = (c: number, units: Units) => round(units === "imperial" ? (c * 9) / 5 + 32 : c);
export const lengthUnit = (units: Units) => (units === "imperial" ? "in" : "cm");
export const tempUnit = (units: Units) => (units === "imperial" ? "°F" : "°C");
