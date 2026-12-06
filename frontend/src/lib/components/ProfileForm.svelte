<script lang="ts">
	import type { UserCreate, UserOut, UserUpdate } from '#lib/api/types.gen.js';
	import { zUserCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateField, type FieldErrors } from '#lib/forms.js';

	let { user, onSaved }: { user: UserOut; onSaved: (user: UserOut) => void } = $props();

	type Field = keyof UserCreate;

	// Only UI details live here; validation rules come from the generated zUserCreate.
	const fields: { name: Field; label: string; type?: string }[] = [
		{ name: 'username', label: 'Username' },
		{ name: 'email', label: 'Email', type: 'email' },
		{ name: 'shipping_addr', label: 'Shipping address' },
		{ name: 'billing_addr', label: 'Billing address' },
		{ name: 'password', label: 'New password', type: 'password' }
	];
	const labels = Object.fromEntries(fields.map((f) => [f.name, f.label])) as Record<Field, string>;
	const fieldNames = fields.map((f) => f.name);

	const fromUser = (u: UserOut): UserCreate => ({
		username: u.username,
		email: u.email,
		shipping_addr: u.shipping_addr,
		billing_addr: u.billing_addr,
		password: ''
	});

	// Starts from the saved user; reset after each save.
	// svelte-ignore state_referenced_locally
	let form = $state<UserCreate>(fromUser(user));
	let fieldErrors = $state<FieldErrors<UserCreate>>({});
	let submitting = $state(false);
	let error = $state('');
	let saved = $state(false);

	// Only send what changed. A blank password means keep the current one.
	const changes = $derived.by(() => {
		const body: UserUpdate = {};
		for (const name of fieldNames) {
			if (name === 'password' ? form.password !== '' : form[name] !== user[name]) {
				body[name] = form[name];
			}
		}
		return body;
	});
	const hasChanges = $derived(Object.keys(changes).length > 0);

	function checkField(name: Field) {
		saved = false;
		const skip = name === 'password' && form.password === '';
		fieldErrors[name] = skip
			? undefined
			: validateField(zUserCreate, name, form[name], labels[name]) || undefined;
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
			const response = await fetch(`/api/users/${user.user_id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(changes)
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<UserCreate>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			onSaved(data as UserOut);
			form = fromUser(data as UserOut);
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
		<Card.Title>Your info</Card.Title>
		<Card.Description>Leave the password blank to keep your current one.</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
			{#each fields as field (field.name)}
				{@const message = fieldErrors[field.name]}
				<div class="flex flex-col gap-2">
					<Label for={field.name}>{field.label}</Label>
					<Input
						id={field.name}
						type={field.type ?? 'text'}
						autocomplete={field.name === 'password' ? 'new-password' : 'off'}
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
					{submitting ? 'Saving…' : 'Save changes'}
				</Button>
			</div>
		</form>
	</Card.Content>
</Card.Root>
