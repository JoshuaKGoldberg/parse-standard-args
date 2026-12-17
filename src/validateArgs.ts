import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { ArgsIssue, ArgsSchema } from "./types.ts";

import { assertSyncResult } from "./assertSyncResult.ts";

export type ValidationResult<Value> =
	| { issues: ArgsIssue[]; value?: undefined }
	| { issues?: undefined; value: Value };

interface IssueTarget {
	key?: string;
	label: string;
}

/**
 * Validates parsed flag values against an options schema.
 * Schema issues are reported against their flag, as in `--flag: message`.
 * @param options Schema for an object of flags.
 * @param values Parsed (but not yet validated) flag values.
 * @returns Either the validated values or issues explaining why they're invalid.
 */
export function validateOptions<Value>(
	options: ArgsSchema,
	values: Record<string, unknown>,
): ValidationResult<Value> {
	return validateSchema(options, values, (path) => {
		if (!path.length) {
			return undefined;
		}

		const [key, ...rest] = path;

		return { key: String(key), label: formatFlagPath(String(key), rest) };
	});
}

/**
 * Validates parsed positional values against a positionals schema.
 * Issues for the array as a whole, such as too few items, aren't prefixed.
 * @param positionals Schema for the array of positional arguments.
 * @param values Parsed (but not yet validated) positional values.
 * @returns Either the validated positionals or issues explaining why they're invalid.
 */
export function validatePositionals<Value>(
	positionals: ArgsSchema,
	values: unknown[],
): ValidationResult<Value> {
	return validateSchema(positionals, values, (path) => {
		const [index] = path;

		return typeof index === "number"
			? { label: `Argument ${String(index + 1)}` }
			: undefined;
	});
}

function formatFlagPath(key: string, rest: PropertyKey[]) {
	return [
		`--${key}`,
		...rest.map((segment) =>
			typeof segment === "number"
				? `[${String(segment)}]`
				: `.${String(segment)}`,
		),
	].join("");
}

function normalizePath(path: StandardSchemaV1.Issue["path"]): PropertyKey[] {
	return (path ?? []).map((segment) =>
		typeof segment === "object" ? segment.key : segment,
	);
}

function validateSchema<Value>(
	schema: ArgsSchema,
	value: unknown,
	getTarget: (path: PropertyKey[]) => IssueTarget | undefined,
): ValidationResult<Value> {
	let result: ReturnType<ArgsSchema["~standard"]["validate"]>;

	try {
		result = schema["~standard"].validate(value);
	} catch (error) {
		// Some schemas throw instead of reporting issues.
		return {
			issues: [
				{
					kind: "validation",
					message: error instanceof Error ? error.message : String(error),
				},
			],
		};
	}

	const synced = assertSyncResult(result);

	if (!synced.issues) {
		return { value: synced.value as Value };
	}

	return {
		issues: synced.issues.map((issue) => {
			const target = getTarget(normalizePath(issue.path));

			return {
				...(target?.key && { flag: target.key }),
				kind: "validation",
				message: target ? `${target.label}: ${issue.message}` : issue.message,
			};
		}),
	};
}
