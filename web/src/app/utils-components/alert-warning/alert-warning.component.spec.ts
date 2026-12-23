import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { AlertWarningComponent } from "./alert-warning.component";
import { UtilsComponentsModule } from "../utils-components.module";

describe("AlertWarningComponent", () => {
  let component: AlertWarningComponent;
  let fixture: ComponentFixture<AlertWarningComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [UtilsComponentsModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AlertWarningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
