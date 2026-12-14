// The projects on the home page, in the order they are listed.
//
// To add one, copy an entry and fill it in:
//   name     what the row is called
//   repo     the GitHub repo under TonyXTYan (its "Code" link, and where the page looks up recent activity)
//   site     optional: the page to open, if the project has one (a path on this site, or a full URL)
//   siteText optional: what the site link says (default "Open")
//   about    one or two sentences, plain text
//   start    first commit, YYYY-MM-DD
//   last     latest activity, YYYY-MM-DD; the page refreshes this from GitHub when it can
//   group    "agents" for work built with coding agents, "earlier" for the list under "Earlier"
//
// The bar beside each row runs from start to last on a log scale of time before today,
// so this week, this month and three years ago all fit on one line.

const PROJECTS = [
  {
    name: "SR Kit",
    repo: "SRKit",
    site: "/SRKit/",
    siteText: "Open the Relativistic Navigator",
    about: "Special relativity from closed forms: worldlines, exact proper time, light-cone queries and flat ΛCDM, in Rust with WebAssembly and Python bindings. The Relativistic Navigator plans constant-acceleration trips to the stars in the browser.",
    start: "2026-11-16",
    last: "2026-12-14",
    group: "agents"
  },
  {
    name: "TeXCast",
    repo: "TeXCast",
    site: "/TeXCast/",
    siteText: "See the examples",
    about: "A LaTeX package that builds slides, handouts, print figures and animated HTML from one source, on top of Beamer or the article class.",
    start: "2026-12-13",
    last: "2026-12-14",
    group: "agents"
  },
  {
    name: "AIP Congress 2026 timetable",
    repo: "Better-Timetable-for-AIP-2026",
    site: "/Better-Timetable-for-AIP-2026/",
    siteText: "Open the timetable",
    about: "An unofficial, phone-friendly view of the AIP Congress 2026 program in Sydney, built from the official timetable.",
    start: "2026-11-19",
    last: "2026-12-08",
    group: "agents"
  },
  {
    name: "Apple Silicon work per joule",
    repo: "Apple-Silicon-Pareto-Frontier",
    site: "/Apple-Silicon-Pareto-Frontier/",
    siteText: "Open the comparison",
    about: "How much computing each Apple Silicon Mac gets out of a joule from the wall, across eight workloads from Cinebench to local LLMs.",
    start: "2026-11-21",
    last: "2026-11-22",
    group: "agents"
  },
  {
    name: "AfterWord",
    repo: "AfterWord",
    about: "Spoken replies for Claude Code and Codex, with local text-to-speech on Apple Silicon. Speech is off by default and only reads what the agent tags to be said.",
    start: "2026-11-24",
    last: "2026-11-26",
    group: "agents"
  },
  {
    name: "HeLab",
    repo: "HeLab",
    site: "/HeLab/",
    siteText: "Read the manual",
    about: "The helium experiment's lab analysis board: a Python app for looking at and analysing the lab's data.",
    start: "2024-10-18",
    last: "2026-11-04",
    group: "agents"
  },
  {
    name: "ECDL v3 software",
    repo: "ECDL-v3-Software",
    about: "Arduino firmware for an external-cavity diode laser controller, and a stand-alone voltage interlock for a laser temperature controller.",
    start: "2025-07-08",
    last: "2026-08-25",
    group: "agents"
  },
  {
    name: "CHSH Game",
    repo: "CHSH-Game",
    about: "The CHSH Bell inequality as a real-time multiplayer game: teams of two answer random questions while a host dashboard tracks the scores and the CHSH statistics.",
    start: "2025-05-17",
    last: "2026-08-17",
    group: "agents"
  },
  {
    name: "Screeps agent",
    repo: "screeps-agent",
    about: "A colony for Screeps, the programming strategy game, written with a coding agent.",
    start: "2026-05-08",
    last: "2026-06-21",
    group: "agents"
  },
  {
    name: "PHYS2020 Arduino quick start",
    repo: "PHYS2020-Arduino-Quick-Start",
    about: "A quick start guide to the Arduino sensors in the ANU PHYS2020 thermodynamics lab: thermocouples, temperature and pressure sensors, an accelerometer and SD-card logging.",
    start: "2024-03-10",
    last: "2025-08-28",
    group: "earlier"
  },
  {
    name: "Halo simulations",
    repo: "halo_simulations",
    about: "A Bragg pulse simulator for helium-3 and helium-4.",
    start: "2023-02-08",
    last: "2024-10-14",
    group: "earlier"
  }
];
