"use client";
import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
const Language = createContext(false);
export function LanguageProvider({
  tr,
  children,
}: {
  tr: boolean;
  children: React.ReactNode;
}) {
  return (
    <Language.Provider value={tr}>
      <div lang={tr ? "tr" : "en"}>{children}</div>
    </Language.Provider>
  );
}
export function useAdminTr() {
  return useContext(Language);
}
export function LanguageSwitch() {
  const tr = useAdminTr(),
    router = useRouter();
  return (
    <button
      type="button"
      lang={tr ? "en" : "tr"}
      className="ml-auto mr-4 flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm text-white hover:bg-white/10"
      onClick={() => {
        document.cookie =
          "admin_lang=" +
          (tr ? "en" : "tr") +
          "; Path=/admin; Max-Age=31536000; SameSite=Lax";
        router.refresh();
      }}
    >
      <Languages size={16} />
      {tr ? "English" : "Türkçe"}
    </button>
  );
}
