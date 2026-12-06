import Link from "next/link";
import { Button } from "@/design-system/components/button";
import { CairnStatic } from "@/features/marketing/three/cairn-static";
import { company } from "@/config/company";

/** Scène 9 : retour au cairn, une phrase, un seul bouton. */
export function FinalCall() {
  return (
    <section
      aria-labelledby="final-title"
      className="relative isolate overflow-hidden py-[var(--space-section)]"
    >
      <div className="container-k grid justify-items-center text-center">
        <CairnStatic
          idPrefix="cairn-final"
          decorative
          className="cairn-float w-[min(260px,60vw)]"
        />
        <h2 id="final-title" className="text-display mt-6 max-w-[12ch]">
          Une pierre après l&apos;autre.
        </h2>
        <p className="text-lead mt-6 max-w-[32rem]">{company.promise}</p>
        <div className="mt-10">
          <Button asChild size="lg" magnetic>
            <Link href="/diagnostic">Faire mon diagnostic gratuit</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
