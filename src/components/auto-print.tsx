"use client";
import { useEffect } from "react";
/** Opens the browser print dialog once (used after a sale when the user's preference "auto print" is on). */
export default function AutoPrint({ on }: { on: boolean }) { useEffect(() => { if (on) { const timer = setTimeout(() => window.print(), 400); return () => clearTimeout(timer); } }, [on]); return null; }
