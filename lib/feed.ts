import { db } from '@/prisma/db';

export function decodeCursor(cursor: string) {
    const bytes = Buffer.from(cursor, 'base64');
    if (bytes.toString('base64') !== cursor) return null;

    let value: unknown;
    try {
        value = JSON.parse(bytes.toString('utf8'));
    } catch {
        return null;
    }

    if (typeof value !== 'object' || value === null ||
        !('createdAt' in value) || typeof value.createdAt !== 'string' ||
        !('id' in value) || typeof value.id !== 'number' || !Number.isInteger(value.id) ||
        value.id < -2147483648 || value.id > 2147483647) {
        return null;
    }

    const createdAt = new Date(value.createdAt);
    if (Number.isNaN(createdAt.getTime()) || createdAt.toISOString() !== value.createdAt) {
        return null;
    }
    return { createdAt, id: value.id };
}

export async function getFeed(position: { createdAt: Date; id: number } | null = null, type: string | null = null) {
    const take = 50;
    const items = await db.orm.public.FeedItem
        .with((query) => type && query.where({ type }))
        .orderBy([(item) => item.createdAt.desc(), (item) => item.id.desc()])
        .with((query) => position && query.cursor(position))
        .limit(take + 1)
        .all();

    const hasNextPage = items.length > take;
    const visibleItems = hasNextPage ? items.slice(0, take) : items;
    const last = visibleItems[visibleItems.length - 1];
    const nextCursor = hasNextPage
        ? Buffer.from(JSON.stringify({ createdAt: last.createdAt.toISOString(), id: last.id })).toString('base64')
        : null;

    return {
        items: visibleItems.map(item => ({
            rowid: item.id,
            ID: item.id.toString(),
            Name: item.name,
            CreatedAt: Math.floor(item.createdAt.getTime() / 1000).toString(),
            Author: item.author ?? '',
            Type: item.type,
            Status: item.status,
            Progress: item.progress || '',
            Image: item.image || ''
        })),
        nextCursor,
        hasNextPage
    };
}
