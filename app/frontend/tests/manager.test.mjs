import test from "node:test";
import {formatNumber, quotaUsage} from "../src/utils/quotaFormat.ts";
import assert from "node:assert/strict";
import {fmt, label, reportCsv} from "../src/modules/manager/managerFormat.ts";
import {managerDateParam, todayInVietnam} from "../src/modules/manager/managerDate.ts";

test("UC23/24 use Vietnamese calendar dates across the UTC boundary", () => {
  const midnight = fmt("2026-11-30T17:05:00Z");
  assert.match(midnight, /01\/12\/2026/);
  assert.equal(midnight, fmt("2026-12-01 00:05:00+07"));
  assert.equal(managerDateParam("2026-02-29"), todayInVietnam());
  assert.equal(managerDateParam("2028-02-29"), "2028-02-29");
});

test("UC24 CSV preserves accents, multiline fields, quotes, zero and suppresses formulas", () => {
  const csv = reportCsv([["Lượt", "Trạm A, B"], [0, 'Tên "A"\nB'], [null, " =2+2"]]);
  assert.equal(csv, '\uFEFF"Lượt","Trạm A, B"\r\n"0","Tên ""A""\nB"\r\n"","\' =2+2"');
});

test("UC22/23 separate internal approval, receipt and prescription states", () => {
  assert.equal(label("DA_DUYET_CHO_GUI"), "Đã duyệt");
  assert.equal(label("TIEP_NHAN"), "Đã tiếp nhận");
  assert.equal(label("DA_KE"), "Đã kê");
  assert.equal(label("DA_CAP"), "Đã cấp thuốc");
});

test("A second tab reading an incomplete sign-in cannot erase the first tab's new token", async () => {
  const {readStoredAuth, saveStoredAuth, TOKEN_STORAGE_KEY} = await import("../src/utils/authStorage.ts");
  const store = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {configurable:true, value:{
    getItem: key => store.get(key) ?? null,
    setItem(key, value) {
      store.set(key, value);
      if (key === TOKEN_STORAGE_KEY) assert.equal(readStoredAuth().token, null);
    },
    removeItem: key => store.delete(key)
  }});
  try {
    const token = "test." + btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+300,managerSession:"test"})) + ".test";
    saveStoredAuth(token, {id:"demo",role:"QUAN_LY"});
    assert.equal(readStoredAuth().token, token);
    store.clear();
    const regular = "test." + btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+300})) + ".test";
    store.set(TOKEN_STORAGE_KEY, regular);
    assert.equal(readStoredAuth().token, null);
    assert.equal(store.has(TOKEN_STORAGE_KEY), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});

test("UC19 displays legacy counters without requesting a false reconciliation", () => {
  assert.deepEqual(quotaUsage({limit:100, used:3}), {
    used:3, remaining:97, verified:false, mismatch:false,
  });
  assert.equal(quotaUsage({limit:100, used:0, actual:null}).remaining, 100);
});

test("UC19 prefers a verified zero over a stale counter and clamps remaining capacity", () => {
  assert.deepEqual(quotaUsage({limit:100, used:3, actual:0}), {
    used:0, remaining:100, verified:true, mismatch:true,
  });
  assert.equal(quotaUsage({limit:5, used:8, actual:8}).remaining, 0);
  assert.equal(quotaUsage({limit:5, used:null, actual:2}).mismatch, false);
});

test("UC19 never reports unknown counts as zero or NaN", () => {
  for (const bad of [null, undefined, NaN, Infinity, -1, 1.5, ""]) {
    const q = quotaUsage({limit:100, used:bad, actual:bad});
    assert.equal(formatNumber(q.used), "—");
    assert.equal(formatNumber(q.remaining), "—");
    assert.equal(q.mismatch, false);
    assert.equal(formatNumber(bad), "—");
  }
  assert.equal(formatNumber(0), "0");
});
