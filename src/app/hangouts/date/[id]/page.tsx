import ShowPage, { showMetadata } from "../../_components/ShowPage";

/** hangouts.synctrip.in/date/<id> - one hangout date (see _components/ShowPage). */
export const revalidate = 60;
type Params = Promise<{ id: string }>;
export async function generateMetadata({ params }: { params: Params }) { return showMetadata("hangouts", (await params).id); }
export default async function Page({ params }: { params: Params }) { return <ShowPage category="hangouts" id={(await params).id} />; }
