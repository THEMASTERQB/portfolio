// ==========================================================
// Portfolio BTS SIO SISR — interactions
// ==========================================================

// 1) Menu mobile
const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector(".site-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });
}

// 2) Apparition douce des éléments au défilement
const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("visible"));
}

// 3) Filtres (compétences et projets)
const filterButtons = document.querySelectorAll(".filter");
const filterGrid = document.querySelector("[data-filter-grid]");
const emptyMessage = document.querySelector("[data-empty]");

if (filterGrid && filterButtons.length > 0) {
  const cards = filterGrid.querySelectorAll("[data-category]");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");

      const choice = button.dataset.filter;
      let visibleCount = 0;

      cards.forEach((card) => {
        const show = choice === "Toutes" || card.dataset.category === choice;
        card.hidden = !show;
        if (show) {
          visibleCount += 1;
          card.classList.add("visible");
        }
      });

      if (emptyMessage) emptyMessage.hidden = visibleCount !== 0;
    });
  });
}

// 4) Formulaire de contact : ouvre le logiciel de messagerie
const contactForm = document.querySelector("[data-contact-form]");

if (contactForm) {
  const feedback = contactForm.querySelector("[data-form-feedback]");

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = contactForm.nom.value.trim();
    const email = contactForm.email.value.trim();
    const message = contactForm.message.value.trim();
    const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !emailIsValid || !message) {
      feedback.textContent = "Vérifie ton nom, ton email et ton message avant d'envoyer.";
      feedback.className = "form-feedback error";
      return;
    }

    feedback.textContent = "Parfait, ton logiciel de messagerie va s'ouvrir.";
    feedback.className = "form-feedback success";

    // À MODIFIER : remplace par ta vraie adresse email
    const destinataire = "bignes.quentin.sn@gmail.com";
    const sujet = encodeURIComponent(`Message depuis le portfolio — ${name}`);
    const corps = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:${destinataire}?subject=${sujet}&body=${corps}`;
  });
}

// 5) Année automatique dans le pied de page
document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});
