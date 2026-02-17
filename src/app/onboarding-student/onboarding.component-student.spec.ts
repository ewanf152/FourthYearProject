import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OnboardingStudentComponent } from './onboarding-student.component';

describe('OnboardingComponent', () => {
  let component: OnboardingStudentComponent;
  let fixture: ComponentFixture<OnboardingStudentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OnboardingStudentComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(OnboardingStudentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
