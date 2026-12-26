import type { StructuredData as Data } from '@/libraries/utilities/catalog/structured-data';

export interface StructuredDataProps {
  data: Data;
}

/** Tells search engines what a page is about. Nobody sees it. */
function StructuredData({ data }: StructuredDataProps) {
  return (
    <script
      // A text with `</script>` in it would end the element, so no `<` is left in.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll('<', '\\u003c') }}
      type="application/ld+json"
    />
  );
}

StructuredData.displayName = 'StructuredData';

export default StructuredData;
