import prisma from './prisma';

export async function getFeed(cursor: string | null = null, type: string | null = null) {
    const take = 50;
    const items = await prisma.orm.public.FeedItem
        .with((query) => type && query.where({ type }))
        .with((query) => cursor && query.where((item) => item.createdAt.lt(new Date(parseInt(cursor)))))
        .orderBy((item) => item.createdAt.desc())
        .limit(take + 1)
        .all();

    const hasNextPage = items.length > take;
    const visibleItems = hasNextPage ? items.slice(0, take) : items;
    const nextCursor = hasNextPage ? visibleItems[visibleItems.length - 1].createdAt.getTime().toString() : null;

    return {
        items: visibleItems.map(item => ({
            rowid: item.id,
            ID: item.id.toString(),
            Name: item.name,
            CreatedAt: Math.floor(item.createdAt.getTime() / 1000).toString(),
            Author: item.author,
            Type: item.type,
            Status: item.status,
            Progress: item.progress || '',
            Image: item.image || ''
        })),
        nextCursor,
        hasNextPage
    };
}
