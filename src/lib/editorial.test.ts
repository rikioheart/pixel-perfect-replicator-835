import { describe, expect, it } from "vitest";
import { canChangeArticleStatus, canEditArticle, safeEditorialUrl } from "./editorial";

it("rejects executable, data and protocol-relative editorial links", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,test", "//external.test", "/\\external.test"]) {
    expect(safeEditorialUrl(value)).toBe("");
  }
  expect(safeEditorialUrl("https://lavoixduchien.fr/article")).toBe("https://lavoixduchien.fr/article");
  expect(safeEditorialUrl("/help")).toBe("/help");
});

it("only lets an author edit their own draft, never a published article", () => {
  expect(canEditArticle({ author_id: "member", status: "DRAFT" }, "member", false)).toBe(true);
  expect(canEditArticle({ author_id: "other", status: "DRAFT" }, "member", false)).toBe(false);
  expect(canEditArticle({ author_id: "member", status: "PUBLISHED" }, "member", false)).toBe(false);
  expect(canEditArticle({ author_id: "member", status: "PUBLISHED" }, "bureau", true)).toBe(true);
  expect(canEditArticle({ author_id: "member", status: "DRAFT" }, undefined, true)).toBe(false);
});

describe("cycle de relecture", () => {
  const post = { author_id: "a", status: "DRAFT" };
  it("l'auteur propose puis reprend son brouillon", () => {
    expect(canChangeArticleStatus(post, "IN_REVIEW", "a", false)).toBe(true);
    expect(canChangeArticleStatus({ ...post, status: "IN_REVIEW" }, "DRAFT", "a", false)).toBe(true);
  });
  it("seul le Bureau publie", () => {
    expect(canChangeArticleStatus({ ...post, status: "IN_REVIEW" }, "PUBLISHED", "a", false)).toBe(false);
    expect(canChangeArticleStatus({ ...post, status: "IN_REVIEW" }, "PUBLISHED", "b", true)).toBe(true);
  });
  it("un autre membre ne soumet pas l'article", () => {
    expect(canChangeArticleStatus(post, "IN_REVIEW", "b", false)).toBe(false);
  });
});
