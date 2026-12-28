import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { testImports, testProviders } from '../../testing/test-providers';

import { TwodSettingsPage } from './twod-settings.page';

describe('TwodSettingsPage', () => {
  let component: TwodSettingsPage;
  let fixture: ComponentFixture<TwodSettingsPage>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ TwodSettingsPage ],
      imports: [...testImports, FormsModule],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(TwodSettingsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
