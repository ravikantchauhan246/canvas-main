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
    const root = document.documentElement;
    let offsets: { id: string; top: number }[] = [];
    let pageHeight = 0;
    let current = "";
    let solid: boolean | undefined;

    function onScroll() {
      const y = window.scrollY;
      const height = window.innerHeight;
      const at = y + height * 0.36;
      let next = "hero";
      for (const { id, top } of offsets) {
        if (top > at) break;
        next = id;
      }
      if (next !== current) {
        current = next;
        setSection(current);
      }
      const pastTop = y > 16;
      if (solid !== pastTop) {
        solid = pastTop;
        setScrolled(solid);
      }
      if (progress.current) {
        const range = pageHeight - height;
        const amount = range > 0 ? Math.max(0, Math.min(1, y / range)) : 0;
        progress.current.style.transform = "scaleX(" + amount + ")";
      }
    }

    // The sections stay in document flow. Measure only when their layout
    // changes, including font swaps and wrapping dynamic portfolio content.
    function measure() {
      const y = window.scrollY;
      offsets = Array.from(sections, (el) => ({
        id: el.id,
        top: el.getBoundingClientRect().top + y,
      }));
      pageHeight = root.scrollHeight;
      onScroll();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    sections.forEach((section) => observer.observe(section));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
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
          prefetch={path === "/" ? false : null}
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
              prefetch={path === "/" ? false : null}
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
            prefetch={path === "/" ? false : null}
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
