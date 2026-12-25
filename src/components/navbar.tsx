"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import { Brand } from "./brand";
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
  const progress = useRef<HTMLElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState("hero");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (path.startsWith("/admin")) return;
    const sections = document.querySelectorAll("main > section[id]");
    function onScroll() {
      setScrolled(window.scrollY > 16);
      let current = "hero";
      sections.forEach((el) => {
        if (el.getBoundingClientRect().top <= innerHeight * 0.36)
          current = el.id;
      });
      setSection(current);
      if (progress.current) {
        const range = document.documentElement.scrollHeight - innerHeight;
        const amount =
          range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0;
        progress.current.style.transform = "scaleX(" + amount + ")";
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [path]);

  useEffect(() => {
    if (open) document.querySelector<HTMLElement>("#navigation a")?.focus();
  }, [open]);

  useEffect(() => {
    const nav = navigation.current;
    if (!nav) return;
    function placeDot() {
      const active = nav?.querySelector<HTMLElement>("[aria-current]");
      if (active)
        nav?.style.setProperty(
          "--dot",
          active.offsetLeft + active.offsetWidth / 2 + "px",
        );
    }
    const observer = new ResizeObserver(placeDot);
    observer.observe(nav);
    placeDot();
    return () => observer.disconnect();
  }, [path, section]);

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
          <Brand />
        </Link>
        <nav
          ref={navigation}
          id="navigation"
          className={open ? "expanded" : ""}
          aria-label="Main"
        >
          {links.map(([label, id]) => (
            <Link
              key={id}
              href={
                path === "/" ? "#" + id : id === "blog" ? "/blog" : "/#" + id
              }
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
          <i aria-hidden="true" className="waypoint" />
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
      {path === "/" && (
        <i ref={progress} className="read-line" aria-hidden="true" />
      )}
    </header>
  );
}
