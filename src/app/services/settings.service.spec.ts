import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  let service: SettingsService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: testImports, providers: testProviders });
    service = TestBed.inject(SettingsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
