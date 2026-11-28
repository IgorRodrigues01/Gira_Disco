(() => {
  "use strict";

  const menuItems = [
    {
      title: "Vitrine",
      subtitle: "O acervo da casa",
      color: "#c88a22",
      description: "Explore os discos e as seleções que fazem parte do acervo do Vinil Social Clube.",
      url: "#catalogo",
      action: "all"
    },
    {
      title: "Brasil",
      subtitle: "Clássicos brasileiros",
      track: "Deu Pra Ti",
      music: "./DeuPraTi_web.mp3",
      color: "#71845c",
      description: "Garimpe música brasileira, MPB e prensagens nacionais escolhidas pela loja.",
      url: "#catalogo",
      action: "brasil"
    },
    {
      title: "Jazz & Blues",
      subtitle: "Seleção internacional",
      track: "Flower In",
      music: "./FlowerIn_web.mp3",
      color: "#54768a",
      description: "Encontre registros históricos de jazz e blues na curadoria do acervo.",
      url: "#catalogo",
      action: "jazz-blues"
    },
    {
      title: "Contato",
      subtitle: "Fale com a equipe",
      color: "#b84a27",
      description: "Tire dúvidas sobre discos, disponibilidade e atendimento diretamente com a loja.",
      url: "#contato",
      action: "contact"
    }
  ];

  const modal = document.getElementById("vitrolaModal");
  const openButton = document.getElementById("openVitrola");
  const closeButton = document.getElementById("closeVitrola");
  const turntableCard = document.querySelector(".vinyl-experience .turntable-card");
  const turntableRecord = document.getElementById("turntableRecord");
  const turntableTrackNumber = document.getElementById("turntableTrackNumber");
  const turntableTonearm = document.getElementById("turntableTonearm");
  const turntableDetails = document.getElementById("turntableDetails");
  const turntableSubtitle = document.getElementById("turntableSubtitle");
  const turntableTitle = document.getElementById("turntableTitle");
  const turntableDescription = document.getElementById("turntableDescription");
  const turntableMenu = document.getElementById("turntableMenu");
  const turntablePlay = document.getElementById("turntablePlay");
  const turntableMusic = document.getElementById("turntableMusic");
  const turntableProgress = document.getElementById("turntableProgress");
  const turntableCurrentTime = document.getElementById("turntableCurrentTime");
  const turntableDuration = document.getElementById("turntableDuration");
  const turntableVolume = document.getElementById("turntableVolume");
  const turntableVolumeValue = document.getElementById("turntableVolumeValue");
  const previousButton = document.getElementById("turntablePrevious");
  const nextButton = document.getElementById("turntableNext");

  if (
    !modal || !openButton || !closeButton || !turntableCard || !turntableRecord ||
    !turntableTrackNumber || !turntableTonearm || !turntableDetails || !turntableSubtitle ||
    !turntableTitle || !turntableDescription || !turntableMenu || !turntablePlay ||
    !turntableMusic || !turntableProgress || !turntableCurrentTime || !turntableDuration ||
    !turntableVolume || !turntableVolumeValue || !previousButton || !nextButton
  ) {
    throw new Error("Não foi possível inicializar o menu toca-discos: elementos da experiência ausentes.");
  }

  const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let selectedMenuIndex = 0;
  let recordIsPlaying = false;
  let loadedMusicPath = "";
  let previousFocus = null;
  let selectionSequence = 0;

  turntableMusic.preload = "metadata";
  turntableMusic.loop = true;
  turntableMusic.volume = Number(turntableVolume.value) / 100;

  function renderMenu() {
    menuItems.forEach((item, index) => {
      const option = document.createElement("button");
      const number = document.createElement("span");
      const title = document.createElement("span");

      option.type = "button";
      option.className = "turntable-menu-item";
      option.setAttribute("role", "menuitemradio");
      option.setAttribute("aria-checked", String(index === selectedMenuIndex));
      option.tabIndex = index === selectedMenuIndex ? 0 : -1;
      option.dataset.index = String(index);
      option.style.setProperty("--item-color", item.color);

      number.className = "turntable-item-number";
      number.textContent = String(index + 1).padStart(2, "0");
      title.textContent = item.title;
      option.append(number, title);
      option.addEventListener("click", () => selectMenuItem(index));
      turntableMenu.appendChild(option);
    });
  }

  function updateMenuDetails(item) {
    const itemIndex = menuItems.indexOf(item);
    turntableCard.style.setProperty("--label-color", item.color);
    turntableSubtitle.textContent = item.track
      ? `${item.subtitle} • ${item.track}`
      : item.subtitle;
    turntableTitle.textContent = item.title;
    turntableDescription.textContent = item.description;
    turntableTrackNumber.textContent = String(itemIndex + 1).padStart(2, "0");

    turntableMenu.querySelectorAll(".turntable-menu-item").forEach((option, index) => {
      option.setAttribute("aria-checked", String(index === itemIndex));
      option.tabIndex = index === itemIndex ? 0 : -1;
      option.style.setProperty("--item-color", menuItems[index].color);
    });
  }

  function showAudioError(message) {
    if (typeof showToast === "function") {
      showToast(message);
    } else {
      console.error(message);
    }
  }

  function playMenuMusic(item, shouldPlay) {
    if (item.music !== loadedMusicPath) {
      turntableMusic.pause();
      loadedMusicPath = item.music || "";
      if (loadedMusicPath) {
        turntableMusic.src = loadedMusicPath;
      } else {
        turntableMusic.removeAttribute("src");
      }
      turntableMusic.load();
    }

    if (!item.music || !shouldPlay) {
      turntableMusic.pause();
      return;
    }

    const playRequest = turntableMusic.play();
    if (playRequest) {
      playRequest.catch((error) => {
        if (error.name === "NotAllowedError" || error.name === "AbortError") return;
        showAudioError(`Não foi possível reproduzir "${item.track}": ${error.message}`);
      });
    }
  }

  function formatTrackTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const wholeSeconds = Math.floor(seconds);
    return `${Math.floor(wholeSeconds / 60)}:${String(wholeSeconds % 60).padStart(2, "0")}`;
  }

  function updateProgress() {
    const duration = turntableMusic.duration;
    const hasDuration = Number.isFinite(duration) && duration > 0;
    const currentTime = hasDuration ? Math.min(turntableMusic.currentTime, duration) : 0;

    turntableProgress.max = hasDuration ? String(duration) : "0";
    turntableProgress.value = String(currentTime);
    turntableProgress.disabled = !menuItems[selectedMenuIndex].music || !hasDuration;
    turntableCurrentTime.textContent = formatTrackTime(currentTime);
    turntableDuration.textContent = formatTrackTime(hasDuration ? duration : 0);
    turntableProgress.setAttribute(
      "aria-valuetext",
      hasDuration
        ? `${formatTrackTime(currentTime)} de ${formatTrackTime(duration)}`
        : "Nenhuma faixa selecionada"
    );
  }

  function selectMenuItem(index) {
    if (index < 0 || index >= menuItems.length) return;
    if (index === selectedMenuIndex) {
      playMenuMusic(menuItems[index], recordIsPlaying);
      return;
    }

    selectedMenuIndex = index;
    const sequence = ++selectionSequence;
    turntableTonearm.classList.remove("is-playing");
    turntableDetails.classList.add("is-changing");
    playMenuMusic(menuItems[index], recordIsPlaying);
    updateProgress();

    window.setTimeout(() => {
      if (sequence !== selectionSequence) return;
      updateMenuDetails(menuItems[index]);
      turntableDetails.classList.remove("is-changing");
      requestAnimationFrame(() => {
        if (recordIsPlaying) turntableTonearm.classList.add("is-playing");
      });
    }, reducedMotionPreference.matches ? 0 : 820);
  }

  function changeMenuSelection(direction) {
    const nextIndex = (selectedMenuIndex + direction + menuItems.length) % menuItems.length;
    selectMenuItem(nextIndex);
    const nextOption = turntableMenu.querySelector(`[data-index="${nextIndex}"]`);
    if (nextOption) nextOption.focus();
  }

  function updatePlaybackControls() {
    turntableRecord.classList.toggle("is-spinning", recordIsPlaying);
    turntableTonearm.classList.toggle("is-playing", recordIsPlaying);
    turntablePlay.setAttribute("aria-pressed", String(recordIsPlaying));
    turntablePlay.setAttribute(
      "aria-label",
      recordIsPlaying ? "Pausar rotação do disco" : "Retomar rotação do disco"
    );
    turntablePlay.innerHTML = recordIsPlaying
      ? '<span aria-hidden="true">Ⅱ</span> Pausar'
      : '<span aria-hidden="true">▶</span> Girar';
    playMenuMusic(menuItems[selectedMenuIndex], recordIsPlaying);
  }

  function openMenuItem(item) {
    if (item.action === "all") {
      resetAllFilters();
    } else if (item.action === "brasil" || item.action === "jazz-blues") {
      const curatorPill = document.querySelector(`.pill[data-curator="${item.action}"]`);
      if (!curatorPill) {
        showToast(`Não foi possível abrir a curadoria "${item.title}".`);
        return;
      }
      curatorPill.click();
    }

    const destination = document.querySelector(item.url);
    if (!destination) {
      showToast(`A seção "${item.title}" não está disponível.`);
      return;
    }

    closeModal();
    if (window.location.hash !== item.url) {
      window.history.pushState(null, "", item.url);
    }
    destination.scrollIntoView({
      behavior: reducedMotionPreference.matches ? "auto" : "smooth"
    });
  }

  function openModal() {
    previousFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("vitrola-modal-open");
    recordIsPlaying = !reducedMotionPreference.matches;
    updatePlaybackControls();
    closeButton.focus();
  }

  function closeModal() {
    recordIsPlaying = false;
    updatePlaybackControls();
    modal.hidden = true;
    document.body.classList.remove("vitrola-modal-open");
    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus();
    }
  }

  renderMenu();
  updateMenuDetails(menuItems[selectedMenuIndex]);
  updateProgress();

  openButton.addEventListener("click", openModal);
  closeButton.addEventListener("click", closeModal);
  modal.querySelectorAll("[data-close-vitrola]").forEach((element) => {
    element.addEventListener("click", closeModal);
  });

  previousButton.addEventListener("click", () => {
    changeMenuSelection(-1);
  });
  nextButton.addEventListener("click", () => {
    changeMenuSelection(1);
  });
  turntablePlay.addEventListener("click", () => {
    recordIsPlaying = !recordIsPlaying;
    updatePlaybackControls();
  });

  turntableVolume.addEventListener("input", () => {
    const volume = Number(turntableVolume.value) / 100;
    const percentage = `${Math.round(volume * 100)}%`;
    turntableMusic.volume = volume;
    turntableVolumeValue.value = percentage;
    turntableVolumeValue.textContent = percentage;
    turntableVolume.setAttribute("aria-valuetext", percentage);
  });

  turntableProgress.addEventListener("input", () => {
    if (turntableProgress.disabled) return;
    turntableMusic.currentTime = Number(turntableProgress.value);
    updateProgress();
  });

  ["durationchange", "loadedmetadata", "timeupdate", "seeked", "emptied"].forEach((eventName) => {
    turntableMusic.addEventListener(eventName, updateProgress);
  });
  turntableMusic.addEventListener("error", () => {
    const item = menuItems[selectedMenuIndex];
    if (item.music) showAudioError(`Não foi possível carregar a faixa "${item.track}".`);
  });

  turntableMenu.addEventListener("keydown", (event) => {
    const option = event.target.closest(".turntable-menu-item");
    if (!option || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    const index = Number(option.dataset.index);
    selectMenuItem(index);
    openMenuItem(menuItems[index]);
  });

  document.addEventListener("keydown", (event) => {
    if (modal.hidden) return;
    const target = event.target;
    const isEditingText =
      target instanceof Element &&
      (target.isContentEditable || target.matches("input, textarea, select"));
    if (isEditingText) return;

    if (event.key === "Escape") {
      closeModal();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      changeMenuSelection(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      changeMenuSelection(1);
    }
  });

  function handleReducedMotionChange(event) {
    if (event.matches && recordIsPlaying) {
      recordIsPlaying = false;
      updatePlaybackControls();
    }
  }

  if (typeof reducedMotionPreference.addEventListener === "function") {
    reducedMotionPreference.addEventListener("change", handleReducedMotionChange);
  } else {
    reducedMotionPreference.addListener(handleReducedMotionChange);
  }
})();
