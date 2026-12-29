import { TestBed } from '@angular/core/testing';
import { AlertController } from '@ionic/angular/lazy';
import { testImports, testProviders } from '../testing/test-providers';

import { FileOpenService } from './file-open.service';

describe('FileOpenService', () => {
  let service: FileOpenService;
  let create: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: testImports, providers: testProviders });
    create = spyOn(TestBed.inject(AlertController), 'create')
      .and.resolveTo({ present: () => Promise.resolve() } as HTMLIonAlertElement);
    service = TestBed.inject(FileOpenService);
  });

  it('ignores links that are not files', async () => {
    await service.open('https://example.com/a.sdf');
    expect(create).not.toHaveBeenCalled();
  });

  it('alerts for a file type it cannot read', async () => {
    await service.open('file:///tmp/photo.png');
    expect(create.calls.mostRecent().args[0].message).toContain('.sdf');
  });
});
