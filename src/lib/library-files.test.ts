import { describe, expect, it } from "vitest";
import { validateLibraryFile, LIBRARY_MAX_BYTES } from "./library-files";

describe("pièces jointes de la bibliothèque existante", () => {
  it("accepte un PDF dont le contenu correspond au format", async () => {
    expect(await validateLibraryFile(new File(["%PDF-1.4\nfixture"], "preuve.pdf", { type: "application/pdf" }))).toBe("pdf");
  });
  it("refuse un fichier exécutable renommé en PDF", async () => {
    await expect(validateLibraryFile(new File(["<script>alert(1)</script>"], "preuve.pdf", { type: "application/pdf" }))).rejects.toThrow();
  });
  it("refuse les images SVG actives", async () => {
    await expect(validateLibraryFile(new File(["<svg/>"], "image.svg", { type: "image/svg+xml" }))).rejects.toThrow();
  });
  it("respecte la limite existante de 15 Mo", async () => {
    await expect(validateLibraryFile(new File([new Uint8Array(LIBRARY_MAX_BYTES + 1)], "trop-grand.pdf", { type: "application/pdf" }))).rejects.toThrow();
  });
});