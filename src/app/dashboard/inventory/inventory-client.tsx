"use client";
import { errorMessage } from "@/lib/action-errors";
import {
  Table as STable,
  TableHeader as THead,
  TableBody as TBody,
  TableRow as TR,
  TableHead as TH,
  TableCell as TD,
} from "@/components/shadcn/table";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import {
  createProduct,
  stockInManual,
  adjustStockAction,
  transferStockAction,
} from "@/actions/inventory";
import { updateProduct, generateVariants } from "@/actions/catalog";
import { uploadProductImage, removeProductImage } from "@/actions/productimage";
import { Badge, Modal } from "@/components/ui";
import { toast } from "@/components/shadcn/toast";
import showToast from "@/components/Toast";

type Data = Awaited<
  ReturnType<typeof import("@/actions/inventory").listInventory>
>;
type Row = Data["rows"][number];
type ModalState =
  | null
  | { kind: "new" }
  | { kind: "in" | "adjust" | "transfer" | "edit" | "variants"; row: Row };
type VariantOptionDraft = { name: string; values: string };

/** Entèfas envantè: lis pwodui, kreye/modifye, antre stock, ajisteman, transfè, varyant, foto. */
export default function InventoryClient({ data }: { data: Data }) {
  const { translator: t, money } = useTranslator();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [query, setQ] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [opts, setOpts] = useState<VariantOptionDraft[]>([
    { name: "", values: "" },
  ]);
  const rows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          !query ||
          (row.name + row.sku + row.barcode + row.category)
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [data.rows, query],
  );
  const stockRows = data.rows.filter((row) => !row.isGroup),
    value = stockRows.reduce(
      (total, stockRow) => total + stockRow.qty * stockRow.avgCost,
      0,
    );
  const low = stockRows.filter(
    (stockRow) =>
      stockRow.active &&
      stockRow.min > 0 &&
      stockRow.qty - stockRow.reserved <= stockRow.min,
  ).length;
  const open = (nextModal: ModalState) => {
    setErr("");
    setMsg("");
    setOpts([{ name: "", values: "" }]);
    setModal(nextModal);
  };
  const warehouseValue = data.warehouseId;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modal) return;
    const fields = Object.fromEntries(
      new FormData(event.currentTarget),
    ) as Record<string, string>;
    start(async () => {
      const result =
        modal.kind === "new"
          ? await createProduct(fields)
          : modal.kind === "in"
            ? await stockInManual({
                productId: modal.row.id,
                warehouseId: warehouseValue,
                ...fields,
              })
            : modal.kind === "adjust"
              ? await adjustStockAction({
                  productId: modal.row.id,
                  warehouseId: warehouseValue,
                  ...fields,
                })
              : modal.kind === "transfer"
                ? await transferStockAction({
                    productId: modal.row.id,
                    warehouseId: warehouseValue,
                    ...fields,
                  })
                : modal.kind === "edit"
                  ? await updateProduct({
                      id: modal.row.id,
                      ...fields,
                      active: fields.active === "on",
                      taxable: fields.taxable === "on",
                    })
                  : await generateVariants({
                      productId: modal.row.id,
                      options: opts
                        .filter((option) => option.name.trim())
                        .map((option) => ({
                          name: option.name,
                          values: option.values.split(","),
                        })),
                    });
      if (!result.ok) setErr(errorMessage(result, t));
      else {
        setErr("");
        setModal(null);
        if (
          result.data &&
          typeof result.data === "object" &&
          "pending" in result.data &&
          result.data.pending
        )
          showToast({ title: t("sentForApproval"), type: "info" });
        if (
          result.data &&
          typeof result.data === "object" &&
          "created" in result.data
        )
          setMsg(
            `${t("variantsCreated")}: ${(result.data as { created: number }).created}`,
          );
        router.refresh();
      }
    });
  }
  const Field = ({
    n: name,
    l: labelValue,
    type = "text",
    req = false,
    def,
  }: {
    n: string;
    l: string;
    type?: string;
    req?: boolean;
    def?: string | number;
  }) => (
    <label className="block text-sm">
      {labelValue}
      <input
        name={name}
        type={type}
        step="any"
        required={req}
        defaultValue={def}
        className="input mt-1"
      />
    </label>
  );

  return (
    <main className="space-y-4 p-4 md:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{t("u_inventory")}</h1>
        <select
          aria-label={t("warehouse")}
          className="input w-auto"
          value={warehouseValue}
          onChange={(event) =>
            router.push(`/dashboard/inventory?wh=${event.target.value}`)
          }
        >
          {data.warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name}
            </option>
          ))}
        </select>
        <Link href="/dashboard/warehouses" className="text-sm underline">
          {t("nav_warehouses")}
        </Link>
        <Link
          href={`/dashboard/inventory/history?warehouseId=${warehouseValue}`}
          className="text-sm underline"
        >
          {t("t_stock_history")}
        </Link>
        <Link
          href={`/dashboard/inventory/count?wh=${warehouseValue}`}
          className="text-sm underline"
        >
          {t("t_stock_count")}
        </Link>
        {data.canCreate && (
          <button className="btn ml-auto" onClick={() => open({ kind: "new" })}>
            {t("u_new_product_2")}
          </button>
        )}
      </div>
      {msg && <p className="text-sm text-green-700">{msg}</p>}
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="card">
          <p className="text-sub">{t("u_products")}</p>
          <p className="text-xl font-semibold">{stockRows.length}</p>
        </div>
        <div className="card">
          <p className="text-sub">{t("u_stock_value")}</p>
          <p className="text-xl font-semibold">{money(value, data.currency)}</p>
        </div>
        <div className="card">
          <p className="text-sub">{t("u_low_stock")}</p>
          <p className="text-xl font-semibold">{low}</p>
        </div>
      </div>
      <input
        className="input max-w-sm"
        placeholder={t("u_search_name_sku_barcode")}
        value={query}
        onChange={(event) => setQ(event.target.value)}
      />
      <div className="card overflow-x-auto p-0">
        <STable className="w-full text-sm">
          <THead>
            <TR>
              {[
                t("u_products"),
                "SKU",
                t("u_category"),
                t("u_price"),
                t("u_average_cost"),
                t("u_stock"),
                t("u_reserved"),
                "",
              ].map((header) => (
                <TH key={header} className="p-3 font-medium">
                  {header}
                </TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {rows.map((row) => {
              const isLow =
                !row.isGroup &&
                row.active &&
                row.min > 0 &&
                row.qty - row.reserved <= row.min;
              return (
                <TR
                  key={row.id}
                  className={
                    "border-t border-border " + (row.active ? "" : "opacity-50")
                  }
                >
                  <TD
                    className="p-3"
                    style={{ paddingLeft: row.parentId ? 28 : undefined }}
                  >
                    {row.image && (
                      /* eslint-disable-next-line @next/next/no-img-element */ <img
                        src={row.image}
                        alt=""
                        loading="lazy"
                        className="mr-2 inline-block h-8 w-8 rounded object-cover align-middle"
                      />
                    )}
                    {row.parentId ? "↳ " : ""}
                    {row.name}{" "}
                    {row.isGroup && <Badge>{t("groupProduct")}</Badge>}{" "}
                    {!row.active && <Badge tone="bad">OFF</Badge>}
                  </TD>
                  <TD className="p-3">{row.sku}</TD>
                  <TD className="p-3">{row.category}</TD>
                  <TD className="p-3">{money(row.price)}</TD>
                  <TD className="p-3">
                    {row.isGroup ? "–" : money(row.avgCost)}
                  </TD>
                  <TD
                    className={
                      "p-3 font-medium " + (isLow ? "text-red-600" : "")
                    }
                  >
                    {row.isGroup ? "–" : row.qty}
                    {isLow && " ⚠"}
                  </TD>
                  <TD className="p-3">{row.isGroup ? "–" : row.reserved}</TD>
                  <TD className="space-x-2 whitespace-nowrap p-3">
                    {data.canUpdate && (
                      <button
                        className="underline"
                        onClick={() => open({ kind: "edit", row: row })}
                      >
                        {t("edit")}
                      </button>
                    )}
                    {data.canCreate && !row.parentId && (
                      <button
                        className="underline"
                        onClick={() => open({ kind: "variants", row: row })}
                      >
                        {t("variants")}
                      </button>
                    )}
                    {!row.isGroup && (
                      <>
                        {data.canCreate && row.active && (
                          <button
                            className="underline"
                            onClick={() => open({ kind: "in", row: row })}
                          >
                            {t("u_stock_in_2")}
                          </button>
                        )}
                        {data.canUpdate && (
                          <button
                            className="underline"
                            onClick={() => open({ kind: "adjust", row: row })}
                          >
                            {t("u_adjust")}
                          </button>
                        )}
                        {data.canTransfer &&
                          data.transferTargets.length > 0 && (
                            <button
                              className="underline"
                              onClick={() =>
                                open({ kind: "transfer", row: row })
                              }
                            >
                              {t("u_transfer")}
                            </button>
                          )}
                        <Link
                          className="underline"
                          href={`/dashboard/inventory/history?productId=${row.id}`}
                        >
                          {t("viewHistory")}
                        </Link>
                      </>
                    )}
                  </TD>
                </TR>
              );
            })}
            {rows.length === 0 && (
              <TR>
                <TD className="p-6 text-sub" colSpan={8}>
                  {t("u_no_products")}
                </TD>
              </TR>
            )}
          </TBody>
        </STable>
      </div>

      {modal && (
        <Modal
          title={`${{ new: t("u_new_product"), in: t("u_stock_in"), adjust: t("u_adjust_stock"), transfer: t("u_transfer_stock"), edit: t("editProduct"), variants: t("generateVariants") }[modal.kind]}${"row" in modal ? ` – ${modal.row.name}` : ""}`}
          onClose={() => setModal(null)}
        >
          <form onSubmit={submit} className="space-y-3">
            {modal.kind === "new" && (
              <>
                <Field n="name" l={t("u_name")} req />
                <Field n="sku" l="SKU" req />
                <Field n="barcode" l={t("u_barcode")} />
                <Field n="category" l={t("u_category")} />
                <div className="grid grid-cols-3 gap-2">
                  <Field
                    n="sellingPrice"
                    l={t("u_selling_price")}
                    type="number"
                    req
                  />
                  <Field
                    n="purchasePrice"
                    l={t("u_purchase_price")}
                    type="number"
                  />
                  <Field n="minStock" l={t("u_min_stock")} type="number" />
                </div>
              </>
            )}
            {modal.kind === "edit" && (
              <>
                <Field n="name" l={t("u_name")} req def={modal.row.name} />
                <div className="grid grid-cols-2 gap-2">
                  <Field
                    n="barcode"
                    l={t("u_barcode")}
                    def={modal.row.barcode}
                  />
                  <Field
                    n="category"
                    l={t("u_category")}
                    def={modal.row.category}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field
                    n="sellingPrice"
                    l={t("u_selling_price")}
                    type="number"
                    req
                    def={modal.row.price}
                  />
                  <Field
                    n="purchasePrice"
                    l={t("u_purchase_price")}
                    type="number"
                    def={modal.row.cost}
                  />
                  <Field
                    n="minStock"
                    l={t("u_min_stock")}
                    type="number"
                    def={modal.row.min}
                  />
                  <Field n="unit" l={t("unit")} def={modal.row.unit} />
                </div>
                <label className="block text-sm">
                  {t("description")}
                  <textarea
                    name="description"
                    rows={2}
                    defaultValue={modal.row.description}
                    className="input mt-1"
                  />
                </label>
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={modal.row.active}
                    />{" "}
                    {t("active")}
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="taxable"
                      defaultChecked={modal.row.taxable}
                    />{" "}
                    {t("tax_taxable")}
                  </label>
                </div>
                <div className="space-y-1 text-sm">
                  <p>{t("productImage")}</p>
                  {modal.row.image && (
                    /* eslint-disable-next-line @next/next/no-img-element */ <img
                      src={modal.row.image}
                      alt=""
                      className="h-24 rounded object-cover"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={pending}
                    onChange={(event) => {
                      const file = event.target.files?.[0],
                        row = modal.row;
                      if (!file) return;
                      const formData = new FormData();
                      formData.set("productId", row.id);
                      formData.set("file", file);
                      start(async () => {
                        const result = await uploadProductImage(formData);
                        if (!result.ok) setErr(errorMessage(result, t));
                        else {
                          setErr("");
                          setModal(null);
                          router.refresh();
                        }
                      });
                    }}
                  />
                  {modal.row.image && (
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        const id = modal.row.id;
                        start(async () => {
                          const result = await removeProductImage(id);
                          if (!result.ok) setErr(errorMessage(result, t));
                          else {
                            setModal(null);
                            router.refresh();
                          }
                        });
                      }}
                    >
                      {t("delete")}
                    </button>
                  )}
                  <p className="text-xs text-sub">{t("imageRules")}</p>
                </div>
              </>
            )}
            {modal.kind === "variants" && (
              <>
                <p className="text-sm text-sub">{t("variantsHint")}</p>
                {opts.map((optionValue, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[120px_1fr_auto] gap-2"
                  >
                    <input
                      className="input"
                      placeholder={t("optionName")}
                      value={optionValue.name}
                      onChange={(event) =>
                        setOpts((options) =>
                          options.map((option, j) =>
                            j === i
                              ? { ...option, name: event.target.value }
                              : option,
                          ),
                        )
                      }
                    />
                    <input
                      className="input"
                      placeholder={t("optionValues")}
                      value={optionValue.values}
                      onChange={(event) =>
                        setOpts((options) =>
                          options.map((option, j) =>
                            j === i
                              ? { ...option, values: event.target.value }
                              : option,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setOpts((options) =>
                          options.length > 1
                            ? options.filter((_, j) => j !== i)
                            : options,
                        )
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {opts.length < 3 && (
                  <button
                    type="button"
                    className="text-sm underline"
                    onClick={() =>
                      setOpts((options) => [
                        ...options,
                        { name: "", values: "" },
                      ])
                    }
                  >
                    {t("addLine")}
                  </button>
                )}
              </>
            )}
            {modal.kind === "in" && (
              <div className="grid grid-cols-2 gap-2">
                <Field n="qty" l={t("u_quantity")} type="number" req />
                <Field
                  n="unitCost"
                  l={`${t("unitCost")} (${data.currency})`}
                  type="number"
                  req
                />
              </div>
            )}
            {modal.kind === "adjust" && (
              <>
                <Field n="delta" l={t("u_change")} type="number" req />
                <Field n="reason" l={t("u_reason_2")} req />
              </>
            )}
            {modal.kind === "transfer" && (
              <>
                <label className="block text-sm">
                  {t("u_destination_warehouse")}
                  <select name="toWarehouseId" className="input mt-1" required>
                    {data.transferTargets.map((transferTarget) => (
                      <option key={transferTarget.id} value={transferTarget.id}>
                        {transferTarget.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Field n="qty" l={t("u_quantity")} type="number" req />
              </>
            )}
            {err && <p className="text-sm text-red-600">{err}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="px-4 py-2 text-sm"
                onClick={() => setModal(null)}
              >
                {t("u_cancel")}
              </button>
              <button className="btn" disabled={pending}>
                {pending ? "…" : t("u_save")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
