(() => {
  // Version query of this script (e.g. "?v=6"), reused so the robot module is cache-busted in step.
  const versionQuery = (() => {
    try {
      return new URL(document.currentScript.src).search;
    } catch {
      return "";
    }
  })();

  const initPageTransitions = () => {
    const body = document.body;
    if (!body) {
      return;
    }

    body.classList.add("page-shell");
    window.requestAnimationFrame(() => {
      body.classList.add("page-ready");
    });
  };

  const initMobileNav = () => {
    const toggle = document.querySelector(".mobile-nav-toggle");
    const menu = document.getElementById("mobile-nav");
    if (!toggle || !menu) {
      return;
    }

    const setOpen = (open, { focusToggle = false } = {}) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.hidden = !open;
      document.body.classList.toggle("mobile-nav-open", open);
      if (open) {
        menu.querySelector("a")?.focus();
      } else if (focusToggle) {
        toggle.focus();
      }
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        setOpen(false, { focusToggle: true });
      }
    });

    document.addEventListener("click", (event) => {
      if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) {
        setOpen(false);
      }
    });

    // Close when the layout grows past the mobile breakpoint.
    window.matchMedia("(min-width: 768px)").addEventListener("change", (event) => {
      if (event.matches) {
        setOpen(false);
      }
    });
  };

  const initSkillTabs = () => {
    const tabs = [...document.querySelectorAll("[data-skill-tab]")];
    if (!tabs.length) {
      return;
    }

    const select = (selected, { focus = false } = {}) => {
      tabs.forEach((tab) => {
        const active = tab === selected;
        tab.dataset.state = active ? "active" : "inactive";
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        tab.classList.toggle("bg-background", active);
        tab.classList.toggle("text-foreground", active);
        tab.classList.toggle("shadow-sm", active);
      });

      document.querySelectorAll("[data-skill-panel]").forEach((panel) => {
        const show = panel.dataset.skillPanel === selected.dataset.skillTab;
        panel.hidden = !show;
        panel.classList.toggle("hidden", !show);
      });

      if (focus) {
        selected.focus();
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (event) => {
        const last = tabs.length - 1;
        const next = {
          ArrowRight: index === last ? 0 : index + 1,
          ArrowLeft: index === 0 ? last : index - 1,
          Home: 0,
          End: last,
        }[event.key];
        if (next !== undefined) {
          event.preventDefault();
          select(tabs[next], { focus: true });
        }
      });
    });
  };

  const initRobot = () => {
    const robotHost = document.querySelector("[data-robot-hero]");
    if (!robotHost) {
      return;
    }

    import(`./robot-hero.js${versionQuery}`)
      .then(({ initRobotHero }) => initRobotHero(robotHost))
      .catch((error) => {
        console.error("Robot hero failed to load:", error);
        robotHost.setAttribute("data-robot-error", error.message || "load failed");
      });
  };

  // Scroll-driven timeline: a line that fills as you scroll, nodes that light
  // up as the line reaches them, and cards that reveal (and hide again when
  // scrolling back up). Markup: any element with [data-scroll-timeline];
  // its children are the timeline items, optional data-st-label per item.
  function initScrollTimeline() {
    const timelines = [...document.querySelectorAll("[data-scroll-timeline]")];
    if (!timelines.length) return;

    const NODE_OFFSET = 36; // px from the top of each card to its node
    const state = timelines.map((tl) => {
      const items = [...tl.children];
      const line = document.createElement("div");
      line.className = "st-line";
      line.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "st-fill";
      line.append(fill);

      const nodes = items.map((item) => {
        item.classList.add("st-item");
        const node = document.createElement("div");
        node.className = "st-node";
        node.setAttribute("aria-hidden", "true");
        const accent = getComputedStyle(item).getPropertyValue("--edu-accent").trim();
        if (accent) node.style.setProperty("--st-accent", accent);
        if (item.dataset.stLabel) {
          const label = document.createElement("span");
          label.className = "st-label";
          label.textContent = item.dataset.stLabel;
          node.append(label);
        }
        return node;
      });

      tl.append(line, ...nodes);
      tl.classList.add("st-ready");
      return { tl, items, nodes, line, fill, tops: [], start: 0, length: 0 };
    });

    function layout() {
      state.forEach((t) => {
        t.tops = t.items.map((item) => item.offsetTop + NODE_OFFSET);
        t.nodes.forEach((node, i) => { node.style.top = `${t.tops[i]}px`; });
        t.start = t.tops[0];
        t.length = Math.max(1, t.tops[t.tops.length - 1] - t.start);
        t.line.style.top = `${t.start}px`;
        t.line.style.height = `${t.length}px`;
      });
    }

    function update() {
      const anchor = window.innerHeight * 0.55;
      const revealAt = window.innerHeight * 0.88;
      state.forEach((t) => {
        const top = t.tl.getBoundingClientRect().top;
        const progress = Math.min(1, Math.max(0, (anchor - (top + t.start)) / t.length));
        t.fill.style.transform = `scaleY(${progress})`;
        t.line.style.setProperty("--st-progress", progress);

        const reached = t.start + progress * t.length;
        let current = -1;
        t.items.forEach((item, i) => {
          const active = t.tops[i] <= reached + 1;
          if (active) current = i;
          t.nodes[i].classList.toggle("is-active", active);
          item.classList.toggle("is-visible", item.getBoundingClientRect().top < revealAt);
        });
        t.items.forEach((item, i) => {
          item.classList.toggle("is-current", i === current);
          t.nodes[i].classList.toggle("is-current", i === current);
        });
      });
    }

    let queued = false;
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        update();
      });
    };
    const relayout = () => {
      layout();
      update();
    };

    relayout();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", relayout);
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(relayout);
      state.forEach((t) => ro.observe(t.tl));
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  }

  initPageTransitions();
  initMobileNav();
  initSkillTabs();
  initRobot();
  initScrollTimeline();
})();
