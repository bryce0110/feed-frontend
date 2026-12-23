import 'dotenv/config';
import { db } from './db';
import { syncFeed } from '@/lib/sync';

syncFeed()
    .then((count) => console.log(`Sync complete! ${count} items fetched`))
    .catch((err) => {
        console.error(err);
        process.exit(1);
    })
    .finally(() => db.close());
