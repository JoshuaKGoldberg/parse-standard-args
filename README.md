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

This handy helper lets you define your CLI's options as one object schema from any library that supports [Standard JSON Schema](https://standardschema.dev/json-schema), such as [ArkType](https://arktype.io) or [Zod](https://zod.dev).
You can then use that schema to parse program arguments:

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

	case "values":
		// { loud: boolean; name: string; times: number }
		console.log(parsed.values);
		break;
}
```

`parseStandardArgv` parses args with [`node:util`'s `parseArgs`](https://nodejs.org/api/util.html#utilparseargsconfig) and validates them with your schema.

It won't print anything or exit for you.
If something's wrong with the args, `parsed.text` says what to fix:

<!-- cspell:ignore nmae -->

```plaintext
$ greet --times abc --nmae Josh
--times: Expected a number, received "abc".
Unknown flag: --nmae (did you mean --name?)
--name is required.
Run 'greet --help' for usage.
```

You also get `--help` for free:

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

### Flags

Each key in `options` is a flag with that exact name.
Flags can be booleans, numbers, strings, enums, arrays, or objects.
For arrays, repeat the flag: `--file a --file b`.
For objects, pass JSON: `--config '{"a":1}'`.

Descriptions and defaults show up in `--help`.
You can also set these with `.meta()`:

- `short`: one-letter alias, like `"l"` for `-l`
- `placeholder`: what to call the value in `--help`, like `"regex"` for `<regex>`
- `defaultDescription`: what to show in `--help` instead of the default value
- `hidden`: leaves the flag out of `--help`

### Positionals

To allow args that aren't flags, such as file names, add a `positionals` schema:

```ts
const parsed = parseStandardArgv(process.argv.slice(2), {
	name: "format",
	positionals: z.array(z.string()).min(1).meta({ placeholder: "files" }),
});
```

They'll be in `parsed.positionals`.

### Commands

To add commands, such as `site serve`, give each one its own settings:

```ts
const parsed = parseStandardArgv(process.argv.slice(2), {
	commands: {
		serve: {
			description: "Starts a local server.",
			options: z.object({ port: z.number().default(3000) }),
		},
	},
	name: "site",
});

if (parsed.type === "values" && parsed.command === "serve") {
	startServer(parsed.values.port);
}
```

The command has to be the first arg.
Each command gets its own `--help`.

### More Settings

Your editor will show the rest of the settings as you type, or you can read them in [`parseStandardArgv.ts`](./src/parseStandardArgv.ts).

### Schema Libraries

If you use Zod, you'll need version 4.2 or later.
For [Valibot](https://valibot.dev), wrap your schemas with [`toStandardJsonSchema`](https://www.npmjs.com/package/@valibot/to-json-schema).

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
