import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { AlertSuccessComponent } from "./alert-success.component";
import { UtilsComponentsModule } from "../utils-components.module";

describe("AlertSuccessComponent", () => {
  let component: AlertSuccessComponent;
  let fixture: ComponentFixture<AlertSuccessComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [UtilsComponentsModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AlertSuccessComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
