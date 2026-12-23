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
import { NEVER, of, throwError } from "rxjs";

class ReviewDataService extends MockDataService {
  clearState = jasmine.createSpy("clearState");
  saveAuthToken = jasmine.createSpy("saveAuthToken");
}

describe("ReviewSubmitComponent", () => {
  let component: ReviewSubmitComponent;
  let fixture: ComponentFixture<ReviewSubmitComponent>;
  let dataService: DataService;
  let keycloak: jasmine.SpyObj<KeycloakService>;

  beforeEach(waitForAsync(() => {
    keycloak = jasmine.createSpyObj<KeycloakService>("KeycloakService", ["isAuthenticated", "getToken", "logout"]);
    keycloak.isAuthenticated.and.returnValue(false);
    TestBed.configureTestingModule({
      declarations: [ReviewSubmitComponent, BaseComponent, CaptchaComponent],
      imports: [FontAwesomeModule],
      providers: [
        { provide: DataService, useClass: ReviewDataService },
        { provide: KeycloakService, useValue: keycloak },
        { provide: Router, useClass: MockRouter },
        { provide: CaptchaDataService, useClass: MockCaptchaDataService },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ReviewSubmitComponent);
    component = fixture.componentInstance;
    dataService = TestBed.inject(DataService);
    spyOn(window, "alert");
  });

  function signIn() {
    keycloak.isAuthenticated.and.returnValue(true);
    keycloak.getToken.and.returnValue("signed-in-token");
  }

  it("should submit the request", () => {
    fixture.detectChanges();
    spyOn(dataService, "submitRequest").and.returnValue(of({ body: { id: 12345 } }));
    component.onValidToken("test-token");
    component.doContinue();
    expect(dataService.submitRequest).toHaveBeenCalledTimes(1);
    expect(component.foiRequest.requestData.requestId).toBe(12345);
    expect(dataService.saveAuthToken).toHaveBeenCalledWith("test-token");
    expect(component).toBeTruthy();
  });

  for (const status of [500, 503]) {
    it(`requires a new CAPTCHA and keeps the draft after a guest submission returns ${status}`, () => {
      const fetchCaptcha = spyOn(TestBed.inject(CaptchaDataService), "fetchData").and.callThrough();
      const submit = spyOn(dataService, "submitRequest").and.returnValues(
        throwError(() => ({ status })),
        of({ body: { id: 12345 } })
      );
      fixture.detectChanges();
      const draft = component.foiRequest;
      const button: HTMLButtonElement = fixture.nativeElement.querySelector("button.btn-primary");
      expect(button.disabled).toBe(true);
      expect(fetchCaptcha).toHaveBeenCalledTimes(1);

      component.onValidToken("first-token");
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector("captcha")).toBeNull();
      button.click();
      fixture.detectChanges();

      expect(window.alert).toHaveBeenCalledWith(
        "Temporarily unable to submit your request. Please try again in a few minutes."
      );
      expect(component.foiRequest).toBe(draft);
      expect(dataService.clearState).not.toHaveBeenCalled();
      expect(dataService.saveAuthToken).not.toHaveBeenCalled();
      expect(component.authToken).toBe("");
      expect(button.disabled).toBe(true);
      expect(fixture.nativeElement.querySelector("captcha")).not.toBeNull();
      expect(fetchCaptcha).toHaveBeenCalledTimes(2);
      component.doContinue();
      expect(submit).toHaveBeenCalledTimes(1);

      component.onValidToken("fresh-token");
      fixture.detectChanges();
      expect(button.disabled).toBe(false);
      button.click();
      expect(submit).toHaveBeenCalledTimes(2);
      expect(submit.calls.mostRecent().args).toEqual(["fresh-token", component.captchaNonce, draft]);
      expect(dataService.saveAuthToken).toHaveBeenCalledWith("fresh-token");
    });
  }

  it("ignores another submission while the first is pending", () => {
    const submit = spyOn(dataService, "submitRequest").and.returnValue(NEVER);
    fixture.detectChanges();
    component.onValidToken("test-token");
    component.doContinue();
    component.doContinue();
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("lets a signed-in applicant retry without a CAPTCHA after a temporary error", () => {
    signIn();
    const fetchCaptcha = spyOn(TestBed.inject(CaptchaDataService), "fetchData").and.callThrough();
    const submit = spyOn(dataService, "submitRequest").and.returnValues(
      throwError(() => ({ status: 503 })),
      of({ body: { id: 12345 } })
    );
    fixture.detectChanges();
    component.doContinue();
    fixture.detectChanges();
    expect(component.submitDisabled()).toBe(false);
    expect(fetchCaptcha).not.toHaveBeenCalled();
    expect(dataService.clearState).not.toHaveBeenCalled();
    expect(keycloak.logout).not.toHaveBeenCalled();

    component.doContinue();
    expect(submit).toHaveBeenCalledTimes(2);
    expect(submit.calls.mostRecent().args).toEqual(["signed-in-token", "", component.foiRequest]);
    expect(keycloak.logout).toHaveBeenCalledWith(window.location.origin + "/personal/submit-complete");
  });

  it("clears the guest draft and returns home for a duplicate request", () => {
    spyOn(dataService, "submitRequest").and.returnValue(throwError(() => ({ status: 409 })));
    fixture.detectChanges();
    spyOn(component.base, "goHome");
    component.onValidToken("test-token");
    component.doContinue();
    expect(window.alert).toHaveBeenCalledWith(jasmine.stringMatching(/^Duplicate request/));
    expect(dataService.clearState).toHaveBeenCalledTimes(1);
    expect(component.base.goHome).toHaveBeenCalledTimes(1);
    expect(keycloak.logout).not.toHaveBeenCalled();
  });

  it("logs out a signed-in applicant for a duplicate request", () => {
    signIn();
    spyOn(dataService, "submitRequest").and.returnValue(throwError(() => ({ status: 409 })));
    fixture.detectChanges();
    component.doContinue();
    expect(dataService.clearState).toHaveBeenCalledTimes(1);
    expect(keycloak.logout).toHaveBeenCalledWith(window.location.origin + "/");
  });
});
