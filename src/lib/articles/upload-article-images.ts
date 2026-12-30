"use client";

import { createClient } from "@/lib/supabase/client";
import type { ArticleEditorValues } from "@/lib/validations/article";

function parseDataUrl(
  dataUrl: string,
): { mime: string; bytes: Uint8Array } | null {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl);
  if (!match) return null;
  try {
    const bin = atob(match[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { mime: match[1], bytes };
  } catch {
    return null;
  }
}

function extensionForMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

/**
 * Carica in Storage le immagini ancora in data URL così la Server Action
 * riceve solo URL pubblici (payload piccolo, upload con sessione browser).
 */
export async function replaceDataUrlsWithStorage(
  authorId: string,
  articleId: string,
  values: ArticleEditorValues,
): Promise<ArticleEditorValues> {
  if (!values.images.some((img) => img.url.startsWith("data:"))) {
    return values;
  }

  const supabase = createClient();
  const images: ArticleEditorValues["images"] = [];

  for (const img of values.images) {
    if (!img.url.startsWith("data:")) {
      images.push(img);
      continue;
    }

    const parsed = parseDataUrl(img.url);
    if (!parsed) throw new Error("Immagine non valida. Ricarica il file.");

    const ext = extensionForMime(parsed.mime);
    const path = `${authorId}/${articleId}/${img.id}.${ext}`;
    const { error } = await supabase.storage
      .from("article-images")
      .upload(path, parsed.bytes, {
        contentType: parsed.mime,
        upsert: true,
      });

    if (error) {
      throw new Error(
        error.message.includes("row-level security") ||
          error.message.toLowerCase().includes("rls")
          ? "Permesso negato sul caricamento immagini. Esci e accedi di nuovo."
          : `Upload immagine fallito: ${error.message}`,
      );
    }

    const { data } = supabase.storage.from("article-images").getPublicUrl(path);
    images.push({ ...img, url: data.publicUrl });
  }

  return { ...values, images };
}