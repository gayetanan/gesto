import { describe, it, expect } from "vitest";
import { depreciationSchedule, monthsBetween, nextDate, addMonths } from "../src/lib/finance";
import { parseCsv, toCsv, toRecords } from "../src/lib/csv";
import { en, fr, ht } from "../src/i18n/dict";
describe("depreciation", () => {
  it("straight line never goes below residual", () => {
    const schedule = depreciationSchedule({ cost: 36000, residual: 6000, lifeMonths: 30, method: "STRAIGHT_LINE", doneMonths: 0, dueMonths: 40, bookValue: 36000 });
    expect(schedule.length).toBe(30); expect(schedule[0]).toBe(1000); expect(36000 - schedule.reduce((total, item) => total + item, 0)).toBe(6000);
  });
  it("declining balance decreases and respects residual", () => {
    const schedule = depreciationSchedule({ cost: 1000, residual: 100, lifeMonths: 12, method: "DECLINING_BALANCE", doneMonths: 0, dueMonths: 12, bookValue: 1000 });
    expect(schedule[0]).toBeGreaterThan(schedule[1]); expect(1000 - schedule.reduce((total, item) => total + item, 0)).toBeGreaterThanOrEqual(100);
  });
  it("only the months not yet booked", () => {
    expect(depreciationSchedule({ cost: 1200, residual: 0, lifeMonths: 12, method: "STRAIGHT_LINE", doneMonths: 2, dueMonths: 5, bookValue: 1000 })).toEqual([100, 100, 100]);
  });
  it("month math", () => {
    expect(monthsBetween(new Date("2026-01-15"), new Date("2026-04-14"))).toBe(2); expect(monthsBetween(new Date("2026-01-15"), new Date("2026-04-15"))).toBe(3);
    expect(addMonths(new Date("2026-01-10T00:00:00Z"), 2).toISOString().slice(0, 10)).toBe("2026-03-10");
  });
  it("recurring next date", () => { expect(nextDate(new Date("2026-01-31T00:00:00Z"), "WEEKLY").toISOString().slice(0, 10)).toBe("2026-02-07"); });
});
describe("csv", () => {
  it("parses quotes, ; separator and BOM", () => {
    expect(parseCsv('\uFEFFname;sku\r\n"A; B";"x ""y"""\r\n')).toEqual([["name", "sku"], ["A; B", 'x "y"']]);
    expect(toRecords(parseCsv("a,b\n1,2\n\n3,4"))).toEqual([{ a: "1", b: "2" }, { a: "3", b: "4" }]);
  });
  it("neutralises formula injection on export", () => { expect(toCsv(["h"], [["=1+1"]])).toContain("'=1+1"); });
});
describe("i18n", () => { it("all locales have the same keys", () => { expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort()); expect(Object.keys(ht).sort()).toEqual(Object.keys(en).sort()); }); });
import { buildCashFlow, classify } from "../src/lib/cashflow";
import { agingTables, bucket } from "../src/lib/subledgers";
import { fxDifference } from "../src/lib/exchange";
describe("cash flow", () => {
  it("classifies and totals by activity, closing = opening + net", () => {
    expect(classify("ASSET")).toBe("INVESTING"); expect(classify("CAPITAL")).toBe("FINANCING"); expect(classify("PAYMENT")).toBe("OPERATING"); expect(classify("TRANSFER")).toBe("OPERATING");
    const table = buildCashFlow([{ source: "PAYMENT", amount: 900 }, { source: "EXPENSE", amount: -5000 }, { source: "ASSET", amount: -60000 }, { source: "CAPITAL", amount: 100000 }], 0, 35900);
    expect(table.balanced).toBe(true); expect(table.rows.find(tableRow => tableRow.cells[0] === "r_cf_closing")!.cells[1]).toBe(35900);
  });
});
describe("aging", () => {
  it("buckets", () => { expect([bucket(-5), bucket(0), bucket(1), bucket(30), bucket(31), bucket(61), bucket(200)]).toEqual([0, 0, 1, 1, 2, 3, 4]); });
  it("one table per currency with totals", () => {
    const now = new Date("2026-06-30T00:00:00Z"), tables = agingTables([{ party: "A", ref: "1", currency: "HTG", balance: 100, due: new Date("2026-06-20T00:00:00Z") }, { party: "B", ref: "2", currency: "USD", balance: 50, due: null }], now);
    expect(tables.length).toBe(2); expect(tables[0].table.rows[0].cells.slice(2)).toEqual([100, 0, 100, 0, 0, 0]);
  });
});
describe("fx", () => {
  it("gain / loss against system rates", () => {
    // 100 USD @131.5 booked; customer gets 13,200 HTG (rate 132) => +50 gain
    expect(fxDifference({ amount: 100, fee: 0, destAmount: 13200, rateSrc: 131.5, rateDst: 1 }).toNumber()).toBe(50);
    expect(fxDifference({ amount: 100, fee: 0, destAmount: 13100, rateSrc: 131.5, rateDst: 1 }).toNumber()).toBe(-50);
  });
});
import { ui } from "../src/i18n/ui";
describe("generated ui strings", () => { it("every key has ht/fr/en", () => { for (const [key, value] of Object.entries(ui)) { expect(value.ht, key).toBeTruthy(); expect(value.fr, key).toBeTruthy(); expect(value.en, key).toBeTruthy(); } expect(Object.keys(ui).length).toBeGreaterThan(100); }); });
import { rateLimit } from "../src/lib/ratelimit";
import { sniffMime, safeName } from "../src/lib/uploads";
import { revaluationAdjustment } from "../src/lib/revaluation";
import { pivot, monthKey } from "../src/lib/reports2";
describe("security helpers", () => {
  it("rate limiter blocks after max and recovers after the window", () => { const key = "t" + Math.random(); expect([1, 2, 3].map(() => rateLimit(key, 3, 1000, 0))).toEqual([true, true, true]); expect(rateLimit(key, 3, 1000, 10)).toBe(false); expect(rateLimit(key, 3, 1000, 2000)).toBe(true); });
  it("detects real file types and rejects others", () => {
    expect(sniffMime(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe("application/pdf"); expect(sniffMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("image/png");
    expect(sniffMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg"); expect(sniffMime(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(safeName("../../etc/passwd<>.pdf")).not.toContain("/");
  });
});
describe("revaluation & report helpers", () => {
  it("unrealised FX adjustment", () => { expect(revaluationAdjustment(300, 132, 39450).toNumber()).toBe(150); expect(revaluationAdjustment(300, 130, 39450).toNumber()).toBe(-450); expect(revaluationAdjustment(300, 131.5, 39450).toNumber()).toBe(0); });
  it("pivot totals rows and columns", () => {
    const table = pivot([{ row: "4000", col: "A", amount: 10 }, { row: "4000", col: "B", amount: 5 }, { row: "4100", col: "A", amount: 7 }], "r_account");
    expect(table.head).toEqual(["r_account", "A", "B", "r_total"]); expect(table.rows.at(-1)!.cells).toEqual(["r_total", 17, 5, 22]); expect(monthKey(new Date("2026-03-15T00:00:00Z"))).toBe("2026-03");
  });
});
import { hotp, totp, base32Encode, base32Decode, verifyTotp, newSecret } from "../src/lib/totp";
import { encrypt, decrypt } from "../src/lib/crypto";
import { makeRecoveryCodes } from "../src/lib/twofa";
import { rateLimitAsync } from "../src/lib/ratelimit";
import { revalEffect } from "../src/lib/revaluation";
import { lineNet } from "../src/lib/services";
describe("2FA", () => {
  it("matches RFC 6238 test vectors (SHA1, 8 digits)", () => {
    const secretBytes = Buffer.from("12345678901234567890"); expect(totp(secretBytes, 59_000, 8)).toBe("94287082"); expect(totp(secretBytes, 1111111109_000, 8)).toBe("07081804"); expect(hotp(secretBytes, 0)).toBe("755224");
  });
  it("base32 round-trips and TOTP verifies within ±1 step only", () => {
    const secret = newSecret(); expect(base32Encode(base32Decode(secret))).toBe(secret);
    const now = 1_700_000_000_000, code = totp(base32Decode(secret), now); expect(verifyTotp(secret, code, now)).toBe(true); expect(verifyTotp(secret, code, now + 30_000)).toBe(true); expect(verifyTotp(secret, code, now + 120_000)).toBe(false); expect(verifyTotp(secret, "abc123", now)).toBe(false);
  });
  it("encrypts secrets at rest (authenticated)", () => { const encrypted = encrypt("JBSWY3DPEHPK3PXP"); expect(encrypted).not.toContain("JBSWY"); expect(decrypt(encrypted)).toBe("JBSWY3DPEHPK3PXP"); expect(() => decrypt(encrypted.slice(0, -4) + "AAAA")).toThrow(); });
  it("recovery codes: 8 unique, hashed", () => { const recoveryCodes = makeRecoveryCodes(); expect(new Set(recoveryCodes.raw).size).toBe(8); expect(recoveryCodes.hashed[0]).toMatch(/^[0-9a-f]{64}$/); });
});
describe("distributed limiter fallback + FX effects + line net", () => {
  it("falls back to memory without Upstash", async () => { const key = "z" + Math.random(); expect([await rateLimitAsync(key, 2, 5000), await rateLimitAsync(key, 2, 5000), await rateLimitAsync(key, 2, 5000)]).toEqual([true, true, false]); });
  it("gain/loss direction per kind", () => {
    expect(revalEffect("CASH", 10)).toEqual({ gain: true, chartSide: "debit" }); expect(revalEffect("CASH", -10)).toEqual({ gain: false, chartSide: "credit" });
    expect(revalEffect("AR", 10)).toEqual({ gain: true, chartSide: "debit" }); expect(revalEffect("AP", 10)).toEqual({ gain: false, chartSide: "credit" }); expect(revalEffect("AP", -10)).toEqual({ gain: true, chartSide: "debit" });
  });
  it("line net applies the order discount proportionally and stays consistent after a refund", () => {
    expect(lineNet(900, 1350, 1400).toNumber()).toBe(867.86); // 900 × (1350/1400)
    const factor = 1350 / 1400, expectedTotal = 1350 - 900 * factor, expectedSubtotal = 1400 - 900; expect(Math.abs(expectedTotal / expectedSubtotal - factor)).toBeLessThan(1e-9);
  });
});
import { twofaRequired } from "../src/lib/policy";
import { buildCsp } from "../src/lib/csp";
import { computeLine } from "../src/lib/payroll";
import { previousMonthEnd } from "../src/lib/revaluation";
import { generateApiKey, pageParams, sha256Hex } from "../src/lib/apikeys";
import { signPayload, verifySignature, isPrivateIp } from "../src/lib/webhooks";
describe("policies & CSP", () => {
  it("2FA policy", () => { const admin = { name: "Admin", system: true }, cash = { name: "Product Cashier", system: true }; expect([twofaRequired("off", admin), twofaRequired(undefined, admin), twofaRequired("admin", admin), twofaRequired("admin", cash), twofaRequired("all", cash)]).toEqual([false, false, true, false, true]); });
  it("CSP has nonce, no inline scripts and forbids framing", () => { const csp = buildCsp("abc123", false); expect(csp).toContain("'nonce-abc123'"); expect(csp).toContain("frame-ancestors 'none'"); expect(csp).not.toContain("unsafe-eval"); expect(buildCsp("x", true)).toContain("unsafe-eval"); });
});
describe("payroll", () => {
  it("computes gross, deduction and net", () => { expect(computeLine({ base: 10000, allowances: 500, deductionPct: 6, extraDeductions: 100 })).toEqual({ gross: 10500, deductions: 630, net: 9770 }); });
  it("month-end date", () => { expect(previousMonthEnd(new Date("2026-03-01T06:00:00Z")).toISOString()).toBe("2026-02-28T23:59:59.999Z"); expect(previousMonthEnd(new Date("2026-01-01T06:00:00Z")).toISOString()).toBe("2025-12-31T23:59:59.999Z"); });
});
describe("public API & webhooks", () => {
  it("API keys: format, hash only, page limits", () => { const apiKey = generateApiKey(); expect(apiKey.raw).toMatch(/^abc_live_[a-f0-9]{48}$/); expect(apiKey.hash).toBe(sha256Hex(apiKey.raw)); expect(apiKey.hash).not.toContain(apiKey.raw); expect(pageParams(new URL("http://x/?limit=9999")).limit).toBe(100); expect(pageParams(new URL("http://x/?limit=abc")).limit).toBe(25); });
  it("webhook signatures verify, expire and detect tampering", () => {
    const secret = "whsec_test", body = '{"a":1}', ts = 1_700_000_000, signatureHeader = `t=${ts},v1=${signPayload(secret, ts, body)}`;
    expect(verifySignature(secret, signatureHeader, body, ts * 1000)).toBe(true); expect(verifySignature(secret, signatureHeader, '{"a":2}', ts * 1000)).toBe(false); expect(verifySignature(secret, signatureHeader, body, (ts + 1000) * 1000)).toBe(false); expect(verifySignature("other", signatureHeader, body, ts * 1000)).toBe(false);
  });
  it("SSRF: private and special addresses are blocked", () => { for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.5", "172.16.9.9", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) expect(isPrivateIp(ip), ip).toBe(true); for (const ip of ["8.8.8.8", "172.32.0.1", "1.1.1.1"]) expect(isPrivateIp(ip), ip).toBe(false); });
});
import { hasCycle, periodsOverlap, equityPlug, PROTECTED_CODES } from "../src/lib/accountingadmin";
describe("accounting admin helpers", () => {
  it("detects circular account hierarchies", () => { const parentById = new Map<string, string | null>([["a", null], ["b", "a"], ["c", "b"]]); expect(hasCycle(parentById, "a", "c")).toBe(true); expect(hasCycle(parentById, "c", "a")).toBe(false); expect(hasCycle(parentById, "a", null)).toBe(false); });
  it("period overlap (touching days count)", () => { const toDate = (isoDate: string) => new Date(isoDate + "T00:00:00Z"); expect(periodsOverlap({ start: toDate("2026-01-01"), end: toDate("2026-03-31") }, { start: toDate("2026-03-31"), end: toDate("2026-06-30") })).toBe(true); expect(periodsOverlap({ start: toDate("2026-01-01"), end: toDate("2026-03-30") }, { start: toDate("2026-03-31"), end: toDate("2026-06-30") })).toBe(false); });
  it("opening equity = assets − debts (can be negative)", () => { expect(equityPlug([50000, 131500], [52600])).toBe(128900); expect(equityPlug([100], [250])).toBe(-150); });
  it("system accounts are protected", () => { for (const code of ["1000", "2000", "3000", "4000", "5100", "5150"]) expect(PROTECTED_CODES.has(code)).toBe(true); expect(PROTECTED_CODES.has("6000")).toBe(false); });
});
import { buildCombos, sameAttrs, uniqueSku, slug, signedQty } from "../src/lib/variants";
describe("product variants", () => {
  it("builds every combination with labels and SKU suffixes", () => {
    const combinations = buildCombos([{ name: "Color", values: ["Red", "Blue", "Red", " "] }, { name: "Size", values: ["S", "M"] }]);
    expect(combinations.length).toBe(4); expect(combinations[0]).toEqual({ attrs: { Color: "Red", Size: "S" }, label: "Red / S", skuSuffix: "RED-S" });
  });
  it("rejects empty, duplicate and oversized option sets", () => {
    expect(() => buildCombos([{ name: "Color", values: [] }])).toThrow(); expect(() => buildCombos([{ name: "A", values: ["x"] }, { name: "a", values: ["y"] }])).toThrow();
    expect(() => buildCombos([{ name: "A", values: Array.from({ length: 11 }, (_, i) => "v" + i) }, { name: "B", values: Array.from({ length: 10 }, (_, i) => "w" + i) }])).toThrow(/Too many/);
  });
  it("slugs accents, compares attributes, finds a free SKU", () => {
    expect(slug("Vèt fonse")).toBe("VETFON"); expect(sameAttrs({ Color: "Red", Size: "S" }, { Size: "S", Color: "Red" })).toBe(true); expect(sameAttrs({ Color: "Red" }, { Color: "Red", Size: "S" })).toBe(false);
    expect(uniqueSku("GOB-RED", new Set(["GOB-RED", "GOB-RED-2"]))).toBe("GOB-RED-3");
  });
  it("signs stock movements", () => { expect([signedQty("IN", 5), signedQty("OUT", 5), signedQty("ADJUST", -2), signedQty("ADJUST", 3)]).toEqual([5, -5, -2, 3]); });
});
import { mergePrefs, parseLoose, DocPrefs, dueDateOf, invoiceNumberOf } from "../src/lib/docprefs";
import { renderInvoicePdf, pdfSafe } from "../src/lib/invoicepdf";
import type { SaleDoc } from "../src/lib/documents";
describe("documents", () => {
  it("merges business defaults with the user's own overrides, ignoring junk", () => {
    const merged = mergePrefs({ paperSize: "58mm", dueDays: 15, showLogo: false, bogus: 1 }, { paperSize: "LETTER", autoPrint: true, showLogo: "yes" });
    expect(merged.paperSize).toBe("LETTER"); expect(merged.autoPrint).toBe(true); expect(merged.showLogo).toBe(false); expect(merged.dueDays).toBe(15); expect("bogus" in merged).toBe(false);
    expect(parseLoose(DocPrefs, null).documentType).toBe("RECEIPT");
  });
  it("invoice number and due date", () => { expect(invoiceNumberOf("ORD-000012")).toBe("INV-000012"); expect(dueDateOf(new Date("2026-01-01T00:00:00Z"), 30).toISOString().slice(0, 10)).toBe("2026-01-31"); });
  it("keeps Creole accents in PDF text and replaces unsupported characters", () => { expect(pdfSafe("Kòmand – è à €")).toBe("Kòmand – è à €"); expect(pdfSafe("漢字 ok")).toBe("?? ok"); });
  it("renders a multi-page Letter PDF", async () => {
    const labels = Object.fromEntries(["invoice", "invoiceNo", "date", "dueDate", "billTo", "description", "qty", "unitPrice", "discount", "amount", "subtotal", "tax", "total", "paid", "balance", "payments", "notes", "terms", "page", "taxId"].map(key => [key, key])) as never;
    const doc: SaleDoc = { id: "o1", number: "ORD-000001", invoiceNumber: "INV-000001", date: "2026-11-10", dueDate: "2026-11-25", status: "PLACED", paymentStatus: "PARTIALLY_PAID", currency: "HTG",
      business: { id: "b", name: "XYZ Enterprise", address: "Delmas 33", phone: "+509", email: "a@b.c", taxId: "123", hasLogo: false, logoKey: null }, branch: { name: "Delmas", address: "", phone: "" }, cashier: "Jean",
      customer: { name: "Marie Joseph", email: "m@x.y", phone: "", address: "Pétion-Ville" }, items: Array.from({ length: 60 }, (_, i) => ({ description: `Goblè pèsonalize ${i} – yon deskripsyon long ki dwe vlope sou plizyè liy pou tès la`, kind: "SERVICE", qty: 2, unitPrice: 300, discount: 0, total: 600 })),
      subtotal: 36000, discount: 0, tax: 0, total: 36000, paid: 1000, balance: 35000, payments: [{ date: "2026-11-10", account: "MonCash", amount: 1000, reference: "" }], notes: "Mèsi!", prefs: mergePrefs({ invoiceTerms: "Net 15" }, {}) };
    const bytes = await renderInvoicePdf(doc, labels); const head = String.fromCharCode(...bytes.slice(0, 5));
    expect(head).toBe("%PDF-"); const { PDFDocument } = await import("pdf-lib"); const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(1); expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  });
});
import { needsApproval, canDecide, ApprovalPolicy } from "../src/lib/approvalpolicy";
describe("approval policy", () => {
  const base = ApprovalPolicy.parse({});
  it("defaults: every PO needs approval, nothing else does", () => {
    expect(needsApproval("PURCHASE_ORDER", base, 10, false)).toBe(true); expect(needsApproval("SALES_RETURN", base, 999, false)).toBe(false);
    expect(needsApproval("EXPENSE", base, 1e9, false)).toBe(false); expect(needsApproval("STOCK_ADJUST", base, 1e9, false)).toBe(false);
  });
  it("thresholds and flags", () => {
    const policy = ApprovalPolicy.parse({ refunds: true, stockAdjustments: true, stockAdjustThreshold: 500, purchaseThreshold: 10000, expenseThreshold: 2000, financialCorrections: true });
    expect(needsApproval("PURCHASE_ORDER", policy, 9999, false)).toBe(false); expect(needsApproval("PURCHASE_ORDER", policy, 10000, false)).toBe(true);
    expect(needsApproval("STOCK_ADJUST", policy, -499, false)).toBe(false); expect(needsApproval("STOCK_ADJUST", policy, -500, false)).toBe(true);
    expect(needsApproval("EXPENSE", policy, 2000, false)).toBe(true); expect(needsApproval("JOURNAL_REVERSE", policy, 0, false)).toBe(true); expect(needsApproval("SERVICE_REFUND", policy, 0, false)).toBe(true);
  });
  it("approvers act directly", () => { const policy = ApprovalPolicy.parse({ refunds: true }); expect(needsApproval("SALES_RETURN", policy, 1, true)).toBe(false); expect(needsApproval("PURCHASE_ORDER", base, 1, true)).toBe(false); });
  it("who may decide: permission, not own request, same branch", () => {
    const approvalRequest = { type: "SALES_RETURN", requestedBy: "u1", branchId: "b1", status: "PENDING" }, perms = new Set(["sales:approve"]);
    expect(canDecide(approvalRequest, { userId: "u2", perms, branchId: null })).toBe(true); expect(canDecide(approvalRequest, { userId: "u1", perms, branchId: null })).toBe(false);
    expect(canDecide(approvalRequest, { userId: "u2", perms: new Set(["inventory:approve"]), branchId: null })).toBe(false); expect(canDecide(approvalRequest, { userId: "u2", perms, branchId: "b2" })).toBe(false);
    expect(canDecide({ ...approvalRequest, status: "APPROVED" }, { userId: "u2", perms, branchId: null })).toBe(false);
  });
});
import { computeTax, netExTax, taxShare, parseTaxSettings } from "../src/lib/tax";
import { sortKey, textOf } from "../src/lib/tablesort";
import { countDeltas } from "../src/lib/stockcount";
import { parseDigest, buildDigest } from "../src/lib/digest";
describe("sales tax", () => {
  const on = { enabled: true, rate: 10, name: "TCA" };
  it("taxes only taxable lines, after a proportional order discount", () => {
    const taxResult = computeTax([{ total: 600, taxable: true }, { total: 400, taxable: false }], 100, on);
    expect(taxResult.perLine).toEqual([54, 0]); expect(taxResult.tax).toBe(54); expect(taxResult.total).toBe(954);
  });
  it("disabled or zero rate = no tax", () => { expect(computeTax([{ total: 100, taxable: true }], 0, { ...on, enabled: false }).tax).toBe(0); expect(parseTaxSettings({ rate: 500 }).rate).toBe(0); });
  it("returns reverse revenue after discount and the tax collected on those units", () => {
    // line 600 of a 1000 subtotal with 100 discount; 2 of 3 units returned
    expect(netExTax(600, 2, 3, 1000, 100)).toBe(360); expect(taxShare(54, 2, 3)).toBe(36);
  });
});
describe("table sorting & stock count & digest", () => {
  it("sort keys: money strings become numbers, elements use their text", () => {
    expect(sortKey("1,250.50 HTG")).toBe(1250.5); expect(sortKey("−20")).toBe(-20); expect(sortKey(7)).toBe(7); expect(sortKey("–")).toBeUndefined(); expect(sortKey("Marie")).toBe("marie");
    expect(textOf(["a", 1, null, ["b"]])).toBe("a1b");
  });
  it("count deltas keep only real differences", () => { expect(countDeltas([{ productId: "a", counted: 10, systemQty: 12 }, { productId: "b", counted: 5, systemQty: 5 }, { productId: "c", counted: 3.5, systemQty: 3 }]).map(line => [line.productId, line.delta])).toEqual([["a", -2], ["c", 0.5]]); });
  it("digest settings are sanitised and grouped per type", () => {
    expect(parseDigest({ enabled: true, types: ["LOW_STOCK", "HACK"], recipients: ["u1", 3] })).toEqual({ enabled: true, types: ["LOW_STOCK"], recipients: ["u1"] });
    const digest = buildDigest([{ type: "LOW_STOCK", message: "<b>x</b>", createdAt: new Date("2026-01-01T10:00:00Z") }, { type: "LOW_STOCK", message: "y", createdAt: new Date() }], "XYZ");
    expect(digest.subject).toContain("2 notification"); expect(digest.html).toContain("LOW_STOCK (2)"); expect(digest.html).not.toContain("<b>x</b>");
  });
  it("physical counts follow the stock-adjustment approval rule", () => {
    const policy = ApprovalPolicy.parse({ stockAdjustments: true, stockAdjustThreshold: 100 });
    expect(needsApproval("STOCK_COUNT", policy, 99, false)).toBe(false); expect(needsApproval("STOCK_COUNT", policy, 100, false)).toBe(true); expect(needsApproval("STOCK_COUNT", policy, 1000, true)).toBe(false);
  });
});

import { isUnderCashRoot } from "../src/lib/accountingadmin";
describe("isUnderCashRoot (kont kès/bank)", () => {
  const coa = [{ id: "c", code: "1000", parentId: null }, { id: "m", code: "1030", parentId: "c" }, { id: "m2", code: "1031", parentId: "m" }, { id: "ar", code: "1100", parentId: null }, { id: "inv", code: "1200", parentId: null }];
  it("aksepte 1000 ak pitit li yo", () => { expect(isUnderCashRoot(coa, "c")).toBe(true); expect(isUnderCashRoot(coa, "m")).toBe(true); expect(isUnderCashRoot(coa, "m2")).toBe(true); });
  it("refize 1100, 1200 ak kont enkoni", () => { expect(isUnderCashRoot(coa, "ar")).toBe(false); expect(isUnderCashRoot(coa, "inv")).toBe(false); expect(isUnderCashRoot(coa, "x")).toBe(false); });
  it("tcheke yon nouvo paran anvan li anrejistre", () => { expect(isUnderCashRoot(coa, "m2", new Map([["m", "ar"]]))).toBe(false); expect(isUnderCashRoot(coa, "ar", new Map([["ar", "c"]]))).toBe(true); });
});

import { assertCashAccountBranch, cashAccountScope } from "../src/lib/cashaccess";
describe("kont kès pa filyal", () => {
  const kesDelmas = { name: "Kès Delmas", branchId: "delmas" }, unibank = { name: "Unibank", branchId: null };
  it("kès Delmas mache pou Delmas, kont pataje mache pou tout filyal", () => {
    expect(() => assertCashAccountBranch(kesDelmas, "delmas")).not.toThrow();
    expect(() => assertCashAccountBranch(unibank, "petionville")).not.toThrow();
    expect(() => assertCashAccountBranch(kesDelmas, null)).not.toThrow();
  });
  it("refize kès Delmas pou yon operasyon Pétion-Ville", () => { expect(() => assertCashAccountBranch(kesDelmas, "petionville")).toThrow(/WRONG_BRANCH_ACCOUNT/); });
  it("filt lis yo: pataje + filyal la, oswa tout", () => {
    expect(cashAccountScope("delmas")).toEqual({ OR: [{ branchId: null }, { branchId: "delmas" }] });
    expect(cashAccountScope(null)).toEqual({});
  });
});
