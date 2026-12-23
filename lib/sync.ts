import { db } from '@/prisma/db';
import { anilist, lastfm, trakt, letterboxd } from '@/lib/modules';
import type { CreateInput } from '@prisma/orm-postgres/orm-client';
import type { Contract } from '@/prisma/contract';

type Source = {
    name: string;
    env: string[];
    fetch: () => Promise<CreateInput<Contract, 'FeedItem'>[]>;
};

const SOURCES: Source[] = [
    { name: 'AniList', env: ['ANILIST_USERID'], fetch: anilist },
    { name: 'Last.fm', env: ['LASTFM_KEY', 'LASTFM_USER'], fetch: lastfm },
    { name: 'Trakt', env: ['TRAKT_KEY', 'TRAKT_USER'], fetch: trakt },
    { name: 'Letterboxd', env: ['LETTERBOXD_USER'], fetch: letterboxd },
];

export async function syncFeed() {
    const enabled = SOURCES.filter((s) => {
        const missing = s.env.filter((i) => !process.env[i]);

        if (missing.length) {
            console.warn(`${s.name} skipped; missing environment variables: ${missing.join(', ')}`);
            return false;
        }

        return true;
    });

    const res = await Promise.allSettled(enabled.map((s) => s.fetch()));

    const items = res.flatMap((res, i) => {
        if (res.status === 'fulfilled') return res.value;

        console.error(`${enabled[i].name}:`, res.reason);
        return [];
    });

    if (items.length) {
        await db.orm.public.FeedItem.createAll(items, { onConflict: 'skip' });
    }

    return items.length;
}