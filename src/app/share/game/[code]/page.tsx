import type { Metadata } from "next";
import GameInvite from "@/components/Invite/GameInvite";
import { absoluteUrl } from "@/utils/og.utils";

/**
 * /share/game/:code - landing page for a shared Blind Shot game, or (code
 * "TK-XXXXX") a Tanks friend match.
 *
 * The app builds this URL (DeepLinks.game). On a phone with SyncTrip
 * installed the OS opens the app straight into the room (/share/* is in the
 * apple-app-site-association / assetlinks), so this page is for link previews,
 * desktop clicks and people who don't have the app yet.
 */

const APP_STORE_ID = "6761762665";

export const revalidate = 15;

type Room = { code: string; name: string | null; status: string; round: number; players: number; maxPlayers: number; host: string | null; startsAt: number | null };
type PageProps = { params: Promise<{ code: string }> };

// The MAIN backend, without /api or /web-api. Game art (/games/blindshot/...) and
// live rooms live there. /web-api is a separate backend copy: it has neither the
// game files nor the rooms (rooms are kept in the main backend's memory).
// NEXT_PUBLIC_GAME_BASE_URL can override (e.g. https://synctrip.in).
const gameBase = () =>
  String(process.env.NEXT_PUBLIC_GAME_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "https://synctrip.in")
    .replace(/\/$/, "")
    .replace(/\/(web-)?api$/, "");
const media = (f: string) => `${gameBase()}/games/blindshot/media/${f}?v=2`;

async function getRoom(code: string): Promise<Room | null> {
  try {
    const res = await fetch(`${gameBase()}/api/games/blindshot/public/${encodeURIComponent(code.toUpperCase())}`, { next: { revalidate: 15 } });
    if (!res.ok) return null;
    const data = (await res.json()) as { room?: Room };
    return data?.room ?? null;
  } catch {
    return null; // ended / unknown code / backend briefly down - the page still sells the game
  }
}

function statusLine(r: Room | null) {
  if (!r) return "This game has ended";
  if (r.status === "playing" || r.status === "countdown") return `Live now, round ${r.round || 1}`;
  if (r.status === "finished") return "The next round starts in a few seconds";
  return "The room is open, waiting for players";
}

// ── Tanks (code TK-XXXXX) ──────────────────────────────────────────────────
type TanksRoom = { code: string; status: string; players: number; maxPlayers: number; host: string | null };
const isTanks = (code: string) => /^TK-/i.test(decodeURIComponent(code));
const tanksMedia = (f: string) => `${gameBase()}/games/tanks/media/${f}?v=1`;
async function getTanksRoom(code: string): Promise<TanksRoom | null> {
  try {
    const res = await fetch(`${gameBase()}/api/games/tanks/public/${encodeURIComponent(code.toUpperCase())}`, { next: { revalidate: 15 } });
    if (!res.ok) return null;
    return ((await res.json()) as { room?: TanksRoom })?.room ?? null;
  } catch {
    return null;
  }
}

function tanksMetadata(code: string, room: TanksRoom | null): Metadata {
  const title = room?.host ? `${room.host} challenged you to Tanks on SyncTrip` : "Play Tanks on SyncTrip";
  const description = `Pick your missiles, find the angle, knock them out. A 1v1 artillery match - join with code ${code.replace(/^TK-/i, "")}.`;
  const canonical = absoluteUrl(`/share/game/${encodeURIComponent(code)}`);
  const image = tanksMedia("tanks_teaser_poster.webp");
  return {
    title, description, alternates: { canonical }, robots: { index: false, follow: true },
    openGraph: { title, description, url: canonical, siteName: "SyncTrip", locale: "en_IN", type: "website", images: [{ url: image, width: 1280, height: 720, alt: "Tanks" }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    other: { "apple-itunes-app": `app-id=${APP_STORE_ID}, app-argument=${canonical}` },
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params;
  if (isTanks(code)) { const c = decodeURIComponent(code).toUpperCase(); return tanksMetadata(c, await getTanksRoom(c)); }
  const room = await getRoom(code);
  const title = room?.host ? `${room.host} invited you to Blind Shot on SyncTrip` : "Play Blind Shot on SyncTrip";
  const description = "Hide. Aim. Fire. A 10-second multiplayer laser game - last one standing wins wallet credits. Join with code " + code.toUpperCase() + ".";
  const canonical = absoluteUrl(`/share/game/${encodeURIComponent(code.toUpperCase())}`);
  const image = media("bs_teaser_poster.jpg");
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: false, follow: true }, // short-lived rooms - not for search
    openGraph: { title, description, url: canonical, siteName: "SyncTrip", locale: "en_IN", type: "website", images: [{ url: image, width: 1280, height: 720, alt: "Blind Shot" }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    other: { "apple-itunes-app": `app-id=${APP_STORE_ID}, app-argument=${canonical}` },
  };
}

export default async function GameSharePage({ params }: PageProps) {
  const { code: raw } = await params;
  const code = decodeURIComponent(raw).toUpperCase();
  const path = `/share/game/${encodeURIComponent(code)}`;
  const link = { url: absoluteUrl(path), path };

  if (isTanks(code)) {
    const room = await getTanksRoom(code);
    const open = room?.status === "lobby";
    return (
      <GameInvite {...link} code={code.replace(/^TK-/, "")} x={{
        game: "Tanks",
        invited: "You are challenged to a match",
        title: open && room?.host ? `${room.host} wants to play Tanks with you` : "Play Tanks with a friend",
        image: "/home/game-tanks.webp",
        open,
        status: open ? "Waiting for you to join" : room ? "This match has already started" : "This match has started or ended",
        about: "A one-on-one tank battle over the hills. You take turns, and the best aim wins.",
        steps: [["Pick 8 missiles", "Each one flies and lands in its own way."], ["Find the angle", "Drive into position, then set your angle and power."], ["Knock them out", "Bring the other tank down first."]],
      }} />
    );
  }

  const room = await getRoom(code);
  return (
    <GameInvite {...link} code={code} x={{
      game: "Blind Shot",
      invited: "You are invited to play",
      title: room?.host ? `${room.host} wants you in this game of Blind Shot` : "Can you be the last one standing?",
      image: "/home/game-blind-shot.webp",
      open: !!room,
      status: statusLine(room),
      about: "Everyone hides, then everyone fires at once. The last one standing wins wallet credits.",
      steps: [["Hide", "You have 10 seconds to find your spot."], ["Aim", "Guess where the others went."], ["Fire", "All lasers go off together. Dodge them and stay off the falling ring."]],
    }} />
  );
}
