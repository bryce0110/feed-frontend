import FeedList from '../components/FeedList';
import { getFeed } from '@/lib/feed';

export const dynamic = 'force-dynamic';

export default async function Page() {
	const response = await getFeed();

	return (
		<div className="px-72">
			<FeedList initialItems={response.items} initialCursor={response.nextCursor} initialHasNextPage={response.hasNextPage} />
		</div>
	);
}