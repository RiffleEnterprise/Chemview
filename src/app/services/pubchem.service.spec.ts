import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { PubchemService } from './pubchem.service';

describe('PubchemService', () => {
  let service: PubchemService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: testImports, providers: testProviders });
    service = TestBed.inject(PubchemService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('builds the SDF link for NGL', () => {
    expect(service.getSDFLink('Water'))
      .toBe('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/Water/sdf');
  });

  it('reads the molecular formula from the PubChem response', async () => {
    const result = service.getMolecularFormula('Water');
    const props = [];
    props[16] = { value: { sval: 'H2O' } };
    TestBed.inject(HttpTestingController)
      .expectOne('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/Water/json')
      .flush({ PC_Compounds: [{ props }] });
    expect(await result).toBe('H2O');
  });
});
