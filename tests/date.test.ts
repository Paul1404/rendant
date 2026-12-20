import { describe, expect, it } from "vitest";
import * as v from "valibot";
import {
	addIsoCalendarDays,isTwoAmBerlin,
	isIsoCalendarDate,
	isoCalendarDayDifference,
} from "@/lib/date";
import { ExportQuerySchema } from "@/lib/schemas";

describe("ISO calendar dates", () => {
	it("validates real Gregorian dates", () => {
		expect(isIsoCalendarDate("2024-02-29")).toBe(true);
		expect(isIsoCalendarDate("2023-02-29")).toBe(false);
		expect(isIsoCalendarDate("2026-04-31")).toBe(false);
		expect(isIsoCalendarDate("2026-13-01")).toBe(false);
		expect(isIsoCalendarDate("2026-1-01")).toBe(false);
	});

	it("does calendar arithmetic without daylight-saving drift", () => {
		expect(addIsoCalendarDays("2026-03-29", 1)).toBe("2026-03-30");
		expect(addIsoCalendarDays("2026-01-01", -1)).toBe("2025-12-31");
		expect(isoCalendarDayDifference("2026-03-30", "2026-03-28")).toBe(2);
	});
});

describe("export date range", () => {
	it("rejects impossible and reversed ranges", () => {
		expect(
			v.safeParse(ExportQuerySchema, {
				von: "2026-02-30",
				bis: "2026-03-01",
			}).success,
		).toBe(false);
		expect(
			v.safeParse(ExportQuerySchema, {
				von: "2026-03-02",
				bis: "2026-03-01",
			}).success,
		).toBe(false);
	});
});

it("shows the night greeting during the Berlin 02 hour in summer and winter",()=>{
 expect(isTwoAmBerlin(new Date("2026-07-01T00:00Z"))).toBe(true)
 expect(isTwoAmBerlin(new Date("2026-01-01T01:59Z"))).toBe(true)
 expect(isTwoAmBerlin(new Date("2026-01-01T02:00Z"))).toBe(false)
 expect(isTwoAmBerlin(new Date("2026-03-29T01:00Z"))).toBe(false)
})
