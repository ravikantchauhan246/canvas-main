// Map native and on-screen typing to the same physical keys.
export function struckKey(inputType: string, data: string | null) {
  if (inputType?.startsWith("delete")) return "Backspace";
  if (inputType === "insertLineBreak" || data === "\n") return "Enter";
  if (data === " ") return "Space";
  return data?.slice(-1).toLowerCase();
}

export function carriageColumn(value: string, caret: number) {
  const line = value.slice(0, caret);
  return (line.length - line.lastIndexOf("\n") - 1) % 40;
}

export function typewriterEdit(
  key: string,
  field: Pick<
    HTMLInputElement,
    "value" | "selectionStart" | "selectionEnd" | "maxLength"
  >,
) {
  const { value, maxLength } = field;
  const end = field.selectionEnd ?? value.length;
  let start = field.selectionStart ?? end;
  let text = key;
  if (key === "Space") text = " ";
  if (key === "Enter") text = "\n";
  if (key === "Backspace") {
    text = "";
    if (start === end) {
      if (!start) return;
      // Delete one grapheme, even when it spans several code points.
      const chars = new Intl.Segmenter().segment(value);
      start = chars.containing(start - 1)!.index;
    }
  }
  if (value.length - (end - start) + text.length > maxLength) return;
  return { start, end, text };
}
