import * as v from "valibot";
import { SVU_TENANT_ID, type TenantContext } from "@/server/tenant-context";

const integer = v.pipe(v.number(), v.safeInteger());
const year = v.strictObject({
	year: integer,
	billed: integer,
	paid: integer,
	submitted: integer,
	open: integer,
	pending: integer,
	forecast: v.nullable(integer),
	estimated: integer,
});
const snapshot = v.strictObject({
	current: integer,
	years: v.pipe(v.array(year), v.minLength(2), v.maxLength(10)),
});

export async function readContributions(tenant: TenantContext) {
	if (
		tenant.id !== SVU_TENANT_ID ||
		(tenant.role !== "admin" && tenant.role !== "board")
	)
		return null;
	const key = process.env.SVU_REVENUE_KEY;
	if (!key || key.length < 32) return { available: false as const };
	try {
		const response = await fetch("https://svu.kontor2.com/api/rendant", {
			headers: { Authorization: `Bearer ${key}` },
			redirect: "error",
			signal: AbortSignal.timeout(6000),
			cache: "no-store",
		});
		if (!response.ok) return { available: false as const };
		const data = v.parse(snapshot, await response.json());
		const years = new Set(data.years.map((y) => y.year));
		if (
			years.size !== data.years.length ||
			!years.has(data.current) ||
			!years.has(data.current + 1)
		)
			return { available: false as const };
		return { available: true as const, ...data };
	} catch {
		return { available: false as const };
	}
}
