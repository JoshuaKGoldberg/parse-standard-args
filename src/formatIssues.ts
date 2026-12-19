import type { ArgsIssue } from "./types.ts";

/**
 * Formats issues as one line each, with suggestions for mistyped flags and commands.
 * @param issues Issues from parsing or validating args.
 * @returns Lines of text, ready to be printed.
 */
export function formatIssues(issues: ArgsIssue[]) {
	return issues.map(formatIssue).join("\n");
}

/**
 * Formats a single issue as one line, with a suggestion for a mistyped flag or command.
 * @param issue Issue from parsing or validating args.
 * @returns One line of text, ready to be printed.
 */
export function formatIssue(issue: ArgsIssue) {
	if (!issue.suggestion) {
		return issue.message;
	}

	const prefix = issue.kind === "unexpected" ? "" : "--";

	return `${issue.message} (did you mean ${prefix}${issue.suggestion}?)`;
}
