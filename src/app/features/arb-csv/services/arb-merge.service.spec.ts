import { TestBed } from '@angular/core/testing';
import { ArbDocument } from '../models/conversion.models';
import { ArbMergeService } from './arb-merge.service';

describe('ArbMergeService', () => {
  let service: ArbMergeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArbMergeService);
  });

  it('builds a merged table with union keys and stable order', () => {
    const docs: ArbDocument[] = [
      {
        sourceId: 'en',
        fileName: 'app_en.arb',
        locale: 'en',
        translations: { a: 'A', b: 'B' },
        translationOrder: ['a', 'b'],
        metadataByKey: {},
        globalMetadata: { '@@locale': 'en' },
      },
      {
        sourceId: 'fr',
        fileName: 'app_fr.arb',
        locale: 'fr',
        translations: { b: 'B-fr', c: 'C-fr' },
        translationOrder: ['b', 'c'],
        metadataByKey: {},
        globalMetadata: { '@@locale': 'fr' },
      },
    ];

    const merged = service.buildMergedTable(docs);
    expect(merged.columns[0].header).toBe('English');
    expect(merged.columns[1].header).toBe('French');
    expect(merged.rows.map((row) => row.key)).toEqual(['a', 'b', 'c']);
    expect(merged.rows[2].valuesBySourceId['en']).toBe('');
    expect(merged.rows[2].valuesBySourceId['fr']).toBe('C-fr');
  });

  it('applies csv values and appends newly introduced keys', () => {
    const docs: ArbDocument[] = [
      {
        sourceId: 'en',
        fileName: 'app_en.arb',
        locale: 'en',
        translations: { hello: 'Hello' },
        translationOrder: ['hello'],
        metadataByKey: {},
        globalMetadata: { '@@locale': 'en' },
      },
    ];

    const csv = {
      headers: ['Key', 'English'],
      rows: [
        ['hello', 'Hello edited'],
        ['bye', 'Bye'],
      ],
    };

    const updated = service.applyCsvTable(docs, csv);
    expect(updated[0].translations['hello']).toBe('Hello edited');
    expect(updated[0].translations['bye']).toBe('Bye');
    expect(updated[0].translationOrder).toEqual(['hello', 'bye']);
  });
});
