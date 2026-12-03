import type * as z from 'zod';

export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

// Turn a zod issue into a sentence that names the field, e.g. "Username must be at least 3 characters."
function issueMessage(issue: z.core.$ZodIssue, label: string): string {
	switch (issue.code) {
		case 'too_small':
			return Number(issue.minimum) <= 1
				? `${label} is required.`
				: `${label} must be at least ${issue.minimum} characters.`;
		case 'too_big':
			return `${label} must be at most ${issue.maximum} characters.`;
		case 'invalid_format':
			return `${label} is not in a valid format.`;
		default:
			return `${label} is invalid.`;
	}
}

/** Validate one field of a generated zod object schema. Returns '' when valid. */
export function validateField<S extends z.ZodObject>(
	schema: S,
	name: keyof z.infer<S> & string,
	value: unknown,
	label: string
): string {
	// Every form field is required, even when the schema allows '' (e.g. UserLogin).
	if (value === '') return `${label} is required.`;
	const result = (schema.shape[name] as z.ZodType).safeParse(value);
	return result.success ? '' : issueMessage(result.error.issues[0], label);
}

/** Validate every field. Returns one message per invalid field. */
export function validateAll<S extends z.ZodObject>(
	schema: S,
	data: Record<string, unknown>,
	labels: Record<keyof z.infer<S> & string, string>
): FieldErrors<z.infer<S>> {
	const errors: FieldErrors<z.infer<S>> = {};
	for (const name of Object.keys(labels) as (keyof z.infer<S> & string)[]) {
		const message = validateField(schema, name, data[name], labels[name]);
		if (message) errors[name] = message;
	}
	return errors;
}

/**
 * Split a FastAPI error `detail` into per-field messages and a general message.
 * 422 responses give a list with loc like ["body", "username"]; others (e.g. 409) give a string.
 */
export function parseServerErrors<T>(
	detail: unknown,
	fields: readonly string[]
): { fieldErrors: FieldErrors<T>; message: string } {
	const fieldErrors: Record<string, string> = {};
	let message = '';
	if (typeof detail === 'string') {
		message = detail;
	} else if (Array.isArray(detail)) {
		for (const e of detail) {
			const name = e?.loc?.at(-1);
			if (fields.includes(name)) fieldErrors[name] = e.msg;
			else message = e?.msg ?? message;
		}
	} else {
		message = 'Something went wrong. Please try again.';
	}
	return { fieldErrors: fieldErrors as FieldErrors<T>, message };
}
