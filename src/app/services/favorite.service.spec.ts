import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { FavoriteService } from './favorite.service';
import { OfflineStoreService } from './offline-store.service';
import { withHandledRejections } from '../testing/handled-rejections';

describe('FavoriteService', () => {
  let service: FavoriteService;
  let offline: jasmine.SpyObj<OfflineStoreService>;

  beforeEach(async () => {
    offline = jasmine.createSpyObj('OfflineStoreService', ['get', 'save', 'remove']);
    offline.get.and.resolveTo(null);
    offline.save.and.resolveTo();
    offline.remove.and.resolveTo();
    TestBed.configureTestingModule({
      imports: testImports,
      providers: [...testProviders, { provide: OfflineStoreService, useValue: offline }],
    });
    service = TestBed.inject(FavoriteService);
    await service.init();
    for (const favorite of [...service.getFavorites()]) {
      service.removeFavorite(favorite);
    }
    offline.remove.calls.reset();
  });

  it('adds a favorite once, saving and deleting its offline copy', () => {
    service.addFavorite('Water');
    service.addFavorite('Water');
    expect(service.getFavorites().filter(f => f === 'Water').length).toBe(1);
    expect(offline.save).toHaveBeenCalledWith('Water');
    service.removeFavorite('Water');
    expect(service.favoritesContains('Water')).toBeFalse();
    expect(offline.remove).toHaveBeenCalledOnceWith('Water');
  });

  it('backfills only favorites without a saved copy, carrying on after failures', async () => {
    await withHandledRejections(async () => {
      service.getFavorites().push('Saved', 'Broken', 'Missing');
      offline.get.and.callFake(async name => name === 'Saved' ? { smiles: 'O', formula: 'H2O', sdf: '', is3d: true } : null);
      offline.save.and.callFake(async name => {
        if (name === 'Broken') {
          throw new Error('not found');
        }
      });
      await service.backfill();
      expect(offline.save.calls.allArgs()).toEqual([['Broken'], ['Missing']]);
      service.getFavorites().length = 0;
    });
  });
});
