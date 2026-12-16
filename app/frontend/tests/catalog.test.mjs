import test from "node:test";
import assert from "node:assert/strict";
import { filterPackages, money, cycleLabel, profileLabel } from "../src/modules/citizen/uc04_view_screening_packages/catalog/catalog.ts";

const packages = [
  { code: "GENERAL", name: "Gói khám sức khỏe tổng quát", ageRange: "40-49", gender: "NU", targetGroups: ["Người trưởng thành"], servicePreview: ["Đường huyết"] },
  { code: "HEART", name: "Tầm soát tim mạch", ageRange: "40+", gender: "ALL", targetGroups: [], servicePreview: ["Huyết áp"] },
];
test("search accepts Vietnamese without accents and service names", () => {
  assert.equal(filterPackages(packages, new URLSearchParams({ q: "duong huyet" }))[0].code, "GENERAL");
  assert.equal(filterPackages(packages, new URLSearchParams({ q: "  TIM MẠCH  " }))[0].code, "HEART");
});
test("all filters combine and reset restores only server eligible packages", () => {
  assert.equal(filterPackages(packages, new URLSearchParams({ age: "40-49", gender: "NU", group: "Người trưởng thành" })).length, 1);
  assert.equal(filterPackages(packages, new URLSearchParams({ age: "40-49", q: "tim mạch" })).length, 0);
  assert.equal(filterPackages(packages, new URLSearchParams()).length, 2);
  assert.equal(packages.length, 2);
});
test("missing amounts and cycles do not become free benefits", () => {
  assert.equal(money(null), "Chưa công bố");
  assert.match(money(0), /0/);
  assert.equal(cycleLabel(null), "Chưa công bố chu kỳ");
  assert.equal(cycleLabel(12), "1 lần / năm");
  assert.equal(cycleLabel(6), "1 lần / 6 tháng");
});
test("unrestricted packages remain available when narrowing gender or target group", () => {
  assert.equal(filterPackages(packages, new URLSearchParams({ gender: "NU", group: "Người trưởng thành" })).length, 2);
});
test("profile handles zero year old and absent classification", () => {
  assert.equal(profileLabel({ age: 0, gender: null, targetGroup: null }), "0 tuổi");
  assert.equal(profileLabel({ age: null, gender: null, targetGroup: null }), "Hồ sơ chưa có thông tin phân loại");
});
