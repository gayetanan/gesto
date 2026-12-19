const page = [{ name: "limit", in: "query", schema: { type: "integer", maximum: 100, default: 25 } }, { name: "cursor", in: "query", schema: { type: "string" } }];
const list = (desc: string) => ({ description: desc, content: { "application/json": { schema: { type: "object", properties: { data: { type: "array", items: { type: "object" } }, next_cursor: { type: ["string", "null"] } } } } } });
/** Dokimantasyon OpenAPI API piblik la. */
export function GET() {
  return Response.json({ openapi: "3.0.3", info: { title: "ABC Public API", version: "1.0.0", description: "Bearer API keys (abc_live_…) created in Integrations. 120 requests/min per key. Money values are decimal strings." },
    servers: [{ url: "/api/v1" }], components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } }, security: [{ bearer: [] }],
    paths: { "/products": { get: { summary: "List products", description: "Scope products:read", parameters: page, responses: { 200: list("Products") } } },
      "/customers": { get: { summary: "List customers", description: "Scope customers:read", parameters: page, responses: { 200: list("Customers") } }, post: { summary: "Create customer", description: "Scope customers:write", responses: { 201: { description: "Created" }, 422: { description: "Validation error" } } } },
      "/orders": { get: { summary: "List orders", description: "Scope orders:read", parameters: [...page, { name: "status", in: "query", schema: { type: "string" } }], responses: { 200: list("Orders") } } },
      "/orders/{id}": { get: { summary: "Get an order with items and payments", description: "Scope orders:read", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "Order" }, 404: { description: "Not found" } } } } } });
}
