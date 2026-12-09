import { describe, expect, it, vi } from "vitest";
import { validateLibraryFile, LIBRARY_MAX_BYTES, downloadLibraryFile } from "./library-files";

const { download } = vi.hoisted(() => ({ download: vi.fn().mockResolvedValue({ data: null, error: null }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: () => ({ download }) } } }));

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
  it("refait le contrôle d’accès à chaque ouverture sans reprendre une réponse du cache", async () => {
    download.mockClear();
    await downloadLibraryFile("documents/test/document/recette.pdf");
    await downloadLibraryFile("documents/test/document/recette.pdf");
    expect(download).toHaveBeenCalledWith("documents/test/document/recette.pdf", { cacheNonce: expect.any(String) }, { cache: "no-store" });
    const first = download.mock.calls[0];
    const second = download.mock.calls[1];
    if (!first || !second) throw new Error("Les deux ouvertures doivent demander le fichier.");
    expect(first[1].cacheNonce).not.toBe(second[1].cacheNonce);
  });
});