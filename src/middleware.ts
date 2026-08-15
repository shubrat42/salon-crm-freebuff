import { NextRequest, NextResponse } from "next/server";

// TEMP: login disabled for the local demo — all requests pass through.
// Restore the JWT checks below when auth is needed again.
export async function middleware(req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
