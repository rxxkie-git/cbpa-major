import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

const STORAGE_KEY = "cbpa-theme-mode";
const RADAR_DURATION = 1100;

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const buildRadarKeyframes = () => {
  const frames = [];
  for (let i = 0; i <= 48; i += 1) {
    const progress = i / 48;
    frames.push({
      "--a1": `${easeInOutCubic(progress) * 361}deg`,
      offset: progress,
    });
  }
  return frames;
};

const getInitialMode = () => {
  if (typeof window === "undefined") {
    return "light";
  }

  const savedMode = window.localStorage.getItem(STORAGE_KEY);

  if (savedMode) {
    return savedMode;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

// Keep dark mode state in one place so the full app can react to it.
const useThemeMode = () => {
  const [mode, setMode] = useState(getInitialMode);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, mode);
    const root = document.documentElement;
    if (mode === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
  }, [mode]);

  const toggleMode = (event) => {
    const nextMode = mode === "light" ? "dark" : "light";
    const goingDark = nextMode === "dark";

    if (
      typeof document === "undefined" ||
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setMode(nextMode);
      return;
    }

    const root = document.documentElement;
    const rect = event?.currentTarget?.getBoundingClientRect?.();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.classList.add("vt-radar", goingDark ? "vt-dark" : "vt-light");

    const vt = document.startViewTransition(() => {
      flushSync(() => {
        setMode(nextMode);
      });
    });

    vt.ready
      .then(() => {
        root.animate(buildRadarKeyframes(), {
          duration: RADAR_DURATION,
          easing: "linear",
          fill: "both",
          pseudoElement: "::view-transition-new(root)",
        });
      })
      .catch(() => {});

    const cleanup = () => {
      root.classList.remove("vt-radar", "vt-dark", "vt-light");
    };
    vt.finished.then(cleanup, cleanup);
  };

  return { mode, toggleMode };
};

export default useThemeMode;
