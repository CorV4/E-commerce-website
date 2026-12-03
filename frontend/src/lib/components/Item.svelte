<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemOut, ReviewOut } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';

	let {
		item,
		reviews,
		busy = false,
		onAddToCart,
		cartStatus,
		ratingsForm,
		ownUserId = null,
		reviewBusy = false,
		onEditReview,
		onDeleteReview
	}: {
		item: ItemOut;
		reviews: ReviewOut[];
		busy?: boolean;
		/** Leave out to hide the Add to cart button (e.g. for sellers). */
		onAddToCart?: () => void;
		/** Shown under the Add to cart button, e.g. "Added to cart." */
		cartStatus?: Snippet;
		/** Shown at the end of the Ratings section, e.g. a RatingsForm. */
		ratingsForm?: Snippet;
		/** Reviews by this user get Edit and Delete buttons. */
		ownUserId?: number | null;
		reviewBusy?: boolean;
		onEditReview?: (review: ReviewOut) => void;
		onDeleteReview?: (review: ReviewOut) => void;
	} = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

	const average = $derived(
		reviews.length ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length : 0
	);
</script>

{#snippet stars(count: number)}
	<span class="text-yellow-500" aria-hidden="true"
		>{'★'.repeat(Math.round(count))}<span class="text-muted-foreground/40"
			>{'★'.repeat(5 - Math.round(count))}</span
		></span
	>
{/snippet}

<article class="grid w-full gap-6 md:grid-cols-2">
	<!-- Placeholder until items have images. -->
	<div class="aspect-square w-full rounded-lg bg-muted" aria-hidden="true"></div>

	<div class="flex flex-col gap-4">
		<div class="flex flex-col gap-1">
			<h1 class="text-3xl font-semibold">{item.name}</h1>
			<p class="text-muted-foreground">Sold by {item.store_name}</p>
		</div>
		<p class="text-2xl font-semibold">{price.format(item.price)}</p>
		{#if !item.is_listed}
			<p class="text-sm text-destructive">This item is no longer for sale.</p>
		{/if}
		{#if onAddToCart}
			<div class="flex flex-col gap-2">
				<div>
					<Button disabled={busy || !item.is_listed} onclick={onAddToCart}>Add to cart</Button>
				</div>
				{@render cartStatus?.()}
			</div>
		{/if}
		<p class="whitespace-pre-line">{item.description}</p>
	</div>

	<section class="flex flex-col gap-4 md:col-span-2" aria-labelledby="ratings-heading">
		<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
			<h2 id="ratings-heading" class="text-2xl font-semibold">Ratings</h2>
			{#if reviews.length}
				<p class="flex items-center gap-2 text-muted-foreground">
					{@render stars(average)}
					<span>
						{average.toFixed(1)} out of 5 · {reviews.length}
						{reviews.length === 1 ? 'rating' : 'ratings'}
					</span>
				</p>
			{/if}
		</div>

		{#if reviews.length === 0}
			<p class="text-muted-foreground">No ratings yet.</p>
		{:else}
			<ul class="flex flex-col divide-y">
				{#each reviews as review (review.review_id)}
					<li class="flex flex-col gap-1 py-4">
						<p class="flex items-center gap-2">
							{@render stars(review.stars)}
							<span class="sr-only">{review.stars} out of 5 stars.</span>
							<span class="font-medium">{review.title}</span>
						</p>
						<p class="text-sm text-muted-foreground">by {review.username}</p>
						<p class="whitespace-pre-line">{review.description}</p>
						{#if ownUserId !== null && review.user_id === ownUserId}
							<div class="mt-1 flex gap-2">
								{#if onEditReview}
									<Button
										size="sm"
										variant="outline"
										disabled={reviewBusy}
										onclick={() => onEditReview(review)}>Edit</Button
									>
								{/if}
								{#if onDeleteReview}
									<Button
										size="sm"
										variant="destructive"
										disabled={reviewBusy}
										onclick={() => onDeleteReview(review)}>Delete</Button
									>
								{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{@render ratingsForm?.()}
	</section>
</article>
