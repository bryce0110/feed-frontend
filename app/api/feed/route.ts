import { decodeCursor, getFeed } from "@/lib/feed";

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const cursor = url.searchParams.get('cursor');
        const type = url.searchParams.get('type');
        const position = cursor !== null ? decodeCursor(cursor) : null;
        if (cursor !== null && position === null) {
            return Response.json({ error: 'Invalid feed cursor' }, { status: 400 });
        }
        return Response.json(await getFeed(position, type), { status: 200 });
    } catch (err) {
        console.error('Error fetching feed:', err);
        return Response.json({ error: 'Failed to fetch feed' }, { status: 500 });
    }
}