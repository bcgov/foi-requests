import { TestBed } from "@angular/core/testing";
import { ReactiveFormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { of } from "rxjs";
import { DataService } from "src/app/services/data.service";
import { default as data } from "src/app/services/data.json";
import { TransomApiClientService } from "src/app/transom-api-client.service";
import { BaseComponent } from "src/app/utils-components/base/base.component";
import { RequestTopicComponent } from "./request-topic.component";

describe("RequestTopicComponent", () => {
  it("should select a topic and default the ministry", async () => {
    await TestBed.configureTestingModule({
      declarations: [RequestTopicComponent, BaseComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: TransomApiClientService, useValue: {} },
        { provide: Router, useValue: { url: "/personal/request-topic" } },
      ],
    }).compileComponents();

    const service = TestBed.inject(DataService);
    const state = {
      requestData: {
        requestType: { requestType: "personal" },
        selectAbout: { yourself: true },
        ministry: {},
        requestTopic: {},
        selectedtopics: [],
      },
    };
    spyOn(service, "getCurrentState").and.returnValue(state);
    const save = spyOn(service, "setCurrentState").and.returnValue(state);
    // The component marks topics as selected. Give it copies of the real reference data.
    const topics = data.referenceData.topicYourself.map((topic) => ({ ...topic }));
    spyOn(service, "getYourselfTopics").and.returnValue(of(topics));
    spyOn(service, "getMinistries").and.returnValue(of(data.referenceData.ministries.map((m) => ({ ...m }))));

    const fixture = TestBed.createComponent(RequestTopicComponent);
    const forward = spyOn(fixture.componentInstance.base, "goFoiForward");
    fixture.detectChanges();
    expect(service.getYourselfTopics).toHaveBeenCalledTimes(1);

    const root: HTMLElement = fixture.nativeElement;
    const next = root.querySelector<HTMLButtonElement>("button.btn-primary");
    const labels = Array.from(root.querySelectorAll("label"));
    const label = labels.find((item) => item.textContent.includes("correctional facility"));
    expect(label).toBeDefined();
    expect(next.disabled).toBe(true);
    const checkbox = label.querySelector<HTMLInputElement>('input[type="checkbox"]');
    checkbox.click();
    fixture.detectChanges();
    expect(checkbox.checked).toBe(true);
    expect(next.disabled).toBe(false);

    next.click();
    expect(save).toHaveBeenCalledTimes(1);
    const saved = save.calls.mostRecent().args[0].requestData;
    expect(saved.requestTopic.value).toBe("correctionalFacility");
    expect(saved.ministry.defaultMinistry.code).toBe("PSSG");
    expect(forward).toHaveBeenCalledWith("correctionalFacility");
  });
});
