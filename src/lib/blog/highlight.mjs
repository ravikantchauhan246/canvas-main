import { common, createLowlight } from "lowlight";

const grammars = createLowlight(common);
grammars.registerAlias("java", ["apex"]);

// Tiptap and the public renderer both use Auto for a missing language.
// Compare grammars on a sample so long listings only get one full pass.
export const lowlight = {
  ...grammars,
  /** @param {string} source */
  highlightAuto(source) {
    const sample = source.slice(0, 2048);
    const result = grammars.highlightAuto(sample);
    const language = result.data?.language;
    if (!language) return grammars.highlight("plaintext", source);
    return sample === source ? result : grammars.highlight(language, source);
  },
};
