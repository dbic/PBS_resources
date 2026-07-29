/*
 * Site interactions: parallax layers, scroll-reveal, mobile nav, header state.
 * Progressive enhancement — respects prefers-reduced-motion.
 */
(function () {
  "use strict";

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Header shadow / condense on scroll ---- */
  const header = document.querySelector("[data-header]");
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* ---- Mobile nav toggle ---- */
  const navToggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  /* ---- Scroll reveal ---- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
      );
      revealEls.forEach((el) => io.observe(el));

      /* Safety net: a fast scroll or anchor jump can move an element fully
         through the viewport between IntersectionObserver samples, leaving it
         stuck hidden. Reveal anything whose top has passed 92% of the viewport. */
      let revTicking = false;
      function revealPassed() {
        const vh = window.innerHeight;
        revealEls.forEach((el) => {
          if (!el.classList.contains("is-visible") &&
              el.getBoundingClientRect().top < vh * 0.92) {
            el.classList.add("is-visible");
            io.unobserve(el);
          }
        });
        revTicking = false;
      }
      window.addEventListener("scroll", () => {
        if (!revTicking) { revTicking = true; requestAnimationFrame(revealPassed); }
      }, { passive: true });
      // Reveal anything already above the fold immediately (don't wait on the
      // observer's first async callback — keeps the hero from flashing hidden).
      requestAnimationFrame(revealPassed);
    }
  }

  /* ---- Parallax ---- */
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  if (parallaxEls.length && !reduceMotion) {
    let ticking = false;
    function updateParallax() {
      const vh = window.innerHeight;
      for (const el of parallaxEls) {
        const speed = parseFloat(el.getAttribute("data-parallax")) || 0.2;
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const offset = (center - vh / 2) * speed * -1;
        el.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0)";
      }
      ticking = false;
    }
    function requestParallax() {
      if (!ticking) { ticking = true; requestAnimationFrame(updateParallax); }
    }
    updateParallax();
    window.addEventListener("scroll", requestParallax, { passive: true });
    window.addEventListener("resize", requestParallax, { passive: true });
  }

  /* ---- Current year in footer ---- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    // Static build has no clock; leave author-provided year, or fill if empty.
    if (!el.textContent.trim()) el.textContent = "2026";
  });
})();
