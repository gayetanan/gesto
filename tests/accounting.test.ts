import { describe, it, expect } from "vitest";
import { postEntry } from "../src/lib/accounting";
const tx: any = { financialPeriod: { findFirst: async () => null }, chartOfAccount: { findMany: async () => [] }, journalEntry: { count: async () => 0, create: async (args: any) => args.data } };
describe("double entry", () => {
  it("accepts balanced entries", async () => {
    const entry = await postEntry(tx, { businessId: "b", description: "t", createdBy: "u", lines: [{ accountId: "a", debit: 100, currency: "HTG" }, { accountId: "b", credit: 100, currency: "HTG" }] });
    expect(entry.number).toBe("JE-000001");
  });
  it("rejects unbalanced entries", async () => {
    await expect(postEntry(tx, { businessId: "b", description: "t", createdBy: "u", lines: [{ accountId: "a", debit: 100, currency: "HTG" }, { accountId: "b", credit: 90, currency: "HTG" }] })).rejects.toThrow("UNBALANCED");
  });
});

import { isCashLedger, rollUpBalances } from "../src/lib/accountingadmin";
describe("kont gwoup", () => {
  // 1000 → 1030 Mobile Delmas (gwoup) → 1031 MonCash, 1032 NatCash ; 1000 → 1040 Mobile USA (gwoup) → 1041 Zelle
  const coa = [{ id: "c", code: "1000", parentId: null, isGroup: false }, { id: "md", code: "1030", parentId: "c", isGroup: true }, { id: "mc", code: "1031", parentId: "md", isGroup: false },
    { id: "nc", code: "1032", parentId: "md", isGroup: false }, { id: "us", code: "1040", parentId: "c", isGroup: true }, { id: "ze", code: "1041", parentId: "us", isGroup: false }, { id: "ar", code: "1100", parentId: null, isGroup: false }];
  it("sèlman kont an kès ki pa gwoup ka lye ak yon kont kès", () => {
    expect(isCashLedger(coa, "mc")).toBe(true); expect(isCashLedger(coa, "ze")).toBe(true);
    expect(isCashLedger(coa, "us")).toBe(false); expect(isCashLedger(coa, "md")).toBe(false); expect(isCashLedger(coa, "ar")).toBe(false);
  });
  it("balans gwoup = total pitit yo", () => {
    const total = rollUpBalances(coa, new Map([["mc", 8000], ["nc", 2000], ["ze", 500]]));
    expect(total.get("md")).toBe(10000); expect(total.get("us")).toBe(500); expect(total.get("c")).toBe(10500); expect(total.get("mc")).toBe(8000);
  });
  it("postEntry refize yon kont gwoup", async () => {
    const groupTx: any = { ...tx, chartOfAccount: { findMany: async () => [{ code: "1040" }] } };
    await expect(postEntry(groupTx, { businessId: "b", description: "t", createdBy: "u", lines: [{ accountId: "us", debit: 100, currency: "HTG" }, { accountId: "x", credit: 100, currency: "HTG" }] })).rejects.toThrow(/GROUP_ACCOUNT/);
  });
});

import { effectiveBranchOf, subtreeOf } from "../src/lib/accountingadmin";
describe("gwoup kont pa filyal", () => {
  // 1000 → 1030 Mobile Delmas (filyal: delmas) → 1031 MonCash Delmas ; 1000 → 1050 Mobile PV (filyal: pv) → 1051 MonCash PV ; 1000 → 1020 Unibank (tout filyal)
  const coa = [{ id: "c", parentId: null, branchId: null }, { id: "md", parentId: "c", branchId: "delmas" }, { id: "mcd", parentId: "md", branchId: null },
    { id: "mp", parentId: "c", branchId: "pv" }, { id: "mcp", parentId: "mp", branchId: null }, { id: "ub", parentId: "c", branchId: null }];
  it("yon kont eritye filyal gwoup li", () => {
    expect(effectiveBranchOf(coa, "mcd")).toBe("delmas"); expect(effectiveBranchOf(coa, "mcp")).toBe("pv");
    expect(effectiveBranchOf(coa, "md")).toBe("delmas"); expect(effectiveBranchOf(coa, "ub")).toBeNull(); expect(effectiveBranchOf(coa, "c")).toBeNull();
  });
  it("subtreeOf jwenn tout kont anba yon gwoup", () => {
    expect([...subtreeOf(coa, "md")].sort()).toEqual(["mcd", "md"]); expect(subtreeOf(coa, "c").size).toBe(6);
  });
});
