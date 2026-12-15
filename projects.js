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
//   figure   optional: a picture of the project, under /assets/figures/, with figureSize [width, height]
//            and a one-line caption
//   soon     optional: a line shown where the picture will go, while it is still to come
//   privateRepo optional: true when the code is private, so the row has no Code link
//   group    which section it is listed in: "physics" (Physics research), "simulations" (Simulations),
//            "tools" (Tools), "apps" (Apps) or "sites" (Small sites)
//
// The bar beside each row runs from start to last on a log scale of time before today,
// so this week, this month and three years ago all fit on one line.

const PROJECTS = [
  {
    name: "HeLab",
    repo: "HeLab",
    figure: "/assets/figures/helab.jpg",
    figureSize: [1000, 722],
    caption: "Time and position histograms of one run's detector events.",
    site: "/HeLab/",
    siteText: "Read the manual",
    about: "The helium experiment's lab analysis board: a Python app for looking at and analysing the lab's data.",
    start: "2024-10-18",
    last: "2026-11-04",
    group: "physics"
  },
  {
    name: "CHSH Game",
    repo: "CHSH-Game",
    figure: "/assets/figures/chsh.svg",
    figureSize: [480, 270],
    caption: "The game's rule. A quantum strategy wins more often than any classical one can.",
    about: "The CHSH Bell inequality as a real-time multiplayer game: teams of two answer random questions while a host dashboard tracks the scores and the CHSH statistics.",
    start: "2025-05-17",
    last: "2026-08-17",
    group: "physics"
  },
  {
    name: "SR Kit",
    repo: "SRKit",
    figure: "/assets/figures/srkit.svg",
    figureSize: [720, 751],
    caption: "The twin paradox, drawn by SR Kit: the travelling twin comes home younger.",
    site: "/SRKit/",
    siteText: "Open the Relativistic Navigator",
    about: "Special relativity from closed forms: worldlines, exact proper time, light-cone queries and flat ΛCDM, in Rust with WebAssembly and Python bindings. The Relativistic Navigator plans constant-acceleration trips to the stars in the browser.",
    start: "2026-11-16",
    last: "2026-12-14",
    group: "simulations"
  },
  {
    name: "SR Kit first person",
    repo: "demo_SRKit_first_person",
    privateRepo: true,
    site: "/demo_SRKit_first_person/",
    siteText: "Try it",
    soon: "Screenshots of the lesson scenes and the battle scene are coming soon.",
    about: "A slow-light sandbox built on SR Kit: move in first person through a world where light is slow enough that special relativity is plain to see.",
    start: "2026-12-14",
    last: "2026-12-15",
    group: "simulations"
  },
  {
    name: "Halo simulations",
    repo: "halo_simulations",
    about: "A Bragg pulse simulator for helium-3 and helium-4.",
    start: "2023-02-08",
    last: "2024-10-14",
    group: "simulations"
  },
  {
    name: "TeXCast",
    repo: "TeXCast",
    figure: "/assets/figures/texcast.gif",
    figureSize: [441, 249],
    caption: "The demo slide: three steps reveal three dots, from about twenty lines of LaTeX.",
    site: "/TeXCast/",
    siteText: "See the examples",
    about: "A LaTeX package that builds slides, handouts, print figures and animated HTML from one source, on top of Beamer or the article class.",
    start: "2026-12-13",
    last: "2026-12-14",
    group: "tools"
  },
  {
    name: "AfterWord",
    repo: "AfterWord",
    figure: "/assets/figures/afterword.jpg",
    figureSize: [1200, 675],
    caption: "The transcript window: each voice reads out one agent session's replies.",
    about: "Spoken replies for Claude Code and Codex, with local text-to-speech on Apple Silicon. Speech is off by default and only reads what the agent tags to be said.",
    start: "2026-11-24",
    last: "2026-11-26",
    group: "tools"
  },
  {
    name: "PHYS2020 Arduino quick start",
    repo: "PHYS2020-Arduino-Quick-Start",
    figure: "/assets/figures/phys2020.jpg",
    figureSize: [1000, 605],
    caption: "An Arduino Nano reading a thermocouple through a MAX31855 board.",
    about: "A quick start guide to the Arduino sensors in the ANU PHYS2020 thermodynamics lab: thermocouples, temperature and pressure sensors, an accelerometer and SD-card logging.",
    start: "2024-03-10",
    last: "2025-08-28",
    group: "tools"
  },
  {
    name: "PencilMaps",
    repo: "PencilMaps",
    privateRepo: true,
    figure: "/assets/figures/pencilmaps.jpg",
    figureSize: [300, 300],
    caption: "The app icon. Screenshots of drawing on the globe are coming soon.",
    site: "/PencilMaps/",
    siteText: "See the app",
    about: "An app for iPad, iPhone, Mac and Vision Pro for drawing on Apple Maps with Apple Pencil or a finger. The ink stays pinned to the places it was drawn as you pan, zoom and spin the globe. In beta on TestFlight.",
    start: "2026-11-03",
    last: "2026-12-03",
    group: "apps"
  },
  {
    name: "Apple Silicon work per joule",
    repo: "Apple-Silicon-Pareto-Frontier",
    figure: "/assets/figures/apple.png",
    figureSize: [1017, 756],
    caption: "Speed against energy per unit of work for every Mac from M1 to M6, beside Intel, AMD, Qualcomm and NVIDIA machines.",
    site: "/Apple-Silicon-Pareto-Frontier/",
    siteText: "Open the comparison",
    about: "How much computing each Apple Silicon Mac gets out of a joule from the wall, across eight workloads from Cinebench to local LLMs.",
    start: "2026-11-21",
    last: "2026-11-22",
    group: "sites"
  },
  {
    name: "AIP Congress 2026 timetable",
    repo: "Better-Timetable-for-AIP-2026",
    figure: "/assets/figures/aip.jpg",
    figureSize: [1200, 685],
    caption: "The whole congress week at a glance, in the timetable's calendar view.",
    site: "/Better-Timetable-for-AIP-2026/",
    siteText: "Open the timetable",
    about: "An unofficial, phone-friendly view of the AIP Congress 2026 program in Sydney, built from the official timetable.",
    start: "2026-11-19",
    last: "2026-12-08",
    group: "sites"
  }
];
