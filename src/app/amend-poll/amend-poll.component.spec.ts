import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AmendPollComponent } from './amend-poll.component';

describe('AmendPollComponent', () => {
  let component: AmendPollComponent;
  let fixture: ComponentFixture<AmendPollComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AmendPollComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AmendPollComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
