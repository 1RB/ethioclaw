/**
 * The rows of a card. They reach its edges, so that a row can be pressed as a
 * whole, and bring their own padding. The lines between them stay inset.
 */
export function SettingsList({ children }: { children: React.ReactNode }) {
  return (
    <ul className="rounded-panel *:not-first:before:bg-border -mx-4 overflow-hidden *:relative *:not-first:before:absolute *:not-first:before:inset-x-4 *:not-first:before:top-0 *:not-first:before:h-px first:-mt-4 last:-mb-4">
      {children}
    </ul>
  );
}
