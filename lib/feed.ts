import prisma from './prisma';

export async function getFeed(cursor: string | null = null, type: string | null = null) {
    const take = 50;
    const filter: { type?: string; createdAt?: { lt: Date } } = type ? { type } : {};

    if (cursor) {
        filter.createdAt = { lt: new Date(parseInt(cursor)) };
    }

    const items = await prisma.feedItem.findMany({
        where: filter,
        orderBy: { createdAt: 'desc' },
        take: take + 1
    });

    const hasNextPage = items.length > take;
    const itemsToReturn = hasNextPage ? items.slice(0, take) : items;
    const nextCursor = hasNextPage ? itemsToReturn[itemsToReturn.length - 1].createdAt.getTime().toString() : null;

    return {
        items: itemsToReturn.map(item => ({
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
