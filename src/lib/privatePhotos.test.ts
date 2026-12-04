import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "../utils/image";
import {
  createPrivatePhotos,
  PhotoError,
  type PhotoVault,
  type SignedPhotoLink,
} from "./privatePhotos";

function vaultWith(links: SignedPhotoLink[] = []) {
  const uploads: { path: string; name: string }[] = [];
  const signCalls: { paths: string[]; seconds: number }[] = [];

  const vault: PhotoVault = {
    async upload(path, file) {
      uploads.push({ path, name: file.name });
    },
    async sign(paths, seconds) {
      signCalls.push({ paths, seconds });

      return links.filter((link) => paths.includes(link.path));
    },
  };

  return { vault, uploads, signCalls };
}

function photo(name = "shot.jpg", type = "image/jpeg"): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type });
}

describe("private photographs", () => {
  describe("sign", () => {
    it("signs a path once, then serves it from the cache", async () => {
      const { vault, signCalls } = vaultWith([
        { path: "owner/one.jpg", url: "https://signed/one" },
      ]);

      const photos = createPrivatePhotos(vault);

      const first = await photos.sign(["owner/one.jpg"]);
      const second = await photos.sign(["owner/one.jpg", "owner/one.jpg"]);

      expect(first.get("owner/one.jpg")).toBe("https://signed/one");
      expect(second.get("owner/one.jpg")).toBe("https://signed/one");
      expect(signCalls).toHaveLength(1);
      expect(signCalls[0].paths).toEqual(["owner/one.jpg"]);
    });

    it("signs only the paths that are new", async () => {
      const { vault, signCalls } = vaultWith([
        { path: "owner/one.jpg", url: "https://signed/one" },
        { path: "owner/two.jpg", url: "https://signed/two" },
      ]);

      const photos = createPrivatePhotos(vault);

      await photos.sign(["owner/one.jpg"]);
      await photos.sign(["owner/one.jpg", "owner/two.jpg"]);

      expect(signCalls[1].paths).toEqual(["owner/two.jpg"]);
    });

    it("leaves out a path storage could not sign", async () => {
      const { vault } = vaultWith();
      const photos = createPrivatePhotos(vault);

      expect((await photos.sign(["owner/missing.jpg"])).size).toBe(0);
    });
  });

  describe("upload", () => {
    it("stores under the owner's room folder and returns the row's path", async () => {
      const { vault, uploads } = vaultWith();
      const photos = createPrivatePhotos(vault);

      const path = await photos.upload(photo(), { owner: "owner", folder: "letters" });

      expect(path).toMatch(/^owner\/letters\/[\w-]+-[a-z0-9]+\.jpg$/);
      expect(path).toBe(uploads[0].path);
    });

    it("stores a memory at the owner's root", async () => {
      const { vault } = vaultWith();
      const photos = createPrivatePhotos(vault);

      await expect(
        photos.upload(photo("wide.png", "image/png"), { owner: "owner" }),
      ).resolves.toMatch(/^owner\/[\w-]+-[a-z0-9]+\.png$/);
    });

    it("refuses a file that is not an image, without touching storage", async () => {
      const { vault, uploads } = vaultWith();
      const photos = createPrivatePhotos(vault);

      await expect(
        photos.upload(photo("notes.pdf", "application/pdf"), { owner: "owner" }),
      ).rejects.toMatchObject({ reason: "not-image" });
      expect(uploads).toHaveLength(0);
    });

    it("refuses a photo over the shared limit", async () => {
      const { vault, uploads } = vaultWith();
      const photos = createPrivatePhotos(vault);
      const heavy = photo();

      Object.defineProperty(heavy, "size", { value: MAX_IMAGE_BYTES + 1 });

      await expect(photos.upload(heavy, { owner: "owner" })).rejects.toBeInstanceOf(PhotoError);
      expect(uploads).toHaveLength(0);
    });
  });

  describe("preview", () => {
    const revoked: string[] = [];

    beforeEach(() => {
      Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        value: () => "blob:photo",
      });
      Object.defineProperty(URL, "revokeObjectURL", {
        configurable: true,
        value: (url: string) => revoked.push(url),
      });
    });

    afterEach(() => {
      revoked.length = 0;
      Reflect.deleteProperty(URL, "createObjectURL");
      Reflect.deleteProperty(URL, "revokeObjectURL");
    });

    it("opens a preview and drops it on release", async () => {
      const { vault } = vaultWith();
      const photos = createPrivatePhotos(vault);
      const shot = await photos.preview(photo());

      expect(shot.url).toBe("blob:photo");
      shot.release();
      expect(revoked).toEqual(["blob:photo"]);
    });

    it("refuses what upload refuses", async () => {
      const { vault } = vaultWith();
      const photos = createPrivatePhotos(vault);

      await expect(photos.preview(photo("notes.txt", "text/plain"))).rejects.toMatchObject({
        reason: "not-image",
      });
    });
  });
});
