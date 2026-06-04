import { Injectable } from '@angular/core';
import { ArbDocument, GeneratedArbFile } from '../models/conversion.models';

@Injectable({ providedIn: 'root' })
export class ArbCodecService {
  parseArb(content: string, fileName: string, sourceId: string): ArbDocument {
    let parsed: unknown;

    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error(`${fileName} is not valid JSON.`);
    }

    if (!this.isRecord(parsed)) {
      throw new Error(`${fileName} must contain a JSON object.`);
    }

    const translations: Record<string, string> = {};
    const translationOrder: string[] = [];
    const metadataByKey: Record<string, unknown> = {};
    const globalMetadata: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(parsed)) {
      if (key.startsWith('@')) {
        globalMetadata[key] = value;
        continue;
      }

      if (typeof value !== 'string') {
        throw new Error(`${fileName} has non-string value for key "${key}".`);
      }

      translations[key] = value;
      translationOrder.push(key);
    }

    for (const [key, value] of Object.entries(parsed)) {
      if (!key.startsWith('@') || key.startsWith('@@')) {
        continue;
      }

      const baseKey = key.slice(1);
      if (!translationOrder.includes(baseKey)) {
        continue;
      }

      metadataByKey[baseKey] = value;
    }

    const locale = this.extractLocale(globalMetadata, fileName);

    return {
      sourceId,
      fileName,
      locale,
      translations,
      translationOrder,
      metadataByKey,
      globalMetadata,
    };
  }

  serializeArbFiles(documents: ArbDocument[]): GeneratedArbFile[] {
    return documents.map((document) => ({
      fileName: document.fileName,
      jsonText: this.serializeArb(document),
    }));
  }

  serializeArb(document: ArbDocument): string {
    const output: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(document.globalMetadata)) {
      if (key.startsWith('@@')) {
        output[key] = value;
      }
    }

    for (const key of document.translationOrder) {
      output[key] = document.translations[key] ?? '';
      const metadata = document.metadataByKey[key];
      if (metadata !== undefined) {
        output[`@${key}`] = metadata;
      }
    }

    for (const [key, value] of Object.entries(document.globalMetadata)) {
      if (!key.startsWith('@@') && key.startsWith('@')) {
        const baseKey = key.slice(1);
        if (!document.translationOrder.includes(baseKey)) {
          output[key] = value;
        }
      }
    }

    return `${JSON.stringify(output, null, 2)}\n`;
  }

  private extractLocale(globalMetadata: Record<string, unknown>, fileName: string): string | null {
    const localeValue = globalMetadata['@@locale'];
    if (typeof localeValue === 'string' && localeValue.trim().length > 0) {
      return localeValue;
    }

    const match = fileName.match(/_([a-zA-Z0-9_\-]+)\.arb$/);
    return match?.[1] ?? null;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
