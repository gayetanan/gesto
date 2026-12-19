import { describe, it, expect } from "vitest";
import { Prisma } from "../src/generated/prisma/client";
import { stockIn, stockOut, reserve } from "../src/lib/inventory";
const toDecimal = (value: number) => new Prisma.Decimal(value);
function fakeTx() {
  const stock: any = { id: "s", quantity: toDecimal(0), reserved: toDecimal(0), avgCost: toDecimal(0) };
  return { s: stock, tx: { stock: { upsert: async () => stock, update: async ({ data }: any) => Object.assign(stock, data) }, stockMovement: { create: async () => ({}) },
    stockReservation: { create: async () => ({}) } } as any };
}
describe("inventory", () => {
  it("weighted average cost + COGS", async () => {
    const { s: stock, tx } = fakeTx(); const movementArgs = { businessId: "b", warehouseId: "w", productId: "p", origin: "T", userId: "u" };
    await stockIn(tx, { ...movementArgs, qty: 10, unitCost: 100 }); await stockIn(tx, { ...movementArgs, qty: 10, unitCost: 200 });
    expect(stock.avgCost.toNumber()).toBe(150);
    expect((await stockOut(tx, { ...movementArgs, qty: 5 })).toNumber()).toBe(750); expect(stock.quantity.toNumber()).toBe(15);
  });
  it("blocks overselling and over-reserving", async () => {
    const { tx } = fakeTx(); const movementArgs = { businessId: "b", warehouseId: "w", productId: "p", origin: "T", userId: "u" };
    await stockIn(tx, { ...movementArgs, qty: 3, unitCost: 10 });
    await expect(stockOut(tx, { ...movementArgs, qty: 4 })).rejects.toThrow("INSUFFICIENT_STOCK");
    await expect(reserve(tx, { businessId: "b", warehouseId: "w", productId: "p", qty: 4, originId: "o" })).rejects.toThrow("INSUFFICIENT_STOCK");
  });
});
