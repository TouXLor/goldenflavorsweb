import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { CATEGORIES, type Category } from "../data/menu";
import { buildDirectionsUrl, isClosed, todayKey } from "../utils/schedule";
import { useSchedule } from "../utils/useSchedule";
import { scrollToId } from "../utils/scroll";
import { getSiteImage } from "../data/images";

const goToFind = (event: MouseEvent<HTMLAnchorElement>) => {
  event.preventDefault();
  scrollToId("find");
};

function MenuItemCard({
  item,
}: {
  item: Category["items"][number];
}) {
  return (
    <article className="card">
      <div className="card__media">
        <img src={item.image} alt={item.name} loading="lazy" />
        {item.popular && (
          <span className="badge">
            Popular
            <img
              src={getSiteImage("popular-star")}
              alt=""
              aria-hidden="true"
            />
          </span>
        )}
      </div>
      <div className="card_title_container">
        <h4>{item.name}</h4>
        <span className="card_price">{item.price}</span>
      </div>
      <p>{item.desc}</p>
    </article>
  );
}

function CategorySection({
  category,
  compact = false,
}: {
  category: Category;
  compact?: boolean;
}) {
  const sortedItems = [...category.items].sort((a, b) => {
    const popularOrder =
      Number(Boolean(b.popular)) - Number(Boolean(a.popular));
    return popularOrder || a.name.localeCompare(b.name);
  });

  return (
    <section
      id={category.id}
      className={`menu__cat${compact ? " menu__cat--compact" : ""}`}
      aria-labelledby={`${category.id}-heading`}
    >
      <h3 id={`${category.id}-heading`}>{category.title}</h3>
      <div className="menu__row">
        {sortedItems.map((item) => (
          <MenuItemCard item={item} key={item.id} />
        ))}
      </div>
    </section>
  );
}

export function Menu() {
  const [active, setActive] = useState(CATEGORIES[0].id);
  const { schedule, loading, error } = useSchedule();
  const todayStop = schedule.find((item) => item.date === todayKey());
  const todayLocation =
    todayStop && !isClosed(todayStop) && todayStop.location.trim()
      ? todayStop.location
      : "";
  const mainCategories = CATEGORIES.filter(
    (category) => category.id !== "drinks" && category.id !== "others",
  );
  const extraCategories = CATEGORIES.filter(
    (category) => category.id === "drinks" || category.id === "others",
  );

  useEffect(() => {
    const sections = CATEGORIES.map((category) =>
      document.getElementById(category.id),
    ).filter((section): section is HTMLElement => section !== null);
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.target.getBoundingClientRect().top -
              b.target.getBoundingClientRect().top,
          );
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const jumpToCategory = (id: string) => {
    setActive(id);
    scrollToId(id);
  };

  return (
    <section id="menu" className="menu">
      <div className="menu__header">
        <h2 className="menu__hook">
          Discover Street Food Crafted With Flavor And Fun
        </h2>
        <span className="menu__eyebrow">Our Menu</span>
      </div>

      <nav className="menu__mobile-nav" aria-label="Jump to menu category">
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            className="menu__chip"
            aria-current={active === category.id}
            onClick={() => jumpToCategory(category.id)}
          >
            {category.title}
          </button>
        ))}
      </nav>

      <div className="menu__layout">
        <aside className="menu__sidebar">
          <nav className="menu__jump" aria-label="Jump to menu category">
            <span className="menu__jump-title">Jump to</span>
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                className="menu__jump-link"
                aria-current={active === category.id}
                onClick={() => jumpToCategory(category.id)}
              >
                <span>{category.title}</span>
                <span className="menu__count">{category.items.length}</span>
              </button>
            ))}
          </nav>
          <div className="menu__sidebar-cta">
            <strong>Hungry?</strong>
            <span>Find us today</span>
            <a href="#find" onClick={goToFind}>
              Directions &amp; hours
            </a>
          </div>
        </aside>

        <div className="menu__catalog">
          {mainCategories.map((category) => (
            <CategorySection key={category.id} category={category} />
          ))}
          <div className="menu__extras">
            {extraCategories.map((category) => (
              <CategorySection
                key={category.id}
                category={category}
                compact
              />
            ))}
          </div>
        </div>
      </div>

      <div className="menu__today">
        <p>
          <strong>Today:</strong>{" "}
          {error
            ? "Location unavailable"
            : loading
              ? "Loading today's location..."
              : todayLocation || "Check today's location"}
          {todayStop?.hours && todayLocation ? ` · ${todayStop.hours}` : ""}
        </p>
        {todayLocation ? (
          <a
            href={buildDirectionsUrl(todayLocation)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Directions <span aria-hidden="true">→</span>
          </a>
        ) : (
          <a href="#find" onClick={goToFind}>
            Find us <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
    </section>
  );
}
