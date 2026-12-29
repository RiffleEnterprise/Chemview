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

  it('builds an encoded link to the compound page', () => {
    expect(service.getPageLink('Acetic acid'))
      .toBe('https://pubchem.ncbi.nlm.nih.gov/compound/Acetic%20acid');
  });

  it('falls back to the flat structure when there is no 3D one', async () => {
    const url = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/Salt/sdf';
    const http = TestBed.inject(HttpTestingController);
    const result = service.getStructure3d('Salt');
    http.expectOne(url + '?record_type=3d').flush('', { status: 404, statusText: 'Not Found' });
    await new Promise(resolve => setTimeout(resolve));
    http.expectOne(url).flush('flat');
    expect(await result).toEqual({ sdf: 'flat', is3d: false });
  });

  it('reads the molecular formula from the PubChem response', async () => {
    const result = service.getMolecularFormula('Water');
    const props = [{ urn: { label: 'Molecular Formula' }, value: { sval: 'H2O' } }];
    TestBed.inject(HttpTestingController)
      .expectOne('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/Water/json')
      .flush({ PC_Compounds: [{ props }] });
    expect(await result).toBe('H2O');
  });
});
