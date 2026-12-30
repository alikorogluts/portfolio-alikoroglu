"use client";
import {useAdminTr} from "@/app/admin/language";

import {useRouter} from "next/navigation";
import {useEffect} from "react";

export function UsageRefresh(){
 const tr=useAdminTr();

  const router=useRouter();
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState==="visible")router.refresh()};
    const timer=setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[router]);
  return <button type="button" onClick={()=>router.refresh()} className="underline">{tr ? "Şimdi yenile" : "Refresh now"}</button>;
}
