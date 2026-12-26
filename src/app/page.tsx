import { Profile } from "@/components/desk/profile";
import { Skills } from "@/components/desk/skills";
import { Experience } from "@/components/desk/experience";
import { Writing } from "@/components/desk/writing";
import { Email } from "@/components/desk/email";
import { Kicker, Title } from "@/components/desk/elements";
import "./desk.css";
import { ArrowDown, ArrowUp, Download, MapPin } from "lucide-react";
import Contact from "@/components/Contact";
import { Motion } from "@/components/motion";
import { Monitor } from "@/components/monitor";

import { portfolio, logoBase } from "@/lib/public-portfolio";
import { dates, keyText } from "@/lib/portfolio";
import { DATA } from "@/data/resume";

function Socials() {
  return (
    <div className="socials">
      {Object.values(DATA.contact.social)
        .filter((item) => item.navbar)
        .map((item) => (
          <a
            href={item.url}
            key={item.name}
            aria-label={item.name}
            target="_blank"
            rel="noreferrer"
          >
            <item.icon aria-hidden="true" />
          </a>
        ))}
    </div>
  );
}

function ResumeLink({ label = "Résumé" }: { label?: string }) {
  return (
    <a
      className="pill outline"
      href="/resume.pdf"
      download="Ravikant-Chauhan-Resume.pdf"
    >
      {label} <Download size={17} />
    </a>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export const revalidate = 300;

export default async function Page() {
  const { experience, skills } = await portfolio();
  const job = experience[0];
  const stack = skills.slice(0, 10).map(keyText);
  const fit = (s: string) => (s.length <= 32 ? s : s.slice(0, 31) + "…");
  const [first, last] = DATA.name.split(" ");
  return (
    <main id="main">
      <Motion />
      <section id="hero">
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="eyebrow role">
              <span aria-hidden="true" /> Software Developer
            </p>
            <h1>
              {first} <br />
              {last}
              <span>.</span>
            </h1>
            <div className="actions">
              <a className="pill primary" href="#work">
                View experience <ArrowDown size={18} />
              </a>
              <ResumeLink />
            </div>
          </div>
          <Monitor
            cards={[
              [DATA.name, "Software Developer", DATA.location],
              job
                ? [
                    "Experience",
                    fit(job.company),
                    fit(job.title),
                    fit(dates(job)),
                  ]
                : [
                    "Education",
                    fit(DATA.education[0].school),
                    fit(DATA.education[0].degree),
                  ],
              [
                "Stack",
                fit(stack.slice(0, 4).join("   ")),
                fit(stack.slice(4, 7).join("   ")),
                fit(stack.slice(7).join("   ")),
              ],
            ]}
          />
          <div className="hero-base">
            <Socials />
            <a
              className="location"
              href={DATA.locationLink}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={16} />
              {DATA.location}
            </a>
          </div>
        </div>
      </section>

      <Profile name={DATA.name} location={DATA.location} />
      <Experience jobs={experience} logoBase={logoBase} uni={DATA.education[0]}>
        <ResumeLink label="Download résumé" />
      </Experience>
      <Skills skills={skills} />
      <Writing />
      <section className="chapter" id="contact">
        <div className="wrap body-grid">
          <div className="copy">
            <Kicker n="05">Contact</Kicker>
            <Title>Let’s talk</Title>
            <Email address={DATA.contact.email} />
            <Socials />
            <svg viewBox="0 0 435 146" className="flight" aria-hidden="true">
              <path
                className="flight-path"
                d="M3 77C51 107 136 142 181 94C236 39 135 17 143 80C150 145 260 124 333 58"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeDasharray="6 7"
              />
              <g className="plane">
                <path fill="#b5370c" d="m318 35 92-28-68 63-1-22Z" />
                <path fill="#ff6c2d" d="m318 35 92-28-69 41Z" />
                <path fill="#fa4d0c" d="m342 70 11-17 57-46Z" />
                <path fill="#ff8043" d="m349 51 61-44-37 67Z" />
                <path fill="#ffab69" d="m349 51 61-44-59 46Z" />
              </g>
            </svg>
          </div>
          <Contact />
        </div>
        <footer className="wrap">
          <span>
            © {new Date().getFullYear()} {DATA.name}
          </span>
          <a href="#hero">
            Back to top <ArrowUp size={16} />
          </a>
        </footer>
      </section>
    </main>
  );
}
