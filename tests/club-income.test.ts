import { expect, it } from "vitest";
import { clubIncome } from "@/lib/club-income";

it("includes collected debits once and removes returned amounts", () => {
 const year = {paid: 5400, submitted: 12000, billed: 20400, pending: 3000, forecast: 24000};
 expect(clubIncome(100000, year)).toEqual({paidContributions:17400,total:117400});
 expect(clubIncome(100000, {...year, submitted:0})).toEqual({paidContributions:5400,total:105400});
});
