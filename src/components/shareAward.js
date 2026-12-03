function fitText(ctx, text, width, size, minimum, font) {
  while (size > minimum) {
    ctx.font = `700 ${size}px ${font}`;
    if (ctx.measureText(text).width <= width) break;
    size -= 2;
  }
  return text;
}

function wrapNames(ctx, text, width) {
  const rows = [];
  const words = text.split(/\s+/);
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > width) {
      rows.push(line);
      line = word;
    } else line = next;
  }
  if (line) rows.push(line);
  return rows;
}

export async function shareAwardCard({ title, winners, year }) {
  const image = document.createElement("canvas");
  image.width = 1080;
  const width = 892;
  const ctx = image.getContext("2d");
  if (!ctx) throw new Error("Could not create the image.");
  ctx.font = "700 48px 'DM Sans', Arial, sans-serif";
  const lines = wrapNames(ctx, winners, width);
  image.height = Math.max(760, 520 + lines.length * 64);
  ctx.fillStyle = "#15110f";
  ctx.fillRect(0, 0, image.width, image.height);
  ctx.strokeStyle = "#c9a24b";
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 38, image.width - 76, image.height - 76);
  ctx.fillStyle = "#f0d48a";
  ctx.font = "700 38px Arial, sans-serif";
  ctx.fillText("✦  KPOP GALA", 94, 151);
  ctx.fillStyle = "#f6f1e9";
  ctx.fillText(fitText(ctx, title, width, 68, 34, "Georgia, serif"), 94, 304, width);
  ctx.fillStyle = "#f0d48a";
  ctx.font = "700 48px 'DM Sans', Arial, sans-serif";
  lines.forEach((line, i) => ctx.fillText(line, 94, 412 + i * 64, width));
  ctx.fillStyle = "#f6f1e9";
  ctx.font = "700 25px Arial, sans-serif";
  ctx.fillText(`HALL OF FAME${year ? "  ·  " + year : ""}`, 94, image.height - 105);
  const blob = await new Promise((resolve) => image.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not create the image.");
  const file = new File([blob], "kpop-gala-award.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "Shared award card.";
    } catch (error) {
      if (error.name === "AbortError") return "";
    }
  }
  const href = URL.createObjectURL(blob);
  const download = document.createElement("a");
  download.href = href;
  download.download = file.name;
  download.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
  return "Award card downloaded.";
}

export function attachAwardShare(button, award) {
  const status = button.parentElement.querySelector("[role=status]");
  button.onclick = async () => {
    button.disabled = true;
    status.textContent = "";
    try {
      status.textContent = await shareAwardCard(award);
    } catch {
      status.textContent = "Could not create the award card.";
    } finally {
      button.disabled = false;
    }
  };
}
