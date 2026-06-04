import { TestBed } from '@angular/core/testing';
import { ArbCsvFacadeService } from './arb-csv-facade.service';

describe('ArbCsvFacadeService', () => {
  let service: ArbCsvFacadeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArbCsvFacadeService);
  });

  it('loads arb files and enables csv download', async () => {
    const file = new File([
      JSON.stringify({ '@@locale': 'en', hello: 'Hello' }),
    ], 'app_en.arb', { type: 'application/json' });

    await service.loadArbFiles(toFileList([file]));

    expect(service.sourceCount()).toBe(1);
    expect(service.canDownloadCsv()).toBe(true);
    expect(service.errorMessages()).toEqual([]);
  });

  it('requires arb files before csv import', async () => {
    const csv = new File(['Key,English\nhello,Hello'], 'translations.csv', {
      type: 'text/csv',
    });

    await service.importCsvFile(toFileList([csv]));

    expect(service.errorMessages()).toContain('Upload ARB files first so metadata can be preserved.');
  });

  it('requires at least one english arb file', async () => {
    const arFile = new File([
      JSON.stringify({ '@@locale': 'ar', hello: 'مرحبا' }),
    ], 'app_ar.arb', { type: 'application/json' });

    await service.loadArbFiles(toFileList([arFile]));

    expect(service.sourceCount()).toBe(0);
    expect(service.errorMessages()).toContain(
      'An English ARB file is required. Include a file like app_en.arb (or @@locale set to en).',
    );
  });
});

function toFileList(files: File[]): FileList {
  const list = {
    ...files,
    length: files.length,
    item: (index: number) => files[index] ?? null,
    [Symbol.iterator]: function* iterator() {
      for (const file of files) {
        yield file;
      }
    },
  };

  return list as unknown as FileList;
}
