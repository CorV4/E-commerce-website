<script lang="ts">
	import * as z from 'zod';
	import type { ItemOut } from '#lib/api/types.gen.js';
	import { zItemCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	let {
		sellerId,
		item,
		onSaved,
		onCancel
	}: {
		sellerId: number;
		/** Pass an item to edit it; leave out to list a new one. */
		item?: ItemOut;
		onSaved: (item: ItemOut) => void;
		onCancel: () => void;
	} = $props();

	type Draft = { name: string; description: string; price: string };
	type Field = keyof Draft;

	// seller_id comes from the session. The generated price rule accepts any string,
	// so match the backend's NUMERIC(10, 2) > 0 here: up to 8 digits, then up to 2 decimals.
	const zDraft = zItemCreate.omit({ seller_id: true }).extend({
		price: z
			.string()
			.regex(/^\d{1,8}(\.\d{1,2})?$/)
			.refine((value) => Number(value) > 0)
	});

	const labels: Record<Field, string> = {
		name: 'Name',
		description: 'Description',
		price: 'Price'
	};
	const fieldNames = Object.keys(labels) as Field[];

	// Starts from the item being edited, if any.
	// svelte-ignore state_referenced_locally
	let form = $state<Draft>({
		name: item?.name ?? '',
		description: item?.description ?? '',
		price: item ? item.price.toFixed(2) : ''
	});
	let fieldErrors = $state<FieldErrors<Draft>>({});
	let submitting = $state(false);
	let error = $state('');

	const idPrefix = $derived(item ? `item-${item.item_id}` : 'new-item');

	function checkField(name: Field) {
		fieldErrors[name] = validateField(zDraft, name, form[name], labels[name]) || undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';

		fieldErrors = validateAll(zDraft, form, labels);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(`${idPrefix}-${firstInvalid}`)?.focus();
			return;
		}

		submitting = true;
		try {
			const response = await fetch(item ? `/api/items/${item.item_id}` : '/api/items', {
				method: item ? 'PATCH' : 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(item ? form : { ...form, seller_id: sellerId })
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<Draft>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			onSaved(data as ItemOut);
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
	{#each fieldNames as name (name)}
		{@const id = `${idPrefix}-${name}`}
		{@const message = fieldErrors[name]}
		<div class="flex flex-col gap-2">
			<Label for={id}>{labels[name]}</Label>
			{#if name === 'description'}
				<textarea
					{id}
					rows="3"
					class="min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
					aria-invalid={message ? 'true' : undefined}
					aria-describedby={message ? `${id}-error` : undefined}
					bind:value={form[name]}
					onblur={() => checkField(name)}
					oninput={() => checkField(name)}
				></textarea>
			{:else}
				<Input
					{id}
					inputmode={name === 'price' ? 'decimal' : undefined}
					placeholder={name === 'price' ? '0.00' : undefined}
					autocomplete="off"
					aria-invalid={message ? 'true' : undefined}
					aria-describedby={message ? `${id}-error` : undefined}
					bind:value={form[name]}
					onblur={() => checkField(name)}
					oninput={() => checkField(name)}
				/>
			{/if}
			{#if message}
				<p id="{id}-error" class="text-sm text-destructive">{message}</p>
			{/if}
		</div>
	{/each}

	{#if error}
		<p class="text-sm text-destructive" role="alert">{error}</p>
	{/if}

	<div class="flex justify-end gap-2">
		<Button type="button" variant="outline" onclick={onCancel} disabled={submitting}>Cancel</Button>
		<Button type="submit" disabled={submitting}>
			{#if submitting}
				Saving…
			{:else}
				{item ? 'Save changes' : 'List item'}
			{/if}
		</Button>
	</div>
</form>
