import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { testImports, testProviders } from '../testing/test-providers';
import { ExploreContainerComponentModule } from '../explore-container/explore-container.module';

import { Tab2Page } from './tab2.page';
import { CurrentChemService } from '../services/current-chem.service';
import { ethanol3d } from '../testing/structures';

describe('Tab2Page', () => {
  let component: Tab2Page;
  let fixture: ComponentFixture<Tab2Page>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [Tab2Page],
      imports: [...testImports, FormsModule, ExploreContainerComponentModule],
      providers: testProviders
    });

    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // stop NGL's render loop
  afterEach(() => component.stage?.dispose());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('says when a file has no 3D view', async () => {
    TestBed.inject(CurrentChemService).setFile(
      { name: 'mine', fileName: 'mine.smi', formula: 'C2H6O', smiles: 'CCO', sdf3d: null, count: 1 });
    await component.refreshView();
    expect(component.unavailable).toContain('3D view not available');
    expect(component.rendered).toBeFalse();
  });

  it('renders a 3D file and captures an image that is not blank', async () => {
    const stage = document.getElementById('threed');
    stage.style.width = stage.style.height = '300px';
    component.stage.handleResize();
    TestBed.inject(CurrentChemService).setFile(
      { name: 'e', fileName: 'e.mol', formula: 'C2H6O', smiles: 'CCO', sdf3d: ethanol3d + '$$$$\n', count: 1 });
    await component.refreshView();
    expect(component.rendered).toBeTrue();
    expect(await component.captureView('Ethanol')).not.toBeNull();
  });
});
