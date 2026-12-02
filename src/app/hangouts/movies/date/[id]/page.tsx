import ShowPage, { showMetadata } from "../../../_components/ShowPage";

/** movies.synctrip.in/date/<id> - one movie show (see _components/ShowPage). */
export const revalidate = 60;
type Params = Promise<{ id: string }>;
export async function generateMetadata({ params }: { params: Params }) { return showMetadata("movies", (await params).id); }
export default async function Page({ params }: { params: Params }) { return <ShowPage category="movies" id={(await params).id} />; }
