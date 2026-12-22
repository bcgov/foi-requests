import { TestBed } from "@angular/core/testing";
import { ReactiveFormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { of } from "rxjs";
import { DataService } from "src/app/services/data.service";
import { TransomApiClientService } from "src/app/transom-api-client.service";
import { UtilsComponentsModule } from "src/app/utils-components/utils-components.module";
import { MinistryConfirmationComponent } from "./ministry-confirmation.component";

describe("MinistryConfirmationComponent", () => {
  async function render(requestType: "personal" | "general") {
    const url = `/${requestType}/ministry-confirmation`;
    await TestBed.configureTestingModule({
      declarations: [MinistryConfirmationComponent],
      imports: [ReactiveFormsModule, UtilsComponentsModule],
      providers: [
        { provide: TransomApiClientService, useValue: {} },
        { provide: Router, useValue: { url } },
      ],
    }).compileComponents();

    // A personal request for "Other" permits a choice. Specific topics can lock the ministry.
    const state = {
      requestData: {
        requestType: { requestType },
        ministry: {},
        requestTopic: requestType === "personal" ? { value: "anotherTopic" } : {},
      },
    };
    const data = TestBed.inject(DataService);
    spyOn(data, "getCurrentState").and.returnValue(state);
    const save = spyOn(data, "setCurrentState").and.returnValue(state);
    // Use the real fee calculation with fresh records so selections cannot leak between tests.
    spyOn(data, "getMinistries").and.returnValue(of([
      { code: "AG", name: "Attorney General", publicBody: "Attorney General" },
      { code: "ENV", name: "Environment", publicBody: "Environment" },
    ]));

    const fixture = TestBed.createComponent(MinistryConfirmationComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const boxes = root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    const next = root.querySelector<HTMLButtonElement>("button.btn-primary");
    expect(boxes.length).toBe(2);
    expect(next.disabled).toBe(true);
    return { fixture, boxes, next, save };
  }

  it("should select a ministry", async () => {
    const { fixture, boxes, next, save } = await render("personal");
    boxes[0].click();
    fixture.detectChanges();
    expect(boxes[0].checked).toBe(true);
    expect(boxes[1].disabled).toBe(true);
    expect(next.disabled).toBe(false);
    expect(fixture.componentInstance.requiresPayment).toBe(false);

    next.click();
    expect(save).toHaveBeenCalledTimes(1);
    const ministry = save.calls.mostRecent().args[0].requestData.ministry;
    expect(ministry.selectedMinistry.map((m) => m.code)).toEqual(["AG"]);
    expect(ministry.ministryPage).toBe("/personal/ministry-confirmation");
  });

  it("should select multiple ministries", async () => {
    const { fixture, boxes, next, save } = await render("general");
    boxes[0].click();
    fixture.detectChanges();
    expect(boxes[1].disabled).toBe(false);
    expect(fixture.componentInstance.feeAmount).toBe(10);

    boxes[1].click();
    fixture.detectChanges();
    expect(next.disabled).toBe(false);
    expect(fixture.componentInstance.requiresPayment).toBe(true);
    expect(fixture.componentInstance.feeAmount).toBe(20);

    next.click();
    expect(save).toHaveBeenCalledTimes(1);
    const ministry = save.calls.mostRecent().args[0].requestData.ministry;
    expect(ministry.selectedMinistry.map((m) => m.code)).toEqual(["AG", "ENV"]);
    expect(ministry.ministryPage).toBe("/general/ministry-confirmation");
  });
});
