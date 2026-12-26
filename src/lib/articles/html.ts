/** Estrae paragrafi testuali da HTML TipTap per ArticleReadingBody. */
export function htmlToParagraphs(html: string): string[] {
  const chunks: string[] = [];
  const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const inner = match[1]
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim();
    if (inner) chunks.push(inner);
  }
  if (chunks.length > 0) return chunks;

  const plain = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .trim();
  return plain ? plain.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) : [""];
}