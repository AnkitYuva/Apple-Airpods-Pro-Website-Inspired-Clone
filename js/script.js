/* Navbar #2 - Sticky Functioning */
const navbar = document.querySelector(".airpods-navbar");
const originalY = navbar.offsetTop;

window.addEventListener("scroll", () => {
  if (navbar && window.scrollY >= originalY) {
    navbar.classList.add("sticky");
  } else if (navbar) {
    navbar.classList.remove("sticky");
  }
});

/* ScrollMagic Controller */
let controller = new ScrollMagic.Controller();

/* Micro-interactions: Parallax Title */
const heroTitle = document.querySelector(".main-elem h1");

window.addEventListener("mousemove", (e) => {
  const { clientX, clientY } = e;
  const { innerWidth, innerHeight } = window;

  if (heroTitle) {
    const x = (innerWidth / 2 - clientX) / 40;
    const y = (innerHeight / 2 - clientY) / 40;
    heroTitle.style.transform = `translate(${x}px, ${y}px)`;
  }
});

/* GSAP Scrollytelling for Section 07 & 08 */
const spatialTl = gsap.timeline();
spatialTl.from(".spatial-audio .text-reveal", { y: 100, opacity: 0, duration: 1 })
  .from(".spatial-img", { scale: 1.2, opacity: 0, duration: 1.5 }, "-=0.5")
  .from(".spatial-audio .feature-text", { y: 50, opacity: 0, duration: 1 }, "-=0.8")
  .from(".sound-wave", { scale: 0, opacity: 0, stagger: 0.3, duration: 1.5 }, "-=1");

new ScrollMagic.Scene({
  triggerElement: ".spatial-audio",
  triggerHook: 0.7,
  reverse: false
})
  .setTween(spatialTl)
  .addTo(controller);

const magsafeTl = gsap.timeline();
magsafeTl.from(".magsafe-container", { y: 100, opacity: 0, duration: 1.2 })
  .from(".magsafe-power .text", { y: 50, opacity: 0, duration: 1 }, "-=1");

new ScrollMagic.Scene({
  triggerElement: ".magsafe-power",
  triggerHook: 0.7,
  reverse: false
})
  .setTween(magsafeTl)
  .addTo(controller);

/* Scroll Progress Bar */
window.addEventListener("scroll", () => {
  const scroll = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrollPercent = (scroll / docHeight) * 100;
  const fill = document.querySelector(".progress-bar-fill");
  if (fill) fill.style.width = scrollPercent + "%";
});
