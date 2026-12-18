import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown, Clock, MapPin, Navigation } from "lucide-react";
import { getSiteImage } from "../data/images";
import { useSchedule } from "../utils/useSchedule";
import { scrollToId } from "../utils/scroll";
import {
  buildDirectionsUrl,
  getActiveStop,
  getFindUsState,
  getLiveStopInfo,
  isClosed,
  parseLocalDate,
  todayKey,
  type ScheduleItem,
} from "../utils/schedule";
import LookForTruck from "../assets/look-for-truck.svg?react";

const INITIAL_VISIBLE = 1;
const STEP = 2;
const UPCOMING_LIST_ID = "find-upcoming-list";

interface UpcomingListProps {
  items: ScheduleItem[];
  today: string;
}

function UpcomingList({ items, today }: UpcomingListProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const stopRefs = useRef<Array<HTMLLIElement | null>>([]);
  const pendingFocusIndex = useRef<number | null>(null);
  const hasMountedCount = useRef(false);
  const upcoming = items.filter(
    (item) =>
      item.date > today && item.location.trim() && !isClosed(item),
  );
  const displayedCount = Math.min(
    Math.max(INITIAL_VISIBLE, visibleCount),
    upcoming.length,
  );
  const remainingCount = upcoming.length - displayedCount;

  useEffect(() => {
    setVisibleCount((current) =>
      Math.min(
        Math.max(INITIAL_VISIBLE, current),
        Math.max(INITIAL_VISIBLE, upcoming.length),
      ),
    );
  }, [upcoming.length]);

  useEffect(() => {
    const focusIndex = pendingFocusIndex.current;
    if (focusIndex === null) return;

    stopRefs.current[focusIndex]?.focus({ preventScroll: true });
    pendingFocusIndex.current = null;
  }, [displayedCount]);

  useEffect(() => {
    if (!hasMountedCount.current) {
      hasMountedCount.current = true;
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ScrollTrigger.refresh();
      return;
    }

    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => window.clearTimeout(timer);
  }, [displayedCount]);

  const showMore = () => {
    const nextCount = Math.min(displayedCount + STEP, upcoming.length);
    if (nextCount === upcoming.length) {
      pendingFocusIndex.current = displayedCount;
    }
    setVisibleCount(nextCount);
  };

  return (
    <div
      className={`find__upcoming${upcoming.length === 0 ? " find__upcoming--empty" : ""}`}
    >
      <h3 className="spaced find__upcoming-heading">Next stops</h3>
      {upcoming.length === 0 ? (
        <p className="find__upcoming-message">
          No stops scheduled yet. New spots get posted here first.
        </p>
      ) : (
        <>
          <ul
            id={UPCOMING_LIST_ID}
            className="find__upcoming-list"
            aria-label="Upcoming stops"
          >
            {upcoming.map((item, index) => {
              const isOpen = index < displayedCount;
              const date = parseLocalDate(item.date);
              return (
                <li
                  className={`find__upcoming-item${isOpen ? " is-open" : ""}`}
                  key={`${item.date}-${item.location}`}
                  ref={(element) => {
                    stopRefs.current[index] = element;
                  }}
                  tabIndex={-1}
                  aria-hidden={!isOpen}
                >
                  <div className="find__upcoming-collapse">
                    <div className="find__upcoming-row">
                      <time className="find__upcoming-date" dateTime={item.date}>
                        <span>
                          {date.toLocaleDateString("en-US", { weekday: "short" })}
                        </span>
                        <strong>{date.getDate()}</strong>
                        <span>
                          {date.toLocaleDateString("en-US", { month: "short" })}
                        </span>
                      </time>
                      <div className="find__upcoming-details">
                        <p className="find__upcoming-location">
                          <MapPin size={16} aria-hidden="true" />
                          <span>{item.location}</span>
                        </p>
                        <p className="find__upcoming-hours">
                          <Clock size={16} aria-hidden="true" />
                          <span>{item.hours || "Hours TBA"}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {remainingCount > 0 && (
            <button
              type="button"
              className="find__more"
              aria-expanded={displayedCount > INITIAL_VISIBLE}
              aria-controls={UPCOMING_LIST_ID}
              onClick={showMore}
            >
              <span>
                View {Math.min(STEP, remainingCount)} more{" "}
                {Math.min(STEP, remainingCount) === 1 ? "stop" : "stops"}
              </span>
              <ChevronDown size={18} aria-hidden="true" />
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function FindUs() {
  const { schedule, loading, error } = useSchedule();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!loading) ScrollTrigger.refresh();
  }, [loading]);

  const arrowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = arrowRef.current;
    if (!wrap) return;

    const ctx = gsap.context(() => {
      const paths = gsap.utils.toArray<SVGGeometryElement>(".arrow path");

      paths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      gsap.to(paths, {
        strokeDashoffset: 0,
        duration: 2,
        ease: "power2.inOut",
        stagger: 0.2,
        scrollTrigger: { trigger: wrap, start: "top 90%", once: true },
      });
    }, wrap);

    return () => ctx.revert();
  }, []);

  const key = todayKey(now);
  const todayItem = schedule.find((item) => item.date === key);
  const liveInfo = todayItem && !isClosed(todayItem)
    ? getLiveStopInfo(todayItem, now)
    : null;
  const derivedState = getFindUsState(schedule, now);
  const activeStop = getActiveStop(schedule, now);

  const dateLabel = parseLocalDate(key).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).toUpperCase();

  return (
    <section id="find" className="find" aria-labelledby="find-heading">
      <div className="find__top">
        <h2 id="find-heading" className="spaced find__heading">Find Us</h2>
        <div className="find__row find__top-row">
          <div className="find__module">
            <div className="find__card">
              <p className="find__date">Today · {dateLabel}</p>

              {loading && (
                <div className="find__loading" aria-busy="true" aria-label="Loading schedule">
                  <div className="find__skeleton find__skeleton--title" />
                  <div className="find__skeleton find__skeleton--hours" />
                </div>
              )}

              {!loading && error && (
                <div className="find__empty">
                  <h3>Schedule is taking a little detour</h3>
                  <p>Give it a moment and try refreshing the page.</p>
                </div>
              )}

              {!loading && !error && derivedState === "no-schedule" && (
                <div className="find__empty">
                  <h3>We're off the road today</h3>
                  <p>New stops are posted here as soon as they're scheduled. Check back soon.</p>
                </div>
              )}

              {!loading && !error && derivedState === "closed-today" && (
                <div className="find__closed">
                  <h3>{todayItem?.location || "Closed for today"}</h3>
                  {todayItem?.location && (
                    <p className="find__live-status" aria-live="polite">
                      Closed for today
                    </p>
                  )}
                  {todayItem?.hours && todayItem.location && (
                    <p className="find__hours">{todayItem.hours}</p>
                  )}
                  {!todayItem?.location && <p>Catch us at the next scheduled stop.</p>}
                </div>
              )}

              {!loading && !error && derivedState === "open-today" && todayItem && (
                <div className="find__today">
                  <h3>{todayItem.location || "Location TBA"}</h3>
                  <p className="find__hours">{todayItem.hours || "Hours TBA"}</p>
                  {liveInfo && (
                    <p className="find__live-status" aria-live="polite">
                      {liveInfo.label}
                      {liveInfo.detail ? ` ${liveInfo.detail}` : ""}
                    </p>
                  )}
                </div>
              )}

              <div className="find__actions">
                {!loading && !error && activeStop && (
                  <a
                    className="btn btn--navy find__directions"
                    href={buildDirectionsUrl(activeStop.item.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={activeStop.label}
                  >
                    <Navigation size={20} aria-hidden="true" />
                    <span>{activeStop.label}</span>
                  </a>
                )}

                <nav className="find__contact" aria-label="Contact us">
                  <a
                    href="#contact"
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToId("contact");
                    }}
                    aria-label="View phone contact details"
                  >
                    Call us
                  </a>
                  <a
                    href="#contact"
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToId("contact");
                    }}
                    aria-label="View email contact details"
                  >
                    Email us
                  </a>
                </nav>
              </div>
            </div>

            <UpcomingList items={schedule} today={key} />
          </div>
        </div>
      </div>

      <div className="find__row">
        <div ref={arrowRef} className="find__left-container">
          <LookForTruck
            className="arrow"
            role="img"
            aria-label="Look for the truck"
          />
        </div>

        <div className="find__right-container">
          <img
            className="find__img2"
            data-speed="1.12"
            src={getSiteImage("cyan-truck")}
            alt="Food truck on the street"
          />
        </div>
      </div>
    </section>
  );
}
