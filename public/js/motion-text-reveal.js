/* Text reveal animations — letter split / line reveal */
gsap.registerPlugin(ScrollTrigger);

/* Hero logo letters stagger */
const restoLetters = document.querySelectorAll('.hero-logo-resto span');
if (restoLetters.length) {
  gsap.fromTo(restoLetters,
    { y: 40, opacity: 0, rotationX: -20 },
    {
      y: 0, opacity: 1, rotationX: 0, duration: 0.9, ease: "power3.out",
      stagger: 0.08,
      scrollTrigger: { trigger: '.hero-logo-resto', start: "top 85%" }
    }
  );
}

/* Section headings line reveal */
document.querySelectorAll('#menu .menu-head h2, #reviews h2, #contact .contact-grid h2').forEach(el => {
  if (!el) return;
  const text = el.innerText;
  el.innerHTML = text.split('').map(ch => `<span style="display:inline-block;">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  gsap.fromTo(el.querySelectorAll('span'),
    { y: 20, opacity: 0 },
    {
      y: 0, opacity: 1, duration: 0.7, ease: "power3.out",
      stagger: 0.03,
      scrollTrigger: { trigger: el, start: "top 80%" }
    }
  );
});
