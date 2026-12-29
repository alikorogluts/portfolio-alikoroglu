"use client";

import {useRouter} from "next/navigation";
import {useEffect} from "react";

export function UsageRefresh(){
  const router=useRouter();
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState==="visible")router.refresh()};
    const timer=setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[router]);
  return <button type="button" onClick={()=>router.refresh()} className="underline">Şimdi yenile</button>;
}
