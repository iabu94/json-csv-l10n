import { computed, Injectable, signal } from '@angular/core';
import JSZip from 'jszip';
import { ArbDocument, MergedTable } from '../models/conversion.models';
import { ArbCodecService } from './arb-codec.service';
import { ArbMergeService } from './arb-merge.service';
import { CsvCodecService } from './csv-codec.service';

@Injectable({ providedIn: 'root' })
export class ArbCsvFacadeService {
  private readonly sourceDocuments = signal<ArbDocument[]>([]);
  private readonly mergedTableState = signal<MergedTable | null>(null);
  private readonly csvImportedState = signal(false);
  private readonly statusMessageState = signal('Upload one or more ARB files to generate CSV.');
  private readonly errorMessagesState = signal<string[]>([]);

  readonly sourceCount = computed(() => this.sourceDocuments().length);
  readonly mergedTable = computed(() => this.mergedTableState());
  readonly canDownloadCsv = computed(() => this.sourceCount() > 0 && this.mergedTableState() !== null);
  readonly canExportArbZip = computed(() => this.sourceCount() > 0 && this.csvImportedState());
  readonly csvImported = computed(() => this.csvImportedState());
  readonly statusMessage = computed(() => this.statusMessageState());
  readonly errorMessages = computed(() => this.errorMessagesState());

  constructor(
    private readonly arbCodecService: ArbCodecService,
    private readonly csvCodecService: CsvCodecService,
    private readonly arbMergeService: ArbMergeService,
  ) {}

  async loadArbFiles(fileList: FileList | null): Promise<void> {
    if (!fileList || fileList.length === 0) {
      this.errorMessagesState.set(['No ARB files selected.']);
      return;
    }

    this.errorMessagesState.set([]);
    this.csvImportedState.set(false);

    const files = Array.from(fileList);
    const invalidFiles = files.filter((file) => !file.name.endsWith('.arb'));
    if (invalidFiles.length > 0) {
      this.errorMessagesState.set([
        `Only .arb files are supported. Invalid files: ${invalidFiles.map((file) => file.name).join(', ')}`,
      ]);
      return;
    }

    try {
      const documents = await Promise.all(
        files.map(async (file, index) => {
          const text = await file.text();
          const sourceId = `${file.name}#${index}`;
          return this.arbCodecService.parseArb(text, file.name, sourceId);
        }),
      );

      if (!documents.some((document) => this.isEnglishDocument(document))) {
        this.errorMessagesState.set([
          'An English ARB file is required. Include a file like app_en.arb (or @@locale set to en).',
        ]);
        return;
      }

      this.sourceDocuments.set(documents);
      this.mergedTableState.set(this.arbMergeService.buildMergedTable(documents));
      this.statusMessageState.set(`Loaded ${documents.length} ARB file(s). Download CSV and send it for translation.`);
    } catch (error) {
      this.errorMessagesState.set([this.getMessage(error)]);
    }
  }

  downloadMergedCsv(): void {
    const mergedTable = this.mergedTableState();
    if (!mergedTable) {
      this.errorMessagesState.set(['Load ARB files first.']);
      return;
    }

    this.errorMessagesState.set([]);
    const csvTable = this.arbMergeService.toCsvTable(mergedTable);
    const csvContent = this.csvCodecService.encode(csvTable, true);
    this.downloadText('translations.csv', csvContent, 'text/csv;charset=utf-8');
    this.statusMessageState.set('CSV downloaded. Share it with translators and re-upload the edited file.');
  }

  async importCsvFile(fileList: FileList | null): Promise<void> {
    if (!fileList || fileList.length === 0) {
      this.errorMessagesState.set(['No CSV file selected.']);
      return;
    }

    if (this.sourceDocuments().length === 0) {
      this.errorMessagesState.set(['Upload ARB files first so metadata can be preserved.']);
      return;
    }

    const file = fileList[0];
    if (!file.name.endsWith('.csv')) {
      this.errorMessagesState.set(['Only .csv files are supported for import.']);
      return;
    }

    try {
      this.errorMessagesState.set([]);
      const text = await file.text();
      const csvTable = this.csvCodecService.decode(text);
      const updatedDocuments = this.arbMergeService.applyCsvTable(this.sourceDocuments(), csvTable);
      this.sourceDocuments.set(updatedDocuments);
      this.mergedTableState.set(this.arbMergeService.buildMergedTable(updatedDocuments));
      this.csvImportedState.set(true);
      this.statusMessageState.set('CSV imported. You can now export translated ARB files as ZIP.');
    } catch (error) {
      this.errorMessagesState.set([this.getMessage(error)]);
    }
  }

  async exportArbZip(): Promise<void> {
    if (!this.canExportArbZip()) {
      this.errorMessagesState.set(['Import the edited CSV before exporting ARB files.']);
      return;
    }

    this.errorMessagesState.set([]);

    const documents = this.sourceDocuments();
    const generatedFiles = this.arbCodecService.serializeArbFiles(documents);
    const zip = new JSZip();

    for (const file of generatedFiles) {
      zip.file(file.fileName, file.jsonText);
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    this.downloadBlob('translated-arb-files.zip', blob);
    this.statusMessageState.set('ZIP exported. Replace your project ARB files with the translated versions.');
  }

  private downloadText(fileName: string, content: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    this.downloadBlob(fileName, blob);
  }

  private downloadBlob(fileName: string, blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private getMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'An unexpected error occurred.';
  }

  private isEnglishDocument(document: ArbDocument): boolean {
    if (document.locale?.toLowerCase() === 'en') {
      return true;
    }

    return /(?:^|[_-])en\.arb$/i.test(document.fileName);
  }
}
