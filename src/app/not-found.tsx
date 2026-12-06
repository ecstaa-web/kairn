import Link from "next/link";
import { Button } from "@/design-system/components/button";
import { CairnStatic } from "@/features/marketing/three/cairn-static";

export default function NotFound() {
  return (
    <main id="contenu" className="container-k grid min-h-svh place-items-center py-24 text-center">
      <div>
        <CairnStatic
          decorative
          idPrefix="cairn-404"
          className="mx-auto w-[180px] -rotate-6 opacity-80"
        />
        <h1 className="text-h1 mt-8">Ce chemin n&apos;est pas balisé.</h1>
        <p className="text-lead mx-auto mt-5 max-w-[30rem]">
          La page demandée n&apos;existe pas ou n&apos;est plus disponible.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Revenir à l&apos;accueil</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/diagnostic">Faire le diagnostic</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
