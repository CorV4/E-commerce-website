<script lang="ts">
	import { goto } from '$app/navigation';
	import type { SellerCreate, SellerOut, UserOut } from '#lib/api/types.gen.js';
	import { zSellerCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { saveSeller } from '#lib/session.svelte.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	let { user }: { user: UserOut } = $props();

	type Store = Omit<SellerCreate, 'user_id'>;
	type Field = keyof Store;

	// Only UI details live here; validation rules come from the generated zSellerCreate.
	const fields: { name: Field; label: string; inputmode?: 'numeric' }[] = [
		{ name: 'store_name', label: 'Store name' },
		{ name: 'bank_acc_number', label: 'Bank account number', inputmode: 'numeric' }
	];
	const labels = Object.fromEntries(fields.map((f) => [f.name, f.label])) as Record<Field, string>;
	const fieldNames = fields.map((f) => f.name);
	// user_id comes from the session, not the form.
	const zStore = zSellerCreate.omit({ user_id: true });

	let accountType = $state<'shopper' | 'seller' | null>(null);
	let form = $state<Store>({ store_name: '', bank_acc_number: '' });
	let fieldErrors = $state<FieldErrors<Store>>({});
	let submitting = $state(false);
	let error = $state('');

	function checkField(name: Field) {
		fieldErrors[name] = validateField(zStore, name, form[name], labels[name]) || undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';

		// Shoppers are done: a new account has no store.
		if (accountType === 'shopper') {
			await goto('/');
			return;
		}

		fieldErrors = validateAll(zStore, form, labels);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(firstInvalid)?.focus();
			return;
		}

		submitting = true;
		try {
			const response = await fetch('/api/sellers', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ ...form, user_id: user.user_id })
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<Store>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			saveSeller(data as SellerOut);
			await goto('/');
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<Card.Root class="w-full max-w-md">
	<Card.Header>
		<Card.Title>Choose account type</Card.Title>
		<Card.Description>Hi {user.username}! Will you shop or sell?</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
			<div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
				<Button
					type="button"
					role="radio"
					aria-checked={accountType === 'shopper'}
					variant={accountType === 'shopper' ? 'default' : 'outline'}
					onclick={() => (accountType = 'shopper')}
				>
					User
				</Button>
				<Button
					type="button"
					role="radio"
					aria-checked={accountType === 'seller'}
					variant={accountType === 'seller' ? 'default' : 'outline'}
					onclick={() => (accountType = 'seller')}
				>
					Seller
				</Button>
			</div>

			{#if accountType === 'shopper'}
				<p class="text-sm text-muted-foreground">Browse items, fill your cart and check out.</p>
			{:else if accountType === 'seller'}
				<p class="text-sm text-muted-foreground">
					List items and manage your store's orders. Sellers can't buy.
				</p>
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
			{/if}

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}

			<Button type="submit" disabled={!accountType || submitting}>
				{submitting ? 'Creating store…' : 'Continue'}
			</Button>
		</form>
	</Card.Content>
</Card.Root>
