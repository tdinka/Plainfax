// Structured data (schema.org JSON-LD) so search engines and AI assistants can read what a page
// is about. Keep it true to the page: only describe what the visitor can see there.
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so text in the data can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
