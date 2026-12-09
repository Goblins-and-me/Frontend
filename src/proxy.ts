import { auth } from "@/auth";
import { NextResponse } from "next/server";

const privateRoute = /^\/(profile|order|placing_order|messages)(\/|$)/;
const adminRoute = /^\/admin(\/|$)/;

export const proxy = auth((request) => {
  const path = request.nextUrl.pathname;

  if ((privateRoute.test(path) || adminRoute.test(path)) && !request.auth) {
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(loginUrl);
  }

  if (adminRoute.test(path) && !request.auth?.user?.is_admin) {
    return NextResponse.redirect(new URL("/", request.nextUrl));
  }
});

export const config = {
  matcher: [
    "/profile/:path*",
    "/order/:path*",
    "/placing_order/:path*",
    "/messages/:path*",
    "/admin/:path*",
  ],
};
