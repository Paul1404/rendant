// The Kontor2 feed splits settled direct debits from other payments.
export function clubIncome(
	turnover: number,
	contributions: { paid: number; submitted: number },
) {
	const paidContributions = contributions.paid + contributions.submitted;
	return { paidContributions, total: turnover + paidContributions };
}
