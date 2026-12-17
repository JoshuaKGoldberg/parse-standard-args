import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { ArgsIssue, ArgsSchema, OptionsDefinition } from "./types.ts";

import { assertSyncResult } from "./assertSyncResult.ts";
import { isArgsSchema } from "./getJsonSchema.ts";

export interface PositionalsCounts {
	/**
	 * Most positionals the schema allows, if limited.
	 */
	maxItems?: number;

	/**
	 * Fewest positionals the schema allows, if any are required.
	 */
	minItems?: number;

	/**
	 * Usage text for positionals, such as `<patterns...>`.
	 */
	usage: string;
}

export type ValidationResult<Value> =
	| { issues: ArgsIssue[]; value?: undefined }
	| { issues?: undefined; value: Value };

interface IssueTarget {
	key?: string;
	label: string;
}

/**
 * Validates parsed flag values against an options definition.
 * Schema issues are reported against their flag, as in `--flag: message`.
 * @param options Either one object schema, or a record of per-flag schemas.
 * @param values Parsed (but not yet validated) flag values.
 * @returns Either the validated values or issues explaining why they're invalid.
 */
export function validateOptions<Value>(
	options: OptionsDefinition,
	values: Record<string, unknown>,
): ValidationResult<Value> {
	if (isArgsSchema(options)) {
		return validateSchema(options, values, (path) => {
			if (!path.length) {
				return undefined;
			}

			const [key, ...rest] = path;

			return { key: String(key), label: formatFlagPath(String(key), rest) };
		});
	}

	const issues: ArgsIssue[] = [];
	const validated = Object.create(null) as Record<string, unknown>;

	for (const [key, schema] of Object.entries(options)) {
		const provided = Object.hasOwn(values, key);
		const result = validateSchema(
			schema,
			provided ? values[key] : undefined,
			(path) => ({
				key,
				label: formatFlagPath(key, path),
			}),
		);

		if (result.issues) {
			issues.push(...result.issues);
		} else if (result.value !== undefined || provided) {
			validated[key] = result.value;
		}
	}

	return issues.length ? { issues } : { value: validated as Value };
}

/**
 * Validates parsed positional values against a positionals schema.
 * Issues for the array as a whole aren't prefixed.
 * @param positionals Schema for the array of positional arguments.
 * @param values Parsed (but not yet validated) positional values.
 * @param counts How many positionals are allowed, for friendlier issues about too few or too many.
 * @returns Either the validated positionals or issues explaining why they're invalid.
 */
export function validatePositionals<Value>(
	positionals: ArgsSchema,
	values: unknown[],
	counts?: PositionalsCounts,
): ValidationResult<Value> {
	const countIssues = counts ? getCountIssues(values, counts) : [];
	const allowed = Math.min(values.length, counts?.maxItems ?? Infinity);

	const result = validateSchema<Value>(
		positionals,
		values,
		(path) => {
			const [index] = path;

			return typeof index === "number"
				? { label: `Argument ${String(index + 1)}` }
				: undefined;
		},
		// Schema issues about the array's length would repeat the count issues.
		([index]) =>
			!countIssues.length || (typeof index === "number" && index < allowed),
	);

	return result.issues
		? { issues: [...countIssues, ...result.issues] }
		: result;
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

function formatPositional(value: unknown) {
	return typeof value === "string" ? value : JSON.stringify(value);
}

function getCountIssues(
	values: unknown[],
	{ maxItems = Infinity, minItems = 0, usage }: PositionalsCounts,
): ArgsIssue[] {
	if (values.length < minItems) {
		return [
			{
				kind: "missing",
				message: [
					`Missing argument: ${usage}`,
					minItems > 1 &&
						` (expected at least ${String(minItems)}, received ${String(values.length)})`,
				]
					.filter(Boolean)
					.join(""),
			},
		];
	}

	return values.slice(maxItems).map((value) => ({
		kind: "unexpected",
		message: `Unexpected argument: ${formatPositional(value)}`,
	}));
}

function normalizePath(path: StandardSchemaV1.Issue["path"]): PropertyKey[] {
	// ArkType's paths are an Array subclass whose .map() adds a 0 to empty ones.
	return Array.from(path ?? [], (segment) =>
		typeof segment === "object" ? segment.key : segment,
	);
}

function validateSchema<Value>(
	schema: ArgsSchema,
	value: unknown,
	getTarget: (path: PropertyKey[]) => IssueTarget | undefined,
	includesPath: (path: PropertyKey[]) => boolean = () => true,
): ValidationResult<Value> {
	let result: ReturnType<ArgsSchema["~standard"]["validate"]>;

	try {
		result = schema["~standard"].validate(value);
	} catch (error) {
		// Some schemas throw instead of reporting issues.
		const target = getTarget([]);
		const message = error instanceof Error ? error.message : String(error);

		return {
			issues: [
				{
					...(target?.key && { flag: target.key }),
					kind: "validation",
					message: target ? `${target.label}: ${message}` : message,
				},
			],
		};
	}

	const synced = assertSyncResult(result);

	if (!synced.issues) {
		return { value: synced.value as Value };
	}

	return {
		issues: synced.issues
			.map(({ message, path }) => ({ message, path: normalizePath(path) }))
			.filter(({ path }) => includesPath(path))
			.map(({ message, path }) => {
				const target = getTarget(path);

				return {
					...(target?.key && { flag: target.key }),
					kind: "validation",
					message: target ? `${target.label}: ${message}` : message,
				};
			}),
	};
}
