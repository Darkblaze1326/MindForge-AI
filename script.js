/* ==========================================================================
   MINDFORGE AI — script.js
   Sections: utils, theme, nav, background fx, reveal-on-scroll, hero input,
   idea engine (rule-based categorizer + generators), blueprint rendering,
   roadmap/progress, challenges, creative levels, what-if, reality gauges,
   mission checklist, save/vault, download/share, toasts.
   ========================================================================== */

(function () {
  "use strict";

  /* ============================== UTILS ============================== */

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  function safeStorage() {
    try {
      const k = "__mf_test__";
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  const storage = safeStorage();
  const storageOK = !!storage;

  function lsGet(key, fallback) {
    if (!storageOK) return fallback;
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function lsSet(key, value) {
    if (!storageOK) return false;
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }
  function lsRemove(key) {
    if (!storageOK) return;
    try { storage.removeItem(key); } catch (e) { /* noop */ }
  }

  // deterministic string hash -> 0..1 stream, so results are stable per idea
  function makeHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let state = h >>> 0;
    return function next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return (state % 10000) / 10000;
    };
  }
  function pick(rand, arr) { return arr[Math.floor(rand() * arr.length) % arr.length]; }
  function pickMany(rand, arr, n) {
    const pool = arr.slice();
    const out = [];
    while (pool.length && out.length < n) {
      const idx = Math.floor(rand() * pool.length) % pool.length;
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function uid() { return "id" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  /* ============================== TOASTS ============================== */

  const toastStack = $("#toastStack");
  function showToast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.textContent = message;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  /* ============================== THEME ============================== */

  const THEME_KEY = "mindforge_theme";
  const html = document.documentElement;
  const themeToggle = $("#themeToggle");

  function applyTheme(theme) {
    html.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    themeToggle.setAttribute("aria-label", theme === "light" ? "Switch to dark mode" : "Switch to light mode");
  }
  applyTheme(lsGet(THEME_KEY, "dark"));

  themeToggle.addEventListener("click", () => {
    const next = html.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    lsSet(THEME_KEY, next);
    showToast(next === "light" ? "Switched to light mode." : "Switched to dark mode.");
  });

  /* ============================== NAV ============================== */

  const hamburgerBtn = $("#hamburgerBtn");
  const mobileMenu = $("#mobileMenu");
  hamburgerBtn.addEventListener("click", () => {
    const isOpen = mobileMenu.classList.toggle("is-open");
    hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
    hamburgerBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });
  $$("[data-nav-link]").forEach((a) => a.addEventListener("click", () => {
    mobileMenu.classList.remove("is-open");
    hamburgerBtn.setAttribute("aria-expanded", "false");
  }));

  // Ctrl vs Cmd hint
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  const modKeyEl = $("#modKey");
  if (isMac && modKeyEl) modKeyEl.textContent = "Cmd";

  /* ============================== REVEAL ON SCROLL ============================== */

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 })
    : null;

  function observeReveals(root) {
    const targets = $$(".reveal", root || document);
    if (prefersReducedMotion || !revealObserver) {
      targets.forEach((t) => t.classList.add("is-in"));
      return;
    }
    targets.forEach((t) => revealObserver.observe(t));
  }
  observeReveals(document);

  /* ============================== BACKGROUND EMBER PARTICLES ============================== */

  (function ember() {
    const canvas = $("#emberCanvas");
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext("2d");
    let w, h, particles;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = Math.min(window.innerHeight * 1.4, 1400);
    }
    function makeParticles() {
      const count = Math.round((w * h) / 90000);
      particles = Array.from({ length: clamp(count, 14, 46) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.6 + 0.4,
        speed: Math.random() * 0.35 + 0.08,
        drift: (Math.random() - 0.5) * 0.25,
        hue: Math.random() > 0.5 ? "255,138,80" : "110,231,221",
        alpha: Math.random() * 0.5 + 0.15
      }));
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.y -= p.speed;
        p.x += p.drift;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.hue},${p.alpha})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(tick);
    }
    resize(); makeParticles();
    window.addEventListener("resize", () => { resize(); makeParticles(); });
    requestAnimationFrame(tick);
  })();

  /* ============================== HERO / CRUCIBLE INPUT ============================== */

  const ideaInput = $("#ideaInput");
  const charCount = $("#charCount");
  const crucible = $("#crucible");
  const ideaError = $("#ideaError");
  const forgeBtn = $("#forgeBtn");
  const surpriseBtn = $("#surpriseBtn");
  const chipRow = $("#chipRow");

  function updateCharCount() {
    charCount.textContent = `${ideaInput.value.length} / 600`;
  }
  ideaInput.addEventListener("input", () => {
    updateCharCount();
    crucible.classList.toggle("is-active", ideaInput.value.trim().length > 0);
    if (ideaInput.value.trim().length > 0) clearIdeaError();
  });
  updateCharCount();

  function clearIdeaError() {
    ideaError.classList.remove("is-visible", "is-shaking");
    ideaError.textContent = "";
  }
  function showIdeaError() {
    ideaError.textContent = "Give your idea a spark first.";
    ideaError.classList.add("is-visible");
    void ideaError.offsetWidth;
    ideaError.classList.add("is-shaking");
    crucible.classList.remove("is-active");
  }

  chipRow.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    ideaInput.value = chip.dataset.idea;
    updateCharCount();
    crucible.classList.add("is-active");
    clearIdeaError();
    $$(".chip", chipRow).forEach((c) => c.classList.remove("is-picked"));
    chip.classList.add("is-picked");
    ideaInput.focus();
  });

  const SURPRISE_IDEAS = [
    "Invent something that saves water in homes without any extra cost.",
    "Build a robot that helps during natural disasters and search-and-rescue.",
    "Create a website that helps students study together and share notes.",
    "Design a solution for reducing food waste in restaurants and homes.",
    "Invent something using only recycled materials that nobody has made before.",
    "Build a small business idea that helps elderly people stay connected.",
    "Create an app that helps people learn a new language through daily habits.",
    "Design a science experiment that tests how music affects plant growth.",
    "Build a robot arm that can sort recycling automatically.",
    "Invent a wearable device that reminds people to take breaks and stretch."
  ];
  surpriseBtn.addEventListener("click", () => {
    const idea = pick(Math.random.bind(Math), SURPRISE_IDEAS);
    ideaInput.value = idea;
    updateCharCount();
    crucible.classList.add("is-active");
    clearIdeaError();
    surpriseBtn.classList.add("is-spinning");
    setTimeout(() => surpriseBtn.classList.remove("is-spinning"), 700);
    $$(".chip", chipRow).forEach((c) => c.classList.remove("is-picked"));
    ideaInput.focus();
  });

  ideaInput.addEventListener("keydown", (e) => {
    const mod = isMac ? e.metaKey : e.ctrlKey;
    if (mod && e.key === "Enter") {
      e.preventDefault();
      forgeBtn.click();
    }
  });

  /* ============================== IDEA ENGINE ============================== */

  const CATEGORIES = {
    robotics: {
      name: "Robotics & Hardware",
      keywords: ["robot", "robotics", "motor", "sensor", "arduino", "raspberry pi", "lego", "spike", "machine", "drone", "arm"],
      requirements: {
        Hardware: ["Motors and actuators", "Sensors (distance, light, or touch)", "Microcontroller board", "Rechargeable battery pack", "Frame or chassis"],
        Software: ["Arduino IDE or similar", "Motor-control code", "Sensor calibration scripts"],
        Skills: ["Basic electronics", "Simple programming", "Mechanical assembly"],
        Materials: ["Wiring and connectors", "Screws, brackets, and structural parts", "3D-printed or cut housing"],
        Knowledge: ["How circuits and sensors work", "Basic physics of motion", "Safety around moving parts"]
      },
      beneficiaries: ["People with mobility or physical limitations", "Communities affected by repetitive manual work", "Emergency responders", "Hobbyist makers who want to learn hardware", "Schools teaching STEM"],
      challenges: [
        { problem: "Batteries may drain faster than expected under real use.", solution: "Start with a low-power test build and measure real runtime before scaling up." },
        { problem: "Sensors can misread in bad lighting, weather, or clutter.", solution: "Combine two cheap sensors instead of relying on one, and calibrate in the real environment." },
        { problem: "Mechanical parts can be more fragile than digital ones.", solution: "Prototype with cheap materials first, then upgrade only the parts that fail." },
        { problem: "The full robot may be too expensive to build all at once.", solution: "Build a single working arm, wheel, or sensor module before assembling the whole machine." }
      ],
      roadmapActions: [
        "List exactly what task the robot must do, and what it must never do.",
        "Look at 2-3 existing robots or kits that solve something similar.",
        "Sketch the frame, sensor placement, and wiring on paper first.",
        "Build the smallest version that moves and reacts to one sensor.",
        "Run it in the real environment and note every failure.",
        "Fix the biggest failure first, then repeat testing.",
        "Demonstrate it live and explain the problem it solves."
      ],
      overview: (idea) => `At its core, this project uses robotics and hardware to act physically in the real world rather than just processing information. The idea behind "${idea}" combines sensors, motors, and simple control logic into a machine that can sense its surroundings and respond to them.`,
      interesting: () => "Physical, hands-on machines make abstract problems tangible — people can see, touch, and trust a robot's behavior in a way that's harder to achieve with software alone.",
      problem: (idea) => `Many everyday or specialized tasks still rely entirely on manual human effort, which is slow, tiring, or sometimes unsafe. The idea "${idea}" points to a task that a machine could take on instead — freeing people up and reducing risk or repetition.`,
      solution: (idea) => `By combining sensors to perceive the environment with motors to act on it, this project builds a machine that performs the task described in "${idea}" automatically or semi-automatically, guided by simple, testable rules.`
    },

    tech: {
      name: "Website & Software",
      keywords: ["website", "web", "app", "application", "software", "coding", "platform", "program", "tool", "site"],
      requirements: {
        Software: ["Code editor (VS Code or similar)", "HTML, CSS, JavaScript", "Version control (Git)", "Hosting platform"],
        Skills: ["Web development", "UI/UX design basics", "Programming logic"],
        Knowledge: ["How the web works (client/server)", "Responsive design principles", "Basic accessibility"],
        Materials: ["Wireframes or mockups", "Content (text, images) for the site"]
      },
      beneficiaries: ["People who need faster or simpler access to a service", "Small businesses without technical resources", "Students and educators", "Remote or underserved communities", "Anyone frustrated by an existing clunky tool"],
      challenges: [
        { problem: "Users may find the interface confusing on their first visit.", solution: "Test the design with 3-5 real people before writing more features." },
        { problem: "The site could be slow on mobile or weak connections.", solution: "Keep the first version lightweight — add features only after the core works fast." },
        { problem: "Security and privacy of user data.", solution: "Store only what's necessary and use well-known, trusted libraries instead of custom security code." },
        { problem: "It's easy to keep adding features and never ship.", solution: "Define one core feature that must work, ship that, then iterate." }
      ],
      roadmapActions: [
        "Write one sentence describing exactly who this is for and what it does.",
        "Look at 2-3 similar apps or sites and note what works and what doesn't.",
        "Sketch the main screen and user flow before writing code.",
        "Build the single core feature end-to-end, even if it's ugly.",
        "Ask a few real people to use it and watch where they get stuck.",
        "Fix the biggest point of confusion, then polish the design.",
        "Deploy it publicly and share the link."
      ],
      overview: (idea) => `This is fundamentally a software project: turning "${idea}" into an interface people can open in a browser or app and use to accomplish something faster or more easily than before.`,
      interesting: () => "Software can reach anyone with an internet connection at almost no marginal cost per user — a small, well-built tool can quietly help thousands of people.",
      problem: (idea) => `Right now, the task behind "${idea}" is likely handled through scattered tools, manual effort, or nothing at all — costing people time and creating friction.`,
      solution: (idea) => `A focused website or app built around "${idea}" gives people one clear place to accomplish the task, with a simple interface that removes the friction of the current approach.`
    },

    business: {
      name: "Business & Startup",
      keywords: ["business", "startup", "company", "product", "sell", "customer", "market", "shop", "service", "brand"],
      requirements: {
        Skills: ["Basic market research", "Simple financial planning", "Communication and marketing"],
        Knowledge: ["Who the target customer is", "What similar businesses already exist", "Pricing basics"],
        Materials: ["A one-page business plan", "Simple branding (name, logo)", "A way to take orders or payments"]
      },
      beneficiaries: ["Customers who currently overpay or struggle to find this service", "Local community members", "The founder, through skill-building and income", "Future employees, if it grows", "Related small businesses through partnerships"],
      challenges: [
        { problem: "It's hard to know if people will actually pay for this.", solution: "Talk to 10 potential customers before building anything, and ask what they'd pay." },
        { problem: "Marketing can be expensive for a new business.", solution: "Start with free channels — word of mouth, social media, local community groups." },
        { problem: "Cash flow can run out before the business gains traction.", solution: "Start as small and cheap as possible, and track every expense from day one." },
        { problem: "Bigger, established competitors already exist.", solution: "Focus on one specific niche or underserved group first, not everyone at once." }
      ],
      roadmapActions: [
        "Define exactly who your customer is and what problem they have.",
        "Research 2-3 competitors and how they price and market themselves.",
        "Sketch your offer: what you sell, for how much, and to whom.",
        "Create a minimum version of the product or service to test.",
        "Sell it to a handful of real customers and collect honest feedback.",
        "Adjust pricing, offer, or delivery based on what you learned.",
        "Launch more broadly and set a simple growth goal."
      ],
      overview: (idea) => `This idea, "${idea}", is really a business concept: a repeatable way to offer something valuable to a specific group of customers in exchange for money.`,
      interesting: () => "A well-run small business can be self-sustaining — once it works, it keeps creating value without needing constant outside funding.",
      problem: (idea) => `Somewhere, a group of customers is dealing with the problem behind "${idea}" and currently paying too much, wasting time, or going without a good solution.`,
      solution: (idea) => `By packaging "${idea}" into a clear product or service with a simple price, this business gives customers an easy way to solve their problem — and gives the founder a sustainable way to keep solving it.`
    },

    environment: {
      name: "Environment & Sustainability",
      keywords: ["environment", "climate", "pollution", "recycling", "plastic", "waste", "water", "sustainable", "green", "energy", "carbon"],
      requirements: {
        Knowledge: ["The specific environmental problem and its causes", "Relevant local regulations or programs", "Basic sustainability metrics"],
        Materials: ["Recycled or low-impact materials", "Simple measuring tools (scale, water test kit, etc.)"],
        Skills: ["Research and data collection", "Community outreach", "Basic project planning"],
        Software: ["Spreadsheet for tracking impact data"]
      },
      beneficiaries: ["Local ecosystems and wildlife", "Communities affected by pollution or waste", "Future generations", "Local governments seeking solutions", "Environmentally conscious consumers"],
      challenges: [
        { problem: "Environmental impact can be slow and hard to measure.", solution: "Pick one simple, trackable metric (e.g., kg of waste diverted) and measure it consistently." },
        { problem: "Getting community buy-in can be difficult.", solution: "Start with a small visible pilot — a single street, school, or building — before scaling." },
        { problem: "Sustainable materials can cost more upfront.", solution: "Look for local partnerships, grants, or bulk-recycled sources to lower cost." },
        { problem: "Regulations around waste or environmental claims vary by area.", solution: "Check local guidelines early, before committing to a specific method." }
      ],
      roadmapActions: [
        "Define the specific environmental problem and who it affects.",
        "Research existing local or global efforts tackling this problem.",
        "Design a simple, low-cost first version of your solution.",
        "Build a small pilot in one location or with one group.",
        "Measure the real impact using one clear metric.",
        "Improve the solution based on what the data shows.",
        "Share results and expand to a bigger area or audience."
      ],
      overview: (idea) => `"${idea}" is an environmental sustainability project — it aims to reduce harm to, or actively restore, a natural system that people and other living things depend on.`,
      interesting: () => "Environmental projects compound over time: a small reduction in waste or pollution, repeated consistently, adds up to a much bigger impact than it first appears.",
      problem: (idea) => `The environmental issue behind "${idea}" is affecting ecosystems, communities, or resources that many people depend on, often quietly and gradually enough that it's easy to ignore.`,
      solution: (idea) => `"${idea}" tackles this directly by reducing the harmful input (waste, pollution, or resource use) at its source, with a solution designed to be repeatable and scalable.`
    },

    education: {
      name: "Education & Learning",
      keywords: ["school", "student", "education", "learning", "teacher", "study", "class", "tutor", "curriculum", "homework"],
      requirements: {
        Knowledge: ["The specific subject or skill being taught", "How people learn best (active recall, spaced repetition)", "The needs of the target age group"],
        Software: ["Simple presentation or quiz tools", "A way to track progress"],
        Skills: ["Explaining concepts simply", "Basic content design", "Patience and empathy for learners"],
        Materials: ["Practice exercises or examples", "Visual aids or diagrams"]
      },
      beneficiaries: ["Students struggling with a specific topic", "Teachers looking for better tools", "Parents supporting learning at home", "Self-learners outside formal school", "Underserved schools with fewer resources"],
      challenges: [
        { problem: "Different students learn at very different paces.", solution: "Build in adjustable difficulty or optional extra practice, not a single fixed path." },
        { problem: "It's hard to keep learners motivated over time.", solution: "Add small, frequent wins — short lessons and visible progress — instead of long sessions." },
        { problem: "Measuring whether learning actually improved is tricky.", solution: "Use a simple before/after quiz on the same small set of questions." },
        { problem: "Educational content can become outdated quickly.", solution: "Design the content structure so it's easy to update specific sections later." }
      ],
      roadmapActions: [
        "Pick one specific skill or concept, not a whole subject.",
        "Research how that concept is currently taught and where students struggle.",
        "Design a simple lesson structure: explain, example, practice.",
        "Build the first lesson and test it with a few real students.",
        "Watch where they get confused or lose interest.",
        "Revise the explanation or practice based on what you saw.",
        "Expand into more lessons or share it with more learners."
      ],
      overview: (idea) => `"${idea}" is an education project focused on helping a specific group of learners understand or practice a skill more effectively than they currently can.`,
      interesting: () => "Good educational tools don't just transfer information — they create the conditions (practice, feedback, motivation) for a skill to actually stick.",
      problem: (idea) => `Learners connected to "${idea}" are likely struggling with a specific concept, lacking access to good instruction, or losing motivation before they master it.`,
      solution: (idea) => `"${idea}" breaks the skill down into a clear, practice-driven experience that meets learners where they are and gives them regular, visible progress.`
    },

    science: {
      name: "Science & Research",
      keywords: ["science", "experiment", "biology", "chemistry", "physics", "cancer", "cell", "hypothesis", "lab", "research"],
      requirements: {
        Knowledge: ["Background research on the topic", "The relevant scientific method for this field", "Basic statistics for interpreting results"],
        Materials: ["Lab or household materials specific to the experiment", "Measuring tools", "A lab notebook for recording data"],
        Skills: ["Careful observation and measurement", "Designing a fair, controlled test", "Data analysis"],
        Software: ["Spreadsheet for logging results", "Simple charting tool"]
      },
      beneficiaries: ["The scientific community, through new data", "Patients or groups affected by the topic studied", "Other students or researchers building on the work", "Science educators", "The researcher's own understanding and skills"],
      challenges: [
        { problem: "Results can be affected by variables you didn't control for.", solution: "Change only one variable at a time and keep everything else identical." },
        { problem: "A small sample size can make results unreliable.", solution: "Repeat the experiment multiple times before drawing conclusions." },
        { problem: "Some experiments require equipment that's hard to access.", solution: "Start with a simplified, lower-cost version of the experiment to test the core idea." },
        { problem: "It's tempting to see the result you expected, not the one you got.", solution: "Record raw data first, before deciding what it means." }
      ],
      roadmapActions: [
        "Write a clear, testable research question.",
        "Research what's already known about this topic.",
        "Design an experiment with one controlled variable.",
        "Run the experiment and carefully record raw data.",
        "Repeat the test to check the result holds up.",
        "Analyze the data and compare it to your hypothesis.",
        "Write up and present your findings clearly."
      ],
      overview: (idea) => `"${idea}" is a scientific investigation — it starts from a question about how something works and aims to find a real, testable answer through experimentation.`,
      interesting: () => "Well-designed small experiments can produce genuinely new knowledge, even at a student or hobbyist level, if the variables are controlled carefully.",
      problem: (idea) => `The question behind "${idea}" doesn't yet have a clear, tested answer — or existing answers may be incomplete, outdated, or worth re-checking.`,
      solution: (idea) => `By designing a controlled experiment around "${idea}", this project gathers real data to test a specific hypothesis, rather than relying on assumptions.`
    },

    general: {
      name: "Open-Ended Idea",
      keywords: [],
      requirements: {
        Skills: ["Research and planning", "Clear communication", "Basic project management"],
        Knowledge: ["The core problem this idea addresses", "Who is affected by it", "What's already been tried"],
        Materials: ["A simple plan or outline", "Whatever tools fit the specific idea"]
      },
      beneficiaries: ["The people directly affected by the problem", "The community around it", "Anyone who could reuse this solution", "The creator, through the experience of building it"],
      challenges: [
        { problem: "It can be unclear where to actually start.", solution: "Write down the smallest possible version of the idea and build only that first." },
        { problem: "The scope can grow larger than what's realistic to build.", solution: "Cut the idea down to one core feature or outcome before doing anything else." },
        { problem: "It's easy to lose motivation without visible progress.", solution: "Break the project into small tasks you can finish in under an hour each." },
        { problem: "Feedback can be hard to get early on.", solution: "Show a rough version to 2-3 people whose opinion you trust." }
      ],
      roadmapActions: [
        "Write one clear sentence describing what this idea actually is.",
        "Look for anyone who has tried something similar before.",
        "Sketch out the simplest version that could possibly work.",
        "Build or prototype that simplest version.",
        "Show it to someone else and get honest feedback.",
        "Improve the weakest part based on that feedback.",
        "Share or present the finished result."
      ],
      overview: (idea) => `"${idea}" is a flexible, open-ended idea that doesn't fit neatly into one category — which often means there's room to shape it in an original direction.`,
      interesting: () => "Ideas that don't fit an existing category are sometimes the ones with the most room for a genuinely original approach.",
      problem: (idea) => `Behind "${idea}" is a real gap or opportunity — something that isn't being addressed as well as it could be right now.`,
      solution: (idea) => `Turning "${idea}" into a concrete plan means defining the smallest useful version of it, building that, and improving it based on real feedback.`
    }
  };

  function analyzeIdea(rawIdea) {
    const idea = rawIdea.trim();
    const lower = idea.toLowerCase();
    let bestKey = "general";
    let bestScore = 0;
    let matched = [];

    Object.keys(CATEGORIES).forEach((key) => {
      if (key === "general") return;
      const cat = CATEGORIES[key];
      let score = 0;
      const hits = [];
      cat.keywords.forEach((kw) => {
        if (lower.includes(kw)) { score += 1; hits.push(kw); }
      });
      if (score > bestScore) { bestScore = score; bestKey = key; matched = hits; }
    });

    return { idea, categoryKey: bestKey, category: CATEGORIES[bestKey], matchedKeywords: matched, keywordScore: bestScore };
  }

  function difficultyLabel(score) {
    if (score < 40) return "Beginner";
    if (score < 70) return "Intermediate";
    return "Advanced";
  }
  function timeLabel(score) {
    if (score < 35) return "1-2 weeks";
    if (score < 55) return "2-4 weeks";
    if (score < 75) return "1-2 months";
    return "3+ months";
  }

  function generateBlueprint(rawIdea) {
    const { idea, categoryKey, category, matchedKeywords, keywordScore } = analyzeIdea(rawIdea);
    const rand = makeHash(idea.toLowerCase());

    const base = 42 + keywordScore * 6 + clamp(idea.length / 10, 0, 22);
    const innovation = Math.round(clamp(base + rand() * 22, 24, 97));
    const impact = Math.round(clamp(base + rand() * 18 + 4, 24, 97));
    const difficultyScore = Math.round(clamp(base * 0.7 + rand() * 30, 15, 96));
    const feasibility = Math.round(clamp(100 - difficultyScore * 0.5 + rand() * 16, 20, 95));
    const cost = Math.round(clamp(30 + difficultyScore * 0.5 + rand() * 20, 15, 95));
    const time = Math.round(clamp(30 + difficultyScore * 0.55 + rand() * 15, 15, 95));
    const scalability = Math.round(clamp(40 + keywordScore * 8 + rand() * 20, 20, 95));

    const beneficiaries = pickMany(rand, category.beneficiaries, Math.min(5, Math.max(3, category.beneficiaries.length)));
    const challenges = pickMany(rand, category.challenges, Math.min(4, category.challenges.length));

    const roadmapTitles = ["Understand", "Research", "Design", "Build", "Test", "Improve", "Launch"];
    const roadmapWhy = [
      "Clarity now saves wasted effort later.",
      "Learning from others prevents repeating avoidable mistakes.",
      "A plan on paper is far cheaper to change than a finished build.",
      "A real, working version teaches you more than any amount of planning.",
      "Reality always reveals problems a plan can't predict.",
      "Small improvements compound into a much stronger final result.",
      "An idea only creates value once someone else can see or use it."
    ];
    const roadmap = roadmapTitles.map((title, i) => ({
      id: `step-${i}`,
      num: String(i + 1).padStart(2, "0"),
      title,
      what: `${title} the core of your idea before moving forward.`,
      why: roadmapWhy[i],
      action: category.roadmapActions[i] || "Take one concrete, small step forward on this idea.",
      done: false
    }));

    const shortIdea = idea.length > 90 ? idea.slice(0, 87) + "..." : idea;

    const levels = [
      { title: "Your Original Idea", text: idea },
      { title: "Make It Smarter", text: buildSmarterLevel(idea, categoryKey, rand) },
      { title: "Make It Bigger", text: buildBiggerLevel(idea, categoryKey, rand) },
      { title: "Future Vision", text: buildFutureLevel(idea, categoryKey, rand) }
    ];

    const whatIfPool = [
      { q: "What if this used AI?", a: "It could learn from patterns in real use and make smarter decisions over time, instead of following only fixed rules." },
      { q: "What if it worked without the internet?", a: "It would need to run and store everything locally, trading some convenience for reliability anywhere." },
      { q: "What if it was powered by solar energy?", a: "It could operate in remote or low-resource areas, at the cost of needing a battery to store energy for cloudy days or nighttime." },
      { q: "What if millions of people used it?", a: "The core idea would need to become far simpler and more automated, since manual effort per user wouldn't scale." },
      { q: "What if a child could build it?", a: "The design would need to strip away every non-essential part, focusing only on the single clearest version of the idea." },
      { q: "What if it became a business?", a: "It would need a clear customer, a price, and a way to reach people — turning a project into a sustainable service." },
      { q: "What if it had to work in 24 hours?", a: "You'd need to cut it down to the single smallest piece that still proves the core idea works." },
      { q: "What if it had unlimited funding?", a: "You could hire specialists and use premium tools, but the core problem and users would still need to stay the focus." }
    ];

    const missionBase = [
      "Research the problem",
      "Create a basic design",
      "List required materials",
      "Build a prototype",
      "Test the prototype",
      "Improve the design",
      "Present the final project"
    ].map((text) => ({ id: uid(), text, done: false }));

    return {
      id: uid(),
      idea,
      shortIdea,
      categoryKey,
      categoryName: category.name,
      createdAt: Date.now(),
      scores: {
        innovation, impact, difficultyScore,
        difficultyLabel: difficultyLabel(difficultyScore),
        timeLabel: timeLabel(difficultyScore)
      },
      overview: category.overview(shortIdea),
      interesting: category.interesting(shortIdea),
      problem: category.problem(shortIdea),
      solution: category.solution(shortIdea),
      beneficiaries,
      requirements: category.requirements,
      roadmap,
      challenges,
      levels,
      whatIfPool,
      reality: { feasibility, cost, time, impact: impact, scalability },
      mission: missionBase
    };
  }

  function buildSmarterLevel(idea, key, rand) {
    const options = {
      robotics: "The robot gains basic AI vision or sensor-fusion, letting it recognize situations instead of just reacting to raw sensor data.",
      tech: "The app adds smart suggestions or automation, learning from how people actually use it to save them time.",
      business: "The business adds a data-driven layer — tracking what customers actually want and adjusting the offer automatically.",
      environment: "The solution adds real-time monitoring, so impact can be measured and improved continuously instead of guessed at.",
      education: "The lesson adapts to each learner's pace automatically, focusing more time where they struggle.",
      science: "The experiment adds automated data logging and statistical analysis to catch patterns a human might miss.",
      general: "The idea gains a feedback loop — collecting simple data on how it's used so it can keep improving itself."
    };
    return options[key] || options.general;
  }
  function buildBiggerLevel(idea, key, rand) {
    const options = {
      robotics: "Instead of one robot, a small fleet works together, coordinating to cover more ground or handle bigger tasks.",
      tech: "The single app grows into a platform that other people or businesses can build on top of.",
      business: "The single offering expands into a full product line, serving several related customer needs at once.",
      environment: "The pilot expands from one neighborhood to an entire city or region, multiplying its impact.",
      education: "The single lesson becomes a full course, and the tool starts supporting whole classrooms at once.",
      science: "The single experiment becomes a full research program, testing the question across many more conditions.",
      general: "The idea scales from a personal project to something an entire community or organization relies on."
    };
    return options[key] || options.general;
  }
  function buildFutureLevel(idea, key, rand) {
    const options = {
      robotics: "A global network of autonomous machines handles this task continuously, coordinating with minimal human oversight.",
      tech: "The platform becomes essential infrastructure that other tools and businesses are built on top of.",
      business: "The business becomes an industry standard, with its approach copied and adapted worldwide.",
      environment: "This becomes part of a global system that measurably reverses the environmental problem it started with.",
      education: "This becomes a widely trusted way to teach the skill, reshaping how it's taught for future generations.",
      science: "The findings become foundational, cited and built upon by future researchers in the field.",
      general: "This becomes the default way people solve this problem, referenced as the original example of how to do it."
    };
    return options[key] || options.general;
  }

  /* ============================== STATE ============================== */

  let currentBlueprint = null;
  const VAULT_KEY = "mindforge_vault";

  /* ============================== FORGE FLOW ============================== */

  const loadingOverlay = $("#loadingOverlay");
  const loadingMsg = $("#loadingMsg");
  const loadingBar = $("#loadingBar");
  const blueprintSection = $("#blueprint");

  const LOADING_MESSAGES = [
    "Understanding your idea...",
    "Identifying the problem...",
    "Building your blueprint...",
    "Finding opportunities...",
    "Preparing your mission..."
  ];

  forgeBtn.addEventListener("click", () => {
    if (ideaInput.value.trim().length === 0) {
      showIdeaError();
      ideaInput.focus();
      return;
    }
    runForge(ideaInput.value);
  });

  function runForge(rawIdea) {
    forgeBtn.disabled = true;
    surpriseBtn.disabled = true;
    loadingOverlay.hidden = false;
    requestAnimationFrame(() => loadingOverlay.classList.add("is-visible"));

    let step = 0;
    const totalSteps = LOADING_MESSAGES.length;
    loadingMsg.textContent = LOADING_MESSAGES[0];
    loadingBar.style.width = `${(1 / totalSteps) * 100}%`;

    const interval = setInterval(() => {
      step++;
      if (step < totalSteps) {
        loadingMsg.textContent = LOADING_MESSAGES[step];
        loadingBar.style.width = `${((step + 1) / totalSteps) * 100}%`;
      } else {
        clearInterval(interval);
        finishForge(rawIdea);
      }
    }, prefersReducedMotion ? 60 : 420);
  }

  function finishForge(rawIdea) {
    currentBlueprint = generateBlueprint(rawIdea);
    renderBlueprint(currentBlueprint);

    loadingOverlay.classList.remove("is-visible");
    setTimeout(() => { loadingOverlay.hidden = true; }, 380);

    forgeBtn.disabled = false;
    surpriseBtn.disabled = false;

    blueprintSection.hidden = false;
    requestAnimationFrame(() => {
      blueprintSection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      observeReveals(blueprintSection);
    });
  }

  $("#editIdeaBtn").addEventListener("click", () => {
    blueprintSection.hidden = true;
    document.getElementById("top").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
    ideaInput.focus();
  });

  /* ============================== RENDER BLUEPRINT ============================== */

  function animateNumber(el, target, suffix) {
    if (prefersReducedMotion) { el.textContent = target + (suffix || ""); return; }
    let cur = 0;
    const duration = 700;
    const start = performance.now();
    function step(now) {
      const p = clamp((now - start) / duration, 0, 1);
      cur = Math.round(target * p);
      el.textContent = cur + (suffix || "");
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function renderBlueprint(bp) {
    $("#recapIdea").textContent = bp.idea;
    $("#statCategory").textContent = bp.categoryName;
    animateNumber($("#statInnovation"), bp.scores.innovation, "%");
    animateNumber($("#statImpact"), bp.scores.impact, "%");
    $("#statDifficulty").textContent = bp.scores.difficultyLabel;
    $("#statTime").textContent = bp.scores.timeLabel;
    requestAnimationFrame(() => {
      $("#barInnovation").style.width = bp.scores.innovation + "%";
      $("#barImpact").style.width = bp.scores.impact + "%";
    });

    $("#ideaOverviewText").textContent = bp.overview;
    $("#ideaInterestText").textContent = bp.interesting;
    $("#problemText").textContent = bp.problem;
    $("#solutionText").textContent = bp.solution;

    renderBeneficiaries(bp);
    renderRequirements(bp);
    renderRoadmap(bp);
    updateProgress(bp, false);
    renderChallenges(bp);
    renderLevels(bp);
    resetWhatIf();
    renderGauges(bp);
    renderMission(bp);
  }

  function renderBeneficiaries(bp) {
    const grid = $("#beneficiaryGrid");
    grid.innerHTML = bp.beneficiaries.map((b) => `
      <div class="pill reveal"><span class="pill__dot" aria-hidden="true"></span>${escapeHtml(b)}</div>
    `).join("");
    observeReveals(grid);
  }

  function renderRequirements(bp) {
    const grid = $("#reqGrid");
    grid.innerHTML = Object.entries(bp.requirements).map(([label, items]) => `
      <div class="req-card reveal">
        <h4>${escapeHtml(label)}</h4>
        <ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
      </div>
    `).join("");
    observeReveals(grid);
  }

  function renderRoadmap(bp) {
    const list = $("#roadmapList");
    list.innerHTML = bp.roadmap.map((step) => `
      <li class="roadmap__item${step.done ? " is-done" : ""}" data-step="${step.id}">
        <button class="roadmap__head" type="button" aria-expanded="false">
          <span class="roadmap__num">${step.num}</span>
          <span class="roadmap__title">${escapeHtml(step.title)}</span>
          <svg class="roadmap__chevron" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <div class="roadmap__body">
          <div class="roadmap__body-inner">
            <p><span class="roadmap__label">What to do</span><br>${escapeHtml(step.action)}</p>
            <p><span class="roadmap__label">Why it matters</span><br>${escapeHtml(step.why)}</p>
            <label class="roadmap__check">
              <input type="checkbox" ${step.done ? "checked" : ""} data-complete="${step.id}">
              Mark Complete
            </label>
          </div>
        </div>
      </li>
    `).join("");

    $$(".roadmap__head", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".roadmap__item");
        const isOpen = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
    $$("[data-complete]", list).forEach((cb) => {
      cb.addEventListener("change", () => {
        const step = currentBlueprint.roadmap.find((s) => s.id === cb.dataset.complete);
        step.done = cb.checked;
        cb.closest(".roadmap__item").classList.toggle("is-done", cb.checked);
        updateProgress(currentBlueprint, true);
      });
      cb.addEventListener("click", (e) => e.stopPropagation());
    });
    cb_stopHeaderToggleOnCheckbox(list);
  }
  function cb_stopHeaderToggleOnCheckbox(list) {
    $$(".roadmap__check", list).forEach((label) => label.addEventListener("click", (e) => e.stopPropagation()));
  }

  function updateProgress(bp, animateConfetti) {
    const total = bp.roadmap.length;
    const done = bp.roadmap.filter((s) => s.done).length;
    const pct = Math.round((done / total) * 100);
    $("#progressPct").textContent = `${pct}% Complete`;
    $("#progressFill").style.width = pct + "%";
    const msgEl = $("#progressMsg");
    if (pct === 100) {
      msgEl.textContent = "🎉 Mission Complete!";
      if (animateConfetti) fireConfetti();
    } else if (pct === 0) {
      msgEl.textContent = "";
    } else {
      msgEl.textContent = `${done} of ${total} roadmap steps complete.`;
    }
  }

  function fireConfetti() {
    if (prefersReducedMotion) return;
    const colors = ["#FF6A3D", "#FF8A50", "#6EE7DD", "#43C9BE", "#FFC868"];
    for (let i = 0; i < 60; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.4) + "s";
      piece.style.opacity = String(Math.random() * 0.6 + 0.4);
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), 3000);
    }
  }

  function renderChallenges(bp) {
    const grid = $("#challengeGrid");
    grid.innerHTML = bp.challenges.map((c, i) => `
      <div class="challenge-card reveal" data-idx="${i}" tabindex="0" role="button" aria-expanded="false">
        <span class="challenge-card__label">Challenge</span>
        <p class="challenge-card__problem">${escapeHtml(c.problem)}</p>
        <div class="challenge-card__solution">
          <span class="challenge-card__solution-label">Possible solution</span>
          ${escapeHtml(c.solution)}
        </div>
      </div>
    `).join("");
    function toggle(card) {
      const isOpen = card.classList.toggle("is-open");
      card.setAttribute("aria-expanded", String(isOpen));
    }
    $$(".challenge-card", grid).forEach((card) => {
      card.addEventListener("click", () => toggle(card));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(card); }
      });
    });
    observeReveals(grid);
  }

  function renderLevels(bp) {
    const tabs = $("#levelTabs");
    const panel = $("#levelPanel");
    function show(levelIdx) {
      const level = bp.levels[levelIdx];
      panel.innerHTML = `<h4>${escapeHtml(level.title)}</h4><p>${escapeHtml(level.text)}</p>`;
    }
    $$(".level-tab", tabs).forEach((tab) => {
      tab.addEventListener("click", () => {
        $$(".level-tab", tabs).forEach((t) => { t.classList.remove("is-active"); t.setAttribute("aria-selected", "false"); });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");
        show(Number(tab.dataset.level));
      });
    });
    $$(".level-tab", tabs).forEach((t) => { t.classList.remove("is-active"); t.setAttribute("aria-selected", "false"); });
    tabs.firstElementChild.classList.add("is-active");
    tabs.firstElementChild.setAttribute("aria-selected", "true");
    show(0);
  }

  const whatIfBtn = $("#whatIfBtn");
  const whatIfGrid = $("#whatIfGrid");
  function resetWhatIf() {
    whatIfGrid.innerHTML = "";
    whatIfBtn.hidden = false;
    whatIfBtn.textContent = "What If We Went Further?";
  }
  whatIfBtn.addEventListener("click", () => {
    if (!currentBlueprint) return;
    const rand = makeHash(currentBlueprint.idea + Date.now());
    const picks = pickMany(rand, currentBlueprint.whatIfPool, 6);
    whatIfGrid.innerHTML = picks.map((wi, i) => `
      <div class="whatif-card reveal" data-idx="${i}" tabindex="0" role="button" aria-expanded="false">
        <p class="whatif-card__q">${escapeHtml(wi.q)}</p>
        <p class="whatif-card__a">${escapeHtml(wi.a)}</p>
      </div>
    `).join("");
    function toggle(card) {
      const isOpen = card.classList.toggle("is-open");
      card.setAttribute("aria-expanded", String(isOpen));
    }
    $$(".whatif-card", whatIfGrid).forEach((card) => {
      card.addEventListener("click", () => toggle(card));
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(card); } });
    });
    observeReveals(whatIfGrid);
  });

  function gaugeSVG(label, value, id) {
    const r = 34, c = 2 * Math.PI * r;
    const offset = c - (c * value) / 100;
    return `
      <div class="gauge">
        <svg width="90" height="90" viewBox="0 0 90 90">
          <circle class="gauge__ring-bg" cx="45" cy="45" r="${r}" fill="none" stroke-width="7"></circle>
          <circle class="gauge__ring-val" cx="45" cy="45" r="${r}" fill="none" stroke-width="7"
            stroke-dasharray="${c}" stroke-dashoffset="${c}" transform="rotate(-90 45 45)" id="${id}"></circle>
          <text x="45" y="50" text-anchor="middle" class="gauge__num">${value}</text>
        </svg>
        <span class="gauge__label">${escapeHtml(label)}</span>
      </div>
      <!--OFFSET:${id}:${offset}-->
    `;
  }

  function renderGauges(bp) {
    const grid = $("#gaugeGrid");
    const metrics = [
      ["Feasibility", bp.reality.feasibility, "g-feas"],
      ["Cost", bp.reality.cost, "g-cost"],
      ["Time", bp.reality.time, "g-time"],
      ["Impact", bp.reality.impact, "g-impact"],
      ["Scalability", bp.reality.scalability, "g-scale"]
    ];
    grid.innerHTML = metrics.map(([label, val, id]) => gaugeSVG(label, val, id)).join("");
    metrics.forEach(([, val, id]) => {
      const r = 34, c = 2 * Math.PI * r;
      const offset = c - (c * val) / 100;
      const circle = document.getElementById(id);
      requestAnimationFrame(() => { circle.style.strokeDashoffset = String(offset); });
    });
  }

  function renderMission(bp) {
    const list = $("#missionList");
    function draw() {
      list.innerHTML = bp.mission.map((task) => `
        <li class="mission-item${task.done ? " is-done" : ""}" data-id="${task.id}">
          <input type="checkbox" ${task.done ? "checked" : ""} aria-label="Mark '${escapeHtml(task.text)}' complete">
          <span>${escapeHtml(task.text)}</span>
          <button class="mission-item__del" type="button" aria-label="Delete task '${escapeHtml(task.text)}'">✕</button>
        </li>
      `).join("");
      $$(".mission-item input", list).forEach((cb) => {
        cb.addEventListener("change", () => {
          const li = cb.closest(".mission-item");
          const task = bp.mission.find((t) => t.id === li.dataset.id);
          task.done = cb.checked;
          li.classList.toggle("is-done", cb.checked);
          if (cb.checked) showToast("Task completed.");
        });
      });
      $$(".mission-item__del", list).forEach((btn) => {
        btn.addEventListener("click", () => {
          const li = btn.closest(".mission-item");
          const id = li.dataset.id;
          bp.mission = bp.mission.filter((t) => t.id !== id);
          draw();
          showToast("Task deleted.");
        });
      });
    }
    draw();
  }

  $("#missionAddForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#missionAddInput");
    const text = input.value.trim();
    if (!text || !currentBlueprint) return;
    currentBlueprint.mission.push({ id: uid(), text, done: false });
    renderMission(currentBlueprint);
    input.value = "";
    showToast("Task added.");
  });

  /* ============================== SAVE / VAULT ============================== */

  function getVault() { return lsGet(VAULT_KEY, []); }
  function setVault(list) { return lsSet(VAULT_KEY, list); }

  $("#saveProjectBtn").addEventListener("click", () => {
    if (!currentBlueprint) return;
    if (!storageOK) { showToast("Saving isn't available in this browser right now."); return; }
    const vault = getVault();
    const existingIdx = vault.findIndex((p) => p.id === currentBlueprint.id);
    const record = { ...currentBlueprint, savedAt: Date.now() };
    if (existingIdx >= 0) vault[existingIdx] = record; else vault.unshift(record);
    setVault(vault);
    renderVault();
    showToast("Your idea has been saved to the Vault.");
  });

  $("#backToVaultBtn").addEventListener("click", () => {
    $("#vault").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    } catch (e) { return ""; }
  }
  function projectDone(bp) {
    const total = bp.roadmap.length;
    const done = bp.roadmap.filter((s) => s.done).length;
    return Math.round((done / total) * 100);
  }

  const vaultGrid = $("#vaultGrid");
  const vaultEmpty = $("#vaultEmpty");
  const vaultSearch = $("#vaultSearch");

  function renderVault(filter) {
    const vault = getVault();
    const q = (filter || "").toLowerCase().trim();
    const filtered = q
      ? vault.filter((p) => p.idea.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q))
      : vault;

    if (vault.length === 0) {
      vaultGrid.hidden = true;
      vaultEmpty.hidden = false;
      vaultSearch.parentElement.hidden = true;
      return;
    }
    vaultSearch.parentElement.hidden = false;
    vaultGrid.hidden = false;
    vaultEmpty.hidden = true;

    if (filtered.length === 0) {
      vaultGrid.innerHTML = `<p style="color:var(--text-dim);grid-column:1/-1;">No saved projects match "${escapeHtml(filter)}".</p>`;
      return;
    }

    vaultGrid.innerHTML = filtered.map((p) => {
      const pct = projectDone(p);
      return `
      <article class="vault-card">
        <span class="vault-card__cat">${escapeHtml(p.categoryName)}</span>
        <h3 class="vault-card__name">${escapeHtml(p.shortIdea || p.idea)}</h3>
        <span class="vault-card__date">${formatDate(p.savedAt || p.createdAt)}</span>
        <div class="vault-card__meta"><span>Impact ${p.scores.impact}%</span><span>${pct}% done</span></div>
        <div class="vault-card__bar"><span style="width:${pct}%"></span></div>
        <div class="vault-card__actions">
          <button class="btn btn--primary btn--small" data-open="${p.id}" type="button">Open</button>
          <button class="btn btn--ghost btn--small" data-delete="${p.id}" type="button">Delete</button>
        </div>
      </article>`;
    }).join("");

    $$("[data-open]", vaultGrid).forEach((btn) => btn.addEventListener("click", () => {
      const p = getVault().find((x) => x.id === btn.dataset.open);
      if (!p) return;
      currentBlueprint = p;
      renderBlueprint(p);
      blueprintSection.hidden = false;
      blueprintSection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      observeReveals(blueprintSection);
    }));
    $$("[data-delete]", vaultGrid).forEach((btn) => btn.addEventListener("click", () => {
      const vault2 = getVault().filter((x) => x.id !== btn.dataset.delete);
      setVault(vault2);
      renderVault(vaultSearch.value);
      showToast("Idea deleted.");
    }));
  }
  vaultSearch.addEventListener("input", () => renderVault(vaultSearch.value));
  renderVault();

  /* ============================== DOWNLOAD ============================== */

  $("#downloadBtn").addEventListener("click", () => {
    if (!currentBlueprint) return;
    try {
      const bp = currentBlueprint;
      const lines = [
        `MINDFORGE AI — PROJECT BLUEPRINT`,
        `=================================`,
        ``,
        `Project: ${bp.shortIdea}`,
        `Category: ${bp.categoryName}`,
        `Date: ${formatDate(Date.now())}`,
        ``,
        `ORIGINAL IDEA`,
        `-------------`,
        bp.idea,
        ``,
        `THE PROBLEM`,
        `-----------`,
        bp.problem,
        ``,
        `THE SOLUTION`,
        `------------`,
        bp.solution,
        ``,
        `WHO IT HELPS`,
        `------------`,
        ...bp.beneficiaries.map((b) => `- ${b}`),
        ``,
        `WHAT YOU NEED`,
        `-------------`,
        ...Object.entries(bp.requirements).flatMap(([k, items]) => [`${k}:`, ...items.map((i) => `  - ${i}`)]),
        ``,
        `ROADMAP`,
        `-------`,
        ...bp.roadmap.map((s) => `${s.num}. ${s.title} — ${s.action}`),
        ``,
        `CHALLENGES & SOLUTIONS`,
        `-----------------------`,
        ...bp.challenges.flatMap((c) => [`Challenge: ${c.problem}`, `Solution: ${c.solution}`, ``]),
        `CREATIVE IMPROVEMENTS`,
        `----------------------`,
        ...bp.levels.map((l) => `${l.title}: ${l.text}`),
        ``,
        `REALITY CHECK`,
        `-------------`,
        `Feasibility: ${bp.reality.feasibility}%`,
        `Cost: ${bp.reality.cost}%`,
        `Time: ${bp.reality.time}%`,
        `Impact: ${bp.reality.impact}%`,
        `Scalability: ${bp.reality.scalability}%`,
        `(These are preliminary estimates meant to help with planning.)`,
        ``,
        `MISSION CHECKLIST`,
        `------------------`,
        ...bp.mission.map((t) => `[${t.done ? "x" : " "}] ${t.text}`),
        ``,
        `Built with MindForge AI — Turn imagination into action.`
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mindforge-blueprint-${bp.categoryKey}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Blueprint downloaded.");
    } catch (e) {
      showToast("Couldn't download the blueprint. Please try again.");
    }
  });

  /* ============================== SHARE ============================== */

  $("#shareBtn").addEventListener("click", async () => {
    if (!currentBlueprint) return;
    const bp = currentBlueprint;
    const summary = `${bp.shortIdea}\n\nCategory: ${bp.categoryName}\nImpact: ${bp.scores.impact}% · Innovation: ${bp.scores.innovation}%\n\nForged with MindForge AI.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My MindForge Project", text: summary });
        showToast("Project shared.");
        return;
      }
      throw new Error("no-share-api");
    } catch (e) {
      try {
        await navigator.clipboard.writeText(summary);
        showToast("Project summary copied to clipboard.");
      } catch (e2) {
        showToast("Sharing isn't available right now.");
      }
    }
  });

})();