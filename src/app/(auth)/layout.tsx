import Link from "next/link";
import { Logo } from "@/features/marketing/logo";
import { CairnStatic } from "@/features/marketing/three/cairn-static";
import { company } from "@/config/company";

/** Écrans d'authentification : formulaire à gauche, cairn et promesse à droite (grand écran). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main id="contenu" className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="self-start" aria-label="Kairn, retour à l'accueil">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">
          {children}
        </div>
        <p className="text-fg-subtle text-[0.8125rem]">
          <Link href="/confidentialite" className="hover:text-fg">
            Confidentialité
          </Link>{" "}
          ·{" "}
          <Link href="/securite" className="hover:text-fg">
            Sécurité
          </Link>{" "}
          ·{" "}
          <Link href="/conditions" className="hover:text-fg">
            Conditions
          </Link>
        </p>
      </main>
      <aside
        aria-hidden
        className="bg-surface-1 relative hidden overflow-hidden lg:grid lg:place-items-center"
      >
        <div className="absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_45%,var(--glow),transparent_70%)]" />
        <div className="relative text-center">
          <CairnStatic
            decorative
            idPrefix="cairn-auth"
            className="cairn-float mx-auto w-[min(340px,30vw)]"
          />
          <p className="text-h2 mx-auto mt-10 max-w-[14ch]">{company.baseline}</p>
        </div>
      </aside>
    </div>
  );
}
