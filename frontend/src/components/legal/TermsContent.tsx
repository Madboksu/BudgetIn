import type { TermsDocument } from "@/types/legal";

interface TermsContentProps {
  readonly document: TermsDocument;
  readonly headingAs?: "h2" | "h3";
}

export function TermsContent({
  document,
  headingAs: Heading = "h2",
}: TermsContentProps) {
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-ink-secondary">
        {document.intro}
      </p>

      <div className="space-y-4">
        {document.sections.map((section) => (
          <section key={section.id} className="space-y-1.5">
            <Heading className="text-sm font-bold tracking-tight text-ink-primary">
              {section.title}
            </Heading>
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-xs leading-relaxed text-ink-secondary sm:text-sm"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
