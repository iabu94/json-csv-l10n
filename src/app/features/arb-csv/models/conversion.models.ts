export interface ArbDocument {
  sourceId: string;
  fileName: string;
  locale: string | null;
  translations: Record<string, string>;
  translationOrder: string[];
  metadataByKey: Record<string, unknown>;
  globalMetadata: Record<string, unknown>;
}

export interface CsvColumn {
  sourceId: string;
  header: string;
  fileName: string;
  locale: string | null;
}

export interface MergedRow {
  key: string;
  valuesBySourceId: Record<string, string>;
}

export interface MergedTable {
  columns: CsvColumn[];
  rows: MergedRow[];
}

export interface CsvTable {
  headers: string[];
  rows: string[][];
}

export interface GeneratedArbFile {
  fileName: string;
  jsonText: string;
}
