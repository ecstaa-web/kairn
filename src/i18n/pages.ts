import type { Locale } from "./config";

/**
 * Textes des pages publiques secondaires (offres, secteurs, prescripteurs, diagnostic,
 * authentification). Séparés du dictionnaire principal pour ne pas alourdir le paquet client :
 * seules les pages serveur les lisent. L'anglais et l'italien ont la même forme que le français.
 */
const fr = {
  offers: {
    metaTitle: "Offres · Kairn",
    metaDescription:
      "Abonnements Kairn de 300 à 800 € HT par mois selon votre effectif, frais d'installation inclus pour l'audit initial.",
    title: "Un prix lisible, à votre taille.",
    lead: "Choisissez votre effectif : nous vous indiquons l'offre adaptée. Tous les prix sont hors taxes.",
    faqTitle: "Questions fréquentes",
    faq: [
      {
        q: "Que couvrent les frais d'installation ?",
        a: "L'audit initial sur les quatre domaines, réalisé avec votre consultant, la configuration de votre espace et la première version de votre plan d'action.",
      },
      {
        q: "Puis-je changer d'offre ?",
        a: "Oui, à tout moment. Le changement prend effet à la période suivante ; aucun nouveau frais d'installation n'est facturé.",
      },
      {
        q: "Que se passe-t-il si un paiement échoue ?",
        a: "Nous vous prévenons et relançons. Sans régularisation, votre espace passe en lecture seule : vos données restent consultables et exportables.",
      },
      {
        q: "Kairn remplace-t-il un avocat ou un RSSI ?",
        a: "Non. Kairn est une aide à la décision : il vous dit où vous en êtes, quoi corriger et comment le prouver. Pour un avis juridique, un professionnel reste indispensable.",
      },
      {
        q: "Où sont hébergées mes données ?",
        a: "Dans l'Union européenne. Vous pouvez exporter toutes les données de votre organisation et en demander la suppression complète.",
      },
    ],
  },
  sectors: {
    metaTitle: "Secteurs · Kairn",
    metaDescription:
      "Kairn adapte l'audit de conformité aux enjeux de votre métier : BTP, cabinets comptables, industrie, commerce, santé, services.",
    title: "Votre métier, vos priorités.",
    lead: "Les mêmes obligations, mais pas les mêmes risques. Kairn ordonne votre plan d'action selon les réalités de votre secteur.",
    see: "Voir les enjeux du secteur",
    breadcrumb: "Fil d'Ariane",
    crumb: "Secteurs",
    seeOffers: "Voir les offres",
    stakes: "Ce qui compte pour vous.",
    example: (company: string, n: number, before: number, after: number, weeks: number) =>
      `${company}, ${n} salariés : de ${before} à ${after} en ${weeks} semaines.`,
    exampleNote:
      "Un cas type, construit pour illustrer la progression d'une entreprise de ce secteur avec Kairn.",
    scoreBefore: "Score avant",
    scoreAfter: "Score après",
    before: "Avant",
    after: (weeks: number) => `Après ${weeks} semaines`,
    others: "Autres secteurs",
    quote: (q: string) => `« ${q} »`,
  },
  prescribers: {
    metaTitle: "Prescripteurs · Kairn",
    metaDescription:
      "Experts-comptables, réseaux et conseils : recommandez Kairn à vos clients, suivez vos recommandations et vos commissions.",
    title: "Vos clients vous demandent où ils en sont.",
    lead: "Recommandez Kairn : vos clients obtiennent un cap clair, vous gardez la relation et touchez une commission récurrente.",
    points: [
      {
        t: "Un lien, c'est tout",
        d: "Votre lien de parrainage mène au diagnostic gratuit. Chaque entreprise qui le suit vous est attribuée, sans cookie ni traceur.",
      },
      {
        t: "Des commissions claires",
        d: "Un pourcentage de l'abonnement de chaque client recommandé, calculé chaque mois et exportable en CSV pour votre comptabilité.",
      },
      {
        t: "Le secret de vos clients",
        d: "Vous ne voyez jamais leurs données de conformité, sauf s'ils vous y autorisent explicitement. Ce consentement est tracé et révocable.",
      },
    ],
    become: "Devenir prescripteur",
    space: "Espace prescripteur",
  },
};

export type PageTexts = typeof fr;

const en: PageTexts = {
  offers: {
    metaTitle: "Pricing · Kairn",
    metaDescription:
      "Kairn subscriptions from €300 to €800 excl. VAT per month depending on headcount, with a setup fee for the initial audit.",
    title: "Clear pricing, sized for you.",
    lead: "Pick your headcount and we'll show you the right plan. All prices exclude VAT.",
    faqTitle: "Frequently asked questions",
    faq: [
      {
        q: "What does the setup fee cover?",
        a: "The initial audit across all four areas, carried out with your consultant, the set-up of your workspace and the first version of your action plan.",
      },
      {
        q: "Can I change plans?",
        a: "Yes, at any time. The change applies from the next period; no new setup fee is charged.",
      },
      {
        q: "What happens if a payment fails?",
        a: "We let you know and follow up. If it isn't resolved, your workspace becomes read-only: your data stays viewable and exportable.",
      },
      {
        q: "Does Kairn replace a lawyer or a CISO?",
        a: "No. Kairn is a decision-support tool: it tells you where you stand, what to fix and how to prove it. For legal advice, you still need a professional.",
      },
      {
        q: "Where is my data hosted?",
        a: "In the European Union. You can export all of your organisation's data and request its complete deletion.",
      },
    ],
  },
  sectors: {
    metaTitle: "Industries · Kairn",
    metaDescription:
      "Kairn tailors the compliance audit to your industry: construction, accounting firms, manufacturing, retail, healthcare, services.",
    title: "Your trade, your priorities.",
    lead: "Same obligations, different risks. Kairn orders your action plan around the realities of your industry.",
    see: "See what matters in this industry",
    breadcrumb: "Breadcrumb",
    crumb: "Industries",
    seeOffers: "See pricing",
    stakes: "What matters to you.",
    example: (company, n, before, after, weeks) =>
      `${company}, ${n} employees: from ${before} to ${after} in ${weeks} weeks.`,
    exampleNote:
      "A typical case, built to illustrate how a company in this industry progresses with Kairn.",
    scoreBefore: "Score before",
    scoreAfter: "Score after",
    before: "Before",
    after: (weeks) => `After ${weeks} weeks`,
    others: "Other industries",
    quote: (q) => `“${q}”`,
  },
  prescribers: {
    metaTitle: "Partners · Kairn",
    metaDescription:
      "Accountants, networks and advisers: recommend Kairn to your clients and track your referrals and commissions.",
    title: "Your clients ask you where they stand.",
    lead: "Recommend Kairn: your clients get a clear course, you keep the relationship and earn a recurring commission.",
    points: [
      {
        t: "One link, that's all",
        d: "Your referral link leads to the free assessment. Every company that follows it is attributed to you, with no cookies or trackers.",
      },
      {
        t: "Clear commissions",
        d: "A percentage of each referred client's subscription, calculated monthly and exportable as CSV for your accounts.",
      },
      {
        t: "Your clients' confidentiality",
        d: "You never see their compliance data unless they explicitly allow it. That consent is recorded and revocable.",
      },
    ],
    become: "Become a partner",
    space: "Partner area",
  },
};

const it: PageTexts = {
  offers: {
    metaTitle: "Prezzi · Kairn",
    metaDescription:
      "Abbonamenti Kairn da 300 a 800 € IVA esclusa al mese in base all'organico, con un costo di attivazione per l'audit iniziale.",
    title: "Un prezzo chiaro, su misura.",
    lead: "Scegli il tuo organico: ti indichiamo il piano adatto. Tutti i prezzi sono IVA esclusa.",
    faqTitle: "Domande frequenti",
    faq: [
      {
        q: "Cosa copre il costo di attivazione?",
        a: "L'audit iniziale sui quattro ambiti, svolto con il tuo consulente, la configurazione del tuo spazio e la prima versione del piano d'azione.",
      },
      {
        q: "Posso cambiare piano?",
        a: "Sì, in qualsiasi momento. Il cambio vale dal periodo successivo; non viene addebitato un nuovo costo di attivazione.",
      },
      {
        q: "Cosa succede se un pagamento non va a buon fine?",
        a: "Ti avvisiamo e ti ricontattiamo. Senza regolarizzazione, il tuo spazio passa in sola lettura: i dati restano consultabili ed esportabili.",
      },
      {
        q: "Kairn sostituisce un avvocato o un responsabile della sicurezza?",
        a: "No. Kairn è un supporto decisionale: ti dice a che punto sei, cosa correggere e come dimostrarlo. Per un parere legale serve sempre un professionista.",
      },
      {
        q: "Dove sono ospitati i miei dati?",
        a: "Nell'Unione europea. Puoi esportare tutti i dati della tua organizzazione e chiederne la cancellazione completa.",
      },
    ],
  },
  sectors: {
    metaTitle: "Settori · Kairn",
    metaDescription:
      "Kairn adatta l'audit di conformità al tuo settore: edilizia, studi contabili, industria, commercio, sanità, servizi.",
    title: "Il tuo mestiere, le tue priorità.",
    lead: "Gli stessi obblighi, ma non gli stessi rischi. Kairn ordina il tuo piano d'azione secondo la realtà del tuo settore.",
    see: "Scopri le priorità del settore",
    breadcrumb: "Percorso",
    crumb: "Settori",
    seeOffers: "Vedi i prezzi",
    stakes: "Ciò che conta per te.",
    example: (company, n, before, after, weeks) =>
      `${company}, ${n} dipendenti: da ${before} a ${after} in ${weeks} settimane.`,
    exampleNote:
      "Un caso tipo, costruito per illustrare la progressione di un'azienda di questo settore con Kairn.",
    scoreBefore: "Punteggio prima",
    scoreAfter: "Punteggio dopo",
    before: "Prima",
    after: (weeks) => `Dopo ${weeks} settimane`,
    others: "Altri settori",
    quote: (q) => `«${q}»`,
  },
  prescribers: {
    metaTitle: "Partner · Kairn",
    metaDescription:
      "Commercialisti, reti e consulenti: consiglia Kairn ai tuoi clienti e segui segnalazioni e commissioni.",
    title: "I tuoi clienti ti chiedono a che punto sono.",
    lead: "Consiglia Kairn: i tuoi clienti ottengono una rotta chiara, tu mantieni la relazione e ricevi una commissione ricorrente.",
    points: [
      {
        t: "Un link, nient'altro",
        d: "Il tuo link di segnalazione porta alla diagnosi gratuita. Ogni azienda che lo segue ti viene attribuita, senza cookie né tracciatori.",
      },
      {
        t: "Commissioni chiare",
        d: "Una percentuale dell'abbonamento di ogni cliente segnalato, calcolata ogni mese ed esportabile in CSV per la contabilità.",
      },
      {
        t: "La riservatezza dei tuoi clienti",
        d: "Non vedi mai i loro dati di conformità, salvo autorizzazione esplicita. Il consenso è registrato e revocabile.",
      },
    ],
    become: "Diventa partner",
    space: "Area partner",
  },
};

export const PAGE_TEXTS: Record<Locale, PageTexts> = { fr, en, it };
