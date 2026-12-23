import type { CreateInput } from '@prisma/orm-postgres/orm-client';
import type { Contract } from '@/prisma/contract';
import { db } from '@/prisma/db';

const API_URL = 'https://ws.audioscrobbler.com/2.0/';
const API_KEY = process.env.LASTFM_KEY;
const API_METHOD = 'user.getRecentTracks';
const API_USER = process.env.LASTFM_USER || '';

async function fetchData(page: number, latest: number) {
    const params = new URLSearchParams({
        method: API_METHOD,
        user: API_USER,
        api_key: API_KEY || '',
        format: 'json',
        extended: '1',
        limit: '200',
        page: page.toString(),
        from: latest.toString(),
    });

    const response = await fetch(`${API_URL}?${params.toString()}`);
    if (!response.ok) {
        throw new Error(`Error fetching data from Last.fm: ${response.status}: ${response.statusText}`);
    }

    return response.json();
}

interface LastFmTrack {
    name: string;
    artist: { name: string };
    date: { uts: string };
    image: { ['#text']: string }[];
    url: string;
    '@attr'?: { nowplaying?: string }
}

function insertData(data: CreateInput<Contract, 'FeedItem'>[], tracks: LastFmTrack[]) {
    for (const track of tracks) {
        if (track['@attr']?.nowplaying === 'true' || !track.date) continue;

        data.push({
            sourceId: `lastfm:${track.date.uts}:${track.url}`,
            name: track.name,
            author: track.artist.name || null,
            createdAt: new Date(Number(track.date.uts) * 1000),
            type: 'music',
            status: 'listening',
            progress: null,
            image: track.image[3]?.['#text'] || null,
            url: track.url
        });
    }
}

export async function lastfm(): Promise<CreateInput<Contract, 'FeedItem'>[]> {
    const startTime = new Date();
    console.log("Last.fm: Fetching data...");

    const latestItem = await db.orm.public.FeedItem
        .where((item) => item.sourceId.like('lastfm:%'))
        .orderBy((item) => item.createdAt.desc())
        .first();

    // Checks the last 24 hours in case a user submits an earlier scrobble after the most recent fetch
    const latest = latestItem ? Math.max(0, Math.floor(latestItem.createdAt.getTime() / 1000) - 86400) : 0;
    let page = 1;
    const data: CreateInput<Contract, 'FeedItem'>[] = [];

    // Loop through all the pages
    while (true) {
        const response = await fetchData(page, latest);
        const recent = response?.recenttracks;
        if (!response || !recent || !recent.track) {
            console.error("NO RECENT TRACKS FOUND");
            break;
        }

        const tracks = Array.isArray(recent.track) ? recent.track : [recent.track];
        
        if (tracks.length === 0) {
            break;
        }

        insertData(data, tracks);

        const totalPages = Number(recent['@attr']?.totalPages ?? 0);
        if (page >= totalPages) break;

        page++;
    }

    const endTime = new Date();
    let timeDiff = endTime.getTime() - startTime.getTime();
    timeDiff /= 1000; // Convert to seconds
    console.log(`Last.fm: Fetched ${data.length} items in ${timeDiff.toFixed(2)} seconds`);

    return data;
}
