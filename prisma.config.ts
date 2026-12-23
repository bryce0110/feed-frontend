import 'dotenv/config';
import { defineConfig as orm } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
    orm: orm({
        contract: './prisma/contract.prisma',
        db: { connection: process.env['DATABASE_URL']! },
    }),
});
