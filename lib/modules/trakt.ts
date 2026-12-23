import type { CreateInput } from '@prisma/orm-postgres/orm-client';
import type { Contract } from '@/prisma/generated/contract';
import db from '@/lib/prisma';

const USER_ID = process.env.TRAKT_USER || '';
const API_KEY = process.env.TRAKT_KEY || '';
const API_URL = 'https://api.trakt.tv/users/' + USER_ID + '/history';

// TODO: Trakt moved to OAuth, so for now this does not work
async function fetchData(page: number, latest: string) {
    const headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'Feed-Frontend-App',
        'trakt-api-version': '2',
        'trakt-api-key': API_KEY,
    };

    const params = new URLSearchParams({
        start_at: latest,
        page: page.toString(),
        limit: '50',
        extended: 'images',
    });

    const response = await fetch(`${API_URL}?${params.toString()}`, { headers });
    if (!response.ok) {
        throw new Error(`Error fetching data from Trakt: ${response.status}: ${response.statusText}`);
    }

    return response;
}

type TraktHistoryItem = {
    id: number;
    type: 'movie' | 'episode';
    action: string;
    watched_at: string;
    show: {
        title: string;
        images: { poster: { full: string }[] };
        ids: { slug: string };
    };
    episode: {
        season: number;
        number: number;
    };
    movie: {
        title: string;
        images: { poster: { full: string }[] };
        ids: { slug: string };
    };
};

async function insertData(data: CreateInput<Contract, 'FeedItem'>[], json: TraktHistoryItem[]) {
    for (const item of json) {
        if (item.type !== 'movie' && item.type !== 'episode') continue;

        const media = item.show ?? item.movie;

        data.push({
            sourceId: `trakt:${item.id}`,
            name: media.title,
            author: '',
            createdAt: new Date(item.watched_at),
            type: item.type,
            status: item.action,
            progress: item.show
                ? `S${item.episode.season.toLocaleString('en-US', { minimumIntegerDigits: 2, useGrouping: false })}` +
                    `E${item.episode.number.toLocaleString('en-US', { minimumIntegerDigits: 2, useGrouping: false })}`
                : '',
            image: media.images?.poster?.[0].full ?? null,
            url: item.show 
                ? `https://trakt.tv/shows/${item.show.ids.slug}` 
                : `https://trakt.tv/movies/${item.movie.ids.slug}`,
        });
    }
}

export async function trakt(): Promise<CreateInput<Contract, 'FeedItem'>[]> {
    const startTime = new Date();
    console.log("Trakt: Fetching data...");

    const latestItem = await db.orm.public.FeedItem
        .where((item) => item.type.in(['episode', 'movie']))
        .orderBy((item) => item.createdAt.desc())
        .first();

    // Trakt start_at is inclusive, so 1 is added to the time to prevent duplicate entries
    const latest = latestItem ? new Date(latestItem.createdAt.getTime() + 1).toISOString() : '';
    const data: CreateInput<Contract, 'FeedItem'>[] = [];
    let page = 1;
    let nextPage = true;

    // Loop through all pages
    while (nextPage) {
        const response = await fetchData(page, latest);
        const json = await response.json();
        if (!json || json.length === 0) {
            console.error("NO RECENT ITEMS FOUND");
            break;
        }

        await insertData(data, json);

        // Find if there are any remaining pages
        // Page count can sometimes update between a request, so it's checked every time
        nextPage = parseInt(response.headers.get('X-Pagination-Page-Count') || '0') > page;

        page++;
    }

    const endTime = new Date();
    let timeDiff = endTime.getTime() - startTime.getTime();
    timeDiff /= 1000; // Convert to seconds
    console.log(`Trakt: Fetched ${data.length} items in ${timeDiff} seconds`);

    return data;
}