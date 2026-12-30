import { cookies } from "next/headers";
export async function adminTr() {
  return (await cookies()).get("admin_lang")?.value === "tr";
}
