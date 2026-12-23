This is a simple frontend for a collectivized media feed, which collects data from various trackers (i.e. Trakt, Last.fm, AniList) in an organized card layout.

## Getting Started

First, install modules:

```bash
npm install
# or
yarn install
# or
pnpm install
```

Next, setup prisma:

You must store a PostgreSQL database connection url, as well as user IDs or API keys for the services you wish to use in a .env file

```
database_url="postgresql://..."

ANILIST_USERID=

LASTFM_KEY=
LASTFM_USER=

TRAKT_KEY=
TRAKET_USER=
```

Then, run migrations to initialize the database, and seed it

```bash
npx prisma migrate dev --name init
```

Then, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
