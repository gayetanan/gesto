import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DataTable } from "../src/components/data-table";
describe("DataTable (TanStack + shadcn table)", () => {
  it("renders headers, rows and paginates over the page size", () => {
    const rows = Array.from({ length: 30 }, (_, i) => [`Item ${i}`, `${i * 10}.00 HTG`]);
    const html = renderToStaticMarkup(<DataTable head={["Name", "Amount"]} rows={rows} empty="none" pageSize={25} />);
    expect(html).toContain("Name"); expect(html).toContain("Item 0"); expect(html).toContain("Item 24"); expect(html).not.toContain("Item 25"); expect(html).toContain("1 / 2");
  });
  it("shows the empty message", () => { expect(renderToStaticMarkup(<DataTable head={["A"]} rows={[]} empty="Nothing yet." />)).toContain("Nothing yet."); });
});
