import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ArbCsvFacadeService } from './services/arb-csv-facade.service';

@Component({
  selector: 'app-arb-csv-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './arb-csv-page.html',
  styleUrl: './arb-csv-page.scss',
})
export class ArbCsvPageComponent {
  private readonly facade = inject(ArbCsvFacadeService);

  readonly sourceCount = this.facade.sourceCount;
  readonly mergedTable = this.facade.mergedTable;
  readonly canDownloadCsv = this.facade.canDownloadCsv;
  readonly canExportArbZip = this.facade.canExportArbZip;
  readonly csvImported = this.facade.csvImported;
  readonly statusMessage = this.facade.statusMessage;
  readonly errorMessages = this.facade.errorMessages;
  readonly previewRows = computed(() => this.mergedTable()?.rows.slice(0, 8) ?? []);

  async onArbFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    await this.facade.loadArbFiles(input.files);
    input.value = '';
  }

  async onCsvFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    await this.facade.importCsvFile(input.files);
    input.value = '';
  }

  onDownloadCsv(): void {
    this.facade.downloadMergedCsv();
  }

  async onExportArbZip(): Promise<void> {
    await this.facade.exportArbZip();
  }
}
