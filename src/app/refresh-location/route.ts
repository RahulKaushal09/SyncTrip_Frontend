import { timingSafeEqual } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { LOCATION_INDEX_TAG } from "@/lib/locationPage";

/**
 * POST { slugs: ["things-to-do-in-shoja-himachal-pradesh"] } with header x-refresh-secret.
 * The admin panel calls this after a location is saved so its page rebuilds on the next visit.
 * Not under /api: on synctrip.in, nginx sends /api/* to the backend, not to this app.
 */
export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9][a-z0-9_-]{0,199}$/;

function allowed(given: string | null): boolean {
  const secret = process.env.LOCATION_REFRESH_SECRET;
  if (!secret || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!allowed(req.headers.get("x-refresh-secret"))) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const slugs: string[] = Array.isArray(body?.slugs) ? body.slugs.filter((s: unknown) => typeof s === "string" && SLUG.test(s)).slice(0, 20) : [];
  if (!slugs.length) return NextResponse.json({ error: "No slugs" }, { status: 400 });

  revalidateTag(LOCATION_INDEX_TAG);
  slugs.forEach((slug) => revalidatePath(`/location/${slug}`));
  revalidatePath("/sitemap.xml");
  return NextResponse.json({ refreshed: slugs });
}
