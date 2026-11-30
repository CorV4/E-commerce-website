<script lang="ts">
	import type { ReviewCreate, ReviewOut } from '#lib/api/types.gen.js';
	import { zReviewCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	let {
		itemId,
		userId,
		onCreated
	}: {
		itemId: number;
		userId: number;
		onCreated?: (review: ReviewOut) => void;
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

	let form = $state<Form>({ ...emptyForm });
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
			const response = await fetch(`/api/items/${itemId}/reviews`, {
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
		<Card.Title>Write a review</Card.Title>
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

			<Button type="submit" disabled={submitting}>
				{submitting ? 'Submitting…' : 'Submit review'}
			</Button>
		</form>
	</Card.Content>
</Card.Root>
