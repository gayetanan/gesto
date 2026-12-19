const clientIp = (headers: Headers) =>
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

export default clientIp