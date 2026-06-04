import { Injectable } from '@angular/core';
import { CsvTable } from '../models/conversion.models';

@Injectable({ providedIn: 'root' })
export class CsvCodecService {
  encode(table: CsvTable, includeBom = true): string {
    const lines: string[] = [];
    lines.push(this.encodeRow(table.headers));

    for (const row of table.rows) {
      lines.push(this.encodeRow(row));
    }

    const csv = lines.join('\n');
    return includeBom ? `\uFEFF${csv}` : csv;
  }

  decode(content: string): CsvTable {
    const sanitized = content.startsWith('\uFEFF') ? content.slice(1) : content;
    const rows = this.parseRows(sanitized);

    if (rows.length === 0) {
      throw new Error('CSV is empty.');
    }

    const headers = rows[0];
    if (headers.length === 0 || headers[0].trim().toLowerCase() !== 'key') {
      throw new Error('CSV must start with a "Key" column.');
    }

    const dataRows = rows.slice(1).map((row) => this.normalizeRow(row, headers.length));
    return { headers, rows: dataRows };
  }

  private encodeRow(values: string[]): string {
    return values
      .map((value) => {
        const escaped = value.replaceAll('"', '""');
        if (/[",\n\r]/.test(value)) {
          return `"${escaped}"`;
        }

        return escaped;
      })
      .join(',');
  }

  private parseRows(content: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;

    for (let index = 0; index < content.length; index += 1) {
      const char = content[index];
      const nextChar = content[index + 1];

      if (inQuotes) {
        if (char === '"' && nextChar === '"') {
          field += '"';
          index += 1;
          continue;
        }

        if (char === '"') {
          inQuotes = false;
          continue;
        }

        field += char;
        continue;
      }

      if (char === '"') {
        inQuotes = true;
        continue;
      }

      if (char === ',') {
        row.push(field);
        field = '';
        continue;
      }

      if (char === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        continue;
      }

      if (char === '\r') {
        continue;
      }

      field += char;
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows.filter((currentRow) => currentRow.some((value) => value.length > 0));
  }

  private normalizeRow(row: string[], expectedLength: number): string[] {
    if (row.length === expectedLength) {
      return row;
    }

    if (row.length > expectedLength) {
      return row.slice(0, expectedLength);
    }

    const normalized = [...row];
    while (normalized.length < expectedLength) {
      normalized.push('');
    }
    return normalized;
  }
}
