<script lang="ts">
	import type { SellerOut, SellerUpdate } from '#lib/api/types.gen.js';
	import { zSellerCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateField, type FieldErrors } from '#lib/forms.js';

	let { seller, onSaved }: { seller: SellerOut; onSaved: (seller: SellerOut) => void } = $props();

	type Store = { store_name: string; bank_acc_number: string };
	type Field = keyof Store;

	const fields: { name: Field; label: string; inputmode?: 'numeric' }[] = [
		{ name: 'store_name', label: 'Store name' },
		{ name: 'bank_acc_number', label: 'New bank account number', inputmode: 'numeric' }
	];
	const labels = Object.fromEntries(fields.map((f) => [f.name, f.label])) as Record<Field, string>;
	const fieldNames = fields.map((f) => f.name);

	// The API never returns the bank account number, so that field starts blank.
	// svelte-ignore state_referenced_locally
	let form = $state<Store>({ store_name: seller.store_name, bank_acc_number: '' });
	let fieldErrors = $state<FieldErrors<Store>>({});
	let submitting = $state(false);
	let error = $state('');
	let saved = $state(false);

	// Only send what changed. A blank bank account number means keep the current one.
	const changes = $derived.by(() => {
		const body: SellerUpdate = {};
		if (form.store_name !== seller.store_name) body.store_name = form.store_name;
		if (form.bank_acc_number !== '') body.bank_acc_number = form.bank_acc_number;
		return body;
	});
	const hasChanges = $derived(Object.keys(changes).length > 0);

	function checkField(name: Field) {
		saved = false;
		const skip = name === 'bank_acc_number' && form.bank_acc_number === '';
		fieldErrors[name] = skip
			? undefined
			: validateField(zSellerCreate, name, form[name], labels[name]) || undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		saved = false;

		fieldNames.forEach(checkField);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(firstInvalid)?.focus();
			return;
		}

		submitting = true;
		try {
			const response = await fetch(`/api/sellers/${seller.seller_id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(changes)
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<Store>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			const updated = data as SellerOut;
			onSaved(updated);
			form = { store_name: updated.store_name, bank_acc_number: '' };
			saved = true;
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>Your store</Card.Title>
		<Card.Description>Leave the bank account blank to keep your current one.</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
			{#each fields as field (field.name)}
				{@const message = fieldErrors[field.name]}
				<div class="flex flex-col gap-2">
					<Label for={field.name}>{field.label}</Label>
					<Input
						id={field.name}
						inputmode={field.inputmode}
						autocomplete="off"
						aria-invalid={message ? 'true' : undefined}
						aria-describedby={message ? `${field.name}-error` : undefined}
						bind:value={form[field.name]}
						onblur={() => checkField(field.name)}
						oninput={() => checkField(field.name)}
					/>
					{#if message}
						<p id="{field.name}-error" class="text-sm text-destructive">{message}</p>
					{/if}
				</div>
			{/each}

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
			{#if saved}
				<p class="text-sm text-green-700 dark:text-green-300" role="status">Saved.</p>
			{/if}

			<div>
				<Button type="submit" disabled={submitting || !hasChanges}>
					{submitting ? 'Saving…' : 'Save store'}
				</Button>
			</div>
		</form>
	</Card.Content>
</Card.Root>
