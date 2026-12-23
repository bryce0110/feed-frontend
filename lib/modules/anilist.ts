import { or, type CreateInput } from '@prisma/orm-postgres/orm-client';
import type { Contract } from '@/prisma/contract';
import { db } from '@/prisma/db';

const API_URL = 'https://graphql.anilist.co';

const QUERY = `
query ($userId: Int, $page: Int, $createdAt: Int) {
    Page (page: $page, perPage: 50) {
        pageInfo {
            hasNextPage
            currentPage
            lastPage
        }
        activities(userId: $userId, createdAt_greater: $createdAt) {
            ... on ListActivity {
                id
                createdAt
                media {
                    id
                    title {
                        english
                        romaji
                    }
					siteUrl
                    studios(isMain: true) {
                        edges {
                            isMain
                            node {
                                name
                            }
                        }
                    }
                    staff {
                        edges {
                            role
                            node {
                                name {
                                    full
                                }
                            }
                        }
                    }
                    coverImage {
                        large
                    }
                }
                type
                status
                progress
            }
        }
    }
}
`

type Variable = {
    userId: number | undefined;
    page: number;
    createdAt: number;
}

async function fetchData(variables: Variable) {
    while (true) {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({
                query: QUERY,
                variables: variables
            })
        });

        // Check for rate limiting
        if (response.status === 429) {
            const retryAfter = response.headers.get('Retry-After');
            const waitSeconds = retryAfter ? parseInt(retryAfter) : 5; // If no Retry-After header, wait 5 seconds by default

            console.error(`Anilist: Rate limited, retrying after ${waitSeconds} seconds...`);
            await new Promise(resolve => setTimeout(resolve, waitSeconds * 1000));
            continue;
        }

        if (!response.ok) {
            throw new Error(`Error fetching data from Anilist: ${response.status}: ${response.statusText}`);
        }

        return response.json();
    }
}

export async function anilist(): Promise<CreateInput<Contract, 'FeedItem'>[]> {
    const startTime = new Date();
    console.log("Anilist: Fetching data...");

    const latestItem = await db.orm.public.FeedItem
        .where((item) => or(item.type.eq('ANIME_LIST'), item.type.eq('MANGA_LIST')))
        .orderBy((item) => item.createdAt.desc())
        .first();

    const variables: Variable = {
        'userId': process.env.ANILIST_USERID ? Number(process.env.ANILIST_USERID) : undefined,
        'page': 1,
        'createdAt': latestItem ? Math.max(0, Math.floor(latestItem.createdAt.getTime() / 1000) - 1) : 0
    };

    const data: CreateInput<Contract, 'FeedItem'>[] = [];
    let hasNextPage = true;

    while (hasNextPage) {
        const res = await fetchData(variables);

        hasNextPage = res.data.Page.pageInfo.hasNextPage;
        const activities = res.data.Page.activities;
        variables['page']++;

        if (!activities || activities.length === 0) {
            console.error("Anilist: No activities found.");
            break;
        }

        for (const entry of activities) {
			if (!entry || Object.keys(entry).length === 0) {
                continue;
			}

			let studio: string | null = null;

            if (entry.type == "ANIME_LIST") {
                const studioEdge = entry.media.studios.edges;

				for (const edge of studioEdge) {
					if (edge.isMain) {
						studio = edge.node.name;
					}
				}
            } else {
				const staffEdge = entry.media.staff.edges;
				studio = staffEdge[0]?.node.name.full ?? null;
			}

            data.push({
                sourceId: `anilist:${entry.id}`,
                name: entry.media.title.english || entry.media.title.romaji,
                author: studio,
                createdAt: new Date(entry.createdAt * 1000), // Convert from seconds to milliseconds
                type: entry.type,
                status: entry.status,
                progress: entry.progress,
                image: entry.media.coverImage.large || null,
                url: entry.media.siteUrl
            });

        }
    }

    const endTime = new Date();
    let timeDiff = endTime.getTime() - startTime.getTime();
    timeDiff /= 1000; // Convert to seconds
    console.log(`Anilist: Fetched ${data.length} items in ${timeDiff.toFixed(2)} seconds`);

	return data;
}