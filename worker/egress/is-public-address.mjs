import { BlockList, isIP } from "node:net";

/** @typedef {[address: string, prefix: number][]} Subnets */

const blocked = new BlockList();
for (const [address, prefix] of /** @type {Subnets} */ ([
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
])) {
  blocked.addSubnet(address, prefix, "ipv4");
}
// Within 2000::/3, what carries an IPv4 address inside or is reserved.
for (const [address, prefix] of /** @type {Subnets} */ ([
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
])) {
  blocked.addSubnet(address, prefix, "ipv6");
}
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");

/** @param {string[]} addresses More to refuse, such as the server's own. */
export function blockAddresses(addresses) {
  for (const address of addresses) {
    const family = isIP(address);
    if (!family) throw new Error(`Not an IP address: ${address}`);
    blocked.addAddress(address, family === 6 ? "ipv6" : "ipv4");
  }
}

/**
 * Whether an address is out on the internet. Anything unclear isn't.
 * `src/server/files/fetch-public.ts` asks this too.
 * @param {string} address
 */
export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family !== 6 || address.includes("%")) return false;
  return globalV6.check(address, "ipv6") && !blocked.check(address, "ipv6");
}
