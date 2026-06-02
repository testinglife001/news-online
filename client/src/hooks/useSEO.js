import { useMemo } from "react";
import { buildPageMeta } from "../utils/metaBuilder";
import { buildArticleSchema } from "../utils/schemaBuilder";

export default function useSEO(doc = {}) {
  return useMemo(
    () => ({
      metadata: buildPageMeta(doc),
      schema: doc.schemaJson || doc.schema_json || buildArticleSchema(doc),
    }),
    [doc]
  );
}
