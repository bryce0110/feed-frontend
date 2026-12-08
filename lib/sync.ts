import prisma from "./prisma";
import { anilist, lastfm, trakt } from '@/lib/modules';
import type { Prisma } from '@/app/generated/prisma';

type Source = {
    name: string;
    env: string[];
    fetch: () => Promise<Prisma.FeedItemCreateInput[]>;
};

const SOURCES: Source[] = [
    { name: 'AniList', env: ['ANILIST_USERID'], fetch: anilist },
    { name: 'Last.fm', env: ['LASTFM_KEY', 'LASTFM_USER'], fetch: lastfm },
    { name: 'Trakt', env: ['TRAKT_KEY', 'TRAKT_USER'], fetch: trakt },
];

export async function syncFeed() {
    const enabled = SOURCES.filter((s) => {
        const missing = s.env.filter((i) => !process.env[i]);

        if (missing.length) return false;

        return true;
    });

    const res = await Promise.allSettled(enabled.map((s) => s.fetch()));

    const items = res.flatMap((res, i) => {
        if (res.status === 'fulfilled') return res.value;

        console.error(`${enabled[i].name}:`, res.reason);
        return [];
    });

    if (items.length) {
        await prisma.feedItem.createMany({ data: items, skipDuplicates: true });
    }

    return items.length;
}