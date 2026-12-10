// Contact page: interactive terminal.
(() => {
  const root = document.querySelector("[data-contact]");
  if (!root) return;

  const email = root.dataset.email;
  const phone = root.dataset.phone;
  const phoneHref = root.dataset.phoneHref;
  const links = {
    linkedin: "https://www.linkedin.com/in/vedantsawant6900/",
    github: "https://github.com/VedantSawant6900",
    resume: "../site-assets/Vedant_Sawant_Resume.pdf",
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Local time in San Francisco ----------
  const timeFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "2-digit",
  });
  const localTime = () => timeFmt.format(new Date());

  // ---------- Clipboard ----------
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  // ---------- Terminal ----------
  const screen = root.querySelector("#term-screen");
  const form = root.querySelector("#term-form");
  const input = root.querySelector("#term-input");
  const history = [];
  let historyIndex = 0;

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  const link = (href, text, external = true) => {
    const a = el("a", "term-link", text);
    a.href = href;
    if (external) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    return a;
  };

  function print(...parts) {
    const line = el("div", "term-line");
    parts.forEach((p) => line.append(typeof p === "string" ? document.createTextNode(p) : p));
    screen.append(line);
    screen.scrollTop = screen.scrollHeight;
  }

  // Aligned "key  value" row, like a system-info readout.
  function kv(key, value, tone) {
    const row = el("div", "term-line term-kv");
    row.append(el("span", "term-key", key), el("span", tone || "", value));
    screen.append(row);
    screen.scrollTop = screen.scrollHeight;
  }

  function echo(cmd) {
    const line = el("div", "term-line term-echo");
    line.append(el("span", "term-prompt-inline", "$"), document.createTextNode(" " + cmd));
    screen.append(line);
  }

  const commands = {
    help() {
      print(el("span", "term-dim", "Available commands:"));
      [
        ["whoami", "who I am"],
        ["email", "my email (copied for you)"],
        ["phone", "my phone number"],
        ["linkedin", "open my LinkedIn"],
        ["github", "open my GitHub"],
        ["resume", "download my resume"],
        ["location", "where I am and my local time"],
        ["availability", "what roles I'm open to"],
        ["clear", "clear the screen"],
      ].forEach(([c, d]) => print(el("span", "term-cmd", c.padEnd(13, " ")), el("span", "term-dim", d)));
    },
    whoami() {
      [
        ["name", "Vedant Sawant"],
        ["role", "Software Developer @ NxtPlay"],
        ["builds", "LLM apps, data pipelines, backend services"],
        ["before", "MLOps @ Geisinger · Software Engineer @ Meditab"],
        ["edu", "M.S. Computer Science, Penn State"],
        ["status", "open to new roles", "term-ok"],
      ].forEach(([key, value, tone]) => kv(key, value, tone));
    },
    async email() {
      const ok = await copy(email);
      print(link("mailto:" + email, email, false), el("span", "term-ok", ok ? "  ✓ copied to clipboard" : ""));
    },
    phone() {
      print(link(phoneHref, phone, false));
    },
    linkedin() {
      print(link(links.linkedin, "linkedin.com/in/vedantsawant6900"));
    },
    github() {
      print(link(links.github, "github.com/VedantSawant6900"));
    },
    resume() {
      print(link(links.resume, "Vedant_Sawant_Resume.pdf"));
    },
    location() {
      print("San Francisco, California, United States");
      print(el("span", "term-dim", "Local time: " + localTime() + " (Pacific)"));
    },
    availability() {
      print(el("span", "term-ok", "● Open to opportunities"));
      print(el("span", "term-dim", "Software, backend, data engineering, AI/LLM engineering, and MLOps roles."));
    },
    clear() {
      screen.textContent = "";
    },
    sudo(args) {
      if (/^hire\s+vedant$/i.test(args)) {
        print(el("span", "term-ok", "[sudo] permission granted. Great choice."));
        const subject = encodeURIComponent("Job opportunity");
        print(el("span", "term-dim", "Next step: "), link(`mailto:${email}?subject=${subject}`, "email me about the role", false));
      } else {
        print(el("span", "term-err", "sudo: try “sudo hire vedant”"));
      }
    },
  };
  // Friendly aliases
  Object.assign(commands, {
    hire: () => commands.availability(),
    ls: () => commands.help(),
    cv: () => commands.resume(),
    mail: () => commands.email(),
    contact: () => commands.email(),
  });

  async function run(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    echo(cmd);
    history.push(cmd);
    historyIndex = history.length;
    const [name, ...rest] = cmd.split(/\s+/);
    const fn = commands[name.toLowerCase()];
    if (fn) {
      await fn(rest.join(" "));
    } else {
      print(el("span", "term-err", `command not found: ${name}`), el("span", "term-dim", "  (type help)"));
    }
    screen.scrollTop = screen.scrollHeight;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = "";
    run(value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" && historyIndex > 0) {
      historyIndex -= 1;
      input.value = history[historyIndex];
      event.preventDefault();
    } else if (event.key === "ArrowDown") {
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = history[historyIndex] || "";
      event.preventDefault();
    } else if (event.key === "Tab" && input.value) {
      const match = Object.keys(commands).find((c) => c.startsWith(input.value.toLowerCase()));
      if (match) {
        input.value = match;
        event.preventDefault();
      }
    }
  });

  root.querySelectorAll("[data-run]").forEach((chip) => {
    chip.addEventListener("click", () => run(chip.dataset.run));
  });

  // Clicking anywhere on the terminal body focuses the prompt (except links).
  root.querySelector(".term").addEventListener("click", (event) => {
    if (!event.target.closest("a, button") && !window.getSelection().toString()) {
      input.focus({ preventScroll: true });
    }
  });

  // Intro: type "whoami" once the terminal is on screen.
  function intro() {
    const cmd = "whoami";
    if (reduceMotion) {
      run(cmd).then(() => print(el("span", "term-dim", "Type help, or tap a command below.")));
      return;
    }
    const line = el("div", "term-line term-echo");
    const text = document.createTextNode(" ");
    line.append(el("span", "term-prompt-inline", "$"), text, el("span", "term-caret"));
    screen.append(line);
    let i = 0;
    const step = () => {
      text.textContent = " " + cmd.slice(0, ++i);
      if (i < cmd.length) {
        setTimeout(step, 90);
      } else {
        setTimeout(() => {
          line.remove();
          run(cmd).then(() => print(el("span", "term-dim", "Type help, or tap a command below.")));
        }, 350);
      }
    };
    setTimeout(step, 500);
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        intro();
      }
    });
    io.observe(screen);
  } else {
    intro();
  }

})();
