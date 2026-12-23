import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { PaymentCompleteComponent } from "./payment-complete.component";
import { ActivatedRoute, Router } from "@angular/router";
import { FontAwesomeModule } from "@fortawesome/angular-fontawesome";
import { UtilsComponentsModule } from "src/app/utils-components/utils-components.module";
import { DataService } from "src/app/services/data.service";
import { MockDataService, MockRouter } from "../../MockClasses";
import { delay, of } from "rxjs";

class PaymentCompleteDataService extends MockDataService {
  getAuthToken() {
    return "test-token";
  }

  updateTransaction() {
    // The payment response arrives after ngOnInit has read the saved token.
    return of({ status: "PAID" }).pipe(delay(0));
  }

  submitRequest() {
    return of({ body: { EmailSuccess: true } });
  }
}

describe("PaymentCompleteComponent", () => {
  let component: PaymentCompleteComponent;
  let fixture: ComponentFixture<PaymentCompleteComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [PaymentCompleteComponent],
      imports: [UtilsComponentsModule, FontAwesomeModule],
      providers: [
        { provide: DataService, useClass: PaymentCompleteDataService },
        { provide: Router, useClass: MockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ paymentId: "payment-1", requestId: "request-1" }),
            queryParams: of({ pbcTxnNumber: "txn-1", trnAmount: "10.00" }),
          },
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PaymentCompleteComponent);
    component = fixture.componentInstance;
    spyOn(TestBed.inject(DataService), "submitRequest").and.callThrough();
    fixture.detectChanges();
  });

  it("should create", async () => {
    await fixture.whenStable();
    expect(component).toBeTruthy();
    expect(component.paymentSuccess).toBe(true);
    expect(TestBed.inject(DataService).submitRequest).toHaveBeenCalledWith("test-token", null, component.foiRequest, true);
    expect(component.foiRequest.requestData.requestId).toBe("request-1");
    expect(component.foiRequest.requestData.paymentInfo.transactionNumber).toBe("txn-1");
  });
});
