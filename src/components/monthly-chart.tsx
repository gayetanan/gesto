"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTranslator } from "@/i18n/provider";
/** Graf ba revni ak depans pa mwa. */
export default function MonthlyChart({ data }: { data: { month: string; revenue: number; expenses: number }[] }) {
  const { translator: t } = useTranslator();
  return <div className="h-64 w-full"><ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" /><XAxis dataKey="month" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Legend />
    <Bar dataKey="revenue" name={t("kpi_revenue")} fill="#171717" radius={[3, 3, 0, 0]} /><Bar dataKey="expenses" name={t("kpi_expenses")} fill="#a3a3a3" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}
