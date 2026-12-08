import { PrismaClient, Prisma } from "@/app/generated/prisma";
import { anilist, lastfm, trakt } from "@/lib/modules";

const prisma = new PrismaClient();

export async function main() {
    const startTime = new Date();
    const [anilistData, lastfmData, traktData]: [Prisma.FeedItemCreateInput[], Prisma.FeedItemCreateInput[], Prisma.FeedItemCreateInput[]] = await Promise.all([
        anilist(),
        lastfm(),
        trakt()
    ]);
    const userData: Prisma.FeedItemCreateInput[] = [...anilistData, ...lastfmData, ...traktData];
    const endTime = new Date();

    let timeDiff = endTime.getTime() - startTime.getTime();
    timeDiff /= 1000;
    
    console.log("Total Execution Time: " + timeDiff.toFixed(2) + " seconds");

    await prisma.feedItem.createMany({ data: userData, skipDuplicates: true });
    // for (const i of userData) {
    //     await prisma.feedItem.create({ data: i });
    // }
}

main();