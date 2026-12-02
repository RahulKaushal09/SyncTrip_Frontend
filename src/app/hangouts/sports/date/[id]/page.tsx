import ShowPage, { showMetadata } from "../../../_components/ShowPage";

/** sports.synctrip.in/date/<id> - one game date (see _components/ShowPage). */
export const revalidate = 60;
type Params = Promise<{ id: string }>;
export async function generateMetadata({ params }: { params: Params }) { return showMetadata("sports", (await params).id); }
export default async function Page({ params }: { params: Params }) { return <ShowPage category="sports" id={(await params).id} />; }
