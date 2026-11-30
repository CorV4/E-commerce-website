<script lang="ts">
	import type { UserCreate, UserOut } from '#lib/api/types.gen.js';
	import { zUserCreate } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	type Field = keyof UserCreate;

	// Only UI details live here; validation rules come from the generated zUserCreate.
	const fields: { name: Field; label: string; type?: string }[] = [
		{ name: 'username', label: 'Username' },
		{ name: 'email', label: 'Email', type: 'email' },
		{ name: 'password', label: 'Password', type: 'password' },
		{ name: 'shipping_addr', label: 'Shipping address' },
		{ name: 'billing_addr', label: 'Billing address' }
	];
	const labels = Object.fromEntries(fields.map((f) => [f.name, f.label])) as Record<Field, string>;
	const fieldNames = fields.map((f) => f.name);

	const emptyForm: UserCreate = {
		username: '',
		email: '',
		password: '',
		shipping_addr: '',
		billing_addr: ''
	};

	let form = $state<UserCreate>({ ...emptyForm });
	let fieldErrors = $state<FieldErrors<UserCreate>>({});
	let submitting = $state(false);
	let error = $state('');
	let createdUsername = $state('');

	function checkField(name: Field) {
		fieldErrors[name] = validateField(zUserCreate, name, form[name], labels[name]) || undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		createdUsername = '';

		fieldErrors = validateAll(zUserCreate, form, labels);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(firstInvalid)?.focus();
			return;
		}

		submitting = true;
		try {
			const response = await fetch('/api/users', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(form)
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<UserCreate>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			createdUsername = (data as UserOut).username;
			form = { ...emptyForm };
			fieldErrors = {};
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<Card.Root class="w-full max-w-md">
	<Card.Header>
		<Card.Title>Create account</Card.Title>
		<Card.Description>All fields are required.</Card.Description>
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
			{#if createdUsername}
				<p class="text-sm" role="status">Account created for {createdUsername}.</p>
			{/if}

			<Button type="submit" disabled={submitting}>
				{submitting ? 'Creating…' : 'Create account'}
			</Button>
		</form>
	</Card.Content>
</Card.Root>
