import { useEffect, useRef, useState } from "react";
import { ArrowBigUp, CornerDownLeft, Delete, Space } from "lucide-react";
import { carriageColumn, struckKey, typewriterEdit } from "@/lib/typewriter";
import { Brand } from "../brand";

type Field = HTMLInputElement | HTMLTextAreaElement;

const letters = ["qwertyuiop", "asdfghjkl", "zxcvbnm,."];
const symbols = ["1234567890", "@#$%&-+()", "!?/:_=',."];
const icons = {
  Shift: <ArrowBigUp />,
  Enter: <CornerDownLeft />,
  Backspace: <Delete />,
  Space: <Space />,
};

function edit(field: Field, key: string) {
  // Native editing preserves undo and works at the caret in type=email,
  // which has no selectionStart or setRangeText. Fall back for touch taps
  // that don't focus a field and browsers without an editing command.
  if (field.type === "email" && document.activeElement === field) {
    if (key === "Space") return;
    if (
      key === "Backspace"
        ? document.execCommand?.("delete")
        : document.execCommand?.("insertText", false, key)
    )
      return;
  }
  const change = typewriterEdit(key, field);
  if (!change) return;
  const { start, end, text } = change;
  if (field.type === "email") field.value = field.value.slice(0, start) + text;
  else field.setRangeText(text, start, end, "end");
  field.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: !text ? "deleteContentBackward" : "insertText",
      data: text,
    }),
  );
}

export function TypewriterKeys({ disabled }: { disabled: boolean }) {
  const keys = useRef<HTMLDivElement>(null);
  const active = useRef<Field | null>(null);
  const [shift, setShift] = useState(false);
  const [numeric, setNumeric] = useState(false);
  const [top, middle, bottom] = numeric ? symbols : letters;
  const rows = [
    [...top, "Backspace"],
    ["Shift", ...middle, "Enter"],
    [numeric ? "ABC" : "123", ...bottom, "Space"],
  ];

  useEffect(() => {
    const board = keys.current!;
    const form = board.closest("form")!;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const slider = form.querySelector<HTMLElement>(".writer-guide")!;
    const hammer = form.querySelector<HTMLElement>(".writer-hammer")!;
    function focus(event: FocusEvent) {
      const field = event.target;
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement
      ) {
        active.current = field;
      }
    }
    function type(event: Event) {
      if (!motion.matches) return;
      const field = event.target as Field;
      const { inputType, data } = event as InputEvent;
      const key = struckKey(inputType, data);
      const cap = Array.from(board.querySelectorAll("button")).find(
        (button) => button.dataset.key === key,
      );
      cap?.animate(
        [
          { translate: "0 0" },
          { translate: "0 0.8cqw", offset: 0.25 },
          { translate: "0 0" },
        ],
        { duration: 165, easing: "ease-out" },
      );
      if (key?.length === 1) {
        hammer.animate(
          [
            { transform: "scaleY(-1)", opacity: 0 },
            { transform: "scaleY(1)", opacity: 1, offset: 0.38 },
            { transform: "scaleY(-1)", opacity: 0 },
          ],
          { duration: 135, easing: "ease-out" },
        );
      }
      const pos = field.selectionStart ?? field.value.length;
      const column = carriageColumn(field.value, pos);
      slider.style.transform = `translateX(${column * 1.6}cqw)`;
    }
    function reset() {
      active.current = null;
      setNumeric(false);
      setShift(false);
      slider.style.transform = "";
    }
    form.addEventListener("focusin", focus);
    form.addEventListener("input", type);
    form.addEventListener("reset", reset);
    return () => {
      form.removeEventListener("focusin", focus);
      form.removeEventListener("input", type);
      form.removeEventListener("reset", reset);
    };
  }, []);

  function press(key: string, form: HTMLFormElement) {
    if (key === "Shift") return setShift(!shift);
    if (key === "123" || key === "ABC") {
      setShift(false);
      return setNumeric(!numeric);
    }
    const fields = form.querySelectorAll<Field>("input,textarea");
    const field = active.current ?? fields[0];
    if (key === "Enter" && field !== fields[2]) {
      fields[field === fields[0] ? 1 : 2].focus();
      return;
    }
    if (matchMedia("(pointer: fine)").matches)
      field.focus({ preventScroll: true });
    edit(field, shift && key.length === 1 ? key.toUpperCase() : key);
    setShift(false);
  }

  return (
    <>
      <div className="writer-brand" aria-hidden="true">
        <Brand />
        TYPE
        <br />
        RC–05
      </div>
      <i aria-hidden="true" className="writer-lamp" />
      <i aria-hidden="true" className="writer-guide" />
      <i aria-hidden="true" className="writer-hammer" />
      <div
        className="writer-keys"
        ref={keys}
        role="group"
        aria-label="Typewriter keys"
      >
        {rows.map((row, index) => (
          <div key={index}>
            {row.map((key) => (
              <button
                type="button"
                key={key}
                data-key={key}
                tabIndex={-1}
                aria-label={key}
                aria-pressed={key === "Shift" ? shift : undefined}
                disabled={disabled}
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => press(key, event.currentTarget.form!)}
              >
                {icons[key as keyof typeof icons] ?? key.toUpperCase()}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
