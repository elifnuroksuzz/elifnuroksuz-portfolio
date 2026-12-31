import { Editor } from "@/components/admin/Editor";
import { LoginForm } from "@/components/admin/LoginForm";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { isAdmin, isConfigured, setupState } from "@/lib/auth";
import { getStored } from "@/lib/store";
import "./admin.css";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isConfigured()) return <SetupNotice state={setupState()} />;
  if (!(await isAdmin())) return <LoginForm />;
  const { content, version, updatedAt } = await getStored();
  return <Editor initialContent={content} initialVersion={version} initialUpdatedAt={updatedAt} />;
}
