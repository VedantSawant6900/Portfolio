// Site behavior: theme toggle, mobile menu, header border on scroll, copy buttons.
// Everything here is progressive enhancement; pages read fine without it.
(() => {
  const root = document.documentElement;

  // ---------- Theme toggle ----------
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const currentTheme = () => root.dataset.theme || (systemDark.matches ? "dark" : "light");

  document.querySelectorAll(".theme-toggle").forEach((button) => {
    const label = () =>
      button.setAttribute("aria-label", currentTheme() === "dark" ? "Switch to light theme" : "Switch to dark theme");
    label();
    button.addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {}
      label();
    });
    systemDark.addEventListener?.("change", label);
  });

  // ---------- Mobile menu ----------
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-nav");
  if (toggle && menu) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.hidden = !open;
    };
    toggle.addEventListener("click", () => setOpen(menu.hidden));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 1024px)").addEventListener?.("change", (e) => e.matches && setOpen(false));
  }

  // ---------- Collapsible case studies: open the one a link points to ----------
  const openFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    const details = target && (target.matches("details") ? target : target.querySelector(":scope > details"));
    if (details) {
      details.open = true;
      target.scrollIntoView();
    }
  };
  openFromHash();
  window.addEventListener("hashchange", openFromHash);

  // Smooth open/close: animate the content height instead of snapping.
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".case > details").forEach((details) => {
    const summary = details.querySelector("summary");
    const content = details.querySelector(".case-content");
    if (!summary || !content || !content.animate) return;
    let anim = null;
    let fallback = 0;

    const finish = (open) => {
      clearTimeout(fallback);
      if (anim) anim.cancel();
      anim = null;
      details.open = open;
      content.style.overflow = "";
    };

    summary.addEventListener("click", (event) => {
      if (calm.matches) return;
      event.preventDefault();
      const running = Boolean(anim);
      const opening = running ? !details.classList.contains("is-opening") : !details.open;
      // A closed card has no visible height; mid-animation, reverse from where it is now.
      const from = running || details.open ? content.getBoundingClientRect().height : 0;
      if (anim) anim.cancel();
      clearTimeout(fallback);
      details.open = true;
      details.classList.toggle("is-opening", opening);
      content.style.overflow = "hidden";
      content.style.paddingBottom = "";
      const pad = getComputedStyle(content).paddingBottom;
      const to = opening ? content.scrollHeight : 0;
      const duration = Math.min(600, Math.max(340, Math.abs(to - from) * 0.6));
      const shut = { height: "0px", paddingBottom: "0px", opacity: 0 };
      const full = { height: `${to}px`, paddingBottom: pad, opacity: 1 };
      const now = { height: `${from}px`, paddingBottom: from ? pad : "0px", opacity: from ? 1 : 0 };
      anim = content.animate(
        opening ? [now, full] : [now, shut],
        { duration, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
      );
      anim.onfinish = () => finish(opening);
      // Safety net in case the browser pauses the animation (background tabs).
      fallback = setTimeout(() => finish(opening), duration + 150);
    });
  });

  // ---------- Header border once the page scrolls ----------
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // ---------- Copy buttons: data-copy-from="<selector of the element to copy>" ----------
  document.querySelectorAll("[data-copy-from]").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", async () => {
      const source = document.querySelector(button.dataset.copyFrom);
      if (!source) return;
      const original = button.textContent;
      try {
        await navigator.clipboard.writeText(source.textContent.trim());
        button.textContent = "Copied";
        button.classList.add("is-done");
      } catch {
        button.textContent = "Press Ctrl+C";
      }
      setTimeout(() => {
        button.textContent = original;
        button.classList.remove("is-done");
      }, 1600);
    });
  });

  // ---------- Footer clock (San Francisco time) ----------
  const clocks = document.querySelectorAll("[data-clock]");
  if (clocks.length) {
    const format = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      hour: "numeric",
      minute: "2-digit",
    });
    const tick = () => clocks.forEach((el) => (el.textContent = `${format.format(new Date())} PT`));
    tick();
    setInterval(tick, 30000);
  }

  // ---------- Lineage graph: edges between nodes, with packets flowing along them ----------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SVG_NS = "http://www.w3.org/2000/svg";

  document.querySelectorAll("[data-lineage]").forEach((canvas) => {
    const svg = canvas.querySelector(".lineage-edges");
    const nodes = [...canvas.querySelectorAll(".node")];
    if (!svg || nodes.length < 2) return;

    let edges = [];

    const draw = () => {
      const box = canvas.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      svg.replaceChildren();
      edges = [];
      for (let i = 0; i < nodes.length - 1; i += 1) {
        const a = nodes[i].getBoundingClientRect();
        const b = nodes[i + 1].getBoundingClientRect();
        const x1 = a.left + a.width / 2 - box.left;
        const y1 = a.bottom - box.top;
        const x2 = b.left + b.width / 2 - box.left;
        const y2 = b.top - box.top;
        const bend = Math.max(24, (y2 - y1) * 0.9);
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`);
        svg.append(path);
        const packets = [0, 0.5].map((offset) => {
          const halo = document.createElementNS(SVG_NS, "circle");
          halo.setAttribute("r", "7");
          halo.setAttribute("class", "halo");
          const dot = document.createElementNS(SVG_NS, "circle");
          dot.setAttribute("r", "3.5");
          svg.append(halo, dot);
          return { halo, dot, offset };
        });
        edges.push({ path, length: path.getTotalLength(), packets });
      }
      place(performance.now());
    };

    const place = (time) => {
      const progress = reduceMotion.matches ? null : (time / 2600) % 1;
      edges.forEach(({ path, length, packets }) => {
        packets.forEach(({ halo, dot, offset }) => {
          const show = progress !== null;
          halo.style.display = dot.style.display = show ? "" : "none";
          if (!show) return;
          const p = path.getPointAtLength(((progress + offset) % 1) * length);
          for (const el of [halo, dot]) {
            el.setAttribute("cx", p.x.toFixed(1));
            el.setAttribute("cy", p.y.toFixed(1));
          }
        });
      });
    };

    let visible = true;
    let frame = 0;
    const loop = (time) => {
      place(time);
      frame = visible && !reduceMotion.matches ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!frame && visible && !reduceMotion.matches) frame = requestAnimationFrame(loop);
    };

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    }).observe(canvas);
    new ResizeObserver(draw).observe(canvas);
    reduceMotion.addEventListener?.("change", () => {
      place(performance.now());
      start();
    });
    document.fonts?.ready.then(draw);
    draw();
    start();
  });
})();
