interface CoveredSiteNoteProps {
  site: string;
}

/** What a yes allows beyond the card itself. */
export function CoveredSiteNote({ site }: CoveredSiteNoteProps) {
  return (
    <p className="text-muted-foreground text-detail mt-3 text-pretty break-words">
      After your OK it can go on clicking and typing on {site} for up to an
      hour. Paying, deleting, messaging people and giving it files still ask.
    </p>
  );
}
