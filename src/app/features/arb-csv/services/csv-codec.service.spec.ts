import { TestBed } from '@angular/core/testing';
import { CsvCodecService } from './csv-codec.service';

describe('CsvCodecService', () => {
  let service: CsvCodecService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CsvCodecService);
  });

  it('round trips quoted and multiline values', () => {
    const csv = service.encode(
      {
        headers: ['Key', 'English'],
        rows: [['welcome', 'Hello, "world"\nNext line']],
      },
      false,
    );

    const parsed = service.decode(csv);
    expect(parsed.headers).toEqual(['Key', 'English']);
    expect(parsed.rows[0][1]).toBe('Hello, "world"\nNext line');
  });

  it('accepts bom prefixed csv', () => {
    const parsed = service.decode('\uFEFFKey,English\nhello,Hi');
    expect(parsed.rows[0][0]).toBe('hello');
    expect(parsed.rows[0][1]).toBe('Hi');
  });

  it('throws when key column is missing', () => {
    expect(() => service.decode('id,English\nhello,Hi')).toThrowError('CSV must start with a "Key" column.');
  });
});
