"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Checkbox, Field, Input, Select } from "@/design-system/components/form";
import {
  acceptInvitationAction,
  enrollTotpAction,
  forgotAction,
  loginAction,
  resetAction,
  signupAction,
  totpAction,
  type FormState,
} from "@/app/(auth)/actions";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      className="mt-2 w-full"
      disabled={pending}
      aria-disabled={pending}
    >
      {pending ? "Un instant…" : children}
    </Button>
  );
}

function FormError({ state }: { state: FormState }) {
  if (!state?.error) return null;
  return (
    <p
      role="alert"
      className="text-crit bg-crit-soft rounded-[10px] px-4 py-3 text-[0.9375rem] font-[540]"
    >
      {state.error}
    </p>
  );
}

function PasswordInput({
  name,
  autoComplete,
  ...p
}: {
  name: string;
  autoComplete: string;
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input
        {...p}
        name={name}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        required
        className="h-12 pr-12"
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        className="text-fg-muted hover:text-fg absolute inset-y-0 right-0 grid w-12 place-items-center"
        aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={shown}
      >
        {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="grid gap-5" noValidate data-login>
      {notice ? (
        <p
          role="status"
          className="bg-ok-soft text-ok rounded-[10px] px-4 py-3 text-[0.9375rem] font-[540]"
        >
          {notice}
        </p>
      ) : null}
      <FormError state={state} />
      <input type="hidden" name="suite" value={next ?? ""} />
      <Field label="Email professionnel">
        {(p) => (
          <Input
            {...p}
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={state?.values?.email}
            className="h-12"
          />
        )}
      </Field>
      <Field label="Mot de passe">
        {(p) => <PasswordInput {...p} name="password" autoComplete="current-password" />}
      </Field>
      <Link
        href="/mot-de-passe-oublie"
        className="text-fg-muted hover:text-fg -mt-2 justify-self-end text-[0.875rem]"
      >
        Mot de passe oublié
      </Link>
      <Submit>Se connecter</Submit>
    </form>
  );
}

function CodeField({ label }: { label: string }) {
  return (
    <Field label={label} hint="6 chiffres, renouvelés toutes les 30 secondes.">
      {(p) => (
        <Input
          {...p}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          autoFocus
          className="tabular h-14 text-center text-[1.5rem] tracking-[0.4em]"
        />
      )}
    </Field>
  );
}

export function TotpForm({ next }: { next?: string }) {
  const [state, action] = useActionState(totpAction, undefined);
  return (
    <form action={action} className="grid gap-5">
      <FormError state={state} />
      <input type="hidden" name="suite" value={next ?? ""} />
      <CodeField label="Code de votre application d'authentification" />
      <Submit>Vérifier</Submit>
    </form>
  );
}

export function EnrollForm() {
  const [state, action] = useActionState(enrollTotpAction, undefined);
  return (
    <form action={action} className="grid gap-5">
      <FormError state={state} />
      <CodeField label="Code affiché par l'application" />
      <Submit>Activer la double authentification</Submit>
    </form>
  );
}

export function SignupForm({
  sectors,
  plan,
  refCode,
  defaults,
}: {
  sectors: { slug: string; name: string }[];
  plan?: string;
  refCode?: string;
  defaults?: { sector?: string };
}) {
  const [state, action] = useActionState(signupAction, undefined);
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const v = state?.values ?? {};
  const f = state?.fields ?? {};
  return (
    <form action={action} className="grid gap-4" noValidate>
      <FormError state={state} />
      <input type="hidden" name="plan" value={plan ?? ""} />
      <input type="hidden" name="ref" value={refCode ?? ""} />
      <Field label="Votre nom" error={f.name}>
        {(p) => (
          <Input
            {...p}
            name="name"
            autoComplete="name"
            required
            defaultValue={v.name}
            className="h-11"
          />
        )}
      </Field>
      <Field label="Email professionnel" error={f.email}>
        {(p) => (
          <Input
            {...p}
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={v.email}
            className="h-11"
          />
        )}
      </Field>
      <Field
        label="Mot de passe"
        hint="12 caractères au moins, avec majuscules, minuscules et chiffres."
        error={f.password}
      >
        {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" />}
      </Field>
      <div className="border-border mt-2 grid gap-4 border-t pt-5">
        <Field label="Entreprise" error={f.company}>
          {(p) => (
            <Input
              {...p}
              name="company"
              autoComplete="organization"
              required
              defaultValue={v.company}
              className="h-11"
            />
          )}
        </Field>
        <Field
          label="SIREN"
          hint="9 chiffres, sur votre extrait Kbis ou avis de situation INSEE."
          error={f.siren}
        >
          {(p) => (
            <Input
              {...p}
              name="siren"
              inputMode="numeric"
              required
              defaultValue={v.siren}
              className="h-11 font-mono"
              maxLength={11}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Secteur" error={f.sector}>
            {(p) => (
              <Select
                {...p}
                name="sector"
                required
                defaultValue={v.sector ?? defaults?.sector ?? ""}
                className="h-11"
              >
                <option value="" disabled>
                  Choisir…
                </option>
                {sectors.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
                <option value="autre">Autre secteur</option>
              </Select>
            )}
          </Field>
          <Field label="Effectif" error={f.headcount}>
            {(p) => (
              <Input
                {...p}
                name="headcount"
                type="number"
                inputMode="numeric"
                min={1}
                required
                defaultValue={v.headcount}
                className="h-11"
              />
            )}
          </Field>
        </div>
      </div>
      <div className="grid gap-3 pt-1">
        <label className="flex items-start gap-3 text-[0.9375rem]">
          <Checkbox
            checked={terms}
            onCheckedChange={setTerms}
            name="terms"
            required
            aria-label="J'accepte les conditions générales et la politique de confidentialité"
            className="mt-0.5"
          />
          <span>
            J&apos;accepte les{" "}
            <Link href="/conditions" className="underline underline-offset-2">
              conditions générales
            </Link>{" "}
            et la{" "}
            <Link href="/confidentialite" className="underline underline-offset-2">
              politique de confidentialité
            </Link>
            .
          </span>
        </label>
        {f.terms ? (
          <p role="alert" className="text-crit pl-8 text-[0.8125rem] font-[540]">
            {f.terms}
          </p>
        ) : null}
        <label className="flex items-start gap-3 text-[0.9375rem]">
          <Checkbox
            checked={marketing}
            onCheckedChange={setMarketing}
            name="marketing"
            aria-label="Recevoir les conseils de Kairn"
            className="mt-0.5"
          />
          <span className="text-fg-muted">
            Recevoir nos conseils (deux emails par mois au plus, désinscription en un clic).
          </span>
        </label>
      </div>
      <Submit>Créer mon espace</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotAction, undefined);
  if (state?.done)
    return (
      <div role="status" className="grid gap-3">
        <MailCheck className="text-accent size-8" aria-hidden />
        <p className="text-lead">
          Si un compte existe pour cette adresse, un lien de réinitialisation vient d&apos;être
          envoyé. Il est valable une heure.
        </p>
      </div>
    );
  return (
    <form action={action} className="grid gap-5">
      <Field label="Email professionnel">
        {(p) => (
          <Input {...p} name="email" type="email" autoComplete="email" required className="h-12" />
        )}
      </Field>
      <Submit>Recevoir un lien</Submit>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetAction, undefined);
  return (
    <form action={action} className="grid gap-5">
      <FormError state={state} />
      <input type="hidden" name="token" value={token} />
      <Field
        label="Nouveau mot de passe"
        hint="12 caractères au moins, avec majuscules, minuscules et chiffres."
        error={state?.fields?.password}
      >
        {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" />}
      </Field>
      <Submit>Enregistrer</Submit>
    </form>
  );
}

export function InvitationForm({
  token,
  email,
  loggedInAs,
}: {
  token: string;
  email: string;
  loggedInAs: string | null;
}) {
  const [state, action] = useActionState(acceptInvitationAction, undefined);
  const f = state?.fields ?? {};
  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="token" value={token} />
      <FormError state={state} />
      {loggedInAs ? (
        <p className="text-fg-muted text-[0.9375rem]">
          Connecté en tant que <strong className="text-fg">{loggedInAs}</strong>.
        </p>
      ) : (
        <>
          <Field label="Email">
            {(p) => <Input {...p} value={email} readOnly className="h-12 opacity-80" />}
          </Field>
          <Field label="Votre nom" error={f.name}>
            {(p) => (
              <Input
                {...p}
                name="name"
                autoComplete="name"
                required
                defaultValue={state?.values?.name}
                className="h-12"
              />
            )}
          </Field>
          <Field
            label="Choisissez un mot de passe"
            error={f.password}
            hint="12 caractères au moins, avec majuscules, minuscules et chiffres."
          >
            {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" />}
          </Field>
        </>
      )}
      <Submit>Rejoindre l&apos;équipe</Submit>
    </form>
  );
}
