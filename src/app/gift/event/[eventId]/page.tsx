import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GiftBuyPage from "@/components/Share/GiftBuyPage";
import { ClubApiService } from "@/utils/club.api.utils";

/** /gift/event/:eventId - buy a ticket for someone else. */
export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ eventId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { eventId } = await params;
  const event = await ClubApiService.getClubEvent(eventId);
  return {
    title: event ? `Gift a ticket · ${event.title}` : "Gift a ticket",
    robots: { index: false, follow: false },
  };
}

export default async function GiftEventPage({ params }: PageProps) {
  const { eventId } = await params;
  const event = await ClubApiService.getClubEvent(eventId);
  if (!event) notFound();
  return <GiftBuyPage event={event} />;
}
