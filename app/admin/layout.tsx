import { LanguageProvider } from "./language";
import { adminTr } from "./locale";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LanguageProvider tr={await adminTr()}>{children}</LanguageProvider>;
}
