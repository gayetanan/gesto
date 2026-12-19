import { NextRequest, NextResponse } from "next/server";
import { buildCsp } from "./lib/csp";
import { auth } from "./lib/auth";

/** Paj ki mande koneksyon, ak paj koneksyon/enskripsyon (moun ki deja konekte pa bezwen wè yo). */
const PROTECTED = ["/dashboard", "/onboarding"];
const AUTH_PAGES = ["/login", "/register"];
const matches = (pathname: string, prefixes: string[]) => prefixes.some(prefix => pathname === prefix || pathname.startsWith(prefix + "/"));

/** 1) Redireksyon koneksyon (sesyon JWT: pa gen query baz done). 2) CSP: default is Report-Only (check the browser console), then set CSP_MODE=enforce. */
export async function proxy(req: NextRequest,) {
  const { pathname } = req.nextUrl;
  if (matches(pathname, PROTECTED) || matches(pathname, AUTH_PAGES)) {
    const signedIn = !!(await auth())?.user;
    if (!signedIn && matches(pathname, PROTECTED)) return NextResponse.redirect(new URL("/login", req.url));
    if (signedIn && matches(pathname, AUTH_PAGES)) return NextResponse.redirect(new URL("/dashboard", req.url));
  }


  const nonce = btoa(crypto.randomUUID()), csp = buildCsp(nonce, process.env.NODE_ENV !== "production");
  const headers = new Headers(req.headers); headers.set("x-nonce", nonce); headers.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set(process.env.CSP_MODE === "enforce" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", csp);
  return res;
}
export const config = { matcher: [{ source: "/((?!api/|_next/static|_next/image|favicon.ico).*)", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] }] };
