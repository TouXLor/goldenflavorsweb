import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Facebook, Mail, Phone } from "lucide-react";
import { NAV_LINKS } from "../data/navigation";
import { INFO } from "../data/info";
import { scrollToId } from "../utils/scroll";
import gfLogo from "../assets/imgs/GF_Logo.png";

gsap.registerPlugin(ScrollTrigger);

const go = (id: string) => (e: MouseEvent) => {
  e.preventDefault();
  scrollToId(id);
};

export const Logo = ({ large = false }: { large?: boolean }) => (
  <span className={large ? "logo logo--lg" : "logo"}>
    <img
      className="logo__mark"
      aria-hidden="true"
      src={gfLogo}
      alt="Golden Flavors Logo"
      width="140" // Replace with your actual logo width aspect ratio
      height="40" // Replace with your actual logo height aspect ratio
      loading="eager"
      fetchPriority="high"
    />
    {large && <span className="logo__word">GOLDEN FLAVORS</span>}
  </span>
);

export function Nav({ isHomePage = true }: { isHomePage?: boolean }) {
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const topLineRef = useRef<SVGLineElement>(null);
  const middleLineRef = useRef<SVGLineElement>(null);
  const bottomLineRef = useRef<SVGLineElement>(null);
  const circleRef = useRef<SVGCircleElement>(null);
  const menuIconTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const hrefFor = (id: string) => (isHomePage ? `#${id}` : `/#${id}`);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const ctx = gsap.context(() => {
      const slide = gsap
        .from(header, {
          yPercent: -100,
          duration: 0.35,
          ease: "power2.out",
          paused: true,
        })
        .progress(1);

      ScrollTrigger.create({
        start: "top top",
        end: "max",
        onUpdate: (self) => {
          const nearTop = self.scroll() < 80;
          if (self.direction === -1 || nearTop) {
            slide.play();
          } else {
            slide.reverse();
          }
        },
      });
    }, headerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const topLine = topLineRef.current;
    const middleLine = middleLineRef.current;
    const bottomLine = bottomLineRef.current;
    const circle = circleRef.current;
    if (!topLine || !middleLine || !bottomLine || !circle) return;

    const timeline = gsap
      .timeline({ paused: true })
      .to(
        topLine,
        {
          rotation: 45,
          y: 30,
          transformOrigin: "center center",
          duration: 0.4,
          ease: "power2.inOut",
        },
        0,
      )
      .to(
        bottomLine,
        {
          rotation: -45,
          y: -30,
          transformOrigin: "center center",
          duration: 0.4,
          ease: "power2.inOut",
        },
        0,
      )
      .to(
        middleLine,
        {
          opacity: 0,
          scale: 0.8,
          duration: 0.3,
          ease: "power2.inOut",
        },
        0,
      )
      .to(
        circle,
        {
          opacity: 1,
          strokeDashoffset: 0,
          duration: 0.6,
          ease: "power3.inOut",
        },
        "-=0.2",
      )
      .to(
        [topLine, bottomLine],
        {
          scale: 1,
          duration: 0.2,
          ease: "power2.inOut",
        },
        "-=0.4",
      );

    menuIconTimelineRef.current = timeline;
    return () => {
      timeline.kill();
      menuIconTimelineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const timeline = menuIconTimelineRef.current;
    if (!timeline) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) {
      timeline.progress(menuOpen ? 1 : 0);
    } else if (menuOpen) {
      timeline.play();
    } else {
      timeline.reverse();
    }
  }, [menuOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };

    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    const previousOverflow = document.body.style.overflow;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    document.body.style.overflow = "hidden";
    gsap.fromTo(
      menu,
      { xPercent: 100 },
      {
        xPercent: 0,
        duration: prefersReducedMotion ? 0 : 1,
        ease: "power3.out",
        onComplete: () => menu.querySelector<HTMLAnchorElement>("a")?.focus(),
      },
    );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      gsap.killTweensOf(menu);
    };
  }, [menuOpen]);

  const closeMenu = () => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const iconTimeline = menuIconTimelineRef.current;
    if (iconTimeline) {
      if (prefersReducedMotion) iconTimeline.progress(0);
      else iconTimeline.reverse();
    }

    const menu = menuRef.current;
    if (!menu) {
      setMenuOpen(false);
      return;
    }

    gsap.to(menu, {
      xPercent: 100,
      duration: prefersReducedMotion ? 0 : 0.3,
      ease: "power2.in",
      onComplete: () => {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      },
    });
  };

  const handleNavigation = (id: string) => (event: MouseEvent) => {
    if (isHomePage) go(id)(event);
    closeMenu();
  };

  return (
    <>
      <header className="nav" ref={headerRef}>
        <a
          href={hrefFor("top")}
          onClick={handleNavigation("top")}
          aria-label="Golden Flavors home"
        >
          <Logo />
        </a>
        <nav aria-label="Primary">
          {NAV_LINKS.map((l) => (
            <a key={l.id} href={hrefFor(l.id)} onClick={handleNavigation(l.id)}>
              {l.label}
            </a>
          ))}
          <a
            href={hrefFor("find")}
            onClick={handleNavigation("find")}
            className="nav__cta"
          >
            Find Us
          </a>
        </nav>
        <button
          ref={menuButtonRef}
          type="button"
          className="nav__menu-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
        >
          <svg
            className="nav__menu-icon"
            viewBox="0 0 200 200"
            aria-hidden="true"
          >
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="14"
              strokeLinecap="round"
            >
              <line ref={topLineRef} x1="40" y1="70" x2="160" y2="70" />
              <line
                ref={middleLineRef}
                x1="40"
                y1="100"
                x2="160"
                y2="100"
              />
              <line
                ref={bottomLineRef}
                x1="40"
                y1="130"
                x2="160"
                y2="130"
              />
              <circle
                ref={circleRef}
                cx="100"
                cy="100"
                r="65"
                opacity="0"
                strokeDasharray="408"
                strokeDashoffset="408"
              />
            </g>
          </svg>
        </button>
      </header>
      {menuOpen && (
        <nav
          ref={menuRef}
          id="mobile-navigation"
          className="nav__mobile-menu"
          aria-label="Mobile"
        >
          <ol className="nav__mobile-links">
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={hrefFor(link.id)}
                  onClick={handleNavigation(link.id)}
                  className="nav__mobile-link"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ol>
          <div className="nav__mobile-actions">
            <div
              className="nav__mobile-socials"
              role="group"
              aria-label="Contact and social links"
            >
              <a
                className="nav__mobile-social-link"
                href={`mailto:${INFO.email}`}
                onClick={closeMenu}
                aria-label={`Email ${INFO.email}`}
              >
                <Mail size={20} aria-hidden="true" />
              </a>
              <a
                className="nav__mobile-social-link"
                href={`tel:${INFO.phone.replace(/\D/g, "")}`}
                onClick={closeMenu}
                aria-label={`Call ${INFO.phone}`}
              >
                <Phone size={20} aria-hidden="true" />
              </a>
              <a
                className="nav__mobile-social-link"
                href={INFO.facebook}
                onClick={closeMenu}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <Facebook size={20} aria-hidden="true" />
              </a>
            </div>
            <a
              href={hrefFor("find")}
              onClick={handleNavigation("find")}
              className="nav__mobile-cta"
            >
              Find Us
            </a>
          </div>
        </nav>
      )}
    </>
  );
}
