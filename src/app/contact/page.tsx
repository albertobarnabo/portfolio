import type { Metadata } from "next";
import Image from "next/image";
import { FiArrowUpRight, FiClock, FiMail } from "react-icons/fi";
import { SiGithub, SiHuggingface, SiLinkedin } from "react-icons/si";
import { SITE } from "@/data/site";
import { CONTACT_PATH } from "@/data/routes";
import { pageMeta } from "@/lib/meta";
import { fmt, getStats } from "@/lib/stats";
import { Flag } from "@/components/Flags";
import { CopyEmail, LocalTime } from "./ContactBits";

export const metadata: Metadata = pageMeta(
  "Contact",
  `How to reach ${SITE.name}: email, LinkedIn, GitHub and Hugging Face.`,
  CONTACT_PATH,
);
export const revalidate = 86400;

const bare = (url: string) => decodeURIComponent(url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""));

/** Email first, with a copy button and the local time; the three profiles beside it. */
export default async function ContactPage() {
  const stats = await getStats();
  const downloads = stats.modelDownloads + stats.datasetDownloads;
  const profiles = [
    { name: "LinkedIn", href: SITE.linkedin, Icon: SiLinkedin, tone: "is-linkedin", line: "Work history and education" },
    { name: "GitHub", href: SITE.github, Icon: SiGithub, tone: "is-github", line: `${stats.repos} public repositories` },
    {
      name: "Hugging Face",
      href: SITE.hf,
      Icon: SiHuggingface,
      tone: "is-hf",
      line: `${stats.modelCount} models and ${stats.datasetCount} datasets, ${fmt(downloads)} downloads`,
    },
  ];

  return (
    <>
      <section className="neo-pagehead" aria-labelledby="page-title">
        <div className="neo-wrap">
          <h1 id="page-title" className="neo-page-h1">Contact</h1>
          <p className="neo-page-lede">Email is the most direct way to reach me. I’m also on LinkedIn, GitHub and Hugging Face.</p>
        </div>
      </section>

      <section className="neo-section neo-reach-section" aria-label="Ways to get in touch">
        <div className="neo-wrap neo-reach">
          <div className="neo-mailcard">
            <div className="neo-mailcard-who">
              <span className="neo-avatar">
                <Image src="/profile_photo.jpg" alt="" width={800} height={800} sizes="180px" />
              </span>
              <span>
                <span className="neo-mailcard-name">{SITE.name}</span>
                <span className="neo-mailcard-role">
                  {SITE.role} · {SITE.org}
                </span>
              </span>
            </div>
            <p className="neo-mailcard-k">
              <FiMail aria-hidden /> Email
            </p>
            <a id="contact-email" href={`mailto:${SITE.email}`} className="neo-mailcard-addr">
              {SITE.email}
            </a>
            <div className="neo-mailcard-ctas">
              <a href={`mailto:${SITE.email}`} className="neo-btn neo-btn-blue">Write an email</a>
              <CopyEmail email={SITE.email} />
            </div>
            <ul className="neo-mailcard-where">
              <li>
                <span className="neo-mailcard-flag" aria-hidden><Flag code="de" /></span>
                {SITE.city}, Germany
              </li>
              <li>
                <FiClock aria-hidden />
                <LocalTime zone="Europe/Berlin" />
              </li>
            </ul>
          </div>

          <ul className="neo-profiles" aria-label="Profiles">
            {profiles.map(({ name, href, Icon, tone, line }) => (
              <li key={name}>
                <a href={href} target="_blank" rel="noreferrer" className={`neo-profile ${tone}`}>
                  <span className="neo-profile-icon" aria-hidden><Icon /></span>
                  <span className="neo-profile-main">
                    <span className="neo-profile-name">{name}</span>
                    <span className="neo-profile-url">{bare(href)}</span>
                    <span className="neo-profile-line">{line}</span>
                  </span>
                  <span className="neo-profile-go" aria-hidden><FiArrowUpRight /></span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
