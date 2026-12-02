<script lang="ts">
	import { goto } from '$app/navigation';
	import type { ItemOut, ReviewOut } from '#lib/api/types.gen.js';
	import Item from '#lib/components/Item.svelte';
	import RatingsForm from '#lib/components/RatingsForm.svelte';
	import { session } from '#lib/session.svelte.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	let item = $state<ItemOut | null>(null);
	let error = $state('');
	let busy = $state(false);
	let cartMessage = $state('');
	let cartError = $state('');
	let reviews = $state<ReviewOut[]>([]);
	let reviewsError = $state('');
	let editingReview = $state<ReviewOut | null>(null);
	let deletingReview = $state(false);

	// The backend allows one review per user per item.
	const hasReviewed = $derived(reviews.some((r) => r.user_id === session.user?.user_id));

	// Load in the browser (the /api proxy only exists there). Re-runs if the id in the URL changes.
	$effect(() => {
		const id = params.item_id;
		item = null;
		error = '';
		cartMessage = '';
		cartError = '';
		reviews = [];
		reviewsError = '';
		editingReview = null;
		fetch(`/api/items/${encodeURIComponent(id)}`)
			.then(async (response) => {
				if (response.status === 404 || response.status === 422) error = 'Item not found.';
				else if (!response.ok) error = 'Could not load item.';
				else item = (await response.json()) as ItemOut;
			})
			.catch(() => (error = 'Could not load item.'));
		fetch(`/api/items/${encodeURIComponent(id)}/reviews`)
			.then(async (response) => {
				if (!response.ok) throw new Error();
				reviews = (await response.json()) as ReviewOut[];
			})
			.catch(() => (reviewsError = 'Could not load ratings.'));
	});

	function saveReview(saved: ReviewOut) {
		const exists = reviews.some((r) => r.review_id === saved.review_id);
		reviews = exists
			? reviews.map((r) => (r.review_id === saved.review_id ? saved : r))
			: [...reviews, saved];
		editingReview = null;
	}

	async function deleteReview(review: ReviewOut) {
		if (!confirm('Delete your review?')) return;
		deletingReview = true;
		reviewsError = '';
		try {
			const response = await fetch(`/api/reviews/${review.review_id}`, { method: 'DELETE' });
			if (!response.ok) throw new Error();
			reviews = reviews.filter((r) => r.review_id !== review.review_id);
			if (editingReview?.review_id === review.review_id) editingReview = null;
		} catch {
			reviewsError = 'Could not delete review.';
		} finally {
			deletingReview = false;
		}
	}

	async function addToCart() {
		if (!item) return;
		if (!session.user) {
			goto('/login');
			return;
		}
		busy = true;
		cartMessage = '';
		cartError = '';
		try {
			const response = await fetch(`/api/users/${session.user.user_id}/cart`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ item_id: item.item_id, quantity: 1 })
			});
			if (!response.ok) throw new Error();
			cartMessage = 'Added to cart.';
		} catch {
			cartError = 'Could not add to cart.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>{item?.name ?? 'Item'}</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 p-4">
	<a href="/" class="text-sm text-muted-foreground hover:underline">← Back to shop</a>

	{#if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if item}
		<Item
			{item}
			{reviews}
			{busy}
			onAddToCart={session.seller ? undefined : addToCart}
			ownUserId={session.user?.user_id ?? null}
			reviewBusy={deletingReview}
			onEditReview={(review) => (editingReview = review)}
			onDeleteReview={deleteReview}
		>
			{#snippet cartStatus()}
				{#if cartMessage}
					<p role="status">{cartMessage} <a href="/cart" class="underline">View cart</a></p>
				{/if}
				{#if cartError}
					<p class="text-destructive" role="alert">{cartError}</p>
				{/if}
			{/snippet}

			{#snippet ratingsForm()}
				{#if reviewsError}
					<p class="text-destructive" role="alert">{reviewsError}</p>
				{/if}
				{#if !session.user}
					<p><a href="/login" class="underline">Log in</a> to write a review.</p>
				{:else if editingReview && item}
					{#key editingReview.review_id}
						<RatingsForm
							itemId={item.item_id}
							userId={session.user.user_id}
							review={editingReview}
							onCreated={saveReview}
							onCancel={() => (editingReview = null)}
						/>
					{/key}
				{:else if hasReviewed}
					<p class="text-muted-foreground">You've rated this item.</p>
				{:else if item}
					<RatingsForm
						itemId={item.item_id}
						userId={session.user.user_id}
						onCreated={saveReview}
					/>
				{/if}
			{/snippet}
		</Item>
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
