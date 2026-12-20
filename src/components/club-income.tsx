import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { RevenueFigure } from "@/components/revenue-figure";
import { Card, CardContent } from "@/components/ui/card";
import type { ComparisonEntry } from "@/lib/anlass-comparison";
import { annualIncome } from "@/lib/club-income";
import { formatCentSymbol as money } from "@/lib/money";
import { orpc } from "@/lib/orpc";

export function useContributions(enabled = true) {
	return useQuery(
		orpc.historicalRevenue.contributions.queryOptions({
			enabled,
			refetchInterval: 60000,
			refetchOnWindowFocus: "always",
		}),
	);
}

export function ClubIncome({ entries }: { entries: ComparisonEntry[] }) {
	const [selected, setSelected] = useState<number>();
	const query = useContributions();
	const data = query.data;
	if (query.isError || data?.available === false)
		return (
			<p className="text-sm text-muted-foreground">
				Mitgliedsbeiträge aus Kontor2 sind gerade nicht verfügbar. Die
				Kassenumsätze bleiben sichtbar.
			</p>
		);
	if (!data) return null;
	const year = data.years.find((y) => y.year === (selected ?? data.current));
	if (!year) return null;
	const { turnover, paidContributions, total, overlap } = annualIncome(
		entries,
		year,
	);
	const next = data.years.find((y) => y.year === year.year + 1);
	return (
		<Card>
			<CardContent className="space-y-4 tabular-nums">
				<div className="flex items-center justify-between gap-3">
					<h2 className="font-semibold">Vereinseinnahmen</h2>
					<select
						aria-label="Jahr der Vereinseinnahmen"
						className="rounded-md border bg-background px-2 py-1 text-sm"
						value={year.year}
						onChange={(e) => setSelected(Number(e.target.value))}
					>
						{data.years
							.filter((y) => y.year <= data.current)
							.reverse()
							.map((y) => (
								<option key={y.year}>{y.year}</option>
							))}
					</select>
				</div>
				<dl className="grid gap-3 text-sm sm:grid-cols-3">
					<div>
						<dt>Kassen und Altunterlagen</dt>
						<dd className="text-lg font-semibold">
							<RevenueFigure cent={turnover} />
						</dd>
					</div>
					<div>
						<dt>Bezahlte Mitgliedsbeiträge</dt>
						<dd className="text-lg font-semibold">
							<RevenueFigure cent={paidContributions} />
						</dd>
					</div>
					{!overlap && (
						<div>
							<dt>Gesamteinnahmen</dt>
							<dd className="text-xl font-semibold text-primary">
								<RevenueFigure cent={total} />
							</dd>
						</div>
					)}
				</dl>
				{overlap && (
					<p className="text-sm">
						Mögliche Doppelzählung bei Mitgliedsbeiträgen. Die Summen bleiben
						getrennt.
					</p>
				)}
				<p data-financial className="border-t pt-3 text-sm">
					Von den bezahlten Beiträgen wurden {money(year.submitted)} per SEPA
					eingezogen. Insgesamt abgerechnet: {money(year.billed)}. Offen:{" "}
					{money(year.open)}. Zum Einzug vorbereitet: {money(year.pending)}.
				</p>
				{[year, next].map((y) =>
					y && y.forecast !== null ? (
						<p data-financial className="text-sm" key={y.year}>
							Beitragsprognose {y.year} <strong>{money(y.forecast)}</strong>
							{y.estimated > 0 &&
								` (davon ${money(y.estimated)} mit ungeklärtem Zahler)`}
						</p>
					) : null,
				)}
				<p className="text-xs text-muted-foreground">
					Beiträge zählen nach Beitragsjahr. Erfasste Rücklastschriften mindern
					die bezahlten Beiträge. Prognosen sind in keiner Summe enthalten. Die
					folgenden Kassenauswertungen enthalten keine Kontor2-Beiträge.
				</p>
			</CardContent>
		</Card>
	);
}
