import {execFileSync} from "node:child_process";
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default function config(phase){
  if (phase === "phase-production-build" && process.env.VERCEL_ENV === "production") {
    execFileSync(process.execPath, ["--import","tsx","scripts/verify-rule-storage.mjs"],{stdio:"inherit"});
  }
  return nextConfig;
}
