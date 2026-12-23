'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { formatDistance } from 'date-fns';
import TypeIcon from './TypeIcon';
import Image from 'next/image';

interface Item {
	rowid: number;
	ID: string;
	Name: string;
	CreatedAt: string;
	Author: string;
	Type: string;
	Status: string;
	Progress: string;
	Image: string;
}

interface FeedListProps {
	initialItems: Item[];
	initialCursor: string | null;
	initialHasNextPage: boolean;
}

export default function FeedList({ initialItems, initialCursor, initialHasNextPage }: FeedListProps) {
	const [items, setItems] = useState<Item[]>(initialItems);
	const [cursor, setCursor] = useState<string | null>(initialCursor);
	const [loading, setLoading] = useState(false);
	const [hasNextPage, setHasNextPage] = useState(initialHasNextPage);
	const [typeFilter, setTypeFilter] = useState('');
	const observerTarget = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setItems(initialItems);
		setCursor(initialCursor);
		setHasNextPage(initialHasNextPage);
	}, [initialItems, initialCursor, initialHasNextPage]);

	// Pulls additional items from the API
	const loadScroll = useCallback(async () => {
		if (!cursor) return;
		
		setLoading(true);
		try {
			const params = new URLSearchParams({ cursor });
			if (typeFilter) params.set('type', typeFilter);
			const response = await fetch(`/api/feed?${params}`);
			const data = await response.json();
			
			setItems(prev => [...prev, ...data.items]);
			setCursor(data.nextCursor);
			setHasNextPage(data.hasNextPage);
		} catch (error) {
			console.error('Error loading more items:', error);
		} finally {
			setLoading(false);
		}
	}, [cursor, typeFilter]);

	useEffect(() => {
		const observer = new IntersectionObserver(
			entries => {
				if (entries[0].isIntersecting && hasNextPage && !loading) {
					loadScroll();
				}
			},
			{ threshold: 1.0 }
		);

		const currentTarget = observerTarget.current;

		if (currentTarget) {
			observer.observe(currentTarget);
		}

		return () => {
			if (currentTarget) {
				observer.unobserve(currentTarget);
			}
		};
	}, [hasNextPage, loading, cursor, typeFilter, loadScroll]);

	const changeType = async (e: React.ChangeEvent<HTMLSelectElement>) => {
		const newType = e.target.value;
		setTypeFilter(newType);
		setLoading(true);

		try {
			const typeParam = newType ? `&type=${newType}` : '';
			const response = await fetch(`/api/feed?${typeParam}`);
			const data = await response.json();
			
			setItems(data.items);
			setCursor(data.nextCursor);
			setHasNextPage(data.hasNextPage);
		} catch (error) {
			console.error('Error filtering items:', error);
		} finally {
			setLoading(false);
		}
	};

	const now = new Date();

	return (
		<>
			<div className="max-w-sm mx-auto m-2 flex items-center justify-center">
				<select 
					value={typeFilter} 
					onChange={changeType}
					className="bg-gray-700 border border-gray-600 placeholder-gray-400 text-white text-sm text-center block w-32 rounded-lg h-8"
				>
					<option value="">All</option>
					<option value="ANIME_LIST">Anime</option>
					<option value="MANGA_LIST">Manga</option>
					<option value="music">Music</option>
					<option value="episode">Episode</option>
					<option value="movie">Movie</option>
				</select>
			</div>
			<div className="grid grid-cols-4 gap-4 items-center justify-items-center">
				{items.map((item: Item) => (
					<div key={item.rowid} className="relative flex flex-row items-center min-w-full overflow-hidden shadow-lg w-80 h-32 bg-gray-800 rounded-lg">			
						{item.Image && (
							<Image
								className="rounded-l"
								width={128}
								height={128}
								src={item.Image}
								alt={item.Name}
							/>
						)}
						{!item.Image && (
							<div className="w-32 h-32 bg-gray-700 rounded-l flex items-center justify-center">
								<span className="text-gray-500 text-xs">No Image</span>
							</div>
						)}
						<div className="absolute bottom-2 right-2">
							<TypeIcon type={item.Type} />
						</div>
						<div className="px-6 py-4 flex flex-col items-center justify-between text-center w-full">
							<div className="font-bold text-xl mb-2">{item.Name}</div>
							<p className="text-base">{item.Status} {item.Progress}</p>
							<p className="text-base">{formatDistance(new Date(parseInt(item.CreatedAt) * 1000), now, { addSuffix: true })}</p>
						</div>
					</div>
				))}
			</div>
			<div ref={observerTarget} className="h-10 flex items-center justify-center">
				{loading && <p className="text-gray-400">Loading more...</p>}
				{!hasNextPage && items.length > 0 && <p className="text-gray-500">No more items</p>}
			</div>
		</>
	);
}
