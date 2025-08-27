import prisma from "@/lib/prisma";

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const cursor = url.searchParams.get('cursor');
        const take = 50; // Number of items per request
        const type = url.searchParams.get('type');

        const filter: { type?: string; createdAt?: { lt: Date } } = type ? { type } : {};
        
        // A date stamp is used for the cursor, to allow for easy pagination as a stopgap solution for now
        // TODO: Use the RowID instead of timestamp
        if (cursor) {
            const cursorDate = new Date(parseInt(cursor));
            filter.createdAt = { lt: cursorDate };
        }

        const items = await prisma.feedItem.findMany({
            where: filter,
            orderBy: {
                createdAt: 'desc'
            },
            take: take + 1
        });

        const hasNextPage = items.length > take;
        const itemsToReturn = hasNextPage ? items.slice(0, take) : items;
        const nextCursor = hasNextPage ? itemsToReturn[itemsToReturn.length - 1].createdAt.getTime().toString() : null;

        // Transform to match expected format
        const formattedItems = itemsToReturn.map(item => ({
            rowid: item.id,
            ID: item.id.toString(),
            Name: item.name,
            CreatedAt: Math.floor(item.createdAt.getTime() / 1000).toString(),
            Author: item.author,
            Type: item.type,
            Status: item.status,
            Progress: item.progress || '',
            Image: item.image || ''
        }));

        return Response.json({ items: formattedItems, nextCursor, hasNextPage }, { status: 200 });
    } catch (err) {
        console.error('Error fetching feed:', err);
        return Response.json({ error: 'Failed to fetch feed' }, { status: 400 });
    }
}