import { compressImage, MAX_IMAGE_BYTES, photoExtension } from "../utils/image";
import { supabase } from "./supabase";

/** Private bucket: photographs are read through short-lived signed links. */
export const PHOTO_BUCKET = "memories";

const SIGNED_URL_TTL = 60 * 60 * 2;

/** Re-sign a photo well before its two-hour link lapses. */
const SIGN_REFRESH_MS = 90 * 60 * 1000;

export type PhotoRefusal = "not-image" | "too-large";

/** A file this module will not accept. The caller owns the wording shown. */
export class PhotoError extends Error {
  readonly reason: PhotoRefusal;

  constructor(reason: PhotoRefusal) {
    super(`photo refused: ${reason}`);
    this.name = "PhotoError";
    this.reason = reason;
  }
}

export interface SignedPhotoLink {
  path: string;
  url: string;
}

/** What the module needs from storage; a test passes a fake that satisfies it. */
export interface PhotoVault {
  /** Stores the file at `path`; throws when it cannot. */
  upload(path: string, file: File): Promise<void>;
  /** Returns a link per path it could sign, valid for `seconds`. */
  sign(paths: string[], seconds: number): Promise<SignedPhotoLink[]>;
}

export interface PreparedPhoto {
  /** The file to upload: compressed when asked, otherwise the original. */
  file: File;
  url: string;
  /** Drops the object URL; call it when the preview is replaced or unmounted. */
  release: () => void;
}

export interface PhotoDeposit {
  /** The writer's folder, so each person keeps their own photographs. */
  owner: string;
  /** A room folder such as "letters"; memories sit at the owner's root. */
  folder?: string;
}

export interface PrivatePhotos {
  /** Links for the paths not already cached; a path that cannot be signed is left out. */
  sign(paths: string[]): Promise<Map<string, string>>;
  /** Validates, stores under the owner's folder, and returns the row's path. */
  upload(file: File, into: PhotoDeposit): Promise<string>;
  /** Validates, optionally compresses, and opens a preview of the result. */
  preview(file: File, options?: { compress?: boolean }): Promise<PreparedPhoto>;
}

/** What a photograph may be, wherever it is picked. One limit, one name. */
function accept(file: File): void {
  if (!file.type.startsWith("image/")) throw new PhotoError("not-image");

  if (file.size > MAX_IMAGE_BYTES) throw new PhotoError("too-large");
}

const supabaseVault: PhotoVault = {
  async upload(path, file) {
    const client = supabase;

    if (!client) throw new Error("supabase is not configured");

    const { error } = await client.storage.from(PHOTO_BUCKET).upload(path, file, {
      cacheControl: "86400",
      contentType: file.type || "image/jpeg",
      upsert: false,
    });

    if (error) throw error;
  },

  async sign(paths, seconds) {
    const client = supabase;

    if (!client) return [];

    const { data, error } = await client.storage
      .from(PHOTO_BUCKET)
      .createSignedUrls(paths, seconds);

    if (error) return [];

    return (data ?? []).flatMap((item) =>
      item.path && item.signedUrl ? [{ path: item.path, url: item.signedUrl }] : [],
    );
  },
};

export function createPrivatePhotos(vault: PhotoVault): PrivatePhotos {
  /** The same photo is not signed twice within its life, so a poll costs nothing. */
  const cache = new Map<string, { url: string; expires: number }>();

  return {
    async sign(paths) {
      const wanted = [...new Set(paths.filter(Boolean))];
      const now = Date.now();

      const stale = wanted.filter((path) => {
        const hit = cache.get(path);

        return !hit || hit.expires <= now;
      });

      if (stale.length > 0) {
        const links = await vault.sign(stale, SIGNED_URL_TTL);
        const issued = Date.now();

        for (const link of links) {
          cache.set(link.path, { url: link.url, expires: issued + SIGN_REFRESH_MS });
        }
      }

      const signed = new Map<string, string>();

      for (const path of wanted) {
        const hit = cache.get(path);

        if (hit) signed.set(path, hit.url);
      }

      return signed;
    },

    async upload(file, into) {
      accept(file);

      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${photoExtension(file)}`;
      const path = into.folder ? `${into.owner}/${into.folder}/${name}` : `${into.owner}/${name}`;

      await vault.upload(path, file);

      return path;
    },

    async preview(file, options) {
      accept(file);

      const prepared = options?.compress ? await compressImage(file) : file;
      const url = URL.createObjectURL(prepared);

      return {
        file: prepared,
        url,
        release: () => URL.revokeObjectURL(url),
      };
    },
  };
}

/** The app's photographs, on the private bucket. */
export const photos = createPrivatePhotos(supabaseVault);
