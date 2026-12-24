"use client";
import {useEffect} from "react";
export function WeeklyVisit(){
  useEffect(()=>{
    if(navigator.doNotTrack==="1"||navigator.webdriver)return;
    void fetch("/api/visit",{method:"POST",credentials:"omit",keepalive:true}).catch(()=>undefined);
  },[]);
  return null;
}
