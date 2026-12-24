import { NextResponse, type NextRequest } from "next/server";
import { POST as guardedPost } from "../../assistant/route";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") return NextResponse.json({message:"Not found"},{status:404});
  return guardedPost(request);
}
