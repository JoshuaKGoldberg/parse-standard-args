import type { FlagDescriptor } from "./types.ts";

export interface CommandHelp {
	/**
	 * Sentence(s) describing what the command does.
	 */
	description?: string;

	/**
	 * Name of the command, as typed to run it.
	 */
	name: string;
}

export interface FormatHelpSettings {
	/**
	 * Commands to print under a "Commands:" heading, in order.
	 */
	commands?: CommandHelp[];

	/**
	 * Sentence(s) describing what the CLI does.
	 */
	description?: string;

	/**
	 * Example commands, printed as-is under an "Examples:" heading.
	 */
	examples?: string[];

	/**
	 * Descriptors of all flags to print, in order.
	 */
	flags: FlagDescriptor[];

	/**
	 * Text printed after everything else, such as a link to docs.
	 */
	footer?: string;

	/**
	 * Name of the CLI, as typed to run it.
	 */
	name: string;

	/**
	 * Positionals usage text, such as `&lt;patterns...>`, and an optional description.
	 */
	positionals?: PositionalsHelp;

	/**
	 * Usage text after the CLI's name, overriding `[options]` and the positionals usage.
	 */
	usage?: string;

	/**
	 * Version of the CLI, printed after its name at the start.
	 */
	version?: string;

	/**
	 * Maximum line width to wrap option descriptions to, such as the terminal's columns.
	 */
	width?: number;
}

export interface PositionalsHelp {
	/**
	 * Explanation of the positionals, printed under an "Arguments:" heading.
	 */
	description?: string;

	/**
	 * Usage text for positionals, such as `&lt;patterns...>`.
	 */
	usage: string;
}

type HelpRow = [usage: string, text: string];

/**
 * Formats plain-text help for a CLI: version, usage, description, commands, options, and examples.
 * @param settings The CLI's name, flags, and other metadata.
 * @returns Help text, ready to be printed.
 */
export function formatHelp(settings: FormatHelpSettings) {
	const {
		commands = [],
		description,
		examples,
		flags,
		footer,
		name,
		positionals,
		usage,
		version,
		width: maximumWidth,
	} = settings;
	const visibleFlags = flags.filter((flag) => !flag.hidden);
	const anyShort = visibleFlags.some((flag) => flag.short);
	const commandRows = commands.map((command): HelpRow => [
		command.name,
		command.description ?? "",
	]);
	const flagRows = visibleFlags.map((flag): HelpRow => [
		formatFlagUsage(flag, anyShort),
		formatFlagDescription(flag),
	]);

	return [
		version && `${name} ${version}\n`,
		`Usage: ${[name, usage ?? [commands.length && "[command]", visibleFlags.length && "[options]", positionals?.usage].filter(Boolean).join(" ")].filter(Boolean).join(" ")}`,
		description && `\n${description}`,
		positionals?.description &&
			`\nArguments:\n  ${positionals.usage}  ${positionals.description}`,
		commandRows.length &&
			`\nCommands:\n${formatRows(commandRows, maximumWidth)}`,
		flagRows.length && `\nOptions:\n${formatRows(flagRows, maximumWidth)}`,
		examples?.length &&
			["\nExamples:", ...examples.map((example) => `  ${example}`)].join("\n"),
		footer && `\n${footer}`,
	]
		.filter(Boolean)
		.join("\n");
}

/**
 * Formats a flag's description, including its default and whether it's required.
 * @param flag Descriptor of the flag.
 * @returns The description text shown next to the flag in help.
 */
export function formatFlagDescription(flag: FlagDescriptor) {
	const details = [
		flag.required && "required",
		flag.defaultDescription
			? `default: ${flag.defaultDescription}`
			: flag.default !== undefined &&
				!(flag.kind === "boolean" && flag.default === false) &&
				!(Array.isArray(flag.default) && !flag.default.length) &&
				`default: ${formatValue(flag.default)}`,
		flag.multiple && "repeatable",
	].filter(Boolean);

	return [flag.description, details.length && `(${details.join(", ")})`]
		.filter(Boolean)
		.join(" ");
}

/**
 * Formats how a flag is written, such as `-f, --filename &lt;string>`.
 * @param flag Descriptor of the flag.
 * @param alignShort Whether to indent flags without a short alias to align with ones that have one.
 * @returns The flag's usage text shown in help.
 */
export function formatFlagUsage(flag: FlagDescriptor, alignShort = true) {
	const name =
		flag.kind === "boolean" && flag.default === true
			? `--[no-]${flag.key}`
			: `--${flag.key}`;

	return [
		flag.short ? `-${flag.short}, ` : alignShort && "    ",
		name,
		flag.kind !== "boolean" && ` <${formatValueName(flag)}>`,
	]
		.filter(Boolean)
		.join("");
}

function formatRows(rows: HelpRow[], maximumWidth?: number) {
	const width = Math.max(...rows.map(([usage]) => usage.length));

	return rows
		.map(([usage, text]) =>
			`  ${usage.padEnd(width)}  ${wrapText(text, width + 4, maximumWidth)}`.trimEnd(),
		)
		.join("\n");
}

function formatValue(value: unknown) {
	return typeof value === "string" && value ? value : JSON.stringify(value);
}

function formatValueName(flag: FlagDescriptor) {
	if (flag.placeholder) {
		return flag.placeholder;
	}

	if (flag.choices || flag.types) {
		return [
			...(flag.choices?.map(formatValue) ?? []),
			...(flag.types ?? []),
		].join("|");
	}

	return flag.kind;
}

/**
 * Word-wraps text to fit within a maximum line width, indenting continued lines.
 * Text isn't wrapped if there's no maximum or too little room for it to help.
 */
function wrapText(text: string, indent: number, maximumWidth?: number) {
	const available = maximumWidth && maximumWidth - indent;

	if (!available || available < 20 || text.length <= available) {
		return text;
	}

	const lines: string[] = [];
	let line = "";

	for (const word of text.split(" ")) {
		if (line && line.length + word.length + 1 > available) {
			lines.push(line);
			line = word;
		} else {
			line = line ? `${line} ${word}` : word;
		}
	}

	lines.push(line);

	return lines.join(`\n${" ".repeat(indent)}`);
}
