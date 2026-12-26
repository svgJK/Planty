import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { envSchema, parseEnv } from "@/lib/env";

const minimum = { DATABASE_URL: "postgres://x/y", BETTER_AUTH_SECRET: "s".repeat(32), BETTER_AUTH_URL: "http://localhost:3000" };

describe("parseEnv", () => {
  it("requires a database URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });
  it("refuses a short auth secret", () => {
    expect(() => parseEnv({ ...minimum, BETTER_AUTH_SECRET: "short" })).toThrow(/BETTER_AUTH_SECRET/);
  });
  it("treats empty optional keys as not set", () => {
    expect(parseEnv({ ...minimum, PLANTNET_API_KEY: "" }).PLANTNET_API_KEY).toBeUndefined();
  });
  it("never puts a value in the error message", () => {
    expect(() => parseEnv({ ...minimum, DATABASE_URL: "mysql://user:hunter2@host/db" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("hunter2") }),
    );
  });
  it("matches the documented .env.example, key for key", () => {
    const documented = [...readFileSync(".env.example", "utf8").matchAll(/^([A-Z_]+)=/gm)].map((m) => m[1]);
    expect(documented.sort()).toEqual(Object.keys(envSchema.shape).sort());
  });
});
