import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-blue-500/20 bg-[color:var(--el-surface-2)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-3">
        <div>
          <p className="font-display text-lg font-extrabold">
            <span className="text-gradient">ESPORT</span> LEAGUE
          </p>
          <p className="mt-2 text-sm text-gray-400">
            La plateforme de tournois et de championnats de jeux vidéo : organise,
            joue et suis les résultats en direct.
          </p>
        </div>
        <div>
          <p className="font-display font-bold uppercase tracking-wide">Plateforme</p>
          <ul className="mt-3 space-y-2 text-sm text-gray-400">
            <li>
              <Link href="/competitions" className="hover:text-white">
                Compétitions
              </Link>
            </li>
            <li>
              <Link href="/jeux" className="hover:text-white">
                Jeux
              </Link>
            </li>
            <li>
              <Link href="/equipes" className="hover:text-white">
                Équipes
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-display font-bold uppercase tracking-wide">Organisateurs</p>
          <ul className="mt-3 space-y-2 text-sm text-gray-400">
            <li>
              <Link href="/organisations" className="hover:text-white">
                Organiser un tournoi
              </Link>
            </li>
            <li>
              <Link href="/inscription" className="hover:text-white">
                Créer un compte
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-blue-500/10 py-4 text-center text-xs text-gray-500">
        © Esport League. Tous droits réservés.
      </div>
    </footer>
  );
}