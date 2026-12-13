'use strict';

// Mobile nav toggle
const navToggle = document.getElementById('nav-toggle');
const navList = document.querySelector('.nav-list');

navToggle.addEventListener('click', function () {
  this.classList.toggle('active');
  navList.classList.toggle('active');
});

// Close mobile nav on link click
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    navToggle.classList.remove('active');
    navList.classList.remove('active');
  });
});

// Active nav link on scroll
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

function highlightNav() {
  const scrollY = window.scrollY + 120;
  const atBottom = (window.innerHeight + window.scrollY) >= (document.body.scrollHeight - 50);

  if (atBottom && sections.length) {
    const lastSection = sections[sections.length - 1];
    const id = lastSection.getAttribute('id');
    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === '#' + id) {
        link.classList.add('active');
      }
    });
    return;
  }

  sections.forEach(section => {
    const top = section.offsetTop;
    const height = section.offsetHeight;
    const id = section.getAttribute('id');
    if (scrollY >= top && scrollY < top + height) {
      navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + id) {
          link.classList.add('active');
        }
      });
    }
  });
}

window.addEventListener('scroll', highlightNav);

// Header background on scroll
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    header.style.boxShadow = '0 4px 30px rgba(0,0,0,0.3)';
  } else {
    header.style.boxShadow = 'none';
  }
});

// Portfolio filter (only if elements exist)
const filterBtns = document.querySelectorAll('[data-filter-btn]');
const filterItems = document.querySelectorAll('[data-filter-item]');

// ponytail: hidden cards (display:none) never fetch their lazy images, so revealing in batches = loading on scroll
const BATCH = 9;
let filterValue = 'all';
let shown = BATCH;

function renderProjects() {
  let count = 0;
  filterItems.forEach(item => {
    const match = filterValue === 'all' || filterValue === item.dataset.category;
    item.classList.toggle('active', match && count++ < shown);
  });
  if (sentinel) sentinel.hidden = count <= shown;
}

let sentinel = null;
// Jumping to a section (#contact...) smooth-scrolls past the sentinel; revealing cards then would push the target away
let jumping = false, jumpTimer;
document.addEventListener('click', e => {
  if (!e.target.closest('a[href^="#"]')) return;
  jumping = true;
  clearTimeout(jumpTimer);
  jumpTimer = setTimeout(() => { jumping = false; }, 1500); // ponytail: fallback where 'scrollend' is missing (older Safari)
});
window.addEventListener('scrollend', () => { jumping = false; });

if (filterItems.length) {
  sentinel = document.createElement('div');
  filterItems[0].parentElement.after(sentinel);
  const io = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting || jumping) return;
    shown += BATCH;
    renderProjects();
    io.unobserve(sentinel); io.observe(sentinel); // re-check: sentinel may still be in view on tall screens
  }, { rootMargin: '300px' });
  io.observe(sentinel);
  renderProjects();
}

if (filterBtns.length) {
  filterBtns.forEach(btn => {
    btn.addEventListener('click', function () {
      filterValue = this.textContent.toLowerCase();
      shown = BATCH;

      filterBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      renderProjects();
    });
  });
}

// Gallery modal (only if elements exist)
document.addEventListener('DOMContentLoaded', function () {
  const galleryModal = document.querySelector('[data-gallery-modal]');

  if (galleryModal) {
    const modalOverlay = document.querySelector('[data-modal-overlay]');
    const modalCloseBtn = document.querySelector('[data-modal-close]');
    const modalImage = document.querySelector('.gallery-modal-image');
    const modalCaption = document.querySelector('.gallery-modal-caption');
    const projectLinks = document.querySelectorAll('.project-link');

    projectLinks.forEach(link => {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        const img = this.querySelector('img');
        const title = this.querySelector('.project-title').textContent;
        const category = this.querySelector('.project-category').textContent;

        modalImage.src = img.src;
        modalImage.alt = img.alt;
        modalCaption.textContent = title + ' - ' + category;
        const url = this.getAttribute('href');
        if (url.startsWith('http')) modalCaption.href = url; else modalCaption.removeAttribute('href');
        galleryModal.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    });

    function closeModal() {
      galleryModal.classList.remove('active');
      modalCaption.removeAttribute('href'); // ponytail: certificates share this caption, so never leave a stale link
      document.body.style.overflow = '';
    }

    modalOverlay.addEventListener('click', closeModal);
    modalCloseBtn.addEventListener('click', closeModal);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && galleryModal.classList.contains('active')) {
        closeModal();
      }
    });
  }

  // Scroll reveal animation
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.service-card, .skill-item, .process-step, .resume-block, .project-card, .result-card, .showcase-item, .faq-item, .skills-category').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(el);
  });
});

// Add revealed style
document.head.insertAdjacentHTML('beforeend', `
  <style>
    .revealed {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  </style>
`);
