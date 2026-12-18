import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { ComparisonEntry } from "@/lib/anlass-comparison";
import { formatCentSymbol as money } from "@/lib/money";
import { orpc } from "@/lib/orpc";

export function ClubIncome({ entries }: { entries: ComparisonEntry[] }) {
	const [selected, setSelected] = useState<number>();
	const query = useQuery(
		orpc.historicalRevenue.contributions.queryOptions({
			refetchInterval: 60000,
			refetchOnWindowFocus: "always",
		}),
	);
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
	const currentEntries = entries.filter(
		(e) => Number(e.date.slice(0, 4)) === year.year,
	);
	const turnover = currentEntries.reduce((sum, e) => sum + e.revenueCent, 0);
	const overlap = currentEntries.some((e) =>
		/mitglieds?beitr|vereinsbeitr/i.test(e.occasion),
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
						<dd className="text-lg font-semibold">{money(turnover)}</dd>
					</div>
					<div>
						<dt>Beiträge als bezahlt gebucht</dt>
						<dd className="text-lg font-semibold">{money(year.paid)}</dd>
					</div>
					{!overlap && (
						<div>
							<dt>Summe ohne SEPA-Einzüge</dt>
							<dd className="text-lg font-semibold">
								{money(turnover + year.paid)}
							</dd>
						</div>
					)}
				</dl>
				{overlap ? (
					<p className="text-sm">
						Mögliche Doppelzählung bei Mitgliedsbeiträgen. Die Summen bleiben
						getrennt.
					</p>
				) : (
					<div className="border-y py-3">
						<p className="text-sm">
							Vorläufige Summe mit eingereichten Lastschriften
						</p>
						<p className="text-2xl font-semibold text-primary">
							{money(turnover + year.paid + year.submitted)}
						</p>
					</div>
				)}
				<p className="text-sm">
					Kontor2 hat für {year.year} Beiträge von {money(year.billed)}{" "}
					abgerechnet. Davon sind {money(year.submitted)} zum Einzug
					eingereicht, {money(year.pending)} vorbereitet und {money(year.open)}{" "}
					offen.
				</p>
				{[year, next].map((y) =>
					y && y.forecast !== null ? (
						<p className="text-sm" key={y.year}>
							Beitragsprognose {y.year} <strong>{money(y.forecast)}</strong>
							{y.estimated > 0 &&
								` (davon ${money(y.estimated)} mit ungeklärtem Zahler)`}
						</p>
					) : null,
				)}
				<p className="text-xs text-muted-foreground">
					Beiträge zählen nach Beitragsjahr. Eingereichte Lastschriften sind
					noch kein bestätigter Geldeingang. Prognosen sind in keiner Summe
					enthalten. Die folgenden Kassenauswertungen enthalten keine
					Kontor2-Beiträge.
				</p>
			</CardContent>
		</Card>
	);
}
