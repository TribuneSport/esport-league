import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Politique de confidentialité · Esport League" };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité">
      <p>
        Cette page explique, simplement, quelles données {LEGAL.siteName} collecte, pourquoi, et
        quels sont tes droits.
      </p>

      <h2>1. Qui est responsable de tes données</h2>
      <p>
        L’association <strong>{LEGAL.association}</strong> ({LEGAL.address}). Contact :{" "}
        <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
      </p>

      <h2>2. Les données que nous traitons</h2>
      <ul>
        <li>
          <strong>Ton compte</strong> : adresse e-mail, pseudo, avatar éventuel et mot de passe
          (conservé sous forme chiffrée, jamais lisible). Si tu te connectes avec Discord :
          les informations que Discord nous transmet (identifiant, pseudo, e-mail, image).
        </li>
        <li>
          <strong>Tes profils de joueur</strong> : pseudo en jeu, identifiant de jeu
          (facultatif) et avatar, pour chaque jeu.
        </li>
        <li>
          <strong>Tes activités</strong> : équipes et rôles, inscriptions, matchs, scores et
          buteurs déclarés, preuves (liens vidéo, captures) et notes que tu ajoutes.
        </li>
        <li>
          <strong>Tes notifications</strong> : l’historique de celles que tu reçois et, si tu
          les actives, l’abonnement technique de ton navigateur ou de ton téléphone.
        </li>
        <li>
          <strong>Des données techniques</strong> : session de connexion (adresse IP, type de
          navigateur, durée de validité) et journaux de l’hébergeur.
        </li>
      </ul>
      <p>
        Nous ne demandons ni ton nom civil, ni ton adresse postale, ni ton numéro de
        téléphone.
      </p>

      <h2>3. Pourquoi, et sur quelle base légale</h2>
      <ul>
        <li>
          Faire fonctionner ton compte, les compétitions et les notifications : c’est
          nécessaire au service que tu utilises.
        </li>
        <li>
          Assurer la sécurité du site, prévenir la triche et modérer : notre intérêt légitime.
        </li>
        <li>
          Notifications hors du site (push) : ton consentement, que tu donnes en cliquant sur
          « Activer les notifications » et que tu peux retirer à tout moment.
        </li>
      </ul>

      <h2>4. Ce qui est visible par les autres</h2>
      <p>
        Selon la visibilité choisie par l’organisateur, les compétitions, équipes, calendriers,
        scores et classements peuvent être consultés par tout visiteur, sans compte. Ton pseudo
        et tes résultats peuvent donc être publics. Ton adresse e-mail n’est pas affichée
        publiquement sur le site.
      </p>

      <h2>5. Qui reçoit tes données</h2>
      <ul>
        <li>Vercel Inc. (États-Unis) : hébergement du site.</li>
        <li>Neon : base de données, région : {LEGAL.dbRegion}.</li>
        <li>Discord : uniquement si tu choisis de te connecter avec Discord.</li>
        <li>
          Les services de notification de ton navigateur (par exemple Google, Apple, Mozilla ou
          Microsoft), si tu actives les notifications.
        </li>
      </ul>
      <p>
        Nous ne vendons pas tes données et nous n’affichons pas de publicité. Certains de ces
        prestataires sont situés hors de l’Union européenne : les transferts sont alors
        encadrés par les garanties prévues par le RGPD.
      </p>

      <h2>6. Combien de temps nous les gardons</h2>
      <ul>
        <li>
          Ton compte et tes profils : tant que ton compte existe. Nous pouvons supprimer un
          compte inactif depuis plus de trois ans, après t’en avoir informé.
        </li>
        <li>Tes notifications : tant que ton compte existe.</li>
        <li>
          Ton abonnement aux notifications push : jusqu’à ce que tu le désactives ou qu’il
          devienne invalide.
        </li>
        <li>Les sessions de connexion : pendant leur durée de validité.</li>
        <li>Les journaux de l’hébergeur : selon sa propre politique.</li>
      </ul>
      <p>
        Si ton compte est supprimé, ton profil de joueur est détaché de ton compte. Le pseudo
        de joueur utilisé dans les résultats passés peut rester affiché pour conserver
        l’historique des compétitions ; tu peux demander à le remplacer par un pseudo anonyme.
      </p>

      <h2>7. Cookies et stockage</h2>
      <p>
        Nous utilisons uniquement ce qui est nécessaire au fonctionnement du site : un cookie
        de connexion (session) et, pour les notifications, un petit programme du navigateur («
        service worker »). Nous n’utilisons ni cookie publicitaire, ni outil de mesure
        d’audience. Aucun bandeau de consentement n’est donc nécessaire.
      </p>

      <h2>8. Tes droits</h2>
      <p>
        Tu peux demander l’accès à tes données, leur rectification, leur effacement, la
        limitation ou l’opposition à leur traitement, leur portabilité, et retirer ton
        consentement à tout moment. Écris-nous à{" "}
        <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> : nous répondons
        dans un délai d’un mois. Si tu estimes que tes droits ne sont pas respectés, tu peux
        saisir la CNIL (
        <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">
          cnil.fr
        </a>
        ).
      </p>

      <h2>9. Mineurs</h2>
      <p>
        Le site est destiné aux personnes d’au moins {LEGAL.minAge} ans. En dessous,
        l’autorisation d’un parent ou d’un responsable légal est nécessaire. Un parent peut
        nous demander à tout moment l’accès aux données de son enfant ou leur suppression.
      </p>

      <h2>10. Sécurité</h2>
      <p>
        Les échanges sont chiffrés (HTTPS), les mots de passe ne sont jamais conservés en
        clair et l’accès aux données est limité à ce qui est nécessaire. Aucun système n’est
        infaillible : en cas d’incident touchant tes données, nous te préviendrons et
        préviendrons la CNIL si la loi l’exige.
      </p>

      <h2>11. Mises à jour</h2>
      <p>
        Cette politique peut évoluer ; la date de mise à jour figure en haut de la page. Voir
        aussi nos <Link href="/cgu">conditions d’utilisation</Link> et nos{" "}
        <Link href="/mentions-legales">mentions légales</Link>.
      </p>
    </LegalPage>
  );
}
