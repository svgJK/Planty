import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("requires a database URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });
  it("treats empty optional keys as not set", () => {
    expect(parseEnv({ DATABASE_URL: "postgres://x/y", PLANTNET_API_KEY: "" }).PLANTNET_API_KEY).toBeUndefined();
  });
  it("never puts a value in the error message", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://user:hunter2@host/db" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("hunter2") }),
    );
  });
});
