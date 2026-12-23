import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Download,
  MapPin,
} from "lucide-react";
import Contact from "@/components/Contact";
import { Motion } from "@/components/motion";
import { Monitor } from "@/components/monitor";
import { Portrait } from "@/components/portrait";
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

function ResumeLink() {
  return (
    <a
      className="pill outline"
      href="/resume.pdf"
      download="Ravikant-Chauhan-Resume.pdf"
    >
      Résumé <Download size={17} />
    </a>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export default function Page() {
  const job = DATA.work[0];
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
              [
                "Experience",
                job.company,
                job.title,
                job.start + " – " + job.end,
              ],
              [
                "Stack",
                DATA.skills.slice(0, 4).join("   "),
                DATA.skills.slice(4, 7).join("   "),
                DATA.skills.slice(7).join("   "),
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

      <section className="wrap split" id="about">
        <div data-reveal>
          <p className="eyebrow">01 / About</p>
          <h2>
            About me<span>.</span>
          </h2>
          <a
            className="location mobile-location"
            href={DATA.locationLink}
            target="_blank"
            rel="noreferrer"
          >
            <MapPin size={16} />
            {DATA.location}
          </a>
        </div>
        <div className="bio" data-reveal>
          <Portrait src={DATA.avatarUrl} initials={DATA.initials} />
          <p>{DATA.summary}</p>
          <Link href="/blog" className="text-link">
            Read my blog <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <section className="wrap split" id="work">
        <div data-reveal>
          <p className="eyebrow">02 / Background</p>
          <h2>
            Experience<span>.</span>
          </h2>
          <ResumeLink />
        </div>
        <div className="timeline">
          {DATA.work.map((job) => (
            <article key={job.company} data-reveal>
              <div className="entry-head">
                <a
                  href={job.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mark"
                >
                  <Image
                    src={job.logoUrl}
                    width={90}
                    height={44}
                    alt={job.company}
                  />
                </a>
                <div>
                  <h3>{job.title}</h3>
                  <a
                    href={job.href}
                    target="_blank"
                    rel="noreferrer"
                    className="company"
                  >
                    {job.company} <ArrowUpRight size={16} />
                  </a>
                </div>
              </div>
              <div className="period">
                {job.start} – {job.end} · {job.location}
              </div>
              <div className="role-detail">
                {job.description.split(/(?<=\.) /).map((sentence) => (
                  <p key={sentence}>{sentence}</p>
                ))}
              </div>
            </article>
          ))}
          <div id="education">
            <p className="eyebrow">Education</p>
            {DATA.education.map((item) => (
              <article key={item.school} data-reveal>
                <div className="entry-head">
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="mark"
                  >
                    <Image
                      src={item.logoUrl}
                      width={56}
                      height={56}
                      alt={item.school}
                    />
                  </a>
                  <div>
                    <h3>{item.degree}</h3>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="company"
                    >
                      {item.school} <ArrowUpRight size={16} />
                    </a>
                  </div>
                </div>
                <div className="period">
                  {item.start} – {item.end}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap split" id="skills">
        <div data-reveal>
          <p className="eyebrow">03 / Toolkit</p>
          <h2>
            Skills<span>.</span>
          </h2>
        </div>
        <ul data-reveal className="skill-list">
          {DATA.skills.map((skill, index) => (
            <li key={skill}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {skill}
            </li>
          ))}
        </ul>
      </section>

      <section id="contact">
        <div className="wrap split">
          <div data-reveal>
            <p className="eyebrow">04 / Contact</p>
            <h2>
              Let’s talk<span>.</span>
            </h2>
            <a className="text-link" href={"mailto:" + DATA.contact.email}>
              {DATA.contact.email} <ArrowUpRight size={18} />
            </a>
            <Socials />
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
