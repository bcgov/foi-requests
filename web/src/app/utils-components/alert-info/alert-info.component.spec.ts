import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { AlertInfoComponent } from "./alert-info.component";
import { UtilsComponentsModule } from "../utils-components.module";

describe("AlertInfoComponent", () => {
  let component: AlertInfoComponent;
  let fixture: ComponentFixture<AlertInfoComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [UtilsComponentsModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AlertInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
