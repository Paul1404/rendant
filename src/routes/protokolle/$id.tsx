import { ORPCError } from "@orpc/client";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	notFound,
	useRouteContext,
} from "@tanstack/react-router";
import {
	ArrowLeft,
	Banknote,
	Calculator,
	Coins,
	Copy,
	CreditCard,
	Download,
	Eye,
	FileText,
	Fingerprint,
	ReceiptText,
} from "lucide-react";
import { DatevSendPanel } from "@/components/datev-send-panel";
import { RegeneratePdfButton } from "@/components/regenerate-pdf-button";
import { DetailSkeleton } from "@/components/skeletons";
import { StornoDialog } from "@/components/storno-dialog";
import { TenantDownloadLink } from "@/components/tenant-download-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataField, DataRow } from "@/components/ui/data-row";
import { Money } from "@/components/ui/money";
import { FieldLabel } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatDateDe, formatDateTimeDe } from "@/lib/date";
import { DENOMINATIONS } from "@/lib/denominations";
import { formatCent } from "@/lib/money";
import { orpc } from "@/lib/orpc";
import { hasPermission } from "@/lib/permissions";
import { receiptPattern } from "@/lib/receipt-pattern";
import { requireClubPermission } from "@/lib/route-permissions";
import {
	formatUstSatz as formatUstSatzLib,
	groupByUstRate,
	hasUstBreakdown,
	ustAnteilCent,
} from "@/lib/ust";
import { cn } from "@/lib/utils";

function detailQueryOptions(id: string) {
	return orpc.protokolle.get.queryOptions({
		input: { id },
		refetchInterval: 15_000,
		refetchIntervalInBackground: false,
		refetchOnWindowFocus: "always",
	});
}

export const Route = createFileRoute("/protokolle/$id")({
	beforeLoad: ({ context }) =>
		requireClubPermission(context.user, "finance.read"),
	loader: async ({ context, params }) => {
		try {
			return await context.queryClient.ensureQueryData(
				detailQueryOptions(params.id),
			);
		} catch (e) {
			if (e instanceof ORPCError && e.code === "NOT_FOUND") throw notFound();
			throw e;
		}
	},
	notFoundComponent: NotFound,
	pendingComponent: DetailSkeleton,
	head: ({ loaderData }) => ({
		meta: [
			{
				title: loaderData
					? `Beleg ${loaderData.protokoll.belegnummer} · Rendant`
					: "Beleg · Rendant",
			},
		],
	}),
	component: ProtokollDetailPage,
});

function NotFound() {
	return (
		<div className="space-y-4 py-10 text-center">
			<p className="text-sm text-muted-foreground">
				Dieses Protokoll wurde nicht gefunden.
			</p>
			<Link
				to="/protokolle"
				className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
			>
				<ArrowLeft className="h-4 w-4" />
				Zurück zur Übersicht
			</Link>
		</div>
	);
}

function ProtokollDetailPage() {
	const { id } = Route.useParams();
	// Each action follows the same capability as its server mutation.
	const { user } = useRouteContext({ from: "/protokolle" });
	const { data } = useSuspenseQuery(detailQueryOptions(id));
	const { protokoll, ausgaben, umsatzUst, sumupTage } = data;
	const sumScheine = DENOMINATIONS.filter((d) => d.kind === "schein").reduce(
		(s, d) => s + protokoll.counts[d.key] * d.cent,
		0,
	);
	const sumMuenzen = DENOMINATIONS.filter((d) => d.kind === "muenze").reduce(
		(s, d) => s + protokoll.counts[d.key] * d.cent,
		0,
	);
	const isStorno = !!protokoll.storniert_am;

	return (
		<div className="space-y-8">
			<Link
				to="/protokolle"
				className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
			>
				<ArrowLeft className="h-3.5 w-3.5" />
				Zurück zur Übersicht
			</Link>

			<div
				className={cn(
					"relative overflow-hidden rounded-xl border bg-card/70 px-5 py-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_18px_-8px_rgba(0,0,0,0.06)] ring-1 ring-foreground/[0.03] sm:px-7 sm:py-7",
					isStorno ? "border-destructive/30" : "border-border/70",
				)}
			>
				<div
					aria-hidden
					className={cn(
						"pointer-events-none absolute -right-24 -top-24 h-52 w-52 rounded-full blur-3xl",
						isStorno
							? "bg-gradient-to-br from-destructive/8 to-transparent"
							: "bg-gradient-to-br from-primary/7 via-primary/[0.03] to-transparent",
					)}
				/>
				<div className="relative flex flex-wrap items-start justify-between gap-4">
					<div>
						<FieldLabel className="text-primary/90">Beleg</FieldLabel>
						<h1 className="mt-1.5 break-all font-mono text-2xl font-semibold tracking-tight text-foreground">
							{protokoll.belegnummer}
						</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							Erstellt am {formatDateTimeDe(protokoll.erstellt_am)}
							{protokoll.erstellt_von_name
								? ` von ${protokoll.erstellt_von_name}`
								: ""}
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						{isStorno ? (
							<Badge variant="destructive">storniert</Badge>
						) : (
							<span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
								<span className="h-1.5 w-1.5 rounded-full bg-success" />
								aktiv
							</span>
						)}
						{hasPermission(user, "documents.regenerate") ? (
							<RegeneratePdfButton protokollId={protokoll.id} />
						) : null}
						{hasPermission(user, "protocols.create") ? (
							<Button asChild variant="outline" size="sm">
								<Link to="/protokolle/neu" search={{ duplicate: protokoll.id }}>
									<Copy className="mr-2 h-4 w-4" />
									Wie dieses
								</Link>
							</Button>
						) : null}
						<Button asChild variant="outline" size="sm">
							<TenantDownloadLink
								href={`/api/protokolle/${protokoll.id}/pdf?view=1`}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Eye className="mr-2 h-4 w-4" />
								Ansehen
							</TenantDownloadLink>
						</Button>
						<Button asChild variant="outline" size="sm">
							<TenantDownloadLink href={`/api/protokolle/${protokoll.id}/pdf`}>
								<Download className="mr-2 h-4 w-4" />
								PDF
							</TenantDownloadLink>
						</Button>
						{isStorno && protokoll.storno_pdf_s3_key ? (
							<>
								<Button asChild variant="outline" size="sm">
									<TenantDownloadLink
										href={`/api/protokolle/${protokoll.id}/storno-pdf?view=1`}
										target="_blank"
										rel="noopener noreferrer"
									>
										<Eye className="mr-2 h-4 w-4" />
										Storno ansehen
									</TenantDownloadLink>
								</Button>
								<Button asChild variant="outline" size="sm">
									<TenantDownloadLink
										href={`/api/protokolle/${protokoll.id}/storno-pdf`}
									>
										<Download className="mr-2 h-4 w-4" />
										Storno-PDF
									</TenantDownloadLink>
								</Button>
							</>
						) : null}
						{!isStorno && hasPermission(user, "protocols.cancel") ? (
							<StornoDialog protokollId={protokoll.id} />
						) : null}
					</div>
				</div>
			</div>

			{isStorno ? (
				<Callout
					tone="danger"
					title={
						<>
							Storniert am{" "}
							{protokoll.storniert_am
								? formatDateTimeDe(protokoll.storniert_am)
								: ""}
							{protokoll.storniert_von_name
								? ` von ${protokoll.storniert_von_name}`
								: ""}
						</>
					}
				>
					Grund: {protokoll.storno_grund}
				</Callout>
			) : null}

			{isStorno && !protokoll.storno_pdf_s3_key ? (
				<Callout tone="warning" title="Storno-PDF wurde noch nicht erzeugt">
					Die Stornierung ist gespeichert.{" "}
					{hasPermission(user, "documents.regenerate")
						? "Mit dem Aktualisieren-Symbol oben kannst du das fehlende PDF nachholen."
						: "Eine berechtigte Person kann das fehlende PDF nachholen."}
				</Callout>
			) : null}

			{!protokoll.pdf_s3_key ? (
				<Callout tone="warning" title="PDF wurde noch nicht erzeugt">
					Die Daten sind gespeichert, aber das PDF konnte beim Anlegen nicht
					erzeugt werden.{" "}
					{hasPermission(user, "documents.regenerate")
						? "Mit dem Aktualisieren-Symbol oben kannst du es jetzt nachholen."
						: "Eine berechtigte Person kann das PDF nachholen."}
				</Callout>
			) : null}

			{hasPermission(user, "datev.send") ? (
				<DatevSendPanel
					key={protokoll.id}
					protokollId={protokoll.id}
					belegnummer={protokoll.belegnummer}
				/>
			) : null}

			<Card>
				<CardHeader>
					<CardTitle as="h2" className="flex items-center gap-2">
						<FileText className="h-4 w-4 text-primary" />
						Kopfdaten
					</CardTitle>
				</CardHeader>
				<CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					{protokoll.kassennummer ? (
						<DataField
							label="Kassennummer"
							value={protokoll.kassennummer}
							mono
						/>
					) : null}
					{protokoll.kassenbezeichnung ? (
						<DataField
							label="Kassenbezeichnung"
							value={protokoll.kassenbezeichnung}
						/>
					) : null}
					<DataField label="Veranstaltung" value={protokoll.anlass} />
					<DataField
						label="Datum der Veranstaltung"
						value={formatDateDe(protokoll.anlass_datum)}
					/>
					<DataField label="Gezählt von" value={protokoll.gezaehlt_von} />
					{protokoll.geprueft_von ? (
						<DataField label="Geprüft von" value={protokoll.geprueft_von} />
					) : null}
					{protokoll.bemerkung ? (
						<DataField
							className="sm:col-span-2"
							label="Bemerkung"
							value={protokoll.bemerkung}
						/>
					) : null}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle as="h2" className="flex items-center gap-2">
						<Coins className="h-4 w-4 text-primary" />
						Stückelung
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="overflow-x-auto rounded-lg border border-border/60">
						<Table>
							<TableHeader className="bg-muted/40">
								<TableRow className="hover:bg-transparent">
									<TableHead className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
										Wert
									</TableHead>
									<TableHead className="text-right text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
										Anzahl
									</TableHead>
									<TableHead className="text-right text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
										Einzelwert
									</TableHead>
									<TableHead className="text-right text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
										Teilbetrag
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{DENOMINATIONS.map((d) => {
									const count = protokoll.counts[d.key];
									const isZero = count === 0;
									return (
										<TableRow
											key={d.key}
											className={
												isZero ? "bg-muted/[0.18] text-muted-foreground/75" : ""
											}
										>
											<TableCell className="font-mono">{d.label}</TableCell>
											<TableCell
												data-financial
												className="text-right tabular-nums"
											>
												{count}
											</TableCell>
											<TableCell className="text-right">
												<Money cent={d.cent} tone="muted" />
											</TableCell>
											<TableCell className="text-right">
												{isZero ? (
													<Money cent={0} tone="muted" />
												) : (
													<Money cent={count * d.cent} />
												)}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</div>
					<Separator className="my-4" />
					<div className="flex flex-col">
						<DataRow label="Zwischensumme Scheine">
							<Money cent={sumScheine} />
						</DataRow>
						<DataRow label="Zwischensumme Münzen">
							<Money cent={sumMuenzen} />
						</DataRow>
						<DataRow label="Gezählter Endbestand" emphasis divider>
							<Money cent={protokoll.gezaehlt_cent} emphasis />
						</DataRow>
					</div>
				</CardContent>
			</Card>

			{ausgaben.length > 0 ? (
				<Card>
					<CardHeader>
						<CardTitle as="h2" className="flex items-center gap-2">
							<ReceiptText className="h-4 w-4 text-primary" />
							Betriebliche Ausgaben
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="overflow-x-auto rounded-lg border border-border/60">
							<Table>
								<TableHeader className="bg-muted/40">
									<TableRow className="hover:bg-transparent">
										<TableHead className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
											Bezeichnung
										</TableHead>
										<TableHead className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
											Empfänger
										</TableHead>
										<TableHead className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
											Beleg-Nr.
										</TableHead>
										<TableHead className="text-right text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
											USt.
										</TableHead>
										<TableHead className="text-right text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
											Betrag
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{ausgaben.map((a) => {
										const bp = a.ust_basis_punkte ?? 0;
										const ust = ustAnteilCent(a.betrag_cent, bp);
										return (
											<TableRow key={a.id}>
												<TableCell>{a.bezeichnung}</TableCell>
												<TableCell className="text-muted-foreground">
													{a.empfaenger || "Keine Angabe"}
												</TableCell>
												<TableCell className="font-mono text-muted-foreground">
													{a.beleg_nr || "Keine Angabe"}
												</TableCell>
												<TableCell className="text-right tabular-nums text-muted-foreground">
													{formatUstSatzLib(bp)}
													{bp > 0 ? (
														<span className="ml-1 text-[10px] text-muted-foreground/70">
															(<Money cent={ust} tone="muted" />)
														</span>
													) : null}
												</TableCell>
												<TableCell className="text-right">
													<Money cent={a.betrag_cent} />
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</div>
						<Separator className="my-3" />
						<DataRow label="Summe Ausgaben" emphasis>
							<Money cent={protokoll.ausgaben_cent} emphasis />
						</DataRow>
						<UstBreakdown
							ausgaben={ausgaben}
							bruttoCent={protokoll.ausgaben_cent}
						/>
					</CardContent>
				</Card>
			) : null}

			<Card>
				<CardHeader>
					<CardTitle as="h2" className="flex items-center gap-2">
						<Calculator className="h-4 w-4 text-primary" />
						Zusammenfassung
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="flex flex-col">
						<DataRow label="Anfangsbestand (Wechselgeld)">
							<Money cent={protokoll.wechselgeld_cent} tone="muted" />
						</DataRow>
						<DataRow label="Gezählter Endbestand">
							<Money cent={protokoll.gezaehlt_cent} tone="muted" />
						</DataRow>
						<DataRow label="Betriebliche Ausgaben">
							<Money cent={protokoll.ausgaben_cent} tone="muted" />
						</DataRow>
						<DataRow label="Kassenbestand brutto" emphasis divider>
							<Money cent={protokoll.bestand_cent} emphasis />
						</DataRow>
						{protokoll.kartenzahlung_cent > 0 ? (
							<DataRow label="Kartenzahlung">
								<Money cent={protokoll.kartenzahlung_cent} tone="muted" />
							</DataRow>
						) : null}
					</div>

					{sumupTage.length > 0 ? (
						<div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-3 text-sm">
							<p className="flex items-center gap-2 font-medium text-foreground">
								<CreditCard className="h-4 w-4 text-muted-foreground" />
								Kartenzahlung aus SumUp übernommen
							</p>
							<ul className="mt-2 space-y-1 text-xs text-muted-foreground">
								{sumupTage.map((t) => (
									<li
										key={t.id}
										className="flex flex-wrap items-center gap-x-3 tabular-nums"
									>
										<span>{formatDateDe(t.datum)}</span>
										<span data-financial>
											{t.anzahl} {t.anzahl === 1 ? "Zahlung" : "Zahlungen"}
											{t.erstattet_cent > 0
												? `, ${formatCent(t.erstattet_cent)} erstattet`
												: ""}
										</span>
										<span data-financial className="ml-auto text-foreground">
											{formatCent(t.kartenzahlung_cent)}
										</span>
									</li>
								))}
							</ul>
							{protokoll.storniert_am ? (
								<p className="mt-2 text-xs text-muted-foreground">
									Mit dem Storno sind diese Tage wieder frei und können in einem
									neuen Protokoll übernommen werden.
								</p>
							) : null}
						</div>
					) : null}

					{protokoll.kartenzahlung_cent > 0 ? (
						<div className="space-y-2">
							<div className="flex flex-col items-start gap-2 rounded-xl border border-border/60 bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
								<span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
									<Banknote className="h-4 w-4 text-muted-foreground" />
									Tageseinnahmen netto (ohne Kartenzahlung)
								</span>
								<Money cent={protokoll.tageseinnahmen_cent} emphasis />
							</div>
							<div className="flex flex-col items-start gap-2 rounded-xl border border-primary/25 bg-primary/[0.05] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
								<span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
									<Banknote className="h-4 w-4 text-primary" />
									Tageseinnahmen netto (mit Kartenzahlung)
								</span>
								<Money
									cent={
										protokoll.tageseinnahmen_cent + protokoll.kartenzahlung_cent
									}
									tone="primary"
									emphasis
									className="text-base"
								/>
							</div>
						</div>
					) : (
						<div className="flex flex-col items-start gap-2 rounded-xl border border-primary/25 bg-primary/[0.05] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
							<span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
								<Banknote className="h-4 w-4 text-primary" />
								Tageseinnahmen netto
							</span>
							<Money
								cent={protokoll.tageseinnahmen_cent}
								tone="primary"
								emphasis
								className="text-base"
							/>
						</div>
					)}
				</CardContent>
			</Card>

			{umsatzUst.length > 0 ? (
				<Card>
					<CardHeader>
						<CardTitle as="h2" className="flex items-center gap-2">
							<Calculator className="h-4 w-4 text-primary" />
							Umsatz nach USt.
							{protokoll.kartenzahlung_cent > 0 ? (
								<span className="text-xs font-normal text-muted-foreground">
									{protokoll.umsatz_ust_basis === "pre_card"
										? "(ohne Kartenzahlung)"
										: "(inkl. Kartenzahlung)"}
								</span>
							) : null}
						</CardTitle>
					</CardHeader>
					<CardContent>
						<UmsatzUstBreakdown splits={umsatzUst} />
					</CardContent>
				</Card>
			) : null}

			{protokoll.pdf_sha256 ? (
				<Card>
					<CardHeader>
						<CardTitle as="h2" className="flex items-center gap-2">
							<Fingerprint className="h-4 w-4 text-primary" />
							Prüfsumme
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-1 break-all font-mono text-xs text-muted-foreground">
						<p className="flex items-center gap-3">
							<ReceiptSeal hash={protokoll.pdf_sha256} />
							<span>
								<span className="mr-1 text-foreground">SHA256:</span>
								{protokoll.pdf_sha256}
							</span>
						</p>
						{protokoll.storno_pdf_sha256 ? (
							<p className="flex items-center gap-3">
								<ReceiptSeal hash={protokoll.storno_pdf_sha256} />
								<span>
									<span className="mr-1 text-foreground">Storno-SHA256:</span>
									{protokoll.storno_pdf_sha256}
								</span>
							</p>
						) : null}
					</CardContent>
				</Card>
			) : null}
		</div>
	);
}

function UstBreakdown({
	ausgaben,
	bruttoCent,
}: {
	ausgaben: Array<{ betrag_cent: number; ust_basis_punkte: number }>;
	bruttoCent: number;
}) {
	const groups = groupByUstRate(ausgaben);
	if (!hasUstBreakdown(groups)) return null;
	const totalNetto = groups.reduce((s, g) => s + g.netto_cent, 0);
	const totalUst = groups.reduce((s, g) => s + g.ust_cent, 0);
	return (
		<div className="mt-4">
			<FieldLabel className="mb-2">USt.-Aufgliederung</FieldLabel>
			<div className="overflow-x-auto rounded-lg border border-border/60">
				<table className="w-full text-sm">
					<thead className="bg-muted/40">
						<tr>
							<th className="px-3 py-1.5 text-left text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
								Satz
							</th>
							<th className="px-3 py-1.5 text-right text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
								Netto
							</th>
							<th className="px-3 py-1.5 text-right text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
								USt.
							</th>
							<th className="px-3 py-1.5 text-right text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
								Brutto
							</th>
						</tr>
					</thead>
					<tbody>
						{groups.map((g) => (
							<tr key={g.bp} className="border-t border-border/60">
								<td className="px-3 py-1.5 tabular-nums text-muted-foreground">
									{formatUstSatzLib(g.bp)}
								</td>
								<td className="px-3 py-1.5 text-right">
									<Money cent={g.netto_cent} />
								</td>
								<td className="px-3 py-1.5 text-right">
									{g.ust_cent === 0 ? (
										<Money cent={0} tone="muted" />
									) : (
										<Money cent={g.ust_cent} />
									)}
								</td>
								<td className="px-3 py-1.5 text-right">
									<Money cent={g.brutto_cent} />
								</td>
							</tr>
						))}
						<tr className="border-t border-foreground/20 font-medium">
							<td className="px-3 py-1.5">Summe</td>
							<td className="px-3 py-1.5 text-right">
								<Money cent={totalNetto} emphasis />
							</td>
							<td className="px-3 py-1.5 text-right">
								<Money cent={totalUst} emphasis />
							</td>
							<td className="px-3 py-1.5 text-right">
								<Money cent={bruttoCent} emphasis />
							</td>
						</tr>
					</tbody>
				</table>
			</div>
		</div>
	);
}

function UmsatzUstBreakdown({
	splits,
}: {
	splits: Array<{ ust_basis_punkte: number; betrag_cent: number }>;
}) {
	const groups = groupByUstRate(splits);
	const totalNetto = groups.reduce((s, g) => s + g.netto_cent, 0);
	const totalUst = groups.reduce((s, g) => s + g.ust_cent, 0);
	const totalBrutto = groups.reduce((s, g) => s + g.brutto_cent, 0);
	return (
		<div className="overflow-x-auto rounded-lg border border-border/60">
			<table className="w-full text-sm">
				<thead className="bg-muted/40">
					<tr>
						<th className="px-3 py-1.5 text-left text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
							Satz
						</th>
						<th className="px-3 py-1.5 text-right text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
							Netto
						</th>
						<th className="px-3 py-1.5 text-right text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
							USt.
						</th>
						<th className="px-3 py-1.5 text-right text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
							Brutto
						</th>
					</tr>
				</thead>
				<tbody>
					{groups.map((g) => (
						<tr key={g.bp} className="border-t border-border/60">
							<td className="px-3 py-1.5 tabular-nums text-muted-foreground">
								{formatUstSatzLib(g.bp)}
							</td>
							<td className="px-3 py-1.5 text-right">
								<Money cent={g.netto_cent} />
							</td>
							<td className="px-3 py-1.5 text-right">
								{g.ust_cent === 0 ? (
									<Money cent={0} tone="muted" />
								) : (
									<Money cent={g.ust_cent} />
								)}
							</td>
							<td className="px-3 py-1.5 text-right">
								<Money cent={g.brutto_cent} />
							</td>
						</tr>
					))}
					<tr className="border-t border-foreground/20 font-medium">
						<td className="px-3 py-1.5">Summe</td>
						<td className="px-3 py-1.5 text-right">
							<Money cent={totalNetto} emphasis />
						</td>
						<td className="px-3 py-1.5 text-right">
							<Money cent={totalUst} emphasis />
						</td>
						<td className="px-3 py-1.5 text-right">
							<Money cent={totalBrutto} emphasis />
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	);
}

function ReceiptSeal({ hash }: { hash: string }) {
	return (
		<svg
			aria-hidden="true"
			className="size-20 shrink-0 text-primary"
			viewBox="0 0 400 400"
			stroke="currentColor"
			strokeWidth="2"
			fill="none"
		>
			{receiptPattern(hash).map((petal) => (
				<ellipse
					key={petal.rx + petal.transform}
					cx={200}
					cy={200}
					{...petal}
				/>
			))}
			{[176, 168, 116].map((r) => (
				<circle key={r} cx="200" cy="200" r={r} className="stroke-brass" />
			))}
		</svg>
	);
}
