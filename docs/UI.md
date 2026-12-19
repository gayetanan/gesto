# Entèfas: shadcn/ui + TanStack Table (v1.6)
- **shadcn/ui** (`components.json`, `src/components/shadcn/`): Button, Badge, Card, Input, Table, Dialog (Radix: fokis bloke, Esc, tit aksesib), Tooltip, Skeleton; `cn()` nan `src/lib/utils.ts` (clsx + tailwind-merge). Koulè yo swiv palèt PRD a (primary #171717, muted #F5F5F5, border #E5E5E5). Pou ajoute lòt konpozan shadcn: `npx shadcn@latest add <non>` (alyas `ui` = `@/components/shadcn`).
- **Modal** yo (`components/ui.tsx` → `Modal`) kounye a se Dialog shadcn. **Badge** = Badge shadcn.
- **Tablo** (`components/ui.tsx` → `Table` → `components/data-table.tsx`): **TanStack Table v9** (API `@tanstack/react-table/legacy`): klike sou yon tèt kolòn pou triye (▲/▼, `aria-sort`), pajinasyon otomatik apati 25 liy. Tri a konprann montan ("1,250.00 HTG" → nimewo) ak tèks eleman yo (`lib/tablesort.ts`, teste). Paj ki te deja itilize `Table` yo jwenn sa san chanjman.
- Limit: kèk ansyen ekran (POS, envantè, PO, sèvis) toujou gen modal ak tablo pa yo (Tailwind); yo mache, men yo poko migre.

## v1.7
Migrasyon fini: pa gen modal `fixed inset-0` ni `<table>` brit ankò nan `src/app/dashboard` (eksepte paj invoice enprimab la, ki rete HTML senp pou enpresyon). `usePrompt()` (`src/components/prompt.tsx`) ranplase `window.prompt`.
