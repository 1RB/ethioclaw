import { requireInstance } from "../_components/require-instance";

export const metadata = { title: "Info" };

/** The layout shows Info, so that it is still there under the pages opened from it. */
export default async function Page() {
  await requireInstance();
  return null;
}
