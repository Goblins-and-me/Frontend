import assert from "node:assert/strict";
import test from "node:test";

import { countActiveOrdersByDate } from "./orders.ts";

test("countActiveOrdersByDate counts active orders and ignores cancelled ones", () => {
  assert.deepEqual(
    countActiveOrdersByDate({
      "2026-12-24": [
        { order_status: "NEW" },
        { order_status: "IN_PROGRESS" },
        { order_status: "CANCELLED" },
      ],
      "2026-12-25": [{ order_status: "cancelled" }],
    }),
    {
      "2026-12-24": 2,
      "2026-12-25": 0,
    },
  );
});
