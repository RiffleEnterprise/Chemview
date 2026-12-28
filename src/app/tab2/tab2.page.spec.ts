import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { testImports, testProviders } from '../testing/test-providers';
import { ExploreContainerComponentModule } from '../explore-container/explore-container.module';

import { Tab2Page } from './tab2.page';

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
});
