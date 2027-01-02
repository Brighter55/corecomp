import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";

export type CarouselSlide = {
  id: string;
  label: string;
  content: ReactNode;
};

type FeatureCarouselProps = {
  ariaLabel: string;
  slides: CarouselSlide[];
};

const AUTOPLAY_MS = 10000;
const SWIPE_THRESHOLD = 48;

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isInteractiveTarget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest("input, textarea, select, button, a, [contenteditable='true'], .fw-week, .cat-list, .cc-chart") !==
    null
  );
}

function FeatureCarousel({ ariaLabel, slides }: FeatureCarouselProps) {
  const total = slides.length;
  const baseId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const swipeStart = useRef<{ x: number; y: number; id: number } | null>(null);

  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState(`Slide 1 of ${total}: ${slides[0]?.label ?? ""}`);
  const [autoplayStopped, setAutoplayStopped] = useState(prefersReducedMotion);

  const slideId = (slide: CarouselSlide) => `${baseId}-slide-${slide.id}`;
  const trackId = `${baseId}-track`;

  const stopAutoplay = useCallback(() => setAutoplayStopped(true), []);

  const goTo = useCallback(
    (nextIndex: number, announce = true) => {
      if (total === 0) return;
      const wrapped = ((nextIndex % total) + total) % total;
      setIndex(wrapped);
      if (announce) {
        setStatus(`Slide ${wrapped + 1} of ${total}: ${slides[wrapped].label}`);
      }
    },
    [slides, total]
  );

  const syncHeight = useCallback(() => {
    const slide = slideRefs.current[index];
    const viewport = viewportRef.current;
    if (!slide || !viewport) return;
    viewport.style.height = `${slide.offsetHeight}px`;
  }, [index]);

  useLayoutEffect(() => {
    syncHeight();
  }, [syncHeight]);

  useEffect(() => {
    window.addEventListener("resize", syncHeight);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(syncHeight) : null;
    if (observer) {
      slideRefs.current.forEach((slide) => {
        if (slide) observer.observe(slide);
      });
    }
    document.fonts?.ready.then(syncHeight).catch(() => {});
    return () => {
      window.removeEventListener("resize", syncHeight);
      observer?.disconnect();
    };
  }, [syncHeight]);

  useEffect(() => {
    if (autoplayStopped || total < 2) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((previous) => (previous + 1) % total);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [autoplayStopped, total]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== viewportRef.current) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    let next: number | null = null;
    if (event.key === "ArrowLeft") next = index - 1;
    else if (event.key === "ArrowRight") next = index + 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = total - 1;
    if (next === null) return;

    event.preventDefault();
    stopAutoplay();
    goTo(next);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (isInteractiveTarget(event.target)) return;
    swipeStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    if (!start || event.pointerId !== start.id) return;
    swipeStart.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    goTo(index + (dx < 0 ? 1 : -1));
  }

  function handlePointerCancel() {
    swipeStart.current = null;
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") swipeStart.current = null;
  }

  return (
    <div
      className="feature-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onPointerDown={stopAutoplay}
      onClick={stopAutoplay}
      onKeyDown={handleKeyDown}
    >
      <div className="carousel-grid">
        <button
          className="carousel-arrow carousel-prev"
          type="button"
          aria-label="Previous feature"
          aria-controls={trackId}
          onClick={() => goTo(index - 1)}
        >
          <svg
            className="od-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>

        <div
          className="carousel-viewport"
          ref={viewportRef}
          tabIndex={0}
          role="group"
          aria-label="Feature slides. Use Left and Right arrow keys to switch slides."
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
        >
          <div
            className="carousel-track"
            id={trackId}
            style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
          >
            {slides.map((slide, slideIndex) => {
              const active = slideIndex === index;
              return (
                <article
                  key={slide.id}
                  ref={(element) => {
                    slideRefs.current[slideIndex] = element;
                  }}
                  className={active ? "carousel-slide is-active" : "carousel-slide"}
                  id={slideId(slide)}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${slideIndex + 1} of ${total}: ${slide.label}`}
                  data-label={slide.label}
                  aria-hidden={!active}
                  inert={!active}
                >
                  {slide.content}
                </article>
              );
            })}
          </div>
        </div>

        <button
          className="carousel-arrow carousel-next"
          type="button"
          aria-label="Next feature"
          aria-controls={trackId}
          onClick={() => goTo(index + 1)}
        >
          <svg
            className="od-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>

        <div className="carousel-footer">
          <div className="carousel-dots" role="group" aria-label="Choose a slide">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                className="carousel-dot"
                type="button"
                aria-label={`Show slide ${slideIndex + 1}: ${slide.label}`}
                aria-controls={slideId(slide)}
                aria-current={slideIndex === index ? "true" : undefined}
                onClick={() => goTo(slideIndex)}
              >
                <span className="carousel-dot-mark" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

export default FeatureCarousel;
