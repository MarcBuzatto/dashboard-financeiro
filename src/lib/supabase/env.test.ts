import { describe, it, expect } from "vitest";
import { sanitizeEnv } from "./env";

describe("sanitizeEnv", () => {
  it("remove BOM no início (causa do erro non ISO-8859-1)", () => {
    expect(sanitizeEnv("﻿sb_publishable_abc")).toBe("sb_publishable_abc");
  });

  it("remove espaços e quebras de linha nas pontas", () => {
    expect(sanitizeEnv("  https://x.supabase.co\n")).toBe("https://x.supabase.co");
  });

  it("remove caracteres invisíveis no meio (zero-width space)", () => {
    expect(sanitizeEnv("sb_pub​lishable")).toBe("sb_publishable");
  });

  it("mantém um valor já limpo intacto", () => {
    expect(sanitizeEnv("https://zoqst.supabase.co")).toBe("https://zoqst.supabase.co");
  });

  it("lida com undefined", () => {
    expect(sanitizeEnv(undefined)).toBe("");
  });
});
