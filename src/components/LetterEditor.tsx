import { Camera, ChevronDown, Loader2, Plus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  decorGlyph,
  decorName,
  isHttpsUrl,
  MAX_DECOR,
  readDecor,
  STAMPS,
  STICKERS,
} from "../data/letterDecor";
import { storageKeys } from "../data/site";
import type { LetterDraft } from "../hooks/useLetters";
import { useAuth } from "../hooks/useAuth";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useLanguage } from "../hooks/useLanguage";
import { useSettings } from "../hooks/useSettings";
import type { Letter, LetterCategory, LetterDecor } from "../types";
import { formatDate, zonedDateKey } from "../utils/format";
import { photos, type PreparedPhoto } from "../lib/privatePhotos";
import { letterIdentity } from "../utils/identity";
import { DecorCollage, StampMark } from "./LetterDecor";

const MAX_BODY = 4000;

const CATEGORIES: LetterCategory[] = [
  "love",
  "birthday",
  "encouragement",
  "thoughts",
  "special",
];

const fieldClass =
  "w-full border-0 border-b border-line bg-transparent py-2.5 text-base text-ink transition-colors placeholder:text-muted-strong focus:border-navy sm:text-sm";

const actionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 border px-4 text-[10px] tracking-[0.18em] transition-colors";

const photoActionClass = `${actionClass} w-full border-line text-navy hover:border-navy/40 hover:text-ink disabled:opacity-60 sm:w-auto`;

/** What is kept on this device between visits, before the letter is saved. */
interface StoredDraft {
  title: string;
  body: string;
  category: LetterCategory;
  date: string;
  sealedUntil: string;
  decor: LetterDecor[];
  savedAt: string;
}

function isCategory(value: unknown): value is LetterCategory {
  return CATEGORIES.some((known) => known === value);
}

function readStoredDraft(key: string): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(key);

    if (!raw) return null;
    // SAFETY: every field is re-validated before use; the cast only names the
    // draft's optional keys.
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- decoding untrusted draft JSON; both fields are checked here.
    if (typeof parsed.title !== "string" || typeof parsed.body !== "string") return null;

    if (!parsed.title.trim() && !parsed.body.trim()) return null;

    const category = isCategory(parsed.category) ? parsed.category : "love";

    const date =
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- draft JSON is untyped until this check.
      typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
        ? parsed.date
        : "";

    const sealedUntil =
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- draft JSON is untyped until this check.
      typeof parsed.sealedUntil === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.sealedUntil)
        ? parsed.sealedUntil
        : "";

    return {
      title: parsed.title.slice(0, 120),
      body: parsed.body.slice(0, MAX_BODY),
      category,
      date,
      sealedUntil,
      decor: readDecor(parsed.decor),
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : "", // oxlint-disable-line anti-slop/no-runtime-typeof -- draft JSON is untyped until this check.
    };
  } catch {
    return null;
  }
}

/** An editorial number beside a section of the sheet. */
function SectionMark({ index, children }: { index: string; children: ReactNode }) {
  return (
    <span className="label flex items-baseline gap-2">
      <span aria-hidden="true" className="serial text-plum">
        {index}
      </span>
      {children}
    </span>
  );
}

interface LetterEditorProps {
  /** The letter being changed, or null for a new one. */
  letter?: Letter | null;
  onClose: () => void;
  onSave: (draft: LetterDraft) => Promise<void>;
}

export function LetterEditor({ letter, onClose, onSave }: LetterEditorProps) {
  const { t, language, locale } = useLanguage();
  const { settings } = useSettings();
  const { userId } = useAuth();
  const editing = Boolean(letter);

  // One draft per person and per letter, so two sheets never overwrite each other.
  const [draftKey] = useState(
    () => `${storageKeys.letterDraft}.${userId ?? "local"}.${letter?.id ?? "new"}`,
  );

  const [restored] = useState(() => readStoredDraft(draftKey));
  const [draftNotice, setDraftNotice] = useState(Boolean(restored));

  const [title, setTitle] = useState(restored?.title ?? letter?.title.en ?? "");

  const [category, setCategory] = useState<LetterCategory>(
    restored?.category ?? letter?.category ?? "love",
  );

  const [date, setDate] = useState(
    () => restored?.date || letter?.date || zonedDateKey(new Date(), settings.timezone),
  );

  const [sealedUntil, setSealedUntil] = useState(
    () => restored?.sealedUntil ?? letter?.sealedUntil ?? "",
  );

  const [body, setBody] = useState(restored?.body ?? letter?.content.en ?? "");
  const [decor, setDecor] = useState<LetterDecor[]>(restored?.decor ?? letter?.decor ?? []);
  const [photo, setPhoto] = useState<File | null>(null);
  /** True when a photo the letter already had should be taken away. */
  const [removeExisting, setRemoveExisting] = useState(false);
  const [gifUrl, setGifUrl] = useState("");
  const [gifError, setGifError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The device or drive picker. */
  const fileInput = useRef<HTMLInputElement>(null);
  /** The camera, where the browser supports it; elsewhere this is the same picker. */
  const cameraInput = useRef<HTMLInputElement>(null);

  const sheetRef = useFocusTrap<HTMLDivElement>(true, () => {
    if (!busy) onClose();
  });

  /** The picked photo's preview; the module owns its object URL. */
  const [picked, setPicked] = useState<PreparedPhoto | null>(null);
  const existingUrl = removeExisting ? null : (letter?.image ?? null);
  const preview = picked?.url ?? existingUrl;

  useEffect(() => () => picked?.release(), [picked]);

  // The sheet covers the page, so the archive behind it must not scroll.
  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  // Unfinished words are kept on this device, so closing the sheet is never a
  // way to lose them. Saving the letter clears the copy.
  useEffect(() => {
    if (busy || preparing) return;

    const timer = window.setTimeout(() => {
      try {
        if (!title.trim() && !body.trim()) {
          window.localStorage.removeItem(draftKey);

          return;
        }

        const stored: StoredDraft = {
          title,
          body,
          category,
          date,
          sealedUntil,
          decor,
          savedAt: new Date().toISOString(),
        };

        window.localStorage.setItem(draftKey, JSON.stringify(stored));
      } catch {
        // Storage may be blocked; the sheet still works, it just cannot restore.
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [busy, preparing, draftKey, title, body, category, date, sealedUntil, decor]);

  const clearStoredDraft = () => {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Nothing kept, nothing to clear.
    }
  };

  const startOver = () => {
    setTitle(letter?.title.en ?? "");
    setBody(letter?.content.en ?? "");
    setCategory(letter?.category ?? "love");
    setDate(letter?.date ?? zonedDateKey(new Date(), settings.timezone));
    setSealedUntil(letter?.sealedUntil ?? "");
    setDecor(letter?.decor ?? []);
    setPhoto(null);
    setPicked(null);
    setRemoveExisting(false);
    setDraftNotice(false);
    clearStoredDraft();
  };

  const choosePhoto = async (file: File | null) => {
    setPhotoError(null);

    if (!file) return;

    setPreparing(true);

    try {
      // The module refuses a file before compressing it, exactly as the sheet did.
      const shot = await photos.preview(file, { compress: true });

      setPicked(shot);
      setPhoto(shot.file);
      setRemoveExisting(false);
    } catch {
      setPhotoError(t.letters.photoError);
    } finally {
      setPreparing(false);
    }
  };

  const clearPhoto = () => {
    setPhotoError(null);

    if (photo) {
      setPhoto(null);
      setPicked(null);
    } else setRemoveExisting(true);
  };

  // Stamps and stickers toggle; a second tap takes the piece off again.
  const toggleDecor = (item: LetterDecor) => {
    setGifError(null);
    setDecor((current) => {
      const existing = current.findIndex(
        (entry) => entry.kind === item.kind && entry.value === item.value,
      );

      if (existing >= 0) return current.filter((_, index) => index !== existing);

      if (current.length >= MAX_DECOR) return current;

      return [...current, item];
    });
  };

  const addGifUrl = (url: string) => {
    if (decor.length >= MAX_DECOR) {
      setGifError(t.letters.decorFull);

      return;
    }

    setDecor((current) =>
      current.length >= MAX_DECOR || current.some((item) => item.value === url)
        ? current
        : [...current, { kind: "gif", value: url }],
    );
    setGifError(null);
  };

  const addGif = () => {
    const url = gifUrl.trim();

    if (!isHttpsUrl(url)) {
      setGifError(t.letters.gifInvalid);

      return;
    }

    addGifUrl(url);
    setGifUrl("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    if (busy || preparing || !title.trim() || !body.trim() || !date) return;
    setBusy(true);
    setError(null);

    try {
      await onSave({
        title,
        body,
        category,
        date,
        sealedUntil,
        language,
        photo,
        removePhoto: removeExisting && !photo,
        decor,
      });
      clearStoredDraft();
      onClose();
    } catch (failure) {
      console.error("[letters] save failed", failure);
      setError(t.letters.saveError);
    } finally {
      setBusy(false);
    }
  };

  // A small sheet of the letter as it is being written.
  const previewSheet = (
    <div className={`identity ${letterIdentity(category)} id-sheet p-5`}>
      <p className="label flex items-center gap-2">
        <span aria-hidden="true" className="id-dot h-1 w-1 rounded-full" />
        {t.letters.categories[category]}
      </p>
      <p className="mt-2 font-mono text-[9px] tracking-[0.16em] text-muted-strong">
        {date ? formatDate(date, locale) : t.letters.dateLabel}
      </p>
      <h3 className="mt-3 font-display text-xl leading-tight text-ink">
        {title.trim() || t.letters.titlePlaceholder}
      </h3>

      {preview && (
        <img
          src={preview}
          alt=""
          decoding="async"
          className="mt-4 aspect-[4/3] w-full border border-line/60 object-cover"
        />
      )}

      {decor.length > 0 && <DecorCollage items={decor} compact className="mt-4" />}

      <div className="mt-4 border-t border-line/60 pt-4">
        {body.trim() ? (
          <div className="space-y-2">
            {body
              .split(/\n{2,}/)
              .slice(0, 3)
              .map((paragraph, index) => (
                <p
                  key={index}
                  className="letter-body line-clamp-4 text-[0.95rem] leading-[1.8] text-navy/85 [text-wrap:pretty]"
                >
                  {paragraph}
                </p>
              ))}
          </div>
        ) : (
          <p className="text-[12px] leading-relaxed text-muted-strong">{t.letters.previewEmpty}</p>
        )}
      </div>
    </div>
  );

  // Portalled to <body>: the page transition leaves a CSS filter on an
  // ancestor, which would otherwise pin this sheet to the document.
  return createPortal(
    <div
      ref={sheetRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? t.letters.editTitle : t.letters.addTitle}
      className="sheet-frame z-[88] bg-scrim/60 outline-none sm:px-8 sm:py-6 sm:backdrop-blur-sm"
    >
      <form
        onSubmit={submit}
        className="sheet-enter flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-mist sm:mx-auto sm:max-h-full sm:max-w-4xl sm:flex-none sm:border sm:border-line sm:shadow-panel"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:border-0 sm:p-8 sm:pb-0">
          <p className="label pt-2">{editing ? t.letters.editTitle : t.letters.addTitle}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-line text-navy transition-colors hover:border-navy/40"
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </header>

        <div className="sheet-scroll px-5 py-5 sm:px-8 sm:py-6">
          <p className="label text-[9px] normal-case tracking-[0.08em]">
            {editing ? t.letters.editHint : t.letters.addHint}
          </p>

          {draftNotice && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-dashed border-plum/40 bg-lavender/20 px-3 py-2">
              <p className="text-[11px] leading-relaxed text-navy/80">{t.letters.draftRestored}</p>
              <button
                type="button"
                onClick={startOver}
                className="inline-flex min-h-9 items-center px-2 font-mono text-[9px] tracking-[0.14em] text-plum underline decoration-line underline-offset-4 transition-colors hover:text-ink"
              >
                {t.letters.discardDraft}
              </button>
            </div>
          )}

          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
            <div className="space-y-5">
              <div>
                <label htmlFor="letter-title" className="label block">
                  {t.letters.titleLabel}
                </label>
                <input
                  id="letter-title"
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="off"
                  value={title}
                  placeholder={t.letters.titlePlaceholder}
                  onChange={(event) => setTitle(event.target.value)}
                  className={`${fieldClass} mt-2`}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-start sm:gap-6">
                <div>
                  <span className="label block">{t.letters.categoryLabel}</span>
                  <div
                    className="mt-2 flex flex-wrap gap-2"
                    role="group"
                    aria-label={t.letters.categoryLabel}
                  >
                    {CATEGORIES.map((option) => {
                      const active = category === option;

                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setCategory(option)}
                          aria-pressed={active}
                          className="chip"
                        >
                          {t.letters.categories[option]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="letter-date" className="label block">
                    {t.letters.dateLabel}
                  </label>
                  <input
                    id="letter-date"
                    type="date"
                    required
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className={`${fieldClass} mt-2 min-w-0 font-mono text-base sm:text-[12px]`}
                  />
                </div>
              </div>

              {/* Tied shut until a date, so a letter can keep its own time. */}
              <div className="grid gap-5 border-t border-line/70 pt-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-start sm:gap-6">
                <div>
                  <label htmlFor="letter-seal" className="label block">
                    {t.letters.sealLabel}
                  </label>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted-strong">
                    {t.letters.sealHint}
                  </p>
                </div>

                <div>
                  <input
                    id="letter-seal"
                    type="date"
                    value={sealedUntil}
                    min={date || undefined}
                    aria-describedby="letter-seal-hint"
                    onChange={(event) => setSealedUntil(event.target.value)}
                    className={`${fieldClass} min-w-0 font-mono text-base sm:text-[12px]`}
                  />
                  <p id="letter-seal-hint" className="mt-2 text-[10px] leading-relaxed text-muted-strong">
                    {sealedUntil ? (
                      <button
                        type="button"
                        onClick={() => setSealedUntil("")}
                        className="font-mono text-[9px] tracking-[0.14em] text-plum underline decoration-line underline-offset-4 transition-colors hover:text-ink"
                      >
                        {t.letters.sealRemove}
                      </button>
                    ) : (
                      "\u00a0"
                    )}
                  </p>
                </div>
              </div>

              <div>
                <SectionMark index="01">{t.letters.photoLabel}</SectionMark>
                {/* A thumb, not a billboard: the words are the letter. */}
                <div className="mt-2 flex items-center gap-4 border border-line/80 bg-pale p-3">
                  {preview ? (
                    <img
                      src={preview}
                      alt=""
                      decoding="async"
                      className="h-24 w-24 shrink-0 border border-line/60 object-cover sm:h-28 sm:w-28"
                    />
                  ) : (
                    <span className="flex h-24 w-24 shrink-0 items-center justify-center border border-dashed border-line sm:h-28 sm:w-28">
                      <span className="label text-[9px]">{t.letters.choosePhoto}</span>
                    </span>
                  )}
                  <p aria-live="polite" className="text-[11px] leading-relaxed text-muted-strong">
                    {preparing
                      ? t.letters.preparingPhoto
                      : photoError
                        ? <span className="text-ember">{photoError}</span>
                        : t.letters.photoHint}
                  </p>
                </div>

                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  tabIndex={-1}
                  className="sr-only"
                  onChange={(event) => {
                    void choosePhoto(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                />
                <input
                  ref={cameraInput}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  tabIndex={-1}
                  className="sr-only"
                  onChange={(event) => {
                    void choosePhoto(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={preparing}
                    className={photoActionClass}
                  >
                    <Upload size={13} strokeWidth={1.5} aria-hidden="true" />
                    {preview ? t.letters.changePhoto : t.letters.choosePhoto}
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInput.current?.click()}
                    disabled={preparing}
                    className={photoActionClass}
                  >
                    <Camera size={13} strokeWidth={1.5} aria-hidden="true" />
                    {t.letters.takePhoto}
                  </button>
                  {preview && (
                    <button
                      type="button"
                      onClick={clearPhoto}
                      disabled={preparing}
                      className={`${photoActionClass} border-transparent text-muted-strong hover:text-ember`}
                    >
                      <X size={13} strokeWidth={1.5} aria-hidden="true" />
                      {t.letters.removePhoto}
                    </button>
                  )}
                </div>

              </div>

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="letter-body" className="label block">
                    <span aria-hidden="true" className="serial mr-2 text-plum">
                      02
                    </span>
                    {t.letters.bodyLabel}
                  </label>
                  <span
                    className={`font-mono text-[9px] tabular-nums tracking-[0.12em] ${
                      body.length > MAX_BODY * 0.95 ? "text-ember" : "text-muted-strong"
                    }`}
                  >
                    {t.letters.characterCount(body.length, MAX_BODY)}
                  </span>
                </div>
                <textarea
                  id="letter-body"
                  required
                  rows={13}
                  maxLength={MAX_BODY}
                  value={body}
                  placeholder={t.letters.bodyPlaceholder}
                  aria-describedby="letter-body-hint"
                  onChange={(event) => setBody(event.target.value)}
                  className={`${fieldClass} mt-2 min-h-[16rem] resize-y text-[1.02rem] leading-[1.9]`}
                />
                <p
                  id="letter-body-hint"
                  className="label mt-2 text-[9px] normal-case tracking-[0.08em]"
                >
                  {t.letters.bodyHint} · {t.letters.remaining(MAX_BODY - body.length)}
                </p>
              </div>

              <div className="border-t border-line/70 pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <SectionMark index="03">{t.letters.decorTitle}</SectionMark>
                  <span className="font-mono text-[9px] tabular-nums tracking-[0.14em] text-muted-strong">
                    {decor.length}/{MAX_DECOR}
                  </span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-strong">
                  {t.letters.decorHint}
                </p>

                {decor.length > 0 && (
                  <>
                    <div className="mt-3 flex items-center gap-3 border border-dashed border-line/80 bg-pale/60 px-3 py-3">
                      <DecorCollage items={decor} compact />
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {decor.map((item, index) => (
                        <li key={`${item.kind}-${item.value}-${index}`}>
                          <button
                            type="button"
                            onClick={() =>
                              setDecor((current) => current.filter((_, i) => i !== index))
                            }
                            aria-label={`${t.letters.removeDecor}: ${decorName(item)}`}
                            className="inline-flex min-h-10 items-center gap-1.5 border border-line/80 px-2.5 text-[10px] tracking-[0.12em] text-navy/85 transition-colors hover:border-navy/50 hover:text-ink"
                          >
                            <span aria-hidden="true">{decorGlyph(item)}</span>
                            <span className="max-w-[110px] truncate normal-case tracking-[0.04em]">
                              {decorName(item)}
                            </span>
                            <X size={10} strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                <div className="mt-5 grid gap-6 sm:grid-cols-2 sm:gap-8">
                  <div>
                    <p className="label block text-[9px]">{t.letters.stampsLabel}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                  {STAMPS.map((stamp) => {
                    const active = decor.some(
                      (item) => item.kind === "stamp" && item.value === stamp.id,
                    );

                    return (
                      <button
                        key={stamp.id}
                        type="button"
                        onClick={() => toggleDecor({ kind: "stamp", value: stamp.id })}
                        aria-pressed={active}
                        className={`rounded-[2px] border p-0.5 transition-colors ${
                          active
                            ? "border-navy/60 bg-lavender/50"
                            : "border-transparent hover:border-line"
                        }`}
                      >
                        <StampMark id={stamp.id} compact />
                      </button>
                    );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="label block text-[9px]">{t.letters.stickersLabel}</p>
                    <div
                      className="mt-2 flex flex-wrap gap-1.5"
                      role="group"
                      aria-label={t.letters.stickersLabel}
                    >
                  {STICKERS.map((sticker) => {
                    const active = decor.some(
                      (item) => item.kind === "sticker" && item.value === sticker.id,
                    );

                    return (
                      <button
                        key={sticker.id}
                        type="button"
                        onClick={() => toggleDecor({ kind: "sticker", value: sticker.id })}
                        aria-pressed={active}
                        aria-label={sticker.name}
                        className={`inline-flex h-11 w-11 items-center justify-center border text-xl transition-colors ${
                          active
                            ? "border-navy/60 bg-lavender/50"
                            : "border-line/80 hover:border-plum/40"
                        }`}
                      >
                        <span aria-hidden="true">{sticker.glyph}</span>
                      </button>
                    );
                      })}
                    </div>
                  </div>
                </div>

                <label htmlFor="letter-gif" className="label mt-5 block text-[9px]">
                  {t.letters.gifLabel}
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="letter-gif"
                    type="url"
                    value={gifUrl}
                    placeholder={t.letters.gifPlaceholder}
                    aria-describedby="letter-gif-hint"
                    onChange={(event) => {
                      setGifUrl(event.target.value);
                      setGifError(null);
                    }}
                    onKeyDown={(event) => {
                      // Enter belongs to the piece, not to the whole letter.
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addGif();
                      }
                    }}
                    className={`${fieldClass} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    onClick={addGif}
                    disabled={!gifUrl.trim()}
                    className={`${actionClass} shrink-0 border-line text-navy hover:border-navy/40 hover:text-ink disabled:opacity-50`}
                  >
                    <Plus size={12} strokeWidth={1.5} aria-hidden="true" />
                    {t.letters.gifAdd}
                  </button>
                </div>
                <p
                  id="letter-gif-hint"
                  aria-live="polite"
                  className={`label mt-2 text-[9px] normal-case tracking-[0.08em] ${
                    gifError ? "text-ember" : ""
                  }`}
                >
                  {gifError ?? t.letters.gifHint}
                </p>
              </div>

              {/* The preview, folded away on a phone so the sheet stays short. */}
              <details className="group border-t border-line/70 pt-4 lg:hidden">
                <summary className="label flex cursor-pointer list-none items-center gap-2 text-[10px] marker:content-none [&::-webkit-details-marker]:hidden">
                  <ChevronDown
                    size={11}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="t-move group-open:rotate-180"
                  />
                  {t.letters.previewLabel}
                </summary>
                <div className="mt-3">{previewSheet}</div>
              </details>
            </div>

            <aside aria-label={t.letters.previewLabel} className="hidden lg:block">
              <div className="sticky top-4">
                <p className="label mb-2 block text-[9px]">{t.letters.previewLabel}</p>
                {previewSheet}
              </div>
            </aside>
          </div>
        </div>

        {error && (
          <p role="alert" className="shrink-0 px-5 pb-2 text-[11px] leading-relaxed text-ember sm:px-8">
            {error}
          </p>
        )}

        <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t border-line/70 bg-mist/95 px-5 py-3 backdrop-blur sm:border-0 sm:bg-transparent sm:px-8 sm:py-6 sm:pb-8">
          <button
            type="submit"
            disabled={busy || preparing || !title.trim() || !body.trim() || !date}
            className={`${actionClass} flex-1 border-navy/70 font-mono text-navy hover:bg-navy hover:text-mist disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none`}
          >
            {(busy || preparing) && (
              <Loader2 size={12} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
            )}
            {preparing
              ? t.letters.preparingPhoto
              : busy
                ? editing
                  ? t.letters.savingChanges
                  : t.letters.saving
                : editing
                  ? t.letters.saveChanges
                  : t.letters.save}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`${actionClass} border-line text-navy/85 hover:border-navy/40 hover:text-ink`}
          >
            {t.letters.cancel}
          </button>
          <p className="label ml-auto hidden text-[9px] normal-case tracking-[0.08em] sm:block">
            {t.letters.languageHint}
          </p>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
