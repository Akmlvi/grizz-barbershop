"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActiveToggle, Field, inputClass } from "@/components/admin/fields";
import { createClient } from "@/lib/supabase/client";
import {
  PHOTO_BUCKET,
  photoPathFromUrl,
  prepareJpeg,
} from "@/lib/storage/photos";

export interface AdminBarber {
  id: number;
  name: string;
  role_title: string | null;
  experience: string | null;
  photo_url: string | null;
  is_active: boolean;
}

interface Draft {
  name: string;
  roleTitle: string;
  experience: string;
  active: boolean;
}

const EMPTY: Draft = { name: "", roleTitle: "", experience: "", active: true };

const PHOTO_ERRORS: Record<string, string> = {
  type: "Подходят только файлы JPEG, PNG или WebP.",
  size: "Файл слишком большой (максимум 15 МБ).",
  decode: "Не удалось прочитать изображение. Попробуйте другой файл.",
  upload: "Не удалось загрузить фото. Проверьте подключение и права.",
};

const primaryBtn =
  "h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50";
const secondaryBtn =
  "h-10 rounded-md border border-border px-4 text-sm transition-colors hover:bg-secondary disabled:opacity-50";

export function BarbersManager({ barbers }: { barbers: AdminBarber[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);

  // Release the temporary preview URL when it changes or the form closes.
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const currentPhoto =
    typeof editing === "number"
      ? (barbers.find((b) => b.id === editing)?.photo_url ?? "")
      : "";
  const shownPhoto = photoPreview || (removePhoto ? "" : currentPhoto);

  function clearPhotoState() {
    setPhotoFile(null);
    setPhotoPreview("");
    setRemovePhoto(false);
  }

  function startNew() {
    setDraft(EMPTY);
    clearPhotoState();
    setEditing("new");
    setError("");
  }

  function startEdit(b: AdminBarber) {
    setDraft({
      name: b.name,
      roleTitle: b.role_title ?? "",
      experience: b.experience ?? "",
      active: b.is_active,
    });
    clearPhotoState();
    setEditing(b.id);
    setError("");
  }

  function cancel() {
    clearPhotoState();
    setEditing(null);
    setError("");
  }

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError(PHOTO_ERRORS.type);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError(PHOTO_ERRORS.size);
      return;
    }
    setError("");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setRemovePhoto(false);
  }

  async function save() {
    const name = draft.name.trim();
    const roleTitle = draft.roleTitle.trim();
    const experience = draft.experience.trim();

    if (name.length < 2 || name.length > 60) {
      setError("Имя: от 2 до 60 символов.");
      return;
    }
    if (roleTitle.length > 60 || experience.length > 60) {
      setError("Должность и опыт: не более 60 символов.");
      return;
    }

    const supabase = createClient();
    const oldUrl =
      typeof editing === "number"
        ? (barbers.find((b) => b.id === editing)?.photo_url ?? null)
        : null;

    setBusy(true);
    setError("");

    let photoUrl: string | null = removePhoto ? null : oldUrl;
    let uploadedPath: string | null = null;

    if (photoFile) {
      try {
        const blob = await prepareJpeg(photoFile);
        const path = `${crypto.randomUUID()}.jpg`;
        const { error: upErr } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, blob, {
            contentType: "image/jpeg",
            cacheControl: "31536000",
          });
        if (upErr) throw new Error("upload");
        uploadedPath = path;
        photoUrl = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data
          .publicUrl;
      } catch (e) {
        setBusy(false);
        const code = e instanceof Error ? e.message : "";
        setError(PHOTO_ERRORS[code] ?? PHOTO_ERRORS.upload);
        return;
      }
    }

    const payload = {
      name,
      role_title: roleTitle || null,
      experience: experience || null,
      photo_url: photoUrl,
      is_active: draft.active,
    };

    let saved = false;
    let message = "";

    if (editing === "new") {
      const { data, error: err } = await supabase
        .from("barbers")
        .insert(payload)
        .select("id")
        .single();
      if (err || !data) {
        message = "Не удалось сохранить.";
      } else {
        saved = true;
        // Default working hours so the new barber has bookable slots right away.
        const days = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
          barber_id: data.id,
          weekday,
          start_time: "10:00",
          end_time: "21:00",
        }));
        const { error: schedErr } = await supabase
          .from("barber_schedules")
          .insert(days);
        if (schedErr) {
          message =
            "Мастер создан, но график не добавлен. Задайте его на странице «Расписание».";
        }
      }
    } else {
      const { data, error: err } = await supabase
        .from("barbers")
        .update(payload)
        .eq("id", editing)
        .select("id");
      if (err) {
        message = "Не удалось сохранить.";
      } else if (!data || data.length === 0) {
        message = "Нет прав на изменение.";
      } else {
        saved = true;
      }
    }

    // Keep storage tidy: drop the new file if saving failed, the old one if replaced.
    if (!saved && uploadedPath) {
      await supabase.storage.from(PHOTO_BUCKET).remove([uploadedPath]);
    }
    if (saved && oldUrl && oldUrl !== photoUrl) {
      const oldPath = photoPathFromUrl(oldUrl);
      if (oldPath) await supabase.storage.from(PHOTO_BUCKET).remove([oldPath]);
    }

    setBusy(false);
    setError(message);
    if (saved) {
      clearPhotoState();
      setEditing(null);
      router.refresh();
    }
  }

  async function toggleActive(b: AdminBarber) {
    setBusy(true);
    setError("");
    const { error: err } = await createClient()
      .from("barbers")
      .update({ is_active: !b.is_active })
      .eq("id", b.id);
    setBusy(false);
    if (err) {
      setError("Не удалось изменить видимость.");
      return;
    }
    router.refresh();
  }

  async function remove(b: AdminBarber) {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from("barbers")
      .delete()
      .eq("id", b.id)
      .select("id");
    setBusy(false);
    setConfirmId(null);
    if (err) {
      setError(
        err.code === "23503"
          ? "Нельзя удалить: у мастера есть записи. Скройте его."
          : "Не удалось удалить."
      );
      return;
    }
    if (!data || data.length === 0) {
      setError("Нет прав на удаление.");
      return;
    }
    if (b.photo_url) {
      const path = photoPathFromUrl(b.photo_url);
      if (path) await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    }
    router.refresh();
  }

  const form = (
    <div className="rounded-xl border border-primary/50 bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="br-name" label="Имя">
          <input
            id="br-name"
            type="text"
            maxLength={60}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field id="br-role" label="Должность">
          <input
            id="br-role"
            type="text"
            maxLength={60}
            value={draft.roleTitle}
            onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field id="br-exp" label="Опыт">
          <input
            id="br-exp"
            type="text"
            maxLength={60}
            placeholder="5 лет опыта"
            value={draft.experience}
            onChange={(e) => setDraft({ ...draft, experience: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="mt-4">
        <p className="mb-1.5 text-sm">Фото</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary text-xs text-muted-foreground">
            {shownPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shownPhoto}
                alt=""
                className="size-full object-cover object-top"
              />
            ) : (
              "Нет фото"
            )}
          </div>
          <div className="space-y-2">
            <input
              id="br-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onPickFile}
              className="block text-sm"
            />
            {currentPhoto && !removePhoto && !photoFile && (
              <button
                type="button"
                onClick={() => setRemovePhoto(true)}
                className="text-sm text-destructive hover:underline"
              >
                Удалить фото
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              JPEG, PNG или WebP. Фото сожмётся автоматически. Лучше вертикальное,
              лицо в верхней части кадра.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <ActiveToggle
          checked={draft.active}
          onChange={(v) => setDraft({ ...draft, active: v })}
          label="Показывать на сайте и в записи"
        />
      </div>
      {editing === "new" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Новому мастеру автоматически создаётся график 10:00-21:00 на все дни.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={save} disabled={busy} className={primaryBtn}>
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>
        <button type="button" onClick={cancel} disabled={busy} className={secondaryBtn}>
          Отмена
        </button>
      </div>
    </div>
  );

  return (
    <div className="mt-8">
      {editing !== "new" && (
        <button type="button" onClick={startNew} className={primaryBtn}>
          Добавить мастера
        </button>
      )}
      {editing === "new" && form}
      {editing === null && error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {barbers.map((b) =>
          editing === b.id ? (
            <div key={b.id}>{form}</div>
          ) : (
            <div
              key={b.id}
              className={`rounded-xl border border-border bg-card p-4 ${
                b.is_active ? "" : "opacity-60"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-lg text-primary">
                    {b.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={b.photo_url}
                        alt=""
                        className="size-full object-cover object-top"
                      />
                    ) : (
                      b.name[0]
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium">
                      {b.name}
                      {!b.is_active && (
                        <span className="ml-2 rounded bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                          Скрыт
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[b.role_title, b.experience].filter(Boolean).join(" · ") ||
                        "Без описания"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    disabled={busy}
                    className={secondaryBtn}
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(b)}
                    disabled={busy}
                    className={secondaryBtn}
                  >
                    {b.is_active ? "Скрыть" : "Показать"}
                  </button>
                  {confirmId === b.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => remove(b)}
                        disabled={busy}
                        className="h-10 rounded-md bg-destructive px-4 text-sm text-white disabled:opacity-50"
                      >
                        Да, удалить
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className={secondaryBtn}
                      >
                        Нет
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(b.id)}
                      disabled={busy}
                      className={secondaryBtn}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        )}
        {barbers.length === 0 && (
          <p className="text-muted-foreground">Мастеров пока нет.</p>
        )}
      </div>
    </div>
  );
}