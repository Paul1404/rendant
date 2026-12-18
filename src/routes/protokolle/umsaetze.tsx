import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ClubIncome } from "@/components/club-income";
import { HistoricalRevenueOverview } from "@/components/historical-revenue-overview";
import { PageHeader } from "@/components/page-header";
import { RevenueHighlights } from "@/components/revenue-highlights";
import { SumupOpenDays } from "@/components/sumup-open-days";
import { toComparisonEntries } from "@/lib/anlass-comparison";
import { orpc, orpcClient } from "@/lib/orpc";
import { hasPermission } from "@/lib/permissions";
import { requireClubPermission } from "@/lib/route-permissions";

const historicalQueryOptions = orpc.historicalRevenue.list.queryOptions({
	refetchInterval: 15_000,
	refetchIntervalInBackground: false,
	refetchOnWindowFocus: "always",
});

const protocolsQueryOptions = orpc.protokolle.list.queryOptions({
	input: { includeStorniert: true },
	refetchInterval: 15_000,
	refetchIntervalInBackground: false,
	refetchOnWindowFocus: "always",
});

const anlassKatalogQueryOptions = orpc.anlassKatalog.list.queryOptions({
	refetchOnWindowFocus: "always",
});

export const Route = createFileRoute("/protokolle/umsaetze")({
	beforeLoad: ({ context }) =>
		requireClubPermission(context.user, "finance.read"),
	loader: async ({ context }) => {
		const [, , , sumup] = await Promise.all([
			context.queryClient.ensureQueryData(historicalQueryOptions),
			context.queryClient.ensureQueryData(protocolsQueryOptions),
			context.queryClient.ensureQueryData(anlassKatalogQueryOptions),
			orpcClient.settings.getSumupActive(),
		]);
		return { sumupActive: sumup.active };
	},
	head: () => ({ meta: [{ title: "Umsätze im Vergleich · Rendant" }] }),
	component: RevenueComparisonPage,
});

function RevenueComparisonPage() {
	const { data: historical } = useSuspenseQuery(historicalQueryOptions);
	const { data: protocols } = useSuspenseQuery(protocolsQueryOptions);
	const { data: anlassKatalog } = useSuspenseQuery(anlassKatalogQueryOptions);
	const { user } = Route.useRouteContext();
	const { sumupActive } = Route.useLoaderData();
	return (
		<div className="space-y-8">
			<PageHeader
				eyebrow="Auswertung"
				title="Umsätze im Vergleich"
				description="Umsätze nach Bereich und Zeitraum, einschließlich Altunterlagen."
			/>
			{(user.role === "admin" || user.role === "board") && (
				<ClubIncome entries={toComparisonEntries(historical, protocols)} />
			)}
			<RevenueHighlights historical={historical} protocols={protocols} />
			{sumupActive ? (
				<SumupOpenDays canCreate={hasPermission(user, "protocols.create")} />
			) : null}
			<HistoricalRevenueOverview
				initialHistorical={historical}
				protocols={protocols}
				anlassKatalog={anlassKatalog}
				canCreate={hasPermission(user, "revenues.manage")}
				permissions={user.permissions}
			/>
		</div>
	);
}
