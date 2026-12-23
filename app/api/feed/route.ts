import { getFeed } from "@/lib/feed";

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const cursor = url.searchParams.get('cursor');
        const type = url.searchParams.get('type');
        return Response.json(await getFeed(cursor, type), { status: 200 });
    } catch (err) {
        console.error('Error fetching feed:', err);
        return Response.json({ error: 'Failed to fetch feed' }, { status: 500 });
    }
}