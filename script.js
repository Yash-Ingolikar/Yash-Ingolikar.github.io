/* Yash Ingolikar portfolio: starfield, hero orbit, flight path, skills constellation */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof window.gsap !== "undefined";

  /* ---------------- Starfield ---------------- */
  const canvas = document.getElementById("stars");
  const ctx = canvas.getContext("2d");
  let stars = [];
  let w = 0, h = 0, dpr = 1;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function buildStars() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((w * h) / 4200);
    stars = Array.from({ length: count }, () => {
      const depth = Math.random();             // 0 = far, 1 = near
      return {
        x: Math.random() * w,
        y: Math.random() * h * 1.6,            // taller than viewport for scroll parallax
        r: 0.35 + depth * depth * 1.5,
        depth,
        base: 0.35 + Math.random() * 0.6,
        speed: 0.4 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.08             // a few amber stars
      };
    });
  }

  function drawStars(t) {
    ctx.clearRect(0, 0, w, h);
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const scroll = window.scrollY;
    for (const s of stars) {
      const shift = 4 + s.depth * 26;
      let x = s.x + pointer.x * shift;
      let y = s.y - scroll * (0.02 + s.depth * 0.12) + pointer.y * shift;
      y = ((y % (h * 1.6)) + h * 1.6) % (h * 1.6) - h * 0.3;
      if (y < -4 || y > h + 4) continue;
      const tw = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 0.001 * s.speed + s.phase);
      ctx.globalAlpha = s.base * tw;
      ctx.fillStyle = s.warm ? "#FFD39A" : "#E6ECFF";
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- Hero orbit (satellite passes behind and in front of the portrait) ---------------- */
  const ORBIT = { cx: 300, cy: 380, rx: 285, ry: 70, rot: -10 * Math.PI / 180 };
  const satBack = document.querySelector(".orbit-back .sat");
  const satFront = document.querySelector(".orbit-front .sat");
  const frontArc = document.querySelector(".front-arc");

  function orbitPoint(a) {
    const x = ORBIT.rx * Math.cos(a), y = ORBIT.ry * Math.sin(a);
    return {
      x: ORBIT.cx + x * Math.cos(ORBIT.rot) - y * Math.sin(ORBIT.rot),
      y: ORBIT.cy + x * Math.sin(ORBIT.rot) + y * Math.cos(ORBIT.rot)
    };
  }
  // Front half of the ellipse (sin(a) > 0 means the near side, lower on screen)
  if (frontArc) {
    let d = "";
    for (let i = 0; i <= 60; i++) {
      const p = orbitPoint((i / 60) * Math.PI);
      d += (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
    }
    frontArc.setAttribute("d", d);
  }
  function placeSatellite(t) {
    const a = reduceMotion ? 0.9 : (t * 0.00035) % (Math.PI * 2);
    const p = orbitPoint(a);
    const front = Math.sin(a) > 0;
    satBack.setAttribute("cx", p.x); satBack.setAttribute("cy", p.y);
    satFront.setAttribute("cx", p.x); satFront.setAttribute("cy", p.y);
    satBack.style.opacity = front ? 0 : 1;
    satFront.style.opacity = front ? 1 : 0;
  }

  /* ---------------- Main loop ---------------- */
  let visible = true;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) requestAnimationFrame(loop); });
  function loop(t) {
    if (!visible) return;
    drawStars(t);
    placeSatellite(t);
    if (!reduceMotion) requestAnimationFrame(loop);
  }
  buildStars();
  requestAnimationFrame(loop);
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { buildStars(); if (reduceMotion) loop(0); }, 150);
  });
  if (!reduceMotion) {
    window.addEventListener("pointermove", (e) => {
      pointer.tx = (e.clientX / w - 0.5) * 2;
      pointer.ty = (e.clientY / h - 0.5) * 2;
    }, { passive: true });
  } else {
    window.addEventListener("scroll", () => drawStars(0), { passive: true });
  }

  /* ---------------- Nav: background on scroll, active section, mobile menu ---------------- */
  const nav = document.getElementById("nav");
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    nav.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  });
  links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
    links.classList.remove("open"); nav.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "Menu";
  }));

  const navMap = new Map([...links.querySelectorAll("a")].map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navMap.forEach((a) => a.classList.remove("active"));
      const a = navMap.get(en.target.id);
      if (a && !a.classList.contains("nav-cta")) a.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));

  /* ---------------- Hero entrance (the one orchestrated moment) ---------------- */
  if (hasGsap && !reduceMotion) {
    const name = document.querySelector(".hero-name span:last-child");
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".planet", { yPercent: 18, opacity: 0, duration: 1.4 })
      .from(".portrait", { y: 60, opacity: 0, duration: 1.1 }, "-=0.9")
      .from(".orbit", { opacity: 0, scale: 0.92, transformOrigin: "50% 63%", duration: 1 }, "-=0.7")
      .from(".hero-where, .hero-name span:first-child", { y: 24, opacity: 0, duration: 0.7, stagger: 0.08 }, 0.3)
      .fromTo(name, { "--fill": "0%" }, { "--fill": "100%", duration: 1.2, ease: "power2.inOut" }, 0.7)
      .from(".hero-pitch, .hero-actions", { y: 18, opacity: 0, duration: 0.7, stagger: 0.1 }, 1.0);
  }

  /* ---------------- Flight path: satellite follows scroll along the experience rail ---------------- */
  const stops = document.querySelectorAll(".stop");
  if (hasGsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const track = document.querySelector(".flight-track");
    ScrollTrigger.create({
      trigger: track,
      start: "top 60%",
      end: "bottom 60%",
      scrub: reduceMotion ? false : 0.4,
      onUpdate: (self) => {
        const pct = (self.progress * 100).toFixed(2) + "%";
        document.querySelector(".rail-fill").style.height = pct;
        document.querySelector(".rail-sat").style.top = pct;
        const railBox = track.getBoundingClientRect();
        const satY = railBox.top + railBox.height * self.progress;
        stops.forEach((s) => s.classList.toggle("reached", s.getBoundingClientRect().top + 14 <= satY));
      }
    });
  } else {
    stops.forEach((s) => s.classList.add("reached"));
  }

  /* ---------------- Skills constellation ---------------- */
  const groups = {
    core:    { label: "Core backend", note: "" },
    data:    { label: "Data and messaging", note: "" },
    cloud:   { label: "Cloud and delivery", note: "" },
    quality: { label: "Testing and APIs", note: "" },
    front:   { label: "Front end", note: "" }
  };
  const nodes = [
    { id: "java", label: "Java", x: 480, y: 300, g: "core", hub: true },
    { id: "boot", label: "Spring Boot", x: 640, y: 225, g: "core" },
    { id: "mvc", label: "Spring MVC", x: 770, y: 140, g: "core" },
    { id: "rest", label: "REST APIs", x: 790, y: 310, g: "core" },
    { id: "micro", label: "Microservices", x: 660, y: 410, g: "core" },
    { id: "jpa", label: "Hibernate / JPA", x: 320, y: 225, g: "core" },
    { id: "sql", label: "SQL", x: 200, y: 330, g: "data" },
    { id: "oracle", label: "Oracle", x: 70, y: 250, g: "data" },
    { id: "db2", label: "IBM DB2", x: 90, y: 430, g: "data" },
    { id: "pg", label: "PostgreSQL", x: 250, y: 500, g: "data" },
    { id: "mongo", label: "MongoDB", x: 480, y: 120, g: "data" },
    { id: "kafka", label: "Kafka", x: 470, y: 480, g: "data" },
    { id: "k8s", label: "Kubernetes", x: 790, y: 500, g: "cloud" },
    { id: "azure", label: "Azure", x: 940, y: 420, g: "cloud" },
    { id: "aws", label: "AWS", x: 930, y: 590, g: "cloud" },
    { id: "jenkins", label: "Jenkins", x: 640, y: 580, g: "cloud" },
    { id: "git", label: "Git", x: 470, y: 600, g: "cloud" },
    { id: "junit", label: "JUnit", x: 300, y: 80, g: "quality" },
    { id: "mockito", label: "Mockito", x: 140, y: 120, g: "quality" },
    { id: "postman", label: "Postman", x: 945, y: 260, g: "quality" },
    { id: "swagger", label: "Swagger", x: 930, y: 120, g: "quality" },
    { id: "react", label: "React", x: 640, y: 50, g: "front" },
    { id: "angular", label: "Angular", x: 800, y: 30, g: "front" }
  ];
  const edges = [
    ["java", "boot"], ["java", "jpa"], ["java", "junit"], ["java", "kafka"], ["java", "micro"], ["java", "mongo"],
    ["boot", "mvc"], ["boot", "rest"], ["boot", "micro"], ["boot", "mongo"],
    ["rest", "postman"], ["rest", "swagger"], ["mvc", "swagger"],
    ["junit", "mockito"], ["jpa", "sql"], ["sql", "oracle"], ["sql", "db2"], ["sql", "pg"],
    ["micro", "kafka"], ["micro", "k8s"], ["k8s", "azure"], ["k8s", "aws"], ["k8s", "jenkins"],
    ["jenkins", "git"], ["react", "mvc"], ["angular", "mvc"], ["react", "angular"], ["kafka", "git"]
  ];

  const svg = document.getElementById("constellation");
  const NS = "http://www.w3.org/2000/svg";
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edgeEls = edges.map(([a, b]) => {
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", byId[a].x); l.setAttribute("y1", byId[a].y);
    l.setAttribute("x2", byId[b].x); l.setAttribute("y2", byId[b].y);
    l.setAttribute("class", "c-edge");
    svg.appendChild(l);
    return { a, b, el: l };
  });
  const nodeEls = {};
  nodes.forEach((n) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "c-node" + (n.hub ? " hub" : ""));
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", n.label);
    const r = n.hub ? 9 : 4.5;
    g.innerHTML =
      `<circle class="halo" cx="${n.x}" cy="${n.y}" r="${r * 3.2}"></circle>` +
      `<circle class="core" cx="${n.x}" cy="${n.y}" r="${r}"></circle>` +
      `<text x="${n.x}" y="${n.y + (n.hub ? 36 : 26)}">${n.label}</text>`;
    svg.appendChild(g);
    nodeEls[n.id] = g;
    const on = () => highlight([n.id]);
    g.addEventListener("pointerenter", on);
    g.addEventListener("focus", on);
    g.addEventListener("pointerleave", clear);
    g.addEventListener("blur", clear);
  });

  function highlight(ids) {
    clear();
    svg.classList.add("dim");
    const lit = new Set(ids);
    edgeEls.forEach((e) => {
      if (ids.includes(e.a) || ids.includes(e.b)) {
        e.el.classList.add("on"); lit.add(e.a); lit.add(e.b);
      }
    });
    lit.forEach((id) => nodeEls[id].classList.add("on"));
    ids.forEach((id) => groupBtns[id] && groupBtns[id].classList.add("on"));
  }
  function clear() {
    svg.classList.remove("dim");
    edgeEls.forEach((e) => e.el.classList.remove("on"));
    Object.values(nodeEls).forEach((g) => g.classList.remove("on"));
    Object.values(groupBtns).forEach((b) => b.classList.remove("on"));
  }

  // Readable grouped list beside the map; each name lights up its star
  const groupWrap = document.getElementById("skill-groups");
  const groupBtns = {};
  Object.entries(groups).forEach(([key, grp]) => {
    const div = document.createElement("div");
    div.className = "skill-group";
    const h = document.createElement("h3");
    h.textContent = grp.label;
    const p = document.createElement("p");
    nodes.filter((n) => n.g === key).forEach((n, i, arr) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = n.label;
      b.addEventListener("pointerenter", () => highlight([n.id]));
      b.addEventListener("focus", () => highlight([n.id]));
      b.addEventListener("pointerleave", clear);
      b.addEventListener("blur", clear);
      groupBtns[n.id] = b;
      p.appendChild(b);
      if (i < arr.length - 1) p.appendChild(document.createTextNode(", "));
    });
    div.append(h, p);
    groupWrap.appendChild(div);
  });
  /* ---------------- Tech ticker: duplicate the run so the loop is seamless ---------------- */
  const tickerTrack = document.querySelector(".ticker-track");
  if (tickerTrack) tickerTrack.innerHTML += tickerTrack.innerHTML;

  /* ---------------- Readout counters count up when they scroll into view ---------------- */
  const counters = document.querySelectorAll("[data-count]");
  const countUp = (el) => {
    const end = Number(el.dataset.count), suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const start = performance.now(), dur = 1400;
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(end * eased) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { countUp(en.target); countObs.unobserve(en.target); } });
  }, { threshold: 0.6 });
  counters.forEach((el) => countObs.observe(el));

  /* ---------------- Project cards tilt toward the pointer ---------------- */
  if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".payload").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((px - 0.5) * 8).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - py) * 8).toFixed(2) + "deg");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------------- Hero ghost word drifts slower than the page ---------------- */
  if (hasGsap && window.ScrollTrigger && !reduceMotion) {
    gsap.to(".hero-ghost", {
      yPercent: -40, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });
    gsap.from(".footer-giant", {
      yPercent: 35, opacity: 0, ease: "power2.out",
      scrollTrigger: { trigger: ".footer", start: "top 95%", end: "bottom bottom", scrub: 0.6 }
    });
  }

  /* ---------------- Mission HUD: objective per section, mission clock, progress ---------------- */
  const hud = document.getElementById("hud");
  const objectives = {
    launch: "Make contact with the crew",
    brief: "Read the work brief",
    "flight-path": "Trace the flight path",
    payloads: "Inspect the payloads",
    systems: "Bring systems online",
    credentials: "Verify credentials",
    contact: "Open a channel"
  };
  const sectorIds = Object.keys(objectives);
  const hudObj = document.getElementById("hud-objective");
  const hudSector = document.getElementById("hud-sector");
  const hudClock = document.getElementById("hud-clock");
  const hudBar = document.getElementById("hud-bar");
  const pad = (n) => String(n).padStart(2, "0");
  const setObjective = (id) => {
    const i = sectorIds.indexOf(id);
    if (i < 0 || hudObj.textContent === objectives[id]) return;
    hudObj.textContent = objectives[id];
    hudSector.textContent = pad(i + 1) + "/" + pad(sectorIds.length);
    if (hasGsap && !reduceMotion) gsap.fromTo(hudObj, { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.4 });
  };
  const hudSpy = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setObjective(en.target.id); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sectorIds.forEach((id) => { const el = document.getElementById(id); if (el) hudSpy.observe(el); });
  const missionStart = Date.now();
  setInterval(() => {
    const t = Math.floor((Date.now() - missionStart) / 1000);
    hudClock.textContent = pad(Math.floor(t / 3600)) + ":" + pad(Math.floor(t / 60) % 60) + ":" + pad(t % 60);
  }, 1000);
  const onHudScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    hudBar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(1) + "%";
    hud.classList.toggle("show", window.scrollY > window.innerHeight * 0.5);
  };
  window.addEventListener("scroll", onHudScroll, { passive: true });
  onHudScroll();

  /* ---------------- Background music ----------------
     Browsers block sound until the visitor interacts, so the track starts on the
     first click, tap or key press anywhere (unless they turned it off earlier). */
  const music = document.getElementById("bg-music");
  const soundBtn = document.getElementById("sound-toggle");
  const soundLabel = soundBtn.querySelector(".sound-label");
  const TARGET_VOL = 0.35;
  let prefOff = false;
  try { prefOff = localStorage.getItem("yi-music") === "off"; } catch (e) {}
  let fadeTimer;

  function setUi(on) {
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? "Turn music off" : "Turn music on");
    soundLabel.textContent = on ? "Music on" : "Music off";
  }
  function fadeTo(vol, done) {
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      const next = music.volume + (vol > music.volume ? 0.02 : -0.03);
      if ((vol > music.volume && next >= vol) || (vol <= music.volume && next <= vol)) {
        music.volume = Math.max(0, Math.min(1, vol)); clearInterval(fadeTimer); if (done) done();
      } else music.volume = Math.max(0, Math.min(1, next));
    }, 60);
  }
  function startMusic() {
    music.volume = 0;
    return music.play().then(() => { setUi(true); fadeTo(TARGET_VOL); soundBtn.classList.remove("hint"); })
      .catch(() => setUi(false));
  }
  function stopMusic() { setUi(false); fadeTo(0, () => music.pause()); }

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    firstGesture.done = true;
    if (music.paused || soundBtn.getAttribute("aria-pressed") === "false") {
      prefOff = false; try { localStorage.setItem("yi-music", "on"); } catch (err) {}
      startMusic();
    } else {
      prefOff = true; try { localStorage.setItem("yi-music", "off"); } catch (err) {}
      stopMusic();
    }
  });

  const firstGesture = { done: false };
  function onFirstGesture(e) {
    if (firstGesture.done || (e && soundBtn.contains(e.target))) return; // the button handles itself
    firstGesture.done = true;
    ["pointerdown", "keydown", "touchend"].forEach((ev) => window.removeEventListener(ev, onFirstGesture));
    if (!prefOff) startMusic();
  }
  ["pointerdown", "keydown", "touchend"].forEach((ev) => window.addEventListener(ev, onFirstGesture, { passive: true }));
  if (!prefOff) soundBtn.classList.add("hint");

  // Pause while the tab is hidden, pick up again when the visitor comes back
  let wasPlaying = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { wasPlaying = !music.paused; music.pause(); }
    else if (wasPlaying) music.play().catch(() => setUi(false));
  });
})();
