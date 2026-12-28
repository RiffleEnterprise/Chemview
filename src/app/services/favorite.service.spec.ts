import { TestBed } from '@angular/core/testing';
import { testImports, testProviders } from '../testing/test-providers';

import { FavoriteService } from './favorite.service';

describe('FavoriteService', () => {
  let service: FavoriteService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: testImports, providers: testProviders });
    service = TestBed.inject(FavoriteService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('adds a favorite once and removes it', async () => {
    await service.init();
    await service.loadData();
    service.removeFavorite('Water');
    service.addFavorite('Water');
    service.addFavorite('Water');
    expect(service.getFavorites().filter(f => f === 'Water').length).toBe(1);
    service.removeFavorite('Water');
    expect(service.favoritesContains('Water')).toBeFalse();
  });
});
