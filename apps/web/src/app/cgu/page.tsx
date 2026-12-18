import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Conditions d’utilisation · Esport League" };

export default function CguPage() {
  return (
    <LegalPage title="Conditions d’utilisation">
      <h2>1. À quoi sert le site</h2>
      <p>
        {LEGAL.siteName} est une plateforme gratuite pour organiser et suivre des compétitions
        de jeux vidéo (championnats, coupes, tournois) : inscription des équipes, tirage au
        sort, calendrier, déclaration des scores et classements. Ces conditions fixent les
        règles d’utilisation. En créant un compte ou en utilisant le site, tu les acceptes.
      </p>

      <h2>2. Ton compte</h2>
      <ul>
        <li>
          Tu dois avoir au moins {LEGAL.minAge} ans. En dessous, l’accord d’un parent ou d’un
          responsable légal est nécessaire.
        </li>
        <li>Les informations que tu donnes doivent être exactes. Un seul compte par personne.</li>
        <li>
          Garde ton mot de passe confidentiel : tu es responsable de ce qui est fait avec ton
          compte. Préviens-nous si tu penses qu’il a été piraté.
        </li>
        <li>Tu peux aussi te connecter avec ton compte Discord.</li>
      </ul>

      <h2>3. Les rôles</h2>
      <ul>
        <li>
          <strong>Joueur</strong> : il a un profil par jeu et fait partie d’équipes.
        </li>
        <li>
          <strong>Capitaine</strong> : il gère son équipe, ses inscriptions, les créneaux de
          match et la déclaration des scores.
        </li>
        <li>
          <strong>Organisateur</strong> : il crée et gère ses compétitions (règles, acceptation
          des équipes, tirage au sort, validation des résultats, litiges).
        </li>
      </ul>
      <p>
        Chaque organisateur est responsable de sa compétition, de ses règles et de ses
        décisions. L’association fournit l’outil et n’organise pas les compétitions des autres.
      </p>

      <h2>4. Compétitions et résultats</h2>
      <ul>
        <li>
          Les règles d’une compétition sont celles de son organisateur. En t’inscrivant, tu les
          acceptes.
        </li>
        <li>
          Les deux équipes déclarent le score de bonne foi. Si les scores diffèrent, le match
          passe en litige et l’organisateur tranche, avec les preuves fournies (liens vidéo ou
          captures d’écran).
        </li>
        <li>
          L’organisateur peut corriger un résultat. Sur sa compétition, sa décision est
          définitive.
        </li>
        <li>
          Dans une coupe, un match doit avoir un vainqueur (prolongation ou tirs au but selon
          le jeu).
        </li>
      </ul>

      <h2>5. Ce qui est interdit</h2>
      <ul>
        <li>
          Tricher : logiciels de triche, arrangements de résultats, partage de comptes,
          usurpation d’identité ou de pseudo.
        </li>
        <li>Insulter, harceler, discriminer ou menacer d’autres utilisateurs.</li>
        <li>
          Publier des contenus illégaux, haineux, sexuels ou violents, ou de fausses preuves.
        </li>
        <li>
          Perturber le site : attaques, tentatives d’accès non autorisé, collecte automatisée
          massive de données.
        </li>
        <li>Utiliser le site pour organiser des paris ou des jeux d’argent.</li>
      </ul>

      <h2>6. Les contenus que tu publies</h2>
      <p>
        Tu publies notamment ton pseudo, des noms d’équipes, des avatars, des notes et des
        liens de preuve. Tu confirmes avoir le droit de les publier. Tu nous autorises à les
        afficher sur le site pour faire fonctionner le service. Nous pouvons retirer un contenu
        qui ne respecte pas ces conditions.
      </p>

      <h2>7. Modération</h2>
      <p>
        Pour signaler un contenu ou un comportement, écris-nous à{" "}
        <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>. Selon la gravité,
        nous pouvons envoyer un avertissement, retirer un contenu, suspendre ou supprimer un
        compte, sans préavis en cas de manquement grave ou répété.
      </p>

      <h2>8. Propriété intellectuelle et jeux tiers</h2>
      <p>
        Le site, son design et son code appartiennent à leurs auteurs. Les jeux, noms et logos
        cités appartiennent à leurs propriétaires. {LEGAL.siteName} n’est pas affilié aux
        éditeurs de jeux ou aux plateformes de jeu.
      </p>

      <h2>9. Un site en phase de test</h2>
      <p>
        Le site est en cours de développement. Il peut contenir des erreurs, être interrompu ou
        voir ses données réinitialisées. Nous faisons le maximum pour éviter les pertes, mais
        sans garantie.
      </p>

      <h2>10. Gratuité</h2>
      <p>
        Le service est gratuit. À ce jour, la plateforme ne gère aucun paiement, aucun pari et
        aucune remise de gains en argent. Si des services payants sont ajoutés un jour, leurs
        conditions seront présentées clairement avant toute souscription.
      </p>

      <h2>11. Responsabilité</h2>
      <p>
        Dans les limites permises par la loi, l’association n’est pas responsable des décisions
        des organisateurs, du comportement des utilisateurs, du contenu des sites externes vers
        lesquels pointent les liens de preuve, des interruptions du service ni des dommages
        indirects. Rien dans ces conditions n’exclut une responsabilité qui ne peut pas être
        exclue par la loi.
      </p>

      <h2>12. Tes données personnelles</h2>
      <p>
        Elles sont traitées comme expliqué dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>. Pour supprimer ton
        compte, écris-nous à <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
      </p>

      <h2>13. Modification de ces conditions</h2>
      <p>
        Nous pouvons mettre à jour ces conditions ; la date de mise à jour figure en haut de la
        page. Les changements importants sont annoncés sur le site. Continuer à utiliser le site
        après une modification vaut acceptation.
      </p>

      <h2>14. Droit applicable et contact</h2>
      <p>
        Ces conditions sont soumises au droit français. En cas de difficulté, écris-nous
        d’abord à <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> pour
        chercher une solution amiable. À défaut, les tribunaux français sont compétents.
      </p>
    </LegalPage>
  );
}
