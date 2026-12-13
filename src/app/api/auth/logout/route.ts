import { NextResponse } from "next/server";
import { serialize } from "cookie";

export async function POST() {
    const expiredCookie = serialize("auth_token", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 0,
        path: "/",
    });

    return NextResponse.json(
        { ok: true },
        {
            status: 200,
            headers: { "Set-Cookie": expiredCookie },
        }
    );
}
