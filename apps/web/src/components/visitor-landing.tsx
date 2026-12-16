import Link from "next/link";

const steps = [
  {
    n: "01",
    title: "Crée ton compte",
    text: "Inscription gratuite en quelques secondes, sans carte bancaire.",
  },
  {
    n: "02",
    title: "Monte ou rejoins une équipe",
    text: "Choisis ton jeu et ton mode, invite tes joueurs ou inscris-toi à un tournoi.",
  },
  {
    n: "03",
    title: "Joue, valide, grimpe",
    text: "Les deux équipes confirment le score, le classement se met à jour tout seul.",
  },
];

const audiences = [
  {
    title: "Joueurs et équipes",
    text: "Calendrier, scores, preuves vidéo, classements et buteurs, sur ordinateur comme sur téléphone.",
    href: "/competitions",
    cta: "Trouver un tournoi",
    soon: false,
  },
  {
    title: "Organisateurs",
    text: "Championnats avec tirage au sort, calendrier automatique, arbitrage des litiges et page publique pour ton tournoi.",
    href: "/organisations",
    cta: "Organiser un tournoi",
    soon: false,
  },
  {
    title: "Streamers et commentateurs",
    text: "Espace commentateur, liens de diffusion sur chaque match et outils pour tes lives.",
    href: "/inscription",
    cta: "Me tenir informé",
    soon: true,
  },
];

const faq = [
  {
    q: "Est-ce gratuit ?",
    a: "Oui : jouer, créer une équipe et organiser un tournoi sont gratuits pendant la bêta. Des options Pro pour les grands tournois et les organisateurs réguliers viendront plus tard.",
  },
  {
    q: "Quels jeux sont disponibles ?",
    a: "Football, FPS, MOBA, combat, cartes, mobile… et un mode « Autre jeu » pour organiser un tournoi sur n’importe quel titre à affrontement direct.",
  },
  {
    q: "Comment le score est-il validé ?",
    a: "Chaque capitaine déclare le score. S’il est identique des deux côtés, il est validé automatiquement. Sinon, l’organisateur est alerté et tranche avec les preuves vidéo.",
  },
  {
    q: "Puis-je jouer seul ?",
    a: "Oui, les modes solo existent pour de nombreux jeux. Tu peux aussi rejoindre ou créer une équipe.",
  },
];

export function VisitorLanding({ gameCount }: { gameCount: number }) {
  const included = [
    { label: `${gameCount} jeux : football, FPS, MOBA, combat, cartes, mobile…`, soon: false },
    { label: "Tirage au sort et calendrier générés automatiquement", soon: false },
    { label: "Programmation des matchs entre capitaines", soon: false },
    { label: "Score validé par les deux équipes, litiges détectés automatiquement", soon: false },
    { label: "Preuves vidéo Twitch et YouTube, historique des décisions", soon: false },
    { label: "Classements d’équipes et de buteurs en direct", soon: false },
    { label: "Coupes à élimination directe", soon: true },
    { label: "Notifications et bot Discord", soon: true },
  ];

  return (
    <div>
      <section className="border-b border-blue-500/20 bg-gradient-to-r from-violet-600/25 via-fuchsia-600/15 to-cyan-500/15">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <div>
            <p className="font-display text-2xl font-extrabold uppercase">
              Rejoins l’arène
            </p>
            <p className="text-gray-300">
              Crée ton compte gratuit : joue, organise et suis tous les tournois.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/inscription"
              className="btn-neon rounded-lg px-6 py-3 font-bold uppercase tracking-wide"
            >
              S’inscrire gratuitement
            </Link>
            <Link
              href="/competitions"
              className="rounded-lg border border-blue-400/40 px-5 py-3 font-semibold text-blue-100 hover:bg-blue-500/10"
            >
              Voir les compétitions
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="font-display text-center text-3xl font-extrabold uppercase">
          Comment ça <span className="text-gradient">marche</span>
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="glass rounded-xl p-5">
              <p className="font-display text-4xl font-extrabold text-gradient">{s.n}</p>
              <p className="font-display mt-2 text-xl font-bold">{s.title}</p>
              <p className="mt-1 text-sm text-gray-400">{s.text}</p>
            </li>
          ))}
        </ol>

        <h2 className="font-display mt-16 text-center text-3xl font-extrabold uppercase">
          Pour <span className="text-gradient">tous</span> les passionnés
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {audiences.map((a) => (
            <div key={a.title} className="glass flex flex-col rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-xl font-bold">{a.title}</p>
                {a.soon && (
                  <span className="rounded-full bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-300">
                    Bientôt
                  </span>
                )}
              </div>
              <p className="mt-2 flex-1 text-sm text-gray-400">{a.text}</p>
              <Link
                href={a.href}
                className="mt-4 inline-block text-sm font-semibold text-blue-300 hover:underline"
              >
                {a.cta} →
              </Link>
            </div>
          ))}
        </div>

        <h2 className="font-display mt-16 text-center text-3xl font-extrabold uppercase">
          Ce qui est <span className="text-gradient">inclus</span>
        </h2>
        <div className="glass mx-auto mt-8 max-w-3xl rounded-xl p-6">
          <ul className="space-y-3">
            {included.map((item) => (
              <li key={item.label} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    item.soon
                      ? "bg-yellow-500/20 text-yellow-300"
                      : "bg-green-500/20 text-green-300"
                  }`}
                >
                  {item.soon ? "…" : "✓"}
                </span>
                <span className="text-gray-200">
                  {item.label}
                  {item.soon && (
                    <span className="ml-2 rounded-full bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-300">
                      Bientôt
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <h2 className="font-display mt-16 text-center text-3xl font-extrabold uppercase">
          Questions <span className="text-gradient">fréquentes</span>
        </h2>
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {faq.map((item) => (
            <details key={item.q} className="glass group rounded-xl p-4">
              <summary className="cursor-pointer font-semibold">{item.q}</summary>
              <p className="mt-2 text-sm text-gray-400">{item.a}</p>
            </details>
          ))}
        </div>

        <div className="hero-bg mt-16 rounded-2xl border border-blue-500/30 p-10 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">
            Prêt à entrer dans <span className="text-gradient">l’arène</span> ?
          </p>
          <p className="mx-auto mt-2 max-w-xl text-gray-300">
            Crée ton compte gratuitement et lance ton premier tournoi ou
            inscris ton équipe en quelques minutes.
          </p>
          <Link
            href="/inscription"
            className="btn-neon mt-6 inline-block rounded-lg px-8 py-3 font-bold uppercase tracking-wide"
          >
            S’inscrire gratuitement
          </Link>
        </div>
      </div>
    </div>
  );
}