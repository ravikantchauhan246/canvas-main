export function JsonLd({ data }: { data: object }) {
  // Keep author-supplied text from closing the script element.
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
