// Plays the clips while they are on screen, unless the reader asks for less motion, on the device or in the menu, or to save data. Until then they cost nothing: only the
// still is fetched. The large films (data-auto="wide") start by themselves only on wide screens; on a phone they wait for a tap.
{
  const clips = [...document.querySelectorAll("video[data-auto]")], seen = new Set();
  const wide = matchMedia("(min-width: 700px)").matches, save = navigator.connection?.saveData;
  const less = () => document.documentElement.dataset.motion === "less";
  const follow = (clip) => {
    if (seen.has(clip) && !less() && !save) { clip.muted = true; clip.play().catch(() => {}); } else if (!clip.paused) clip.pause();
  };
  const watch = new IntersectionObserver((its) => {
    for (const { target, isIntersecting } of its) { seen[isIntersecting ? "add" : "delete"](target); follow(target); }
  }, { rootMargin: "100px" });
  for (const clip of clips) if (wide || clip.dataset.auto !== "wide") watch.observe(clip);
  addEventListener("physics-kits-motion", () => clips.forEach(follow));
}
