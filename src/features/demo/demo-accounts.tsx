"use client";

import { UserRound } from "lucide-react";

/** Raccourcis de la démonstration : remplit le formulaire de connexion avec un compte fictif. */
export function DemoAccounts({
  accounts,
  password,
}: {
  accounts: readonly { email: string; label: string; detail: string }[];
  password: string;
}) {
  const fill = (email: string) => {
    const form = document.querySelector<HTMLFormElement>("form[data-login]");
    if (!form) return;
    const set = (name: string, value: string) => {
      const input = form.elements.namedItem(name) as HTMLInputElement | null;
      if (!input) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    set("email", email);
    set("password", password);
    form.querySelector<HTMLButtonElement>("button[type=submit]")?.focus();
  };
  return (
    <section
      aria-labelledby="demo-titre"
      className="bg-surface-2/60 border-border mt-10 rounded-[16px] border p-4"
    >
      <h2 id="demo-titre" className="text-[0.9375rem] font-[640]">
        Démonstration
      </h2>
      <p className="text-fg-muted mt-1 text-[0.8125rem]">
        Données fictives. Mot de passe commun : <code className="font-[600]">{password}</code>.
        Choisissez un compte pour remplir le formulaire.
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-1">
        {accounts.map((a) => (
          <li key={a.email} className="min-w-0">
            <button
              type="button"
              onClick={() => fill(a.email)}
              className="hover:bg-surface-3 flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left"
            >
              <UserRound aria-hidden className="text-accent size-4 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.875rem] font-[580]">{a.label}</span>
                <span className="text-fg-subtle block truncate text-[0.75rem]">{a.detail}</span>
                <span className="text-fg-subtle block truncate font-mono text-[0.6875rem]">
                  {a.email}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
