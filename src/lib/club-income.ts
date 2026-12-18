// The Kontor2 feed splits settled direct debits from other payments.
export function clubIncome(
	turnover: number,
	contributions: { paid: number; submitted: number },
) {
	const paidContributions = contributions.paid + contributions.submitted;
	return { paidContributions, total: turnover + paidContributions };
}

export function annualIncome(
	entries: readonly { date: string; revenueCent: number; occasion: string }[],
	year: { year: number; paid: number; submitted: number },
) {
	const currentEntries = entries.filter(
		(e) => Number(e.date.slice(0, 4)) === year.year,
	);
	const turnover = currentEntries.reduce((sum, e) => sum + e.revenueCent, 0);
	const overlap = currentEntries.some((e) =>
		/mitglieds?beitr|vereinsbeitr/i.test(e.occasion),
	);
	return { year: year.year, turnover, overlap, ...clubIncome(turnover, year) };
}
