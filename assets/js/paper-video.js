// Hover preview for publication thumbnails that set `video:` in _data/publications.yml.
// The still image stays in place; the clip is fetched on first hover, fades in once it is
// actually playing, and pauses (keeping its position) when the pointer or focus leaves.
(() => {
  const figures = Array.from(document.querySelectorAll(".paper-figure--video"));

  if (!figures.length) {
    return;
  }

  const canHover = window.matchMedia("(any-hover: hover)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);

  // Touch-only devices, reduced-motion and data-saver visitors keep the still image.
  if (!canHover || reduceMotion || saveData) {
    return;
  }

  // Ignore the pointer merely passing over the thumbnail while scrolling.
  const HOVER_INTENT_MS = 120;

  function isFocusVisible(element) {
    try {
      return element.matches(":focus-visible");
    } catch (error) {
      return false;
    }
  }

  figures.forEach((figure) => {
    const video = figure.querySelector(".paper-figure__video");

    if (!video) {
      return;
    }

    let hovered = false;
    let focused = false;
    let wanted = false;
    let timer = 0;

    video.muted = true;
    figure.classList.add("is-video-enabled");

    function reveal() {
      if (wanted && !video.paused && !video.seeking) {
        figure.classList.add("is-playing");
      }
    }

    function start() {
      const attempt = video.play();

      if (attempt && typeof attempt.catch === "function") {
        // Rejected when we pause before loading finishes, or if autoplay is blocked.
        attempt.catch(() => {});
      }
    }

    function update() {
      const shouldPlay = hovered || focused;

      if (shouldPlay === wanted) {
        return;
      }

      wanted = shouldPlay;
      window.clearTimeout(timer);

      if (wanted) {
        timer = window.setTimeout(start, HOVER_INTENT_MS);
      } else {
        figure.classList.remove("is-playing");
        video.pause();
      }
    }

    figure.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") {
        return;
      }

      hovered = true;
      update();
    });

    figure.addEventListener("pointerleave", () => {
      hovered = false;
      update();
    });

    figure.addEventListener("focus", () => {
      focused = isFocusVisible(figure);
      update();
    });

    figure.addEventListener("blur", () => {
      focused = false;
      update();
    });

    // Clicking opens the figure lightbox; don't keep playing behind it.
    figure.addEventListener("click", () => {
      hovered = false;
      focused = false;
      update();
    });

    video.addEventListener("playing", reveal);
    video.addEventListener("seeked", reveal);
    video.addEventListener("error", () => {
      figure.classList.remove("is-video-enabled", "is-playing");
    });
  });
})();
