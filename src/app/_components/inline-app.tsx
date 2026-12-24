import { LogoImage } from "~/components/core/logo-image";

interface InlineAppProps {
  slug: string;
  name: string;
}

export function InlineApp({ slug, name }: InlineAppProps) {
  return (
    <span className="text-foreground whitespace-nowrap">
      <LogoImage
        slug={slug}
        width={96}
        height={96}
        className="mr-[0.16em] inline-block size-[0.74em] align-[-0.06em]"
      />
      {name}
    </span>
  );
}
