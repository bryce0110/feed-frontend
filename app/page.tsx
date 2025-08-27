import FeedList from '../components/FeedList';

export default async function Page() {
	const data = await fetch(`http://localhost:3000/api/feed`, { cache: 'no-store' });
	const response = await data.json();

	return (
		<div className="px-72">
			<FeedList initialItems={response.items} initialCursor={response.nextCursor} initialHasNextPage={response.hasNextPage} />
		</div>
	);
}