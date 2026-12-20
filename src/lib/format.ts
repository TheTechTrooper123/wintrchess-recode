/** Round a percentage to a number between 0 and 100. */
export function clampPercent(value: number, decimals = 0) {
    const factor = 10 ** decimals;
    return Math.max(0, Math.min(100, Math.round(value * factor) / factor));
}
