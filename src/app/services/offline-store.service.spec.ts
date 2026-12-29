import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { OfflineStoreService } from './offline-store.service';
import { PubchemService } from './pubchem.service';
import { withHandledRejections } from '../testing/handled-rejections';

describe('OfflineStoreService', () => {
  let service: OfflineStoreService;
  let pubchem: jasmine.SpyObj<PubchemService>;

  beforeEach(() => {
    pubchem = jasmine.createSpyObj('PubchemService', ['getCompound', 'getStructure3d']);
    pubchem.getCompound.and.resolveTo({ smiles: 'O', formula: 'H2O' });
    pubchem.getStructure3d.and.resolveTo({ sdf: 'sdf', is3d: true });
    TestBed.configureTestingModule({
      imports: testImports,
      providers: [...testProviders, { provide: PubchemService, useValue: pubchem }],
    });
    service = TestBed.inject(OfflineStoreService);
  });

  it('saves everything a favorite needs and removes it again', async () => {
    await service.save('Offlinewater');
    expect(await service.get('Offlinewater')).toEqual({ smiles: 'O', formula: 'H2O', sdf: 'sdf', is3d: true });
    await service.remove('Offlinewater');
    expect(await service.get('Offlinewater')).toBeNull();
  });

  it('stores nothing when part of the download fails', async () => {
    await withHandledRejections(async () => {
      pubchem.getStructure3d.and.rejectWith(new Error('offline'));
      await expectAsync(service.save('Partial')).toBeRejected();
      expect(await service.get('Partial')).toBeNull();
    });
  });

  it('does not bring back a favorite removed while downloading', async () => {
    const saving = service.save('Gone');
    await service.remove('Gone');
    await saving;
    expect(await service.get('Gone')).toBeNull();
  });
});
