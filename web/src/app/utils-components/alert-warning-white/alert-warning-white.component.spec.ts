import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';

import { AlertWarningWhiteComponent } from './alert-warning-white.component';
import { UtilsComponentsModule } from '../utils-components.module';

describe('AlertWarningWhiteComponent', () => {
  let component: AlertWarningWhiteComponent;
  let fixture: ComponentFixture<AlertWarningWhiteComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [UtilsComponentsModule],
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AlertWarningWhiteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
