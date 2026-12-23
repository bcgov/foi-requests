import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { ReviewSubmitCompleteComponent } from "./review-submit-complete.component";
import { BaseComponent } from "src/app/utils-components/base/base.component";
import { DataService } from "src/app/services/data.service";
import { MockDataService, MockRouter } from "../../MockClasses";
import { Router } from "@angular/router";
import { StaticContactBlockComponent } from "src/app/utils-components/static-contact-block/static-contact-block.component";

class ReviewCompleteDataService extends MockDataService {
  clearState = jasmine.createSpy("clearState");
  removeAuthToken = jasmine.createSpy("removeAuthToken");
}

describe("ReviewSubmitCompleteComponent", () => {
  let component: ReviewSubmitCompleteComponent;
  let fixture: ComponentFixture<ReviewSubmitCompleteComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ReviewSubmitCompleteComponent, BaseComponent, StaticContactBlockComponent],
      providers: [
        { provide: DataService, useClass: ReviewCompleteDataService },
        { provide: Router, useClass: MockRouter },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ReviewSubmitCompleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
    const data = TestBed.inject(DataService);
    expect(data.clearState).toHaveBeenCalledTimes(1);
    expect(data.removeAuthToken).toHaveBeenCalledTimes(1);
  });
});
