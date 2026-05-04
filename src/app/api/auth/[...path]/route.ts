import { NextResponse } from "next/server";
import { getNeonAuth, isNeonAuthConfigured } from "@/lib/auth/neon-auth";

function unavailable() {
  return NextResponse.json(
    {
      error: "Neon Auth is not configured for this environment.",
    },
    { status: 503 },
  );
}

const handlers = isNeonAuthConfigured() ? getNeonAuth().handler() : null;

export const GET = handlers?.GET ?? unavailable;
export const POST = handlers?.POST ?? unavailable;
export const PUT = handlers?.PUT ?? unavailable;
export const PATCH = handlers?.PATCH ?? unavailable;
export const DELETE = handlers?.DELETE ?? unavailable;
