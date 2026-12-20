// Fixed geometry budget for every printed page. Mix all 32 digest bytes into
// the two sets of petals so nearby receipt numbers produce different plates.
export function receiptPattern(hash: string) {
	const seed = Array<number>(8).fill(0);
	for (let i = 0; i < 32; i++)
		seed[i % 8] ^= Number.parseInt(hash.slice(i * 2, i * 2 + 2), 16);
	return [0, 4].flatMap((offset) => {
		const count = (offset ? 7 : 13) + (seed[offset] % 6);
		const rx = (offset ? 88 : 146) + (seed[offset + 1] % 20);
		const ry = (offset ? 24 : 49) + (seed[offset + 2] % 35);
		return Array.from({ length: count }, (_, i) => ({
			rx,
			ry,
			transform: `rotate(${((180 * (i + seed[offset + 3] / 256)) / count).toFixed(3)} 200 200)`,
		}));
	});
}
