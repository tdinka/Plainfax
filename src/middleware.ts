import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  // www.faxjustonce.com is a second copy of the site in Google's eyes, so send it
  // (permanently) to the same page on faxjustonce.com.
  const host = req.headers.get("host") || "";
  if (host.startsWith("www.")) {
    return NextResponse.redirect(`https://${host.slice(4)}${req.nextUrl.pathname}${req.nextUrl.search}`, 301);
  }
  return NextResponse.next();
}

// Every page and API route (for the www redirect), but not Next's own build files.
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
