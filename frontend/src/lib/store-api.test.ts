import { expect, test } from "bun:test";
import { wordpressErrorCode } from "./store-api";

test("reads the error code WordPress sent", async () => {
  const response = new Response(JSON.stringify({ code: "wertes_unknown_order", message: "Nie ma takiego zamówienia." }), {
    status: 404,
  });

  expect(await wordpressErrorCode(response)).toBe("wertes_unknown_order");
});

test("a hosting error page has no WordPress error code", async () => {
  const response = new Response("<html>502 Bad Gateway</html>", { status: 502 });

  expect(await wordpressErrorCode(response)).toBeNull();
});
