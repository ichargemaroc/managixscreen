import { beforeEach, describe, expect, it, vi } from "vitest";
import { downloadMediaBlob, MediaDownloadError, syncFailureMessage } from "@/player/media-download";

const mocks = vi.hoisted(() => ({ native: false, get: vi.fn() }));
vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => mocks.native },
  CapacitorHttp: { get: mocks.get },
}));

function blobText(blob: Blob): Promise<string> {
  if (typeof blob.text === "function") return blob.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

describe("Téléchargement des médias du lecteur", () => {
  beforeEach(() => {
    mocks.native = false;
    mocks.get.mockReset();
    vi.restoreAllMocks();
  });

  it("conserve le téléchargement navigateur normal", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("image", { headers: { "Content-Type": "image/png" } }));
    const blob = await downloadMediaBlob("https://media.example.test/image.png");
    expect(await blobText(blob)).toBe("image");
    expect(fetcher).toHaveBeenCalledOnce();
    expect(mocks.get).not.toHaveBeenCalled();
  });

  it("utilise le réseau natif Android après un échec réseau de la WebView", async () => {
    mocks.native = true;
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    mocks.get.mockResolvedValue({ status: 200, data: btoa("image"), headers: { "Content-Type": "image/png" } });
    const blob = await downloadMediaBlob("https://media.example.test/image.png");
    expect(await blobText(blob)).toBe("image");
    expect(blob.type).toBe("image/png");
    expect(mocks.get).toHaveBeenCalledWith(expect.objectContaining({ responseType: "blob", connectTimeout: 15000 }));
  });

  it("ne relance pas nativement une URL refusée par le serveur", async () => {
    mocks.native = true;
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("refus", { status: 403 }));
    await expect(downloadMediaBlob("https://media.example.test/expiree.png")).rejects.toMatchObject({ code: "MEDIA_HTTP_403" });
    expect(mocks.get).not.toHaveBeenCalled();
  });

  it("retourne un code sûr si les deux réseaux Android échouent", async () => {
    mocks.native = true;
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    mocks.get.mockRejectedValue(new Error("native private detail"));
    const promise = downloadMediaBlob("https://media.example.test/image.png");
    await expect(promise).rejects.toBeInstanceOf(MediaDownloadError);
    await expect(promise).rejects.toMatchObject({ code: "MEDIA_NETWORK" });
    expect(syncFailureMessage(new MediaDownloadError("MEDIA_NETWORK"))).toBe("Synchronisation interrompue ; contenu local conservé. (MEDIA_NETWORK)");
  });
});
