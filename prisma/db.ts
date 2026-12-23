import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract';
import contractJson from './contract.json';

export const contract = contractFromJson<Contract>(contractJson);

function createDb() {
    return postgres({ contract, url: process.env['DATABASE_URL'] });
}

const globalForDb = globalThis as typeof globalThis & { feedDb?: ReturnType<typeof createDb> };
const db = globalForDb.feedDb ?? createDb();

if (process.env.NODE_ENV !== 'production') globalForDb.feedDb = db;

export { db };
export default db;
