(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // ---------- Year ----------
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  // ---------- Nav scrolled state + back-to-top ----------
  const nav = $("#nav");
  const toTop = $("#toTop");
  const onScroll = () => {
    const y = window.scrollY;
    nav && nav.classList.toggle("scrolled", y > 20);
    toTop && toTop.classList.toggle("show", y > 700);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Light / dark theme toggle ----------
  const themeBtn = $("#themeToggle");
  if (themeBtn) {
    const root = document.documentElement;
    const sync = () => {
      const dark = root.getAttribute("data-theme") === "dark";
      themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      themeBtn.setAttribute("aria-pressed", String(dark));
    };
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("zt-theme", next); } catch (e) {}
      sync();
    });
    sync();
  }

  // ---------- Mobile menu ----------
  const burger = $("#burger");
  const menu = $("#navLinks");
  if (burger && menu) {
    const setMenu = (open) => {
      burger.classList.toggle("open", open);
      menu.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  }

  // ---------- Reveal on scroll + counters ----------
  const animateCount = (el) => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    const start = performance.now();
    const dur = 1600;
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const show = (el) => {
    el.classList.add("in");
    $$("[data-count]", el).forEach(animateCount);
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        show(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });

    $$(".reveal").forEach((el) => {
      const siblings = el.parentElement.children;
      if (siblings.length > 2) el.style.transitionDelay = Math.min([...siblings].indexOf(el), 6) * 70 + "ms";
      io.observe(el);
    });

    // Failsafe: never leave on-screen content hidden if the observer is slow
    setTimeout(() => {
      $$(".reveal:not(.in)").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) { show(el); io.unobserve(el); }
      });
    }, 1200);
  } else {
    $$(".reveal").forEach(show);
  }

  // ---------- Scroll set pieces (home): hero stage, story, service stack, process path ----------
  const stage = $("#stage");
  const storyEl = $("#story");
  const stack = $("#stack");
  const pathEl = $("#path");
  if (stage || storyEl || stack || pathEl) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const roomy = window.matchMedia("(min-width: 961px) and (min-height: 580px), (max-width: 960px) and (min-height: 620px)");
    const clamp = (n) => Math.max(0, Math.min(1, n));
    const beats = storyEl ? $$(".beat", storyEl) : [];
    const cards = stack ? $$(".stack-card", stack) : [];
    const pin = storyEl && $(".story-pin", storyEl);
    const rail = storyEl && $(".beat-rail", storyEl);
    const draw = pathEl && $(".path-draw", pathEl);
    const planet = pathEl && $(".path-planet", pathEl);
    const nodes = pathEl ? $$(".path-node", pathEl) : [];
    const steps = pathEl ? $$(".path-step", pathEl) : [];
    const len = draw ? draw.getTotalLength() : 0;

    const frame = () => {
      const vh = window.innerHeight;
      // read every position first, then write, and skip whatever is off screen
      const near = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.bottom > -200 && r.top < vh + 200 ? r : null; };
      const stageOn = near(stage), storyOn = near(storyEl), stackOn = near(stack), pathOn = near(pathEl);
      const tops = stackOn ? cards.map((c) => c.getBoundingClientRect().top) : [];
      const cardH = stackOn ? cards.map((c) => c.offsetHeight) : [];

      if (stage) {
        stage.classList.toggle("away", !stageOn);
        if (stageOn) stage.style.setProperty("--s", clamp(window.scrollY / (vh * 0.7)).toFixed(3));
      }

      if (storyOn) {
        if (roomy.matches && !calm.matches) {
          const p = clamp(-storyOn.top / (storyOn.height - pin.offsetHeight));
          const at = Math.min(beats.length - 1, Math.floor(p * beats.length));
          rail.style.setProperty("--p", p.toFixed(3));
          storyEl.classList.add("live");
          beats.forEach((b, i) => {
            b.classList.toggle("on", i === at);
            b.classList.toggle("fixed", p * beats.length - i > 0.42);
          });
        } else {
          beats.forEach((b) => {
            const r = $(".scene", b).getBoundingClientRect();
            b.classList.toggle("fixed", calm.matches || r.top + r.height / 2 < vh * 0.55);
          });
        }
      }

      // a card settles back slightly as the next one covers it
      if (stackOn) cards.forEach((c, i) => {
        const next = cards[i + 1];
        const covered = next && roomy.matches && !calm.matches
          ? clamp(1 - (tops[i + 1] - tops[i] - 16) / cardH[i]) : 0;
        c.style.transform = covered ? `scale(${(1 - covered * 0.05).toFixed(4)})` : "";
      });

      if (pathOn) {
        const r = pathOn;
        const p = calm.matches ? 1 : clamp((vh * 0.62 - r.top) / r.height);
        draw.style.strokeDashoffset = 1 - p;
        const pt = draw.getPointAtLength(p * len);
        planet.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
        planet.style.visibility = p > 0 && p < 1 ? "visible" : "hidden";
        nodes.forEach((n, i) => {
          const hit = pt.y >= +n.getAttribute("cy") - 60;
          n.classList.toggle("hit", hit);
          steps[i].classList.toggle("hit", hit);
        });
      }
    };

    let queued = false;
    const request = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; frame(); });
    };
    const setup = () => {
      pathEl && pathEl.classList.add("live");
      request();
    };
    setup();
    roomy.addEventListener("change", setup);
    calm.addEventListener("change", setup);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
  }

  // ---------- Spotlight hover on cards ----------
  $$(".service-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  // ---------- Industry tabs (home) ----------
  const tabs = $$(".tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => { t.classList.remove("active"); t.setAttribute("aria-selected", "false"); });
      $$(".tab-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      const panel = $("#tab-" + tab.dataset.tab);
      panel && panel.classList.add("active");
    });
  });

  // ---------- Case study filter ----------
  const filters = $$(".filter");
  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      filters.forEach((b) => b.classList.toggle("active", b === btn));
      const f = btn.dataset.filter;
      $$("#projGrid .proj-card").forEach((c) => {
        const match = f === "all" || c.dataset.cat === f;
        c.classList.toggle("hide", !match);
        if (match) c.classList.add("in");
      });
    });
  });

  // ---------- Testimonials slider ----------
  const track = $("#tTrack");
  if (track) {
    const slides = [...track.children];
    const dotsWrap = $("#tDots");
    let index = 0;
    let timer;
    const go = (i) => {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, j) => d.classList.toggle("active", j === index));
    };
    const restart = () => { clearInterval(timer); timer = setInterval(() => go(index + 1), 6000); };
    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", "Go to testimonial " + (i + 1));
      b.addEventListener("click", () => { go(i); restart(); });
      dotsWrap.appendChild(b);
      return b;
    });
    $("#tPrev").addEventListener("click", () => { go(index - 1); restart(); });
    $("#tNext").addEventListener("click", () => { go(index + 1); restart(); });
    go(0);
    restart();
  }

  // ---------- Contact form ----------
  // No backend: opens WhatsApp or the visitor's email app with the message filled in.
  const form = $("#contactForm");
  if (form) {
    const note = $("#formNote");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const byEmail = e.submitter && e.submitter.value === "email";
      let valid = true;
      $$("[required]", form).forEach((f) => {
        const ok = f.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()) : f.value.trim() !== "";
        f.classList.toggle("invalid", !ok);
        f.setAttribute("aria-invalid", String(!ok));
        if (!ok) valid = false;
      });
      if (!valid) {
        note.className = "form-note err";
        note.textContent = "Please fill in your name, a valid email and project details.";
        return;
      }
      const d = new FormData(form);
      const picked = $$("input[name=service]:checked", form).map((i) => i.nextElementSibling.textContent).join(", ");
      const text = [
        ["Name", d.get("name")], ["Email", d.get("email")], ["Phone", d.get("phone")],
        ["Business", d.get("company")], ["Interested in", picked], ["Details", d.get("message")],
      ].filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}: ${v.trim()}`).join("\n");
      note.className = "form-note ok";
      if (byEmail) {
        note.textContent = "Your email app should open now. Press send there to reach us.";
        location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent("New project enquiry")}&body=${encodeURIComponent(text)}`;
      } else {
        note.textContent = "WhatsApp should open now. Press send there to reach us.";
        window.open(`https://wa.me/${form.dataset.phone}?text=${encodeURIComponent("Hi Zentora Techlabs,\n" + text)}`, "_blank", "noopener");
      }
    });
  }

  // ---------- Newsletter ----------
  const nl = $("#newsletter");
  if (nl) {
    nl.addEventListener("submit", (e) => {
      e.preventDefault();
      const btn = nl.querySelector("button");
      btn.textContent = "Subscribed ✓";
      nl.reset();
      setTimeout(() => (btn.textContent = "Join"), 3000);
    });
  }
})();
