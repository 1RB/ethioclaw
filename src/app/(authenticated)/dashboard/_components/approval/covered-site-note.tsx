interface CoveredSiteNoteProps {
  site: string;
}

/** What a yes allows beyond the card itself. */
export function CoveredSiteNote({ site }: CoveredSiteNoteProps) {
  return (
    <p className="text-muted-foreground text-detail mt-3 text-pretty break-words">
      If you continue, I can click and type on {site} for up to an hour.
      I&apos;ll still ask before I pay, delete, message anyone or upload a file.
    </p>
  );
}
