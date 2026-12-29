import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { PubchemService } from '../services/pubchem.service';
import { CurrentChemService } from '../services/current-chem.service';
import { testImports, testProviders } from '../testing/test-providers';
import { ExploreContainerComponentModule } from '../explore-container/explore-container.module';

import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [Tab1Page],
      imports: [...testImports, FormsModule, ExploreContainerComponentModule],
      providers: [
        ...testProviders,
        // ngOnInit draws asynchronously; keep it from requesting PubChem after teardown
        { provide: PubchemService, useValue: { getSmiles: () => new Promise(() => {}) } },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Tab1Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('draws an opened file locally and can share that drawing', async () => {
    await component.ngOnInit();
    TestBed.inject(CurrentChemService).setFile(
      { name: 'mine', fileName: 'mine.smi', formula: 'C2H6O', smiles: 'CCO', sdf3d: null, count: 2 });
    await component.refreshView();
    expect(component.notice).toBe('From file mine.smi (structure 1 of 2)');
    expect(component.unavailable).toBe('');
    expect(component.rendered).toBeTrue();
    expect(await component.captureView('mine')).not.toBeNull();
  });
});
