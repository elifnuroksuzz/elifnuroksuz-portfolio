import { redirect } from "next/navigation";
import { Preview } from "@/components/admin/Preview";
import { isAdmin } from "@/lib/auth";
import "../../site.css";

export const dynamic = "force-dynamic";

export default async function PreviewPage() {
  if (!(await isAdmin())) redirect("/admin");
  return <Preview />;
}
