<script lang="ts">
	import type { ReviewCreate, ReviewOut, ReviewUpdate } from '#lib/api/types.gen.js';
	import { zReviewCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	let {
		itemId,
		userId,
		review,
		onCreated,
		onCancel
	}: {
		itemId: number;
		userId: number;
		/** Pass the user's own review to edit it; leave out to write a new one. */
		review?: ReviewOut;
		/** Called with the new or edited review. */
		onCreated?: (review: ReviewOut) => void;
		/** Shows a Cancel button (e.g. when editing). */
		onCancel?: () => void;
	} = $props();

	type Form = Omit<ReviewCreate, 'user_id'>;
	type Field = keyof Form;

	// Only UI details live here; validation rules come from the generated zReviewCreate.
	const labels: Record<Field, string> = { stars: 'Rating', title: 'Title', description: 'Review' };
	const fieldNames = Object.keys(labels) as Field[];
	const STARS = [1, 2, 3, 4, 5];

	// user_id comes from the session, not the form.
	const zForm = zReviewCreate.omit({ user_id: true });

	// stars starts at 0 so "no rating picked" fails the schema's 1-5 check.
	const emptyForm: Form = { stars: 0, title: '', description: '' };

	// Starts from the review being edited, if any.
	// svelte-ignore state_referenced_locally
	let form = $state<Form>(
		review
			? { stars: review.stars, title: review.title, description: review.description }
			: { ...emptyForm }
	);
	let fieldErrors = $state<FieldErrors<Form>>({});
	let hovered = $state(0);
	let submitting = $state(false);
	let error = $state('');

	// The star picker has no single input, so focus its first star.
	const inputId = (name: Field) => (name === 'stars' ? 'stars-1' : name);

	function checkField(name: Field) {
		fieldErrors[name] = validateField(zForm, name, form[name], labels[name]) || undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';

		fieldErrors = validateAll(zForm, form, labels);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(inputId(firstInvalid))?.focus();
			return;
		}

		submitting = true;
		try {
			const response = review
				? await fetch(`/api/reviews/${review.review_id}`, {
						method: 'PATCH',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify(form satisfies ReviewUpdate)
					})
				: await fetch(`/api/items/${itemId}/reviews`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ ...form, user_id: userId } satisfies ReviewCreate)
					});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<Form>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			form = { ...emptyForm };
			fieldErrors = {};
			onCreated?.(data as ReviewOut);
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>{review ? 'Edit your review' : 'Write a review'}</Card.Title>
		<Card.Description>Rate this item and tell others what you think.</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
			<fieldset
				class="flex flex-col gap-2"
				aria-describedby={fieldErrors.stars ? 'stars-error' : undefined}
			>
				<legend class="mb-2 text-sm font-medium">{labels.stars}</legend>
				<div class="flex gap-1" role="presentation" onmouseleave={() => (hovered = 0)}>
					{#each STARS as star (star)}
						<input
							id="stars-{star}"
							type="radio"
							name="stars"
							value={star}
							class="peer sr-only"
							bind:group={form.stars}
							onchange={() => checkField('stars')}
						/>
						<label
							for="stars-{star}"
							class="cursor-pointer rounded text-3xl leading-none transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring
								{star <= (hovered || form.stars) ? 'text-yellow-500' : 'text-muted-foreground/40'}"
							onmouseenter={() => (hovered = star)}
						>
							<span aria-hidden="true">★</span>
							<span class="sr-only">{star} star{star === 1 ? '' : 's'}</span>
						</label>
					{/each}
				</div>
				{#if fieldErrors.stars}
					<p id="stars-error" class="text-sm text-destructive">{fieldErrors.stars}</p>
				{/if}
			</fieldset>

			<div class="flex flex-col gap-2">
				<Label for="title">{labels.title}</Label>
				<Input
					id="title"
					autocomplete="off"
					aria-invalid={fieldErrors.title ? 'true' : undefined}
					aria-describedby={fieldErrors.title ? 'title-error' : undefined}
					bind:value={form.title}
					onblur={() => checkField('title')}
					oninput={() => checkField('title')}
				/>
				{#if fieldErrors.title}
					<p id="title-error" class="text-sm text-destructive">{fieldErrors.title}</p>
				{/if}
			</div>

			<div class="flex flex-col gap-2">
				<Label for="description">{labels.description}</Label>
				<textarea
					id="description"
					rows="4"
					class="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
					aria-invalid={fieldErrors.description ? 'true' : undefined}
					aria-describedby={fieldErrors.description ? 'description-error' : undefined}
					bind:value={form.description}
					onblur={() => checkField('description')}
					oninput={() => checkField('description')}
				></textarea>
				{#if fieldErrors.description}
					<p id="description-error" class="text-sm text-destructive">{fieldErrors.description}</p>
				{/if}
			</div>

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}

			<div class="flex gap-2">
				<Button type="submit" disabled={submitting}>
					{#if submitting}
						{review ? 'Saving…' : 'Submitting…'}
					{:else}
						{review ? 'Save review' : 'Submit review'}
					{/if}
				</Button>
				{#if onCancel}
					<Button type="button" variant="ghost" disabled={submitting} onclick={onCancel}>Cancel</Button>
				{/if}
			</div>
		</form>
	</Card.Content>
</Card.Root>
