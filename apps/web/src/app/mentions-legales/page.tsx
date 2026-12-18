import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Mentions légales · Esport League" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>
        Le site <strong>{LEGAL.siteName}</strong> ({LEGAL.siteUrl}) est édité par l’association{" "}
        <strong>{LEGAL.association}</strong>.
      </p>
      <ul>
        <li>Siège social : {LEGAL.address}</li>
        <li>Numéro RNA : {LEGAL.rna}</li>
        <li>Directeur ou directrice de la publication : {LEGAL.publicationDirector}</li>
        <li>
          Contact : <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
        </li>
      </ul>

      <h2>Hébergement</h2>
      <ul>
        <li>
          Site : Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis (
          <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">
            vercel.com
          </a>
          ).
        </li>
        <li>
          Base de données : Neon, hébergée dans la région suivante : {LEGAL.dbRegion}.
        </li>
      </ul>

      <h2>Propriété intellectuelle</h2>
      <p>
        Le design, les textes et le code du site appartiennent à leurs auteurs. Les noms de
        jeux, les logos et les marques cités sur le site appartiennent à leurs propriétaires
        respectifs. {LEGAL.siteName} n’est ni affilié, ni parrainé, ni approuvé par les
        éditeurs de jeux ou les plateformes de jeu.
      </p>

      <h2>Contenus publiés par les utilisateurs</h2>
      <p>
        Les pseudos, noms d’équipes, avatars, notes et liens de preuve sont publiés sous la
        responsabilité de leurs auteurs. Pour signaler un contenu illégal ou inapproprié,
        écris-nous à <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> en
        indiquant l’adresse de la page concernée : nous le traiterons rapidement.
      </p>

      <h2>Données personnelles et cookies</h2>
      <p>
        Le traitement de tes données est détaillé dans notre{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>

      <h2>Droit applicable</h2>
      <p>Les présentes mentions sont soumises au droit français.</p>
    </LegalPage>
  );
}
