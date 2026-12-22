import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { PaymentComponent } from "./payment.component";
import { Router } from "@angular/router";
import { FontAwesomeModule } from "@fortawesome/angular-fontawesome";
import { UtilsComponentsModule } from "src/app/utils-components/utils-components.module";
import { DataService } from "src/app/services/data.service";
import { MockDataService, MockRouter } from "../../MockClasses";
import { of } from "rxjs";

class PaymentDataService extends MockDataService {
  getFeeDetails() {
    return of({ total: 10 });
  }
}

describe("PaymentComponent", () => {
  let component: PaymentComponent;
  let fixture: ComponentFixture<PaymentComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [PaymentComponent],
      imports: [UtilsComponentsModule, FontAwesomeModule],
      providers: [
        { provide: DataService, useClass: PaymentDataService },
        { provide: Router, useClass: MockRouter },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PaymentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
    expect(component.isBusy).toBe(false);
    expect(component.fee).toBe(10);
  });
});
