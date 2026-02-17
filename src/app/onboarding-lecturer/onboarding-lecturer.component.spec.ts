import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OnboardingLecturerComponent } from './onboarding-lecturer.component';

describe('OnboardingLecturerComponent', () => {
  let component: OnboardingLecturerComponent;
  let fixture: ComponentFixture<OnboardingLecturerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OnboardingLecturerComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(OnboardingLecturerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
