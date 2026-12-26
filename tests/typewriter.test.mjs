import { test } from "node:test";
import assert from "node:assert/strict";
import {
  carriageColumn,
  struckKey,
  typewriterEdit,
} from "../src/lib/typewriter.ts";

function type(
  key,
  value,
  selectionStart = value.length,
  selectionEnd = selectionStart,
  maxLength = 5000,
) {
  const edit = typewriterEdit(key, {
    value,
    selectionStart,
    selectionEnd,
    maxLength,
  });
  return edit
    ? value.slice(0, edit.start) + edit.text + value.slice(edit.end)
    : value;
}

test("typewriter replaces selections, respects limits and preserves surrounding text", () => {
  assert.equal(type("B", "AaC", 1, 2, 3), "ABC");
  assert.equal(type("x", "ABC", 2, 2, 3), "ABC");
  assert.equal(type("Enter", "AC", 1), "A\nC");
  assert.equal(type("Space", "AC", 1), "A C");
  assert.equal(type("@", "alex", null, null, 254), "alex@");
});

test("backspace deletes one grapheme or the selection, stopping at the beginning", () => {
  assert.equal(type("Backspace", "Hi 👩‍💻"), "Hi ");
  assert.equal(type("Backspace", "Hello", 1, 4), "Ho");
  assert.equal(type("Backspace", "Hello", 0), "Hello");
});

test("native input moves the carriage and depresses the matching key", () => {
  assert.equal(struckKey("insertText", "S"), "s");
  assert.equal(struckKey("insertLineBreak", null), "Enter");
  assert.equal(struckKey("deleteContentBackward", null), "Backspace");
  assert.equal(struckKey("insertText", " "), "Space");
  assert.equal(carriageColumn("Hi\nRavi", 5), 2);
  assert.equal(carriageColumn("Hi\n", 3), 0);
  assert.equal(carriageColumn("\n", 0), 0);
  assert.equal(carriageColumn("x".repeat(42), 41), 1);
});
