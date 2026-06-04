import { Injectable } from '@angular/core';
import { ArbDocument, CsvColumn, CsvTable, MergedRow, MergedTable } from '../models/conversion.models';

@Injectable({ providedIn: 'root' })
export class ArbMergeService {
  buildMergedTable(documents: ArbDocument[]): MergedTable {
    const columns = this.buildColumns(documents);
    const orderedKeys = this.buildOrderedKeys(documents);

    const rows: MergedRow[] = orderedKeys.map((key) => {
      const valuesBySourceId: Record<string, string> = {};

      for (const document of documents) {
        valuesBySourceId[document.sourceId] = document.translations[key] ?? '';
      }

      return { key, valuesBySourceId };
    });

    return { columns, rows };
  }

  toCsvTable(mergedTable: MergedTable): CsvTable {
    const headers = ['Key', ...mergedTable.columns.map((column) => column.header)];
    const rows = mergedTable.rows.map((row) => [
      row.key,
      ...mergedTable.columns.map((column) => row.valuesBySourceId[column.sourceId] ?? ''),
    ]);

    return { headers, rows };
  }

  applyCsvTable(baseDocuments: ArbDocument[], csvTable: CsvTable): ArbDocument[] {
    const headerToIndex = new Map<string, number>();
    csvTable.headers.forEach((header, index) => headerToIndex.set(header, index));

    const columns = this.buildColumns(baseDocuments);
    for (const column of columns) {
      if (!headerToIndex.has(column.header)) {
        throw new Error(`CSV is missing required column "${column.header}".`);
      }
    }

    const csvValuesByKey = new Map<string, string[]>();
    for (const row of csvTable.rows) {
      const key = row[0]?.trim();
      if (!key) {
        continue;
      }
      csvValuesByKey.set(key, row);
    }

    return baseDocuments.map((document) => {
      const sourceColumn = columns.find((column) => column.sourceId === document.sourceId);
      if (!sourceColumn) {
        return document;
      }

      const columnIndex = headerToIndex.get(sourceColumn.header);
      if (columnIndex === undefined) {
        return document;
      }

      const existingKeys = new Set(document.translationOrder);
      const appendedKeys: string[] = [];
      const nextTranslations: Record<string, string> = { ...document.translations };

      for (const [key, row] of csvValuesByKey.entries()) {
        const cellValue = row[columnIndex] ?? '';
        nextTranslations[key] = cellValue;

        if (!existingKeys.has(key)) {
          appendedKeys.push(key);
          existingKeys.add(key);
        }
      }

      return {
        ...document,
        translations: nextTranslations,
        translationOrder: [...document.translationOrder, ...appendedKeys],
      };
    });
  }

  private buildOrderedKeys(documents: ArbDocument[]): string[] {
    const seen = new Set<string>();
    const orderedKeys: string[] = [];

    for (const document of documents) {
      for (const key of document.translationOrder) {
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        orderedKeys.push(key);
      }
    }

    return orderedKeys;
  }

  private buildColumns(documents: ArbDocument[]): CsvColumn[] {
    const orderedDocuments = [...documents].sort((left, right) => {
      const leftIsEnglish = this.isEnglishDocument(left);
      const rightIsEnglish = this.isEnglishDocument(right);

      if (leftIsEnglish === rightIsEnglish) {
        return 0;
      }

      return leftIsEnglish ? -1 : 1;
    });

    return orderedDocuments.map((document) => ({
      sourceId: document.sourceId,
      header: this.buildHeader(document),
      fileName: document.fileName,
      locale: document.locale,
    }));
  }

  private buildHeader(document: ArbDocument): string {
    if (document.locale) {
      const normalizedLocale = document.locale.toLowerCase();
      const languageCode = normalizedLocale.split(/[-_]/)[0] ?? normalizedLocale;
      const languageName = new Intl.DisplayNames(['en'], { type: 'language' }).of(languageCode);
      if (languageName) {
        return languageName;
      }

      return normalizedLocale.toUpperCase();
    }

    return document.fileName;
  }

  private isEnglishDocument(document: ArbDocument): boolean {
    if (document.locale?.toLowerCase() === 'en') {
      return true;
    }

    return /(?:^|[_-])en\.arb$/i.test(document.fileName);
  }
}
