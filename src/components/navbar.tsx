"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Home", "hero"],
  ["About", "about"],
  ["Experience", "work"],
  ["Skills", "skills"],
  ["Blog", "blog"],
];

export default function Navbar() {
  const path = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState("hero");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sections = document.querySelectorAll("main > section[id]");
    function onScroll() {
      setScrolled(window.scrollY > 16);
      let current = "hero";
      sections.forEach((el) => {
        if (el.getBoundingClientRect().top <= innerHeight * 0.36)
          current = el.id;
      });
      setSection(current);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  useEffect(() => {
    if (open) document.querySelector<HTMLElement>("#navigation a")?.focus();
  }, [open]);

  if (path === "/admin" || path.startsWith("/admin/")) return null;

  return (
    <header
      className={scrolled || open ? "solid" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          document.getElementById("menu-toggle")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="wrap header-inner">
        <Link
          className="logo"
          href="/#hero"
          aria-label="Ravikant Chauhan home"
          onClick={() => setOpen(false)}
        >
          <svg
            width="62"
            height="35"
            viewBox="0 0 62 35"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M0 33 7 2h14c15 0 13 18 2 21l5 10H18l-5-13-3 13zm14-23-1.5 7H19c5 0 6-7 1.5-7z"
            />
            <path d="M57 12h-9c-2-6-12-2-12 7 0 7 7 9 11 2h9C50 39 27 37 27 21 27 0 55-7 57 12" />
            <circle cx="57" cy="29.5" r="4" fill="var(--accent)" />
          </svg>
        </Link>
        <nav
          id="navigation"
          className={open ? "expanded" : ""}
          aria-label="Main"
        >
          {links.map(([label, id]) => (
            <Link
              key={id}
              href={id === "blog" ? "/blog" : "/#" + id}
              aria-current={
                (path.startsWith("/blog") ? id === "blog" : section === id)
                  ? "location"
                  : undefined
              }
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <button
            className="theme icon-button"
            aria-label="Toggle color theme"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Moon size={20} />
            <Sun size={21} />
          </button>
          <Link
            href="/#contact"
            className="pill talk"
            onClick={() => setOpen(false)}
          >
            Let’s talk <ArrowUpRight size={17} />
          </Link>
          <button
            id="menu-toggle"
            className="icon-button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
