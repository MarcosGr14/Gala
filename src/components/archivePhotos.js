export function loadNearbyArchivePhotos(root) {
  const images = root.querySelectorAll("img[data-gl-src]");
  const load = (image) => {
    image.src = image.dataset.glSrc;
    delete image.dataset.glSrc;
  };
  if (!("IntersectionObserver" in window)) {
    images.forEach(load);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      load(target);
    }
  }, { rootMargin: "180px" });
  images.forEach((image) => observer.observe(image));
  return () => observer.disconnect();
}
