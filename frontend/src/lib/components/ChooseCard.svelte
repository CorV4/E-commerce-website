<script lang="ts">
	import type { CardCreate, CardOut } from '#lib/api/types.gen.js';
	import { zCardCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	let {
		userId,
		cards,
		selected = $bindable(null),
		onAdded
	}: {
		userId: number;
		cards: CardOut[];
		/** card_number of the chosen card. */
		selected?: string | null;
		onAdded: (card: CardOut) => void;
	} = $props();

	type Field = keyof CardCreate;

	// Only UI details live here; validation rules come from the generated zCardCreate.
	const fields: { name: Field; label: string; type: string; inputmode?: 'numeric' }[] = [
		{ name: 'card_number', label: 'Card number', type: 'text', inputmode: 'numeric' },
		{ name: 'card_exp_date', label: 'Expiration', type: 'month' },
		{ name: 'card_cvv', label: 'CVV', type: 'password', inputmode: 'numeric' }
	];
	const labels = Object.fromEntries(fields.map((f) => [f.name, f.label])) as Record<Field, string>;
	const fieldNames = fields.map((f) => f.name);

	// The month input gives "YYYY-MM"; the API wants a date, so use the last day of that month.
	function toExpDate(month: string): string {
		if (!/^\d{4}-\d{2}$/.test(month)) return month;
		const [year, m] = month.split('-').map(Number);
		const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
		return `${month}-${String(lastDay).padStart(2, '0')}`;
	}

	const emptyForm: CardCreate = { card_number: '', card_exp_date: '', card_cvv: '' };

	let adding = $state(false);
	let form = $state<CardCreate>({ ...emptyForm });
	let fieldErrors = $state<FieldErrors<CardCreate>>({});
	let submitting = $state(false);
	let error = $state('');

	const today = new Date().toISOString().slice(0, 10);
	const isExpired = (card: CardOut) => card.card_exp_date < today;
	const lastFour = (number: string) => number.slice(-4);
	const expiry = (date: string) => `${date.slice(5, 7)}/${date.slice(2, 4)}`;

	const payload = (): CardCreate => ({ ...form, card_exp_date: toExpDate(form.card_exp_date) });

	function checkField(name: Field) {
		fieldErrors[name] = validateField(zCardCreate, name, payload()[name], labels[name]) || undefined;
	}

	function cancel() {
		adding = false;
		form = { ...emptyForm };
		fieldErrors = {};
		error = '';
	}

	async function addCard() {
		error = '';
		const body = payload();

		fieldErrors = validateAll(zCardCreate, body, labels);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(firstInvalid)?.focus();
			return;
		}

		submitting = true;
		try {
			const response = await fetch(`/api/users/${userId}/cards`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<CardCreate>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			const card = data as CardOut;
			onAdded(card);
			selected = card.card_number;
			cancel();
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<fieldset class="flex flex-col gap-3">
	<legend class="mb-2 text-sm font-medium">Payment method</legend>

	{#if cards.length === 0 && !adding}
		<p class="text-sm text-muted-foreground">No saved cards yet.</p>
	{/if}

	{#each cards as card (card.card_number)}
		{@const expired = isExpired(card)}
		<label
			class="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors has-checked:border-primary has-checked:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50"
		>
			<input
				type="radio"
				name="card"
				value={card.card_number}
				disabled={expired}
				bind:group={selected}
				class="accent-primary"
			/>
			<span class="flex-1 font-medium">•••• {lastFour(card.card_number)}</span>
			<span class="text-sm {expired ? 'text-destructive' : 'text-muted-foreground'}">
				{expired ? 'Expired' : 'Expires'}
				{expiry(card.card_exp_date)}
			</span>
		</label>
	{/each}

	{#if adding}
		<!-- Not a <form>: this sits inside the checkout card, and Enter here shouldn't place the order. -->
		<div class="flex flex-col gap-4 rounded-lg border p-4">
			<div class="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
				{#each fields as field (field.name)}
					{@const message = fieldErrors[field.name]}
					<div class="flex flex-col gap-2">
						<Label for={field.name}>{field.label}</Label>
						<Input
							id={field.name}
							type={field.type}
							inputmode={field.inputmode}
							autocomplete="off"
							aria-invalid={message ? 'true' : undefined}
							aria-describedby={message ? `${field.name}-error` : undefined}
							bind:value={form[field.name]}
							onblur={() => checkField(field.name)}
							oninput={() => checkField(field.name)}
							onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), addCard())}
						/>
						{#if message}
							<p id="{field.name}-error" class="text-sm text-destructive">{message}</p>
						{/if}
					</div>
				{/each}
			</div>

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}

			<div class="flex gap-2">
				<Button disabled={submitting} onclick={addCard}>
					{submitting ? 'Saving…' : 'Save card'}
				</Button>
				<Button variant="ghost" disabled={submitting} onclick={cancel}>Cancel</Button>
			</div>
		</div>
	{:else}
		<div><Button variant="outline" onclick={() => (adding = true)}>New payment method</Button></div>
	{/if}
</fieldset>
