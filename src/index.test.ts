import { describe, expect, it } from "vitest";

import * as main from "./index.ts";

describe("exports", () => {
	it("only exports parsing and printing issues", () => {
		expect(Object.keys(main).sort()).toEqual([
			"formatIssues",
			"parseStandardArgv",
		]);
	});
});
