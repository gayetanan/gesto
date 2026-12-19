import { toast } from "@/components/shadcn/toast";

interface Props {
  title: string;
  description?: string;
  /** "error" pa defo; "info"/"success" pou mesaj ki pa erè (egz. voye pou apwobasyon). */
  type?: "error" | "info" | "success" | "warning";
}

export default function showToast({ title, description, type = "error" }: Props) {
  const id = toast.add({
    title,
    description,
    type,
    actionProps: { children: "Undo", onClick: () => toast.close(id) },
  });
}
