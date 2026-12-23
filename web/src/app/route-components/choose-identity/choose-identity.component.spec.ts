import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { ChooseIdentityComponent } from "./choose-identity.component";
import { Router } from "@angular/router";
import { FontAwesomeModule } from "@fortawesome/angular-fontawesome";
import { UtilsComponentsModule } from "src/app/utils-components/utils-components.module";
import { DataService } from "src/app/services/data.service";
import { MockDataService, MockRouter } from "../../MockClasses";
import { ReactiveFormsModule } from "@angular/forms";

class ChooseIdentityDataService extends MockDataService {
  getShowEmailAlert() {
    return null;
  }
}

describe("ChooseIdentityComponent", () => {
  let component: ChooseIdentityComponent;
  let fixture: ComponentFixture<ChooseIdentityComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ChooseIdentityComponent],
      imports: [ReactiveFormsModule, UtilsComponentsModule, FontAwesomeModule],
      providers: [
        { provide: DataService, useClass: ChooseIdentityDataService },
        { provide: Router, useClass: MockRouter },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ChooseIdentityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
