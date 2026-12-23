import type { CreateInput } from '@prisma/orm-postgres/orm-client';
import type { Contract } from '@/prisma/contract';
import { db } from '@/prisma/db';

import Parser from 'rss-parser';

const USERNAME = process.env.LETTERBOXD_USER || '';

const parser = new Parser({
    customFields: {
        item: [
            ['letterboxd:filmTitle', 'filmTitle'],
            ['letterboxd:filmYear', 'filmYear'],
            ['letterboxd:memberRating', 'memberRating'],
            ['letterboxd:rewatch', 'rewatch'],
            ['letterboxd:watchedDate', 'watchedDate'],
            ['tmdb:movieId', 'tmdbId'],
        ],
    },
});

async function fetchData(url: string) {
    const feed = await parser.parseURL(url);

    return feed.items.map((item) => {
        const poster = item.content?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];

        return {
            title: item.filmTitle,
            year: item.filmYear,
            rating: item.memberRating,
            watchedDate: item.watchedDate,
            tmdbId: item.tmdbId,
            poster,
            link: item.link,
            guid: item.guid?.substring(item.guid.lastIndexOf('-') + 1),
        };
    });
}

export async function letterboxd() {
    const startTime = new Date();
    console.log("Letterboxd: Fetching data...");
    
    const latestItem = await db.orm.public.FeedItem
        .where((item) => item.sourceId.like('letterboxd:%'))
        .orderBy((item) => item.createdAt.desc())
        .first();
    
    const latest = latestItem ? new Date(latestItem.createdAt.getTime() - 1000).toISOString() : undefined;
    const data: CreateInput<Contract, 'FeedItem'>[] = [];

    const url = `https://letterboxd.com/${USERNAME}/rss/`;
    const items = await fetchData(url);

    for (const item of items) {
        if (latest && item.watchedDate && item.watchedDate <= latest) {
            continue;
        }

        data.push({
            sourceId: `letterboxd:${item.guid}`,
            type: 'movie',
            name: `${item.title} (${item.year})`,
            createdAt: new Date(item.watchedDate),
            status: 'watched',
            image: item.poster,
            url: item.link,
        });
    }

    const endTime = new Date();
    let timeDiff = endTime.getTime() - startTime.getTime();
    timeDiff /= 1000;
    console.log(`Letterboxd: Fetched ${data.length} new items in ${timeDiff} seconds`);

    return data;
}