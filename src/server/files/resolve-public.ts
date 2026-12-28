import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPublicAddress } from "../../../worker/egress/is-public-address.mjs";
import { FileError } from "./file-error";

export interface PublicAddress {
  address: string;
  family: 4 | 6;
}

const REFUSED = "That address can't be opened from here.";

/**
 * Where a host is, if that is out on the internet. If any of its addresses isn't,
 * it is refused, since which one is used can't be foreseen.
 */
export async function resolvePublic(hostname: string): Promise<PublicAddress> {
  const host = hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const found = isIP(host)
    ? [{ address: host, family: isIP(host) }]
    : await lookup(host, { all: true }).catch(() => {
        throw new FileError("That site doesn't exist or can't be reached.");
      });
  const [first] = found;
  if (!first || !found.every(({ address }) => isPublicAddress(address))) {
    throw new FileError(REFUSED);
  }
  return { address: first.address, family: first.family === 6 ? 6 : 4 };
}
