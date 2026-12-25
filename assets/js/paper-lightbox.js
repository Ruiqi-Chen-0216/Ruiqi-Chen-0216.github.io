// Enlarged view of a publication figure. For papers that set `video:` in
// _data/publications.yml it also offers a Figure / Video switch; Video continues from
// wherever the thumbnail's hover preview (paper-video.js) had got to.
(() => {
  const dialog = document.querySelector(".paper-lightbox");
  const triggers = Array.from(document.querySelectorAll(".paper-figure"));

  if (!dialog || !triggers.length) {
    return;
  }

  const previewImage = dialog.querySelector(".paper-lightbox__image");
  const previewTitle = dialog.querySelector(".paper-lightbox__title");
  const closeButton = dialog.querySelector(".paper-lightbox__close");
  const player = dialog.querySelector(".paper-lightbox__video");
  const modes = dialog.querySelector(".paper-lightbox__modes");
  const modeButtons = Array.from(dialog.querySelectorAll(".paper-lightbox__mode"));
  const hasVideoUi = Boolean(player && modes && modeButtons.length);
  let activeTrigger = null;
  let videoSrc = "";
  let resumeAt = 0;
  let pendingSeek = 0;

  function closeDialog() {
    if (dialog.open) {
      dialog.close();
    }
  }

  function thumbnailVideo() {
    return activeTrigger ? activeTrigger.querySelector(".paper-figure__video") : null;
  }

  function setMode(mode) {
    const showVideo = mode === "video" && Boolean(videoSrc);

    dialog.classList.toggle("is-video", showVideo);
    modeButtons.forEach((button) => {
      const isActive = (button.dataset.mode === "video") === showVideo;

      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    if (!hasVideoUi) {
      return;
    }

    if (!showVideo) {
      player.pause();
      return;
    }

    if (player.getAttribute("src") !== videoSrc) {
      // First time for this paper: nothing is fetched until now.
      pendingSeek = resumeAt;
      player.src = videoSrc;
      player.muted = true;
    }

    const attempt = player.play();

    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {});
    }
  }

  function unloadPlayer() {
    const thumbnail = thumbnailVideo();

    // Hand the position back, so hovering the thumbnail carries on from here.
    if (thumbnail && thumbnail.readyState > 0 && player.readyState > 0) {
      thumbnail.currentTime = Math.min(player.currentTime, Math.max(0, thumbnail.duration - 0.1));
    }

    player.pause();
    player.removeAttribute("src");
    player.load();
    player.style.removeProperty("aspect-ratio");
    pendingSeek = 0;
  }

  if (hasVideoUi) {
    player.addEventListener("loadedmetadata", () => {
      if (player.videoWidth && player.videoHeight) {
        player.style.aspectRatio = `${player.videoWidth} / ${player.videoHeight}`;
      }

      if (pendingSeek > 0 && pendingSeek < player.duration - 0.5) {
        player.currentTime = pendingSeek;
      }

      pendingSeek = 0;
    });

    modeButtons.forEach((button) => {
      button.addEventListener("click", () => setMode(button.dataset.mode));
    });
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const image = trigger.querySelector("img");

      if (!image) {
        return;
      }

      activeTrigger = trigger;
      previewImage.src = image.currentSrc || image.src;
      previewImage.alt = image.alt;
      previewTitle.textContent = trigger.dataset.paperTitle || image.alt;

      if (hasVideoUi) {
        const thumbnail = thumbnailVideo();

        videoSrc = trigger.dataset.paperVideo || "";
        resumeAt = thumbnail ? thumbnail.currentTime : 0;
        modes.hidden = !videoSrc;
        player.hidden = !videoSrc;
      }

      setMode("figure");

      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    });
  });

  closeButton.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeDialog();
    }
  });
  dialog.addEventListener("close", () => {
    if (hasVideoUi) {
      unloadPlayer();
    }

    dialog.classList.remove("is-video");

    if (activeTrigger) {
      activeTrigger.focus();
    }
  });
})();
