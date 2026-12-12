import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countOpenObservationSlots } from "./admissions-observation-availability";

const wholeDay = (id: string, date: string) => ({
  id,
  date,
  startTime: "ALL_DAY",
  endTime: null,
});

describe("countOpenObservationSlots", () => {
  it("returns 0 when every slot is in the past", () => {
    assert.equal(
      countOpenObservationSlots(
        [wholeDay("a", "2026-11-04"), wholeDay("b", "2026-11-05")],
        new Set(),
        new Set(),
        "2026-12-11",
      ),
      0,
    );
  });

  it("returns 0 when the only future slot is booked", () => {
    assert.equal(
      countOpenObservationSlots(
        [wholeDay("a", "2027-01-12")],
        new Set(["a"]),
        new Set(),
        "2026-12-11",
      ),
      0,
    );
  });

  it("treats a whole day taken by a legacy booking as closed", () => {
    assert.equal(
      countOpenObservationSlots(
        [wholeDay("a", "2027-01-12")],
        new Set(),
        new Set(["2027-01-12"]),
        "2026-12-11",
      ),
      0,
    );
  });

  it("counts open future slots, including time-window slots", () => {
    assert.equal(
      countOpenObservationSlots(
        [
          wholeDay("a", "2027-01-12"),
          { id: "b", date: "2027-01-13", startTime: "9:00 AM", endTime: "12:00 PM" },
          wholeDay("c", "2026-12-01"),
        ],
        new Set(),
        new Set(["2027-01-13"]),
        "2026-12-11",
      ),
      2,
    );
  });
});
