import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { testImports, testProviders } from '../testing/test-providers';
import { ExploreContainerComponentModule } from '../explore-container/explore-container.module';

import { Tab3Page } from './tab3.page';
import { AdConsentService } from '../services/ad-consent.service';

describe('Tab3Page', () => {
  let component: Tab3Page;
  let fixture: ComponentFixture<Tab3Page>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [Tab3Page],
      imports: [...testImports, FormsModule, ExploreContainerComponentModule],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Tab3Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const buttons = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('ion-header ion-button'));
  const labels = () => buttons().map(b => b.textContent.trim());

  it('offers Privacy Choices only where it is required, and opens the consent options', () => {
    expect(labels()).toEqual(['Privacy Policy']);
    const consent = TestBed.inject(AdConsentService);
    const open = spyOn(consent, 'showPrivacyOptions').and.resolveTo();
    consent.privacyOptionsRequired = true;
    fixture.detectChanges();
    expect(labels()).toEqual(['Privacy Choices', 'Privacy Policy']);
    buttons()[0].click();
    expect(open).toHaveBeenCalled();
  });
});
