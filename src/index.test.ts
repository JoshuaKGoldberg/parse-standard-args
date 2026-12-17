import { describe, expect, it } from "vitest";

import * as main from "./index.ts";
import * as prompts from "./prompts/index.ts";

describe("exports", () => {
	it("only exports parsing and printing issues from the main entry", () => {
		expect(Object.keys(main).sort()).toEqual([
			"formatIssues",
			"parseStandardArgv",
		]);
	});

	it("exports what prompting needs from the prompts entry", () => {
		expect(Object.keys(prompts).sort()).toEqual([
			"describeOptions",
			"parseRawArgs",
			"promptForFlag",
			"promptForOptions",
			"validateOptions",
		]);
	});
});
