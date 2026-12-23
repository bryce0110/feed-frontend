import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '@/prisma/generated/contract';
import contractJson from '@/prisma/generated/contract.json';

export const contract = contractFromJson<Contract>(contractJson);

function createDb() {
    return postgres({ contract, url: process.env['DATABASE_URL'] });
}

const globalForDb = globalThis as typeof globalThis & { feedDb?: ReturnType<typeof createDb> };
const prisma = globalForDb.feedDb ?? createDb();

if (process.env.NODE_ENV !== 'production') globalForDb.feedDb = prisma;

export { prisma };
export default prisma;