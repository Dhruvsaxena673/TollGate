import test from "node:test";
import assert from "node:assert/strict";
import { maskText, maskDeep } from "./mask.js";

test("masks email, phone and card", () => {
  assert.equal(maskText("mail asha@example.com"), "mail [EMAIL]");
  assert.equal(maskText("call 9876543210"), "call [PHONE]");
  assert.equal(maskText("card 4111 1111 1111 1111"), "card [CARD]");
});
test("leaves ids and amounts alone", () => {
  assert.equal(maskText("ORD-1002 amount 8999"), "ORD-1002 amount 8999");
  assert.equal(maskText("msg_1766200000000"), "msg_1766200000000");
});
test("masks inside nested data", () => {
  assert.deepEqual(maskDeep({ a: { b: ["asha@example.com"] }, n: 5 }), { a: { b: ["[EMAIL]"] }, n: 5 });
});