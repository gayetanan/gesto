import { describe, it, expect } from "vitest";
import { resolveMaterials } from "../src/lib/services";
import { trialBalance, incomeStatement, balanceSheet, type Row } from "../src/lib/reports";
describe("service materials", () => {
  const config = [{ productId: "g", quantity: 1, mode: "VARIABLE" }, { productId: "p", quantity: 1, mode: "FIXED" }, { productId: "m", quantity: 0, mode: "MANUAL" }];
  it("fixed / variable / manual / extra", () => {
    const resolved = resolveMaterials(config, 5, [{ productId: "m", qty: 2 }], [{ productId: "g", qty: 1 }]);
    expect(Object.fromEntries(resolved.map(material => [material.productId, material.qty]))).toEqual({ g: 6, p: 1, m: 2 });
  });
});
const makeRow = (code: string, type: string, debit: number, credit: number): Row => ({ accountId: code, code, name: code, type, currency: "", debit, credit });
describe("financial statements", () => {
  const rows = [makeRow("1000", "ASSET", 1200, 200), makeRow("2000", "LIABILITY", 0, 300), makeRow("3000", "EQUITY", 0, 500), makeRow("4000", "REVENUE", 0, 400), makeRow("5000", "EXPENSE", 200, 0)];
  it("trial balance balances", () => { expect(trialBalance(rows).balanced).toBe(true); });
  it("net profit = revenue - expenses", () => { expect(incomeStatement(rows).net).toBe(200); });
  it("balance sheet: assets = liabilities + equity + earnings", () => { expect(balanceSheet(rows).balanced).toBe(true); });
});
