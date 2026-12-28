import assert from "node:assert/strict";
import { once } from "node:events";
import { get, request as sendRequest } from "node:http";
import { createServer } from "node:net";
import { test } from "node:test";
import { blockAddresses, isPublicAddress } from "./is-public-address.mjs";
import { createProxy, resolveTarget } from "./proxy.mjs";

const answer = (...addresses) => async () =>
  addresses.map((address) => ({
    address,
    family: address.includes(":") ? 6 : 4,
  }));

test("private, local and special addresses are refused", () => {
  for (const address of [
    "127.0.0.1", "10.1.2.3", "172.18.0.1", "192.168.1.1", "169.254.169.254",
    "100.102.213.82", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "::",
    "fe80::1", "fe80::1%eth0", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1",
    "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "localhost", "",
  ]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("addresses on the internet are allowed", () => {
  for (const address of ["1.1.1.1", "172.32.0.1", "2606:4700::1111"]) {
    assert.equal(isPublicAddress(address), true, address);
  }
});

test("the server's own address can be added", () => {
  assert.equal(isPublicAddress("8.8.4.4"), true);
  blockAddresses(["8.8.4.4"]);
  assert.equal(isPublicAddress("8.8.4.4"), false);
  assert.throws(() => blockAddresses(["not-an-ip"]));
});

test("a name with one private address is refused as a whole", async () => {
  assert.equal(await resolveTarget("a.test", 443, answer("1.1.1.1")), "1.1.1.1");
  assert.equal(
    await resolveTarget("a.test", 443, answer("1.1.1.1", "10.0.0.1")),
    null,
  );
  assert.equal(await resolveTarget("a.test", 443, answer()), null);
});

test("only the ports of websites are open", async () => {
  assert.equal(await resolveTarget("a.test", 22, answer("1.1.1.1")), null);
  assert.equal(await resolveTarget("a.test", 6379, answer("1.1.1.1")), null);
});

test("an answer that can't be passed on doesn't end the proxy", async () => {
  for (const [head, status] of [
    ["HTTP/1.1 200 OK\r\nTrailer: x\r\nContent-Length: 2", 200],
    ["HTTP/1.1 099 Odd\r\nContent-Length: 2", 502],
  ]) {
    const site = createServer((socket) => {
      socket.on("error", () => undefined);
      socket.once("data", () => socket.end(`${head}\r\nConnection: close\r\n\r\nok`));
    }).listen(0, "127.0.0.1");
    await once(site, "listening");
    const proxy = createProxy(answer("1.1.1.1"), (options, onAnswer) =>
      sendRequest(
        { ...options, host: "127.0.0.1", port: site.address().port },
        onAnswer,
      ),
    ).listen(0, "127.0.0.1");
    await once(proxy, "listening");
    const request = get({
      host: "127.0.0.1",
      port: proxy.address().port,
      path: "http://a.test/",
      agent: false,
    });
    const [response] = await once(request, "response");
    response.resume();
    assert.equal(response.statusCode, status);
    proxy.close();
    site.close();
  }
});
