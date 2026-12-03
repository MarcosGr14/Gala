const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function galaIntro() {
  if (reduced() || !["", "#home"].includes(location.hash)) return;
  try {
    if (sessionStorage.getItem("gl_intro_seen")) return;
    sessionStorage.setItem("gl_intro_seen", "1");
  } catch { return; }
  const curtain = document.createElement("dialog");
  curtain.className = "gl-intro";
  curtain.setAttribute("aria-label", "Welcome to KPop Gala");
  curtain.innerHTML = '<div aria-hidden="true">✦</div><button type="button" class="gl-intro-skip">Skip intro</button>';
  document.body.append(curtain);
  const timer = setTimeout(() => curtain.close(), 860);
  curtain.querySelector("button").onclick = () => curtain.close();
  curtain.addEventListener("close", () => {
    clearTimeout(timer);
    curtain.remove();
  }, { once: true });
  window.addEventListener("hashchange", () => { if (curtain.open) curtain.close(); }, { once: true });
  curtain.showModal();
}

export function routeCurtain(view) {
  if (reduced() || document.hidden) return;
  view.classList.add("gl-route-arrival");
}

let canvas;
let stopBurst;
export function revealGold(host) {
  if (reduced() || document.hidden || (navigator.hardwareConcurrency || 8) <= 2) return;
  stopBurst?.();
  canvas ||= document.createElement("canvas");
  canvas.className = "gl-gold-burst";
  canvas.setAttribute("aria-hidden", "true");
  const width = Math.min(document.documentElement.clientWidth, 1200);
  const height = Math.min(window.innerHeight, 820);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  host.append(canvas);
  const dots = Array.from({ length: 34 }, (_, i) => ({
    x: (Math.random() - .5) * width * .9, y: -(80 + Math.random() * 245),
    size: 2 + Math.random() * 4, gold: i % 3 !== 0,
  }));
  const start = performance.now();
  let frame, last = 0;
  const frameGap = (navigator.hardwareConcurrency || 8) <= 4 ? 32 : 15;
  const stop = () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    document.removeEventListener("visibilitychange", stop);
    stopBurst = undefined;
  };
  stopBurst = stop;
  document.addEventListener("visibilitychange", stop, { once: true });
  function draw(now) {
    const t = (now - start) / 950;
    if (t >= 1 || !canvas.isConnected || reduced()) return stop();
    frame = requestAnimationFrame(draw);
    if (now - last < frameGap) return;
    last = now;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1 - t;
    for (const dot of dots) {
      ctx.fillStyle = dot.gold ? "#f0d48a" : "#e78596";
      ctx.fillRect(width / 2 + dot.x * t, height * .45 + dot.y * t + 280 * t * t, dot.size, dot.size * .6);
    }
  }
  frame = requestAnimationFrame(draw);
}

export function installAwardTilt() {
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  let current, frame;
  const reset = () => {
    cancelAnimationFrame(frame);
    current?.classList.remove("gl-card-tilt");
    current = undefined;
  };
  document.addEventListener("pointermove", (event) => {
    if (reduced() || !fine.matches || event.pointerType !== "mouse" || (navigator.hardwareConcurrency || 8) <= 4) return;
    const card = event.target.closest(".gala-page .award-card, .gl-home-v2 .award-card");
    if (card !== current) {
      reset();
      current = card;
    }
    if (!card || card.querySelector(".gl-card-back:not([hidden])")) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!card.isConnected) return reset();
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--gl-tilt-x", ((.5 - (event.clientY - rect.top) / rect.height) * 6) + "deg");
      card.style.setProperty("--gl-tilt-y", (((event.clientX - rect.left) / rect.width - .5) * 6) + "deg");
      card.classList.add("gl-card-tilt");
    });
  }, { passive: true });
  window.addEventListener("hashchange", reset);
  window.addEventListener("blur", reset);
}

export function turnAwardCard(trigger) {
  const card = trigger.closest(".award-card");
  const back = card.querySelector(".gl-card-back");
  if (!back) return;
  const show = back.hidden;
  card.classList.remove("gl-card-tilt");
  for (const front of card.querySelectorAll(":scope > .award-images, :scope > .card-copy")) {
    front.inert = show;
  }
  back.hidden = !show;
  card.classList.toggle("gl-card-flipped", show);
  (show ? back.querySelector("button") : card.querySelector(".card-copy [data-turn-award]")).focus({ preventScroll: true });
  if (reduced()) return;
  card.animate([{ transform: `perspective(900px) rotateY(${show ? 15 : -15}deg)`, opacity: .82 },
    { transform: "none", opacity: 1 }], { duration: 230, easing: "ease-out" });
}
