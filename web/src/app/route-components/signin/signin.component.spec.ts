import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { SigninComponent } from "./signin.component";
import { KeycloakService } from "src/app/services/keycloak.service";
import { DataService } from "src/app/services/data.service";
import { Router } from "@angular/router";

describe("SigninComponent", () => {
  let component: SigninComponent;
  let fixture: ComponentFixture<SigninComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [SigninComponent],
      providers: [
        { provide: KeycloakService, useValue: { init: () => Promise.resolve(true) } },
        { provide: DataService, useValue: jasmine.createSpyObj("DataService", ["saveShowBanner"]) },
        { provide: Router, useValue: jasmine.createSpyObj("Router", ["navigateByUrl"]) },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SigninComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", async () => {
    await fixture.whenStable();
    expect(component).toBeTruthy();
    expect(TestBed.inject(DataService).saveShowBanner).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith("personal/select-about");
  });
});
