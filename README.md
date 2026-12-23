<h1 align="center">Parse Standard Args</h1>

<p align="center">Parses CLI args with node:util parseArgs and a Standard Schema, with friendly errors and generated help. 🎛️</p>

<p align="center">
	<!-- prettier-ignore-start -->
	<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
	<a href="#contributors" target="_blank"><img alt="👪 All Contributors: 1" src="https://img.shields.io/badge/%F0%9F%91%AA_all_contributors-1-21bb42.svg" /></a>
<!-- ALL-CONTRIBUTORS-BADGE:END -->
	<!-- prettier-ignore-end -->
	<a href="https://github.com/JoshuaKGoldberg/parse-standard-args/blob/main/.github/CODE_OF_CONDUCT.md" target="_blank"><img alt="🤝 Code of Conduct: Kept" src="https://img.shields.io/badge/%F0%9F%A4%9D_code_of_conduct-kept-21bb42" /></a>
	<a href="https://codecov.io/gh/JoshuaKGoldberg/parse-standard-args" target="_blank"><img alt="🧪 Coverage" src="https://img.shields.io/codecov/c/github/JoshuaKGoldberg/parse-standard-args?label=%F0%9F%A7%AA%20coverage" /></a>
	<a href="https://github.com/JoshuaKGoldberg/parse-standard-args/blob/main/LICENSE.md" target="_blank"><img alt="📝 License: MIT" src="https://img.shields.io/badge/%F0%9F%93%9D_license-MIT-21bb42.svg" /></a>
	<a href="http://npmjs.com/package/parse-standard-args" target="_blank"><img alt="📦 npm version" src="https://img.shields.io/npm/v/parse-standard-args?color=21bb42&label=%F0%9F%93%A6%20npm" /></a>
	<img alt="💪 TypeScript: Strict" src="https://img.shields.io/badge/%F0%9F%92%AA_typescript-strict-21bb42.svg" />
</p>

## Usage

```shell
npm i parse-standard-args
```

Define your CLI's options as one object schema from any library that supports [Standard JSON Schema](https://standardschema.dev/json-schema), such as [Zod](https://zod.dev) 4.2+ or [ArkType](https://arktype.io):

```ts
import { parseStandardArgv } from "parse-standard-args";
import { z } from "zod";

const parsed = parseStandardArgv(process.argv.slice(2), {
	description: "Greets people from the command-line. 👋",
	examples: ["greet --name Josh --times 3"],
	name: "greet",
	options: z.object({
		loud: z.boolean().default(false).meta({ short: "l" }),
		name: z.string().describe("Who to greet"),
		times: z.number().int().positive().default(1).describe("How many times"),
	}),
	version: "1.0.0",
});

switch (parsed.type) {
	case "error":
		console.error(parsed.text);
		process.exitCode = 1;
		break;

	case "help":
	case "version":
		console.log(parsed.text);
		break;

	case "values": {
		// { loud: boolean; name: string; times: number }
		const { loud, name, times } = parsed.values;
	}
}
```

`parseStandardArgv` parses args with [`node:util`'s `parseArgs`](https://nodejs.org/api/util.html#utilparseargsconfig) and validates them with your schema.
It doesn't print anything or set `process.exitCode`: the result's `type` says whether to continue with the `values` or print its `text`:

<!-- cspell:ignore nmae -->

```plaintext
$ greet --times abc --nmae Josh
--times: Expected a number, received "abc".
Unknown flag: --nmae (did you mean --name?)
--name is required.
Run 'greet --help' for usage.
```

```plaintext
$ greet --help
greet 1.0.0

Usage: greet [options]

Greets people from the command-line. 👋

Options:
  -l, --loud
      --name <string>    Who to greet (required)
      --times <integer>  How many times (default: 1)
  -h, --help             Show this help message
  -v, --version          Show the version number

Examples:
  greet --name Josh --times 3
```

Errors never include a stack trace.
Unknown flags get "did you mean" suggestions for likely typos and abbreviations, such as `--repo` for `--repository`, or `--l` for the flag whose short alias is `-l`.
Hidden flags are never suggested.

### Flags

Each property of the options schema is a flag, named exactly as its key: `createdBy` is `--createdBy`, and `"dry-run"` is `--dry-run`.
How each flag is parsed comes from its schema's JSON Schema:

| Schema type                        | Command-line                          | Value                     |
| ---------------------------------- | ------------------------------------- | ------------------------- |
| `boolean`                          | `--flag`, `--flag false`, `--no-flag` | `true` / `false`          |
| `number` / `integer`               | `--flag 12`                           | `12`                      |
| `string`                           | `--flag value`                        | `"value"`                 |
| enum / literals                    | `--flag a`                            | `"a"` (shown as `<a\|b>`) |
| `array`                            | `--flag a --flag b`                   | `["a", "b"]`              |
| `object`, arrays of them           | `--flag '{"a":1}'`                    | parsed JSON               |
| unions, such as `"auto" \| number` | `--flag auto`, `--flag 4`             | `"auto"`, `4`             |

Numbers are converted before validation, so schemas can use plain `z.number()` rather than `z.coerce.number()`.
Strings that aren't numbers, such as `""`, `"abc"`, or `"0x10"`, are reported instead of becoming `NaN` or `0`.
Enum values are checked against their choices, as in `--reporter: Expected "json" or "text", received "nope".`
Unions of different types, such as `z.union([z.literal("auto"), z.number()])` or `z.literal(["a", 1, true])`, convert each value to the first match of: a literal whose text it is, a number (if numbers are allowed), `true` or `false` (if booleans are allowed), or else the string as-is.
Unions that allow booleans may also be given without a value, as in `--color` for `true`.

A flag that requires a value reports an error if it's followed by another flag, as in `--owner --verbose`, rather than taking `--verbose` as its value.
A following arg starting with `--` is always treated as a flag; one starting with a single `-` is only treated as a flag if it's made of known short flags, so values such as `--words -dashy` and `--offset -5` work.
Any value can be passed inline, as in `--owner=--weird`.
Short flags can take inline values too, as in `-f=value` or `-q=false`.

An unknown short flag group is reported once, as in `Unknown flag: -w (in -weird.js)`.
When positionals are allowed, args starting with `-` can be passed as positionals after a `--` terminator, as in `format -- -weird.js`, and negative numbers are positionals when the next positional is numeric, as in `offset -5`.

> Schemas must validate synchronously and report issues rather than throw, such as with Zod's `ctx.addIssue`.
> A schema that returns a Promise throws a `TypeError`, and Zod returns one when a transform throws, such as `new RegExp(value)` on an invalid pattern.

Metadata for help text and parsing comes from `.describe()` and `.meta()` (or your library's equivalent):

| Metadata             | Effect                                                 |
| -------------------- | ------------------------------------------------------ |
| `description`        | Explanation shown in `--help`                          |
| `default`            | Shown in `--help` as `(default: ...)`                  |
| `defaultDescription` | Shown in `--help` instead of the raw default value     |
| `hidden`             | Leaves the flag out of `--help`                        |
| `placeholder`        | Name for the flag's value in `--help`, as in `<regex>` |
| `short`              | Single-character alias, as in `-l`                     |

`parseStandardArgv` throws a `TypeError` if a short alias isn't exactly one character, or if two flags (including the built-in `--help` and `--version`) share one.
It also throws if the options schema isn't an object, such as a union of objects, or can't be converted to JSON Schema.

### Positionals

Positional arguments are only allowed if you provide a `positionals` schema for their array.
Args after a `--` terminator are always positionals; `terminatorIndex` in parse results says how many positionals came before it.
Its `placeholder`, `description`, `minItems`, and `maxItems` are used in help text, as in `<patterns...>` or `[globs...]`:

```ts
const parsed = parseStandardArgv(args, {
	name: "format",
	options: z.object({ dryRun: z.boolean().default(false) }),
	positionals: z.array(z.string()).min(1).meta({ placeholder: "patterns" }),
});
```

Too few or too many positionals are reported as `Missing argument: <patterns...>` or `Unexpected argument: extra`, rather than with the schema's own messages.

### Commands

If your CLI has commands, such as `site serve`, describe them with `commands`.
Each may have its own `description`, `examples`, `options`, and `positionals`:

```ts
const parsed = parseStandardArgv(args, {
	commands: {
		serve: {
			description: "Starts a local server.",
			options: z.object({ port: z.number().default(3000) }),
		},
	},
	name: "site",
	options: z.object({ watch: z.boolean().default(false) }),
});

if (parsed.type === "values") {
	if (parsed.command === "serve") {
		// { port: number }
		startServer(parsed.values);
	} else {
		// { watch: boolean }
		buildSite(parsed.values);
	}
}
```

`parseStandardArgv` only says which `command` was given: running it is up to your CLI.
`command` is `undefined` if none was given, so a CLI that requires one can treat that as an error.

`site --help` lists the commands, and `site serve --help` prints that command's own help.
Commands use the CLI's `help` and `strict` settings, but none of its others, such as `footer`, `options`, or `version`.

Only the first arg can be a command, so `serve` in `site --watch serve` is an unexpected argument, or a positional if the CLI allows them.
A first arg that matches a command's name is always the command: use `./serve` or `-- serve` for a file with the same name.

### `parseStandardArgv` Settings

| Setting            | Type                                            | Description                                                                                                                |
| ------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `commands`         | `Record<string, CliCommand>`                    | Commands that may be given as the first arg, by name.                                                                      |
| `description`      | `string`                                        | Sentence(s) describing what the CLI does, for help text.                                                                   |
| `examples`         | `string[]`                                      | Example commands, printed as-is in help text.                                                                              |
| `footer`           | `string`                                        | Text printed at the end of help text, such as a link to docs.                                                              |
| `help`             | `boolean` or `{ description?, short? }`         | Whether to add `--help`, with `-h` if no option uses it (default: `true`).                                                 |
| `name`             | `string`                                        | Name of the CLI, as typed to run it. **Required.**                                                                         |
| `options`          | schema                                          | Schema for an object of flags; if omitted, only built-in ones are allowed.                                                 |
| `positionals`      | schema                                          | Schema for the array of positionals; if omitted, none are allowed.                                                         |
| `positionalsUsage` | `string`                                        | Usage text for positionals in help (default: from the schema's `placeholder`).                                             |
| `strict`           | `boolean` or `"warn"`                           | Whether unknown flags and unexpected positionals are errors (default: `true`); `"warn"` ignores them but reports warnings. |
| `usage`            | `string`                                        | Usage text after the name in help, such as `[--dry-run] <patterns...>`.                                                    |
| `version`          | `string` or `{ version, description?, short? }` | Version to print for `--version`, with `-v` if no option uses it, and at the start of help text.                           |

With `strict: false` or `"warn"`, unknown flags are collected into `unknown`.
If no `positionals` schema is given, an unknown flag takes the next arg as its value (unless it looks like a flag), as in `--old-flag value` for `{ "old-flag": "value" }`.
If positionals are allowed, there's no way to tell whether that arg was meant as the unknown flag's value or as a positional, so it's a positional.

`parseStandardArgv` returns one of:

- `{ type: "values", command, positionals, terminatorIndex?, unknown, values, warnings }`: args were valid.
- `{ type: "error", issues, text, warnings }`: args were invalid; `text` lists each issue, then `Run '<name> --help' for usage.`
- `{ type: "help", text }`: `--help` was given.
- `{ type: "version", text }`: `--version` was given.

Each issue has a `message` ready to print, the `flag` it's for (if any), and a `kind` for styling or handling it yourself: `"invalid"`, `"missing"`, `"unexpected"`, `"unknown"`, or `"validation"`.
A flag is reported as `--flag is required.` (`"missing"`) only if it wasn't provided and the schema rejects it being missing, so schemas that fill in missing values, such as with `z.preprocess`, work as expected.

Use `formatIssues(warnings)` to print warnings when `strict` is `"warn"`.

### TypeScript

Option values are typed from the options schema's output type.
If you export a type derived from the schema under [`isolatedDeclarations`](https://www.typescriptlang.org/tsconfig/#isolatedDeclarations), annotate the schema's type explicitly or keep a hand-written interface that the schema `satisfies`.

### Other Schema Libraries

Any library implementing both Standard Schema and Standard JSON Schema works.
Constraints that JSON Schema can't express, such as Valibot's `v.check()` or ArkType's `.narrow()` and `Date`, are described by their base types.
For [Valibot](https://valibot.dev), wrap schemas with [`toStandardJsonSchema`](https://www.npmjs.com/package/@valibot/to-json-schema):

```ts
import { toStandardJsonSchema } from "@valibot/to-json-schema";
import * as v from "valibot";

const parsed = parseStandardArgv(args, {
	name: "greet",
	options: toStandardJsonSchema(v.object({ name: v.string() })),
});
```

## Development

See [`.github/CONTRIBUTING.md`](./.github/CONTRIBUTING.md), then [`.github/DEVELOPMENT.md`](./.github/DEVELOPMENT.md).
Thanks! 🎛️

## Contributors

<!-- spellchecker: disable -->
<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center"><a href="http://www.joshuakgoldberg.com"><img src="https://avatars.githubusercontent.com/u/3335181?v=4?s=100" width="100px;" alt="Josh Ghoulberg 👻"/><br /><sub><b>Josh Ghoulberg 👻</b></sub></a><br /><a href="https://github.com/JoshuaKGoldberg/parse-standard-args/commits?author=JoshuaKGoldberg" title="Code">💻</a> <a href="#content-JoshuaKGoldberg" title="Content">🖋</a> <a href="https://github.com/JoshuaKGoldberg/parse-standard-args/commits?author=JoshuaKGoldberg" title="Documentation">📖</a> <a href="#ideas-JoshuaKGoldberg" title="Ideas, Planning, & Feedback">🤔</a> <a href="#infra-JoshuaKGoldberg" title="Infrastructure (Hosting, Build-Tools, etc)">🚇</a> <a href="#maintenance-JoshuaKGoldberg" title="Maintenance">🚧</a> <a href="#projectManagement-JoshuaKGoldberg" title="Project Management">📆</a> <a href="#tool-JoshuaKGoldberg" title="Tools">🔧</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->
<!-- spellchecker: enable -->

> 💝 This package was templated with [`create-typescript-app`](https://github.com/JoshuaKGoldberg/create-typescript-app) using the [Bingo framework](https://create.bingo).
