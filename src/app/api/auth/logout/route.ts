import { NextResponse } from "next/server";
import { destroySession } from "@/lib/session";

export async function POST() {
  const response = NextResponse.json({ success: true });
  const clearCookie = await destroySession();
  response.cookies.set(clearCookie.name, clearCookie.value, clearCookie.options);
  return response;
}
