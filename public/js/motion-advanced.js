/*
  Royals Resto — Motion Advanced
  Patterns from prior-gsap-animation-portfolio-website-template-main
  Clip-path reveals, text splits, parallax backgrounds
*/

gsap.registerPlugin(ScrollTrigger);

/* ---------- HERO BACKGROUND PARALLAX ---------- */
const heroBgSlide = document.querySelector('.hero-bg-slide.is-active');
if (heroBgSlide) {
  gsap.to(heroBgSlide, {
    yPercent: -12,
    ease: "none",
    scrollTrigger: {
      trigger: document.getElementById('home'),
      start: "top top",
      end: "bottom top",
      scrub: 1
    }
  });
}

/* ---------- MENU GRID STAGGER (advanced stagger with scale) ---------- */
const mgrid = document.getElementById('mgrid');
function animateMenuGrid() {
  const items = mgrid ? Array.from(mgrid.children) : [];
  if (!items.length) return;
  gsap.fromTo(items,
    { y: 20, opacity: 0, scale: 0.97 },
    {
      y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "power2.out",
      stagger: 0.015,
      scrollTrigger: { trigger: mgrid, start: "top 85%" }
    }
  );
}
if (mgrid) {
  animateMenuGrid();
  const observer = new MutationObserver((mutations) => {
    mutations.forEach(m => {
      if (m.addedNodes.length || m.type === 'childList') animateMenuGrid();
    });
  });
  observer.observe(mgrid, { childList: true });
}

/* ---------- REVIEWS STAGGER WITH ROTATION ---------- */
const revGrid = document.getElementById('rev-grid');
if (revGrid && revGrid.children.length) {
  gsap.utils.toArray(revGrid.children).forEach((item, i) => {
    gsap.fromTo(item,
      { y: 30, opacity: 0, rotation: 1 },
      {
        y: 0, opacity: 1, rotation: 0, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: item, start: "top 88%" },
        delay: (i % 2) * 0.08
      }
    );
  });
}

/* ---------- SCROLL PROGRESS COUNTER ---------- */
const progressWrap = document.createElement('div');
progressWrap.style.cssText = 'position:fixed;top:20px;right:20px;z-index:999;color:var(--gold);font-size:0.85rem;font-family:Cinzel,sans-serif;pointer-events:none;opacity:0.8;';
progressWrap.innerHTML = '<span id="scroll-pct">0</span>%';
document.body.appendChild(progressWrap);
ScrollTrigger.create({ trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: (self) => { document.getElementById('scroll-pct').textContent = Math.round(self.progress * 100); } });

/* ---------- CLIP-PATH REVEALS FOR SECTIONS ---------- */
const sections = ['home', 'menu', 'reviews', 'contact'];
sections.forEach(id => {
  const sec = document.getElementById(id);
  if (!sec) return;
  const heading = sec.querySelector('h1, h2, h3, .hero-logo-heading');
  if (heading) {
    gsap.fromTo(heading,
      { clipPath: 'inset(100% 0 0 0)' },
      {
        clipPath: 'inset(0% 0 0 0)',
        duration: 1.1,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: sec, start: 'top 75%' }
      }
    );
  }
});

/* ---------- CONTACT PARALLAX IMAGE ---------- */
const contactGrid = document.getElementById('contact-grid');
if (contactGrid) {
  gsap.fromTo(contactGrid,
    { y: 15 },
    {
      y: -15,
      ease: "none",
      scrollTrigger: {
        trigger: document.getElementById('contact'),
        start: "top bottom",
        end: "bottom top",
        scrub: 1.5
      }
    }
  );
}
