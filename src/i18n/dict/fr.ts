/**
 * Dictionnaire de référence (français). L'anglais et l'italien doivent avoir exactement la même
 * forme : le type `Dict` est dérivé d'ici et une clé manquante ne compile pas.
 */
export const fr = {
  common: {
    skip: "Aller au contenu",
    diagnosticCta: "Faire mon diagnostic gratuit",
    diagnosticShort: "Diagnostic gratuit",
    login: "Connexion",
    openMenu: "Ouvrir le menu",
    menu: "Menu",
    homeLabel: "Kairn, accueil",
    language: "Langue",
    themeToLight: "Passer au thème clair",
    themeToDark: "Passer au thème sombre",
    frenchOnly: "Contenu disponible en français uniquement.",
    fictional: "fictif",
    perMonthHt: "HT / mois",
    employees: (n: number) => `${n} salariés`,
  },
  notices: {
    decisionSupport: "Aide à la décision, ne constitue pas un avis juridique.",
    regulatoryDraft: "Brouillon, à valider par un professionnel.",
    fictionalData: "Données fictives, à titre d'illustration.",
  },
  company: {
    baseline: "Votre conformité, sous contrôle.",
    promise: "En 30 jours, sachez où vous en êtes, ce qu'il faut corriger et comment le prouver.",
  },
  header: {
    links: { method: "Méthode", sectors: "Secteurs", offers: "Offres", resources: "Ressources" },
  },
  footer: {
    product: "Produit",
    sectors: "Secteurs",
    resources: "Ressources",
    legal: "Légal",
    method: "Méthode",
    offers: "Offres",
    diagnostic: "Diagnostic gratuit",
    clientArea: "Espace client",
    btp: "BTP",
    accounting: "Cabinets comptables",
    industry: "Industrie",
    allSectors: "Tous les secteurs",
    articles: "Articles",
    becomePartner: "Devenir prescripteur",
    security: "Sécurité",
    accessibility: "Accessibilité",
    legalNotice: "Mentions légales",
    privacy: "Confidentialité",
    terms: "Conditions générales",
    cookies: "Cookies",
    fictionalCompany: "société fictive",
    regulatory: "Contenus réglementaires :",
  },
  home: {
    hero: {
      title: ["Votre", "conformité,", "sous", "contrôle."],
      lead: "Facturation électronique, cybersécurité, RGPD et NIS2, pilotés pour les PME de 10 à 250 salariés.",
      secondary: "Voir la méthode",
      note: "10 questions, 3 minutes, sans création de compte.",
      scroll: "Faites défiler",
      figures: [
        { value: "4", label: "domaines couverts" },
        { value: "30 j", label: "pour un plan clair" },
        { value: "0 à 100", label: "un score lisible" },
        { value: "1 lien", label: "pour prouver" },
      ],
    },
    marquee: [
      "Facturation électronique",
      "Double authentification",
      "Sauvegardes hors ligne",
      "Registre RGPD",
      "Veille NIS2",
      "Plan d'action",
      "Coffre de preuves",
      "Page de confiance",
    ],
    problem: {
      title: "Les obligations s'empilent. Les attaques aussi.",
      lead: "Une PME n'a ni juriste ni responsable sécurité à temps plein. Pourtant, c'est elle que visent les attaquants, et c'est à elle que s'appliquent les nouvelles règles.",
      layers: [
        ["Facture électronique", "e-reporting"],
        ["Rançongiciel", "Hameçonnage"],
        ["RGPD", "NIS2", "Amendes"],
      ],
      source: "Source :",
      published: "publié le",
      retrieved: "relevé le",
    },
    manifesto:
      "Kairn transforme une pile d'obligations en un chemin clair : mesurer, corriger, prouver. Une pierre après l'autre, jusqu'à ce que la conformité tienne debout toute seule.",
    method: {
      title: "Trois temps. Trente jours.",
      aria: "La méthode Kairn : mesurer, corriger, prouver",
      step: (n: number) => `Étape ${n}`,
      steps: [
        {
          title: "Mesurer",
          text: "Un audit guidé, une question à la fois, en langage clair. Vous savez où vous en êtes sur chaque domaine.",
        },
        {
          title: "Corriger",
          text: "Un plan d'action classé par gain et par effort. Chaque action terminée fait monter votre score, en direct.",
        },
        {
          title: "Prouver",
          text: "Vos justificatifs sont rangés, datés, rappelés avant expiration. Une page de confiance les montre à vos clients.",
        },
      ],
    },
    score: {
      title: "Un score que tout le monde comprend.",
      lead: "Un chiffre de 0 à 100, décomposé en quatre domaines. Votre comité de direction le lit en dix secondes ; votre consultant sait exactement quoi faire ensuite.",
      outOf: "sur 100",
      aria: (n: number) => `Exemple de score global : ${n} sur 100`,
      example: "Exemple illustratif, données fictives.",
    },
    domains: {
      einvoicing: "Facturation électronique",
      cyber: "Socle cyber",
      gdpr: "RGPD",
      nis2: "Veille NIS2",
    },
    product: {
      title: "Un cockpit, pas un classeur.",
      lead: "Tout ce qui compte tient sur un écran : votre score, ce qui bouge, ce qu'il faut faire aujourd'hui. Le reste est à un clic, ou à un raccourci clavier.",
      cockpit: "Cockpit · Batisud Construction (fictif)",
      chips: ["+4 pts cette semaine", "2 actions à échéance", "1 preuve expire bientôt"],
      kanban: "Plan d'action · Kanban",
      columns: [
        { c: "À faire", items: ["Registre des traitements", "Clause sous-traitants"] },
        { c: "En cours", items: ["Plateforme agréée"] },
        { c: "Terminé", items: ["MFA messagerie", "Test de restauration"] },
      ],
      done: "Action terminée : +6 pts",
      reportTitle: "Le rapport se déplie tout seul.",
      reportText:
        "Synthèse dirigeant en trois pages, rapport détaillé, export CSV et version web partageable par lien signé, révocable et expirable.",
      pages: ["Synthèse dirigeant", "Plan d'action", "Preuves et annexes"],
      float: {
        score: "Score global",
        alert: "Preuve à renouveler",
        streak: "4 semaines d'affilée",
      },
    },
    gallery: {
      title: "Chaque écran a une seule mission.",
      lead: "Faites défiler : de l'audit à la page de confiance, sans jamais vous perdre.",
      items: [
        { title: "Audit guidé", text: "Une question à la fois, une aide en langage clair." },
        { title: "Plan d'action", text: "Tableau, kanban, calendrier : à vous de choisir." },
        { title: "Coffre de preuves", text: "Rappels avant expiration, analyse antivirus." },
        { title: "Rapports", text: "PDF dirigeant, détaillé, CSV et lien signé." },
        { title: "Page de confiance", text: "Ce que vous choisissez de montrer, révocable." },
      ],
    },
    proof: {
      badge: "Kairn Vérifié",
      badgeSub: "Preuves à jour, contrôlées",
      title: "La confiance, ça se montre.",
      lead: "Votre page de confiance publique affiche le badge et les preuves que vous choisissez de partager. Vos clients et donneurs d'ordre la consultent sans vous solliciter. Vous la révoquez en un clic.",
      fictional: "Témoignages fictifs.",
      partners: "Ils recommandent Kairn à leurs clients (prescripteurs fictifs)",
      points: [
        "Lien unique, révocable à tout moment",
        "Aucun fichier exposé publiquement",
        "Badge réservé aux audits validés",
      ],
    },
    offers: {
      title: "Un prix lisible, à votre taille.",
      lead: "Un abonnement selon votre effectif, des frais d'installation pour l'audit initial. Rien de caché.",
    },
    teaser: {
      counter: (total: number) => `Question 1 sur ${total}`,
      lead: "Dix questions, une par écran. À la fin : votre score, vos trois actions prioritaires, et un résumé par email si vous le souhaitez.",
    },
    final: { title: "Une pierre après l'autre." },
  },
  pricing: {
    headcount: "Votre effectif",
    headcountValue: (n: number, plan: string) => `${n} salariés, offre conseillée : ${plan}`,
    billing: "Facturation",
    monthly: "Mensuel",
    annual: (n: number) => `Annuel, ${n} mois offerts`,
    recommended: "Conseillée pour vous",
    range: (min: number, max: number) => `${min} à ${max} salariés`,
    billedYearly: (amount: string) => `Facturé ${amount} HT par an. `,
    setup: (amount: string) => `Installation ${amount} HT.`,
    choose: (name: string) => `Choisir ${name}`,
    footnote:
      "Prix hors taxes. Sans engagement au-delà de la période en cours. Paiement sécurisé par Stripe.",
  },
  mocks: {
    audit: "Audit · Socle cyber",
    question: "Question 7 sur 25",
    saved: "Enregistré",
    progress: "Progression de l'audit",
    mfa: "La double authentification est-elle activée sur les messageries ?",
    answers: ["Oui, partout", "En partie", "Non", "Je ne sais pas"],
    plan: "Plan d'action",
    week: "3 actions cette semaine",
    ranked: "Classées par gain et par effort.",
    actions: [
      "Activer la double authentification",
      "Tester une restauration de sauvegarde",
      "Choisir une plateforme de réception",
    ],
    vault: "Coffre de preuves",
    proofs: [
      { n: "Politique de sauvegarde", d: "Valide jusqu'au 12/2027" },
      { n: "Attestation plateforme agréée", d: "Valide" },
      { n: "Registre des traitements", d: "Expire dans 12 jours" },
      { n: "Sensibilisation 2026", d: "14 participants" },
    ],
    verified: "Kairn Vérifié",
    published: "Page de confiance publiée",
  },
  app: {
    nav: {
      cockpit: "Cockpit",
      audit: "Audit",
      plan: "Plan d'action",
      evidence: "Preuves",
      reports: "Rapports",
      trust: "Page de confiance",
      team: "Équipe",
      billing: "Abonnement",
      partner: "Espace partenaire",
      portfolio: "Portefeuille",
      metrics: "Pilotage",
      crm: "Prospects",
      referentials: "Référentiels",
      templates: "Modèles d'emails",
      users: "Comptes",
      journal: "Journal d'audit",
    },
    shell: {
      mainNav: "Navigation principale",
      kairnSpaces: "Espaces Kairn",
      cockpitLabel: "Kairn, cockpit",
      logout: "Se déconnecter",
      lightTheme: "Thème clair",
      darkTheme: "Thème sombre",
      reduceMotion: "Réduire les animations",
      sounds: "Sons d'interface",
      switchOrg: "Changer d'organisation",
    },
  },
};

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? Widen<U>[]
      : T extends object
        ? { [K in keyof T]: Widen<T[K]> }
        : T;

export type Dict = Widen<typeof fr>;
