import { requireInstance } from "../_components/require-instance";

export const metadata = { title: "Settings" };

/** The layout shows the door, so that it is still there under the pages behind it. */
export default async function Page() {
  await requireInstance();
  return null;
}
