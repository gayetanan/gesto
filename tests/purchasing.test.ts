import { describe, it, expect } from "vitest";
import { allocateExtra } from "../src/lib/purchasing";
describe("landed cost allocation", () => {
  it("allocates pro-rata and exactly on the last receipt", () => {
    // PO: 50 x 150 = 7500, extra 500. First receipt 30 units (4500) -> 300; last receipt (3000) -> remaining 200
    expect(allocateExtra(500, 7500, 4500).toNumber()).toBe(300);
    expect(allocateExtra(200, 3000, 3000).toNumber()).toBe(200);
  });
  it("returns 0 when there are no extras or nothing remains", () => {
    expect(allocateExtra(0, 100, 50).toNumber()).toBe(0);
    expect(allocateExtra(10, 0, 0).toNumber()).toBe(0);
  });
  it("late expenses go to the remaining receipts", () => {
    expect(allocateExtra(100, 1000, 250).toNumber()).toBe(25);
  });
});
