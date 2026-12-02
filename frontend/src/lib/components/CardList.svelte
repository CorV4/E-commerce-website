<script lang="ts">
	import type { CardOut, CardUpdate } from '#lib/api/types.gen.js';
	import { zCardCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateField, type FieldErrors } from '#lib/forms.js';

	let {
		userId,
		cards,
		onUpdated,
		onRemoved
	}: {
		userId: number;
		cards: CardOut[];
		onUpdated: (card: CardOut) => void;
		onRemoved: (cardNumber: string) => void;
	} = $props();

	// The number can't change (delete and add a new card instead), so only these two are editable.
	type Draft = { card_exp_date: string; card_cvv: string };
	type Field = keyof Draft;
	const labels: Record<Field, string> = { card_exp_date: 'Expiration', card_cvv: 'New CVV' };
	const fieldNames = Object.keys(labels) as Field[];

	let editing = $state<string | null>(null);
	let form = $state<Draft>({ card_exp_date: '', card_cvv: '' });
	let fieldErrors = $state<FieldErrors<Draft>>({});
	let busy = $state<string | null>(null);
	let error = $state('');

	const today = new Date().toISOString().slice(0, 10);
	const lastFour = (number: string) => number.slice(-4);
	const expiry = (date: string) => `${date.slice(5, 7)}/${date.slice(2, 4)}`;

	// The month input gives "YYYY-MM"; the API wants a date, so use the last day of that month.
	function toExpDate(month: string): string {
		if (!/^\d{4}-\d{2}$/.test(month)) return month;
		const [year, m] = month.split('-').map(Number);
		const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
		return `${month}-${String(lastDay).padStart(2, '0')}`;
	}

	function startEdit(card: CardOut) {
		editing = card.card_number;
		form = { card_exp_date: card.card_exp_date.slice(0, 7), card_cvv: '' };
		fieldErrors = {};
		error = '';
	}

	function checkField(name: Field) {
		// A blank CVV keeps the current one.
		const value = name === 'card_exp_date' ? toExpDate(form.card_exp_date) : form.card_cvv;
		const skip = name === 'card_cvv' && value === '';
		fieldErrors[name] = skip
			? undefined
			: validateField(zCardCreate, name, value, labels[name]) || undefined;
	}

	async function save(card: CardOut) {
		error = '';
		fieldNames.forEach(checkField);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(`edit-${firstInvalid}`)?.focus();
			return;
		}

		const body: CardUpdate = { card_exp_date: toExpDate(form.card_exp_date) };
		if (form.card_cvv) body.card_cvv = form.card_cvv;

		busy = card.card_number;
		try {
			const response = await fetch(`/api/users/${userId}/cards/${card.card_number}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			const data = await response.json().catch(() => null);
			if (!response.ok) {
				const parsed = parseServerErrors<Draft>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}
			onUpdated(data as CardOut);
			editing = null;
		} catch {
			error = 'Could not reach the server.';
		} finally {
			busy = null;
		}
	}

	async function remove(card: CardOut) {
		if (!confirm(`Remove the card ending in ${lastFour(card.card_number)}?`)) return;
		error = '';
		busy = card.card_number;
		try {
			const response = await fetch(`/api/users/${userId}/cards/${card.card_number}`, {
				method: 'DELETE'
			});
			if (!response.ok) throw new Error();
			if (editing === card.card_number) editing = null;
			onRemoved(card.card_number);
		} catch {
			error = 'Could not remove card.';
		} finally {
			busy = null;
		}
	}
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>Payment methods</Card.Title>
		<Card.Description>New cards can be added at checkout.</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-col gap-3">
		{#if cards.length === 0}
			<p class="text-sm text-muted-foreground">No saved cards yet.</p>
		{/if}

		{#each cards as card (card.card_number)}
			{@const expired = card.card_exp_date < today}
			<div class="flex flex-col gap-4 rounded-lg border p-3">
				<div class="flex flex-wrap items-center gap-3">
					<span class="flex-1 font-medium">•••• {lastFour(card.card_number)}</span>
					<span class="text-sm {expired ? 'text-destructive' : 'text-muted-foreground'}">
						{expired ? 'Expired' : 'Expires'}
						{expiry(card.card_exp_date)}
					</span>
					{#if editing !== card.card_number}
						<Button
							size="sm"
							variant="outline"
							disabled={busy !== null}
							aria-label="Edit card ending in {lastFour(card.card_number)}"
							onclick={() => startEdit(card)}>Edit</Button
						>
					{/if}
					<Button
						size="sm"
						variant="destructive"
						disabled={busy !== null}
						aria-label="Remove card ending in {lastFour(card.card_number)}"
						onclick={() => remove(card)}>Remove</Button
					>
				</div>

				{#if editing === card.card_number}
					<!-- Not a <form> so Enter in one card's fields can't submit another's. -->
					<div class="grid gap-4 sm:grid-cols-2">
						{#each fieldNames as name (name)}
							{@const message = fieldErrors[name]}
							<div class="flex flex-col gap-2">
								<Label for="edit-{name}">{labels[name]}</Label>
								<Input
									id="edit-{name}"
									type={name === 'card_exp_date' ? 'month' : 'password'}
									inputmode={name === 'card_cvv' ? 'numeric' : undefined}
									placeholder={name === 'card_cvv' ? 'Keep current' : undefined}
									autocomplete="off"
									aria-invalid={message ? 'true' : undefined}
									aria-describedby={message ? `edit-${name}-error` : undefined}
									bind:value={form[name]}
									onblur={() => checkField(name)}
									oninput={() => checkField(name)}
									onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), save(card))}
								/>
								{#if message}
									<p id="edit-{name}-error" class="text-sm text-destructive">{message}</p>
								{/if}
							</div>
						{/each}
					</div>
					<div class="flex gap-2">
						<Button size="sm" disabled={busy !== null} onclick={() => save(card)}>
							{busy === card.card_number ? 'Saving…' : 'Save card'}
						</Button>
						<Button
							size="sm"
							variant="ghost"
							disabled={busy !== null}
							onclick={() => (editing = null)}>Cancel</Button
						>
					</div>
				{/if}
			</div>
		{/each}

		{#if error}
			<p class="text-sm text-destructive" role="alert">{error}</p>
		{/if}
	</Card.Content>
</Card.Root>
