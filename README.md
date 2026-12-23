This application combines media activity from trackers such as AniList, Last.fm, and Trakt into a feed.

## Getting started

Install dependencies with `npm install`.

Create a `.env` file with your Prisma Postgres connection URL and credentials for the sources you want to sync:

```dotenv
DATABASE_URL="prisma+postgres://..."
ANILIST_USERID=

LASTFM_KEY=
LASTFM_USER=

LETTERBOXD_USER=

TRAKT_KEY=
TRAKT_USER=
```
Each source is optional. Any sources left out will be automatically skipped.

Apply the existing migrations and fetch the initial feed:

```bash
npx prisma db migrate
npm run seed
```

Run `npm run dev` and open [http://localhost:3000](http://localhost:3000).
