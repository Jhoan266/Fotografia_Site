import assert from "node:assert/strict";
import { test } from "node:test";
import { adminTotpSecrets } from "../src/lib/admin-totp";

const dummy = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

test("extra keys work without JSON and keep the existing ones", () => {
  const secrets = adminTotpSecrets('{"a@x.com":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}', ` Cliente@X.com : ${dummy.toLowerCase()} `);
  assert.equal(secrets["a@x.com"], "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
  assert.equal(secrets["cliente@x.com"], dummy);
});

test("broken JSON does not hide the extra keys", () => {
  assert.equal(adminTotpSecrets("{roto", `c@x.com:${dummy}`)["c@x.com"], dummy);
  assert.deepEqual(adminTotpSecrets(undefined, undefined), {});
});
