import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { CurrentChemService } from './current-chem.service';
import { OfflineStoreService } from './offline-store.service';
import { PubchemService } from './pubchem.service';
import { withHandledRejections } from '../testing/handled-rejections';

describe('CurrentChemService', () => {
  let service: CurrentChemService;
  let pubchem: jasmine.SpyObj<PubchemService>;
  let offline: jasmine.SpyObj<OfflineStoreService>;

  beforeEach(() => {
    pubchem = jasmine.createSpyObj('PubchemService', ['getMolecularFormula']);
    offline = jasmine.createSpyObj('OfflineStoreService', ['get']);
    offline.get.and.resolveTo(null);
    TestBed.configureTestingModule({
      imports: testImports,
      providers: [
        ...testProviders,
        { provide: PubchemService, useValue: pubchem },
        { provide: OfflineStoreService, useValue: offline },
      ],
    });
    service = TestBed.inject(CurrentChemService);
  });

  it('uses the saved copy without asking PubChem', async () => {
    offline.get.and.resolveTo({ smiles: 'O', formula: 'H2O', sdf: '', is3d: true });
    await service.setName('wATER');
    expect(service.getName()).toBe('Water');
    expect(service.getFormula()).toBe('H2O');
    expect(pubchem.getMolecularFormula).not.toHaveBeenCalled();
  });

  it('keeps the current chemical when a lookup fails', async () => {
    await withHandledRejections(async () => {
      pubchem.getMolecularFormula.and.rejectWith(new Error('not found'));
      await expectAsync(service.setName('nope')).toBeRejected();
      expect(service.getName()).toBe('Methane');
    });
  });

  it('does not let a slow lookup replace a file opened after it', async () => {
    pubchem.getMolecularFormula.and.resolveTo('H2O');
    const lookup = service.setName('water');
    service.setFile({ name: 'mine', fileName: 'mine.smi', formula: 'CH4', smiles: 'C', sdf3d: null, count: 1 });
    await lookup;
    expect(service.getName()).toBe('mine');
    expect(service.file).not.toBeNull();
  });
});
