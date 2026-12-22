import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";
import { ReviewSubmitComponent } from "./review-submit.component";
import { BaseComponent } from "src/app/utils-components/base/base.component";
import { DataService } from "src/app/services/data.service";
import { KeycloakService } from "src/app/services/keycloak.service";
import { Router } from "@angular/router";
import { MockDataService, MockRouter, MockCaptchaDataService } from "../../MockClasses";
import { CaptchaDataService } from "src/app/services/captcha-data.service";
import { CaptchaComponent } from "src/app/utils-components/captcha/captcha.component";
import { FontAwesomeModule } from "@fortawesome/angular-fontawesome";
import { of, throwError } from "rxjs";

class ReviewDataService extends MockDataService {
  saveAuthToken = jasmine.createSpy("saveAuthToken");
}

describe("ReviewSubmitComponent", () => {
  let component: ReviewSubmitComponent;
  let fixture: ComponentFixture<ReviewSubmitComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ReviewSubmitComponent, BaseComponent, CaptchaComponent],
      imports: [FontAwesomeModule],
      providers: [
        { provide: DataService, useClass: ReviewDataService },
        { provide: KeycloakService, useValue: { isAuthenticated: () => false } },
        { provide: Router, useClass: MockRouter },
        { provide: CaptchaDataService, useClass: MockCaptchaDataService },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ReviewSubmitComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should submit the request", () => {
    const dataService = TestBed.inject(DataService);

    spyOn(dataService, "submitRequest").and.returnValue(of({ body: { id: 12345 } }));
    component.onValidToken("test-token");
    component.doContinue();
    expect(dataService.submitRequest).toHaveBeenCalledTimes(1);
    expect(component.foiRequest.requestData.requestId).toBe(12345);
    expect(dataService.saveAuthToken).toHaveBeenCalledWith("test-token");
    expect(component).toBeTruthy();
  });

  it("should handle a submit error", () => {
    const dataService = TestBed.inject(DataService);

    spyOn(dataService, "submitRequest").and.returnValue(throwError(() => ({ status: 500 })));
    spyOn(window, "alert");
    component.onValidToken("test-token");
    component.doContinue();
    expect(dataService.submitRequest).toHaveBeenCalledTimes(1);
    expect(window.alert).toHaveBeenCalledWith(
      "Temporarily unable to submit your request. Please try again in a few minutes."
    );
    expect(component).toBeTruthy();
  });
});
