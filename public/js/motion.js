/* 

  Royals Resto — Motion Step 1
  GSAP Preloader + Hero Entry
  Design unchanged, only motion added
*/

gsap.registerPlugin(ScrollTrigger);

const isMobile = window.innerWidth < 768;

/* ---------- PRELOADER ---------- */
const preloader = document.getElementById('site-preloader');
const preloaderCard = document.querySelector('.site-preloader-card');
const preloaderCrown = document.querySelector('.site-preloader-crown');
const preloaderEmbers = document.querySelectorAll('.site-preloader-embers i');

if (preloader) {
  const tlPreload = gsap.timeline({ delay: 0.2 });

  // Crown reveal (already has CSS, we reinforce with GSAP for smoother control)
  tlPreload.fromTo(preloaderCrown,
    { scale: 0.92, opacity: 0 },
    { scale: 1, opacity: 1, duration: 0.8, ease: "power3.out" },
    0
  );

  // Ember particles light up sequentially
  tlPreload.fromTo(preloaderEmbers,
    { opacity: 0, scale: 0.5 },
    { opacity: 0.9, scale: 1, duration: 0.5, ease: "back.out(2)", stagger: 0.08 },
    0.3
  );

  // Glow pulse on card
  tlPreload.fromTo('.site-preloader-card::after',
    { opacity: 0.3, scaleX: 0.8 },
    { opacity: 0.9, scaleX: 1.05, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 1 },
    0.4
  );

  // After preloader completes, fade out and unlock scroll
  tlPreload.to(preloader, {
    opacity: 0,
    duration: 0.7,
    ease: "power2.in",
    onComplete: () => {
      preloader.style.display = 'none';
      document.body.style.overflow = '';
      document.body.classList.remove('menu-booting');

      /* ---------- HERO ENTRY ---------- */
      const heroLogo = document.querySelector('.hero-logo-royals, .ht');
      const heroTagline = document.querySelector('.hero-tagline');
      const heroStats = document.querySelector('.hero-stats');
      const heroBgSlide = document.querySelector('.hero-bg-slide.is-active');

      const heroTl = gsap.timeline({ delay: 0.15 });

      // Background slide gentle zoom
      if (heroBgSlide) {
        heroTl.fromTo(heroBgSlide,
          { scale: 1.08 },
          { scale: 1, duration: 1.6, ease: "power2.out" },
          0
        );
      }

      // Logo reveal (large gold text)
      if (heroLogo) {
        heroTl.fromTo(heroLogo,
          { y: 24, opacity: 0, scale: 0.98 },
          { y: 0, opacity: 1, scale: 1, duration: 1.1, ease: "power3.out" },
          0.2
        );
      }

      // Tagline fade-up
      if (heroTagline) {
        heroTl.fromTo(heroTagline,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.9, ease: "power2.out" },
          0.5
        );
      }

      // Stats grid reveal
      if (heroStats) {
        heroTl.fromTo(heroStats,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, ease: "power2.out" },
          0.7
        );
      }
    }
  }, ">=0.6"); // start fade after 0.6s into timeline
}

/* ---------- NAV SCROLL EFFECT ---------- */
const nav = document.getElementById('nav');
if (nav) {
  ScrollTrigger.create({
    trigger: document.body,
    start: "top -80",
    onUpdate: (self) => {
      if (self.direction === 1 && self.scroll() > 80) {
        nav.classList.add('scrolled');
      } else if (self.scroll() <= 80) {
        nav.classList.remove('scrolled');
      }
    }
  });
}

/* ---------- MENU SCROLL REVEAL ---------- */
const menuSection = document.getElementById('menu');
if (menuSection) {
  const menuHead = menuSection.querySelector('.menu-head');
  const menuTabs = menuSection.querySelector('.menu-tabs');
  const menuGrid = document.getElementById('mgrid');

  if (menuHead) {
    gsap.fromTo(menuHead,
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: menuSection, start: "top 80%" } }
    );
  }
  if (menuTabs) {
    gsap.fromTo(menuTabs,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: menuSection, start: "top 75%" } }
    );
  }
  if (menuGrid && menuGrid.children.length) {
    gsap.fromTo(menuGrid.children,
      { y: 24, opacity: 0, scale: 0.98 },
      {
        y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "power3.out",
        stagger: 0.06,
        scrollTrigger: { trigger: menuGrid, start: "top 85%" }
      }
    );
  }
}

/* ---------- REVIEWS SCROLL REVEAL ---------- */
const reviewsSection = document.getElementById('reviews');
if (reviewsSection) {
  const revGrid = document.getElementById('rev-grid');
  if (revGrid && revGrid.children.length) {
    gsap.fromTo(revGrid.children,
      { y: 30, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 0.8, ease: "power2.out",
        stagger: 0.1,
        scrollTrigger: { trigger: revGrid, start: "top 80%" }
      }
    );
  }
}

/* ---------- CONTACT SCROLL REVEAL ---------- */
const contactSection = document.getElementById('contact');
if (contactSection) {
  const contactGrid = document.getElementById('contact-grid');
  if (contactGrid) {
    gsap.fromTo(contactGrid.children,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: contactSection, start: "top 80%" } }
    );
  }
}
