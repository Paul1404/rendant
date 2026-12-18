import type { ProtokollRow } from "@/lib/protokoll-types";

export type ProtokollEventGroup = {
	key: string;
	label: string;
	items: ProtokollRow[];
	sumActiveCent: number;
	hasCardRevenue: boolean;
};

// Sales-point notes distinguish tills within an event. Other qualifiers can
// identify different events and must remain part of the grouping key.
function legacyEventLabel(label: string): string {
	return label
		.trim()
		.replace(/\s+/g, " ")
		.replace(
			/\s+\((?:Schnapsbar|Cocktailbar|Bierbar|Weinbar|Bar|Theke|Küche|Grill|Kasse(?: \d+)?)\)$/iu,
			"",
		);
}

// Catalogue identity, date and reporting area remain authoritative. Legacy
// labels differ only by whitespace, casing or an explicit sales-point note.
export function groupProtokollEvents(
	items: ProtokollRow[],
): ProtokollEventGroup[] {
	const groups = new Map<string, ProtokollEventGroup>();
	for (const item of items) {
		const key = JSON.stringify([
			item.anlass_datum,
			item.anlass_katalog_id ? "catalogue" : "label",
			item.anlass_katalog_id ??
				legacyEventLabel(item.anlass).toLocaleLowerCase("de-DE"),
			item.umsatzbereich,
		]);
		let group = groups.get(key);
		if (!group) {
			group = {
				key,
				label: item.anlass_katalog_id
					? item.anlass
					: legacyEventLabel(item.anlass),
				items: [],
				sumActiveCent: 0,
				hasCardRevenue: false,
			};
			groups.set(key, group);
		}
		group.items.push(item);
		if (!item.storniert_am) {
			group.sumActiveCent += item.tageseinnahmen_cent + item.kartenzahlung_cent;
			group.hasCardRevenue ||= item.kartenzahlung_cent !== 0;
		}
	}
	return [...groups.values()];
}

// Page size is a target: an event may exceed it, but is never split. Input is
// already in display order (months descending, then existing receipt order).
export function paginateProtokollEvents(
	groups: ProtokollEventGroup[],
	pageSize: number,
): ProtokollRow[][] {
	const pages: ProtokollRow[][] = [];
	let page: ProtokollRow[] = [];
	for (const group of groups) {
		if (page.length && page.length + group.items.length > pageSize) {
			pages.push(page);
			page = [];
		}
		page.push(...group.items);
	}
	if (page.length) pages.push(page);
	return pages;
}
