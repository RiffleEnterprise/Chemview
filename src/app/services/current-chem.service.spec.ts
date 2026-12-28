import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { CurrentChemService } from './current-chem.service';

describe('CurrentChemService', () => {
  let service: CurrentChemService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: testImports, providers: testProviders });
    service = TestBed.inject(CurrentChemService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
