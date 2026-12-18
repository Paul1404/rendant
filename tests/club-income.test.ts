import { expect, it } from "vitest";
import { annualIncome, clubIncome } from "@/lib/club-income";

it("includes collected debits once and removes returned amounts", () => {
 const year = {paid: 5400, submitted: 12000, billed: 20400, pending: 3000, forecast: 24000};
 expect(clubIncome(100000, year)).toEqual({paidContributions:17400,total:117400});
 expect(clubIncome(100000, {...year, submitted:0})).toEqual({paidContributions:5400,total:105400});
});

it("shares the annual scope and flags potential duplicates on both pages", () => {
 const entries = [
  {date:"2025-12-31",occasion:"Vorjahr",revenueCent:100},
  {date:"2026-01-01",occasion:"Test",revenueCent:8000},
  {date:"2026-12-31",occasion:"Fest",revenueCent:2000},
 ];
 const fees = {year:2026,paid:500,submitted:1500};
 expect(annualIncome(entries,fees)).toEqual({year:2026,turnover:10000,paidContributions:2000,total:12000,overlap:false});
 expect(annualIncome([...entries,{date:"2026-03-01",occasion:"Mitgliedsbeiträge",revenueCent:2000}],fees).overlap).toBe(true);
});
