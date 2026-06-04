import { TestBed } from '@angular/core/testing';
import { ArbCodecService } from './arb-codec.service';

describe('ArbCodecService', () => {
  let service: ArbCodecService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArbCodecService);
  });

  it('parses translations and metadata', () => {
    const doc = service.parseArb(
      JSON.stringify({
        '@@locale': 'en',
        hello: 'Hello',
        '@hello': { description: 'Greeting' },
      }),
      'app_en.arb',
      'source-1',
    );

    expect(doc.locale).toBe('en');
    expect(doc.translations['hello']).toBe('Hello');
    expect(doc.metadataByKey['hello']).toEqual({ description: 'Greeting' });
    expect(doc.globalMetadata['@@locale']).toBe('en');
  });

  it('serializes with metadata and newline', () => {
    const doc = service.parseArb(
      JSON.stringify({
        '@@locale': 'ar',
        welcome: 'اهلا',
        '@welcome': { description: 'Welcome message' },
      }),
      'app_ar.arb',
      'source-1',
    );

    const serialized = service.serializeArb(doc);
    const parsed = JSON.parse(serialized) as Record<string, unknown>;

    expect(parsed['@@locale']).toBe('ar');
    expect(parsed['welcome']).toBe('اهلا');
    expect(parsed['@welcome']).toEqual({ description: 'Welcome message' });
    expect(serialized.endsWith('\n')).toBe(true);
  });

  it('throws for invalid json', () => {
    expect(() => service.parseArb('{broken', 'app_en.arb', 'source-1')).toThrowError(
      'app_en.arb is not valid JSON.',
    );
  });
});
