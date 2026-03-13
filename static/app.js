/**
 * ==========================================
 * YOUSSEF KHAMIS AL-ASSIUTY PORTFOLIO
 * Interactive JavaScript - v2.0 (Fixed)
 * ==========================================
 */
(function() {
    'use strict';

    // ==========================================
    // DOM ELEMENTS
    // ==========================================
    const elements = {
        loadingScreen: document.getElementById('loading-screen'),
        cursorDot: document.getElementById('cursor-dot'),
        cursorOutline: document.getElementById('cursor-outline'),
        navbar: document.getElementById('navbar'),
        navToggle: document.getElementById('nav-toggle'),
        mobileNav: document.getElementById('mobile-nav'),
        themeToggle: document.getElementById('theme-toggle'),
        particlesCanvas: document.getElementById('particles-canvas'),
        quoteForm: document.getElementById('quote-form'),
        newsletterForm: document.getElementById('newsletter-form'),
        toastContainer: document.getElementById('toast-container'),
        bottomNav: document.getElementById('bottom-nav'),
        testimonialsContainer: document.getElementById('testimonials-container'),
    };

    // ==========================================
    // LOADING SCREEN
    // ==========================================
    function initLoadingScreen() {
        window.addEventListener('load', () => {
            setTimeout(() => {
                if (elements.loadingScreen) {
                    elements.loadingScreen.classList.add('hidden');
                }
                document.body.style.overflow = 'visible';
                initAnimationsOnLoad();
            }, 1500);
        });
    }

    // ==========================================
    // CUSTOM CURSOR (FIXED - no text cursor on buttons)
    // ==========================================
    function initCustomCursor() {
        if (window.matchMedia('(pointer: coarse)').matches) return;
        if (!elements.cursorDot || !elements.cursorOutline) return;

        let mouseX = 0, mouseY = 0;
        let cursorX = 0, cursorY = 0;

        document.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        function animateCursor() {
            const dx = mouseX - cursorX;
            const dy = mouseY - cursorY;
            cursorX += dx * 0.15;
            cursorY += dy * 0.15;
            elements.cursorDot.style.left = `${mouseX}px`;
            elements.cursorDot.style.top = `${mouseY}px`;
            elements.cursorOutline.style.left = `${cursorX}px`;
            elements.cursorOutline.style.top = `${cursorY}px`;
            requestAnimationFrame(animateCursor);
        }
        animateCursor();

        // Hover effects
        const hoverElements = document.querySelectorAll('a, button, [role="button"], .magnetic-btn, .btn, .project-link-new, .modal-link-live, .modal-link-code, .view-project-btn');
        hoverElements.forEach(el => {
            el.addEventListener('mouseenter', () => {
                elements.cursorOutline.classList.add('hover');
                elements.cursorOutline.classList.remove('cursor-text');
            });
            el.addEventListener('mouseleave', () => {
                elements.cursorOutline.classList.remove('hover');
            });
        });

        // Text inputs only - cursor text style
        const textInputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"], textarea');
        textInputs.forEach(el => {
            el.addEventListener('mouseenter', () => {
                elements.cursorOutline.classList.add('cursor-text');
                elements.cursorOutline.classList.remove('hover');
            });
            el.addEventListener('mouseleave', () => {
                elements.cursorOutline.classList.remove('cursor-text');
            });
        });

        // Hide cursor when leaving window
        document.addEventListener('mouseleave', () => {
            elements.cursorOutline.classList.add('cursor-hidden');
            elements.cursorDot.classList.add('cursor-hidden');
        });
        document.addEventListener('mouseenter', () => {
            elements.cursorOutline.classList.remove('cursor-hidden');
            elements.cursorDot.classList.remove('cursor-hidden');
        });

        // Click effects
        document.addEventListener('mousedown', () => {
            elements.cursorOutline.classList.add('click');
            elements.cursorDot.style.transform = 'translate(-50%, -50%) scale(0.5)';
        });
        document.addEventListener('mouseup', () => {
            elements.cursorOutline.classList.remove('click');
            elements.cursorDot.style.transform = 'translate(-50%, -50%) scale(1)';
        });
    }

    // ==========================================
    // MAGNETIC BUTTONS
    // ==========================================
    function initMagneticButtons() {
        const magneticBtns = document.querySelectorAll('.magnetic-btn');
        magneticBtns.forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
            });
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = 'translate(0, 0)';
            });
        });
    }

    // ==========================================
    // NAVBAR
    // ==========================================
    function initNavbar() {
        window.addEventListener('scroll', () => {
            const currentScroll = window.pageYOffset;
            if (currentScroll > 50) {
                elements.navbar?.classList.add('scrolled');
            } else {
                elements.navbar?.classList.remove('scrolled');
            }
        });

        elements.navToggle?.addEventListener('click', () => {
            elements.navToggle.classList.toggle('active');
            elements.mobileNav?.classList.toggle('active');
            document.body.style.overflow = elements.mobileNav?.classList.contains('active') ? 'hidden' : 'visible';
        });

        const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
        mobileNavLinks.forEach(link => {
            link.addEventListener('click', () => {
                elements.navToggle?.classList.remove('active');
                elements.mobileNav?.classList.remove('active');
                document.body.style.overflow = 'visible';
            });
        });

        // Active nav link on scroll
        const sections = document.querySelectorAll('section[id]');
        window.addEventListener('scroll', () => {
            const scrollY = window.pageYOffset;
            sections.forEach(section => {
                const sectionHeight = section.offsetHeight;
                const sectionTop = section.offsetTop - 100;
                const sectionId = section.getAttribute('id');
                if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                    document.querySelector(`.nav-link[data-section="${sectionId}"]`)?.classList.add('active');
                    document.querySelectorAll('.bottom-nav-item').forEach(i => i.classList.remove('active'));
                    document.querySelector(`.bottom-nav-item[data-section="${sectionId}"]`)?.classList.add('active');
                }
            });
        });
    }

    // ==========================================
    // THEME TOGGLE
    // ==========================================
    function initThemeToggle() {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            document.documentElement.setAttribute('data-theme', savedTheme);
            updateThemeIcon(savedTheme);
        } else if (prefersDark) {
            document.documentElement.setAttribute('data-theme', 'dark');
            updateThemeIcon('dark');
        }
        elements.themeToggle?.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateThemeIcon(newTheme);
        });
    }

    function updateThemeIcon(theme) {
        const icon = elements.themeToggle?.querySelector('i');
        if (icon) icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    // ==========================================
    // PARTICLES
    // ==========================================
    function initParticles() {
        const canvas = elements.particlesCanvas;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let particles = [];
        let animationId;

        function resize() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
        resize();
        window.addEventListener('resize', resize);

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 2 + 0.5;
                this.speedX = Math.random() * 0.5 - 0.25;
                this.speedY = Math.random() * 0.5 - 0.25;
                this.opacity = Math.random() * 0.5 + 0.2;
            }
            update() {
                this.x += this.speedX; this.y += this.speedY;
                if (this.x > canvas.width) this.x = 0; if (this.x < 0) this.x = canvas.width;
                if (this.y > canvas.height) this.y = 0; if (this.y < 0) this.y = canvas.height;
            }
            draw() {
                ctx.fillStyle = `rgba(99, 102, 241, ${this.opacity})`;
                ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
            }
        }

        function init() {
            particles = [];
            const count = Math.min(100, Math.floor((canvas.width * canvas.height) / 15000));
            for (let i = 0; i < count; i++) particles.push(new Particle());
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => { p.update(); p.draw(); });
            particles.forEach((a, idx) => {
                particles.slice(idx + 1).forEach(b => {
                    const dx = a.x - b.x, dy = a.y - b.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 150) {
                        ctx.strokeStyle = `rgba(99, 102, 241, ${0.1 * (1 - dist / 150)})`;
                        ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                });
            });
            animationId = requestAnimationFrame(animate);
        }

        init(); animate();
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) cancelAnimationFrame(animationId); else animate();
        });
    }

    // ==========================================
    // COUNTER ANIMATION
    // ==========================================
    function initCounters() {
        const counters = document.querySelectorAll('.counter');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const counter = entry.target;
                    const target = parseInt(counter.getAttribute('data-target'));
                    animateCounter(counter, target);
                    observer.unobserve(counter);
                }
            });
        }, { threshold: 0.5 });
        counters.forEach(c => observer.observe(c));
    }

    function animateCounter(element, target) {
        const duration = 2000; const startTime = performance.now();
        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeOut = 1 - Math.pow(1 - progress, 3);
            element.textContent = Math.floor(target * easeOut).toLocaleString();
            if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }

    // ==========================================
    // SKILL ANIMATIONS
    // ==========================================
    function initSkillAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animated');
                    const fill = entry.target.querySelector('.level-fill');
                    if (fill) {
                        const level = fill.getAttribute('data-level');
                        if (level) setTimeout(() => { fill.style.width = level + '%'; }, 100);
                    }
                }
            });
        }, { threshold: 0.3 });
        document.querySelectorAll('.skill-card').forEach(card => {
            const icon = card.querySelector('.skill-icon');
            if (icon) { icon.style.opacity = '1'; icon.style.visibility = 'visible'; }
            observer.observe(card);
        });
    }

    // ==========================================
    // PROJECT CARDS & MODAL (FIXED cursor)
    // ==========================================
    function initProjectCards() {
        const projectCards = document.querySelectorAll('.project-card-new');
        const modal = document.getElementById('project-modal');
        const modalClose = document.getElementById('modal-close');
        const modalOverlay = document.querySelector('.modal-overlay');

        // 3D Tilt
        projectCards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left, y = e.clientY - rect.top;
                const rotateX = (y - rect.height / 2) / 15;
                const rotateY = (rect.width / 2 - x) / 15;
                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
                const shine = card.querySelector('.project-card-shine');
                if (shine) shine.style.transform = `translate(${(x / rect.width) * 100 - 50}%, ${(y / rect.height) * 100 - 50}%) rotate(45deg)`;
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale(1)';
            });
        });

        // View Project - Open Modal (fetch from API)
        document.querySelectorAll('.view-project-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                const projectId = btn.getAttribute('data-project');
                openProjectModal(projectId);
            });
        });

        function closeModal() {
            modal?.classList.remove('active');
            document.body.style.overflow = 'visible';
            // Reset cursor z-index
            if (elements.cursorOutline) elements.cursorOutline.style.zIndex = '';
            if (elements.cursorDot) elements.cursorDot.style.zIndex = '';
        }

        modalClose?.addEventListener('click', closeModal);
        modalOverlay?.addEventListener('click', closeModal);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal?.classList.contains('active')) closeModal();
        });

        async function openProjectModal(projectId) {
            if (!modal) return;

            try {
                const resp = await fetch(`/api/project/${projectId}`);
                const data = await resp.json();
                if (!data.success) return;

                const project = data.project;
                const titleEl = document.getElementById('modal-title');
                const tagsEl = document.getElementById('modal-tags');
                const descEl = document.getElementById('modal-description');
                const featuresEl = document.getElementById('modal-features');
                const actionsEl = document.getElementById('modal-actions');
                const imageContainer = document.getElementById('modal-image-container');

                if (titleEl) titleEl.textContent = project.title;
                if (descEl) descEl.textContent = project.long_description || project.description;

                if (tagsEl) {
                    tagsEl.innerHTML = project.tags.map(t => `<span class="tag-new">${escapeHtml(t)}</span>`).join('');
                }

                if (featuresEl) {
                    if (project.features && project.features.length > 0) {
                        featuresEl.innerHTML = `<h4><i class="fas fa-star"></i> Key Features</h4><ul>${project.features.map(f => `<li><i class="fas fa-check-circle"></i> ${escapeHtml(f)}</li>`).join('')}</ul>`;
                        featuresEl.style.display = '';
                    } else {
                        featuresEl.style.display = 'none';
                    }
                }

                // Image
                if (imageContainer) {
                    if (project.image_url) {
                        imageContainer.innerHTML = `<img src="${project.image_url}" alt="${escapeHtml(project.title)}" style="width:100%;border-radius:12px;">`;
                    } else {
                        imageContainer.innerHTML = `<div class="modal-video-placeholder"><i class="fas fa-image"></i><span>Project Preview</span></div>`;
                    }
                }

                // Action buttons
                const liveBtn = actionsEl?.querySelector('.modal-link-live');
                const codeBtn = actionsEl?.querySelector('.modal-link-code');
                if (liveBtn) {
                    if (project.live_url) { liveBtn.href = project.live_url; liveBtn.style.display = ''; }
                    else liveBtn.style.display = 'none';
                }
                if (codeBtn) {
                    if (project.github_url) { codeBtn.href = project.github_url; codeBtn.style.display = ''; }
                    else codeBtn.style.display = 'none';
                }

                // Fix cursor z-index for modal
                if (elements.cursorOutline) elements.cursorOutline.style.zIndex = '100001';
                if (elements.cursorDot) elements.cursorDot.style.zIndex = '100002';

                modal.classList.add('active');
                document.body.style.overflow = 'hidden';

                // Re-bind cursor hover for modal buttons
                setTimeout(() => {
                    modal.querySelectorAll('a, button, .btn').forEach(el => {
                        el.addEventListener('mouseenter', () => {
                            if (elements.cursorOutline) {
                                elements.cursorOutline.classList.add('hover');
                                elements.cursorOutline.classList.remove('cursor-text');
                            }
                        });
                        el.addEventListener('mouseleave', () => {
                            if (elements.cursorOutline) elements.cursorOutline.classList.remove('hover');
                        });
                    });
                }, 100);

            } catch (err) {
                console.error('Failed to load project:', err);
            }
        }
    }

    // ==========================================
    // PROJECT FILTERS
    // ==========================================
    function initProjectFilters() {
        const filterBtns = document.querySelectorAll('.filter-btn');
        const projectCards = document.querySelectorAll('.project-card-new');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const filter = btn.getAttribute('data-filter');
                projectCards.forEach(card => {
                    const cat = card.getAttribute('data-category');
                    if (filter === 'all' || cat === filter) {
                        card.style.display = 'block';
                        setTimeout(() => { card.style.opacity = '1'; card.style.transform = 'scale(1)'; }, 50);
                    } else {
                        card.style.opacity = '0'; card.style.transform = 'scale(0.8)';
                        setTimeout(() => { card.style.display = 'none'; }, 300);
                    }
                });
            });
        });
    }

    // ==========================================
    // INTERACTIVE ABOUT IMAGE
    // ==========================================
    function initInteractiveAboutImage() {
        const wrapper = document.getElementById('about-image-wrapper');
        if (!wrapper) return;
        wrapper.addEventListener('mousemove', (e) => {
            const rect = wrapper.getBoundingClientRect();
            const rotateX = (e.clientY - rect.top - rect.height / 2) / 20;
            const rotateY = (rect.width / 2 - (e.clientX - rect.left)) / 20;
            wrapper.style.transform = `perspective(1000px) rotateX(${-rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
        });
        wrapper.addEventListener('mouseleave', () => {
            wrapper.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale(1)';
        });
    }

    // ==========================================
    // TESTIMONIALS CAROUSEL
    // ==========================================
    function initTestimonialsCarousel() {
        const container = elements.testimonialsContainer;
        if (!container) return;
        const cards = container.querySelectorAll('.testimonial-card');
        const dots = document.querySelectorAll('.carousel-dots .dot');
        const prevBtn = document.querySelector('.carousel-btn.prev');
        const nextBtn = document.querySelector('.carousel-btn.next');
        if (cards.length <= 1) return;

        let currentIndex = 0;
        let autoRotateInterval;

        function showCard(index) {
            cards.forEach((c, i) => { c.classList.remove('active'); dots[i]?.classList.remove('active'); });
            cards[index]?.classList.add('active'); dots[index]?.classList.add('active');
        }
        function startAutoRotate() {
            autoRotateInterval = setInterval(() => { currentIndex = (currentIndex + 1) % cards.length; showCard(currentIndex); }, 5000);
        }
        function stopAutoRotate() { clearInterval(autoRotateInterval); }

        prevBtn?.addEventListener('click', () => { stopAutoRotate(); currentIndex = (currentIndex - 1 + cards.length) % cards.length; showCard(currentIndex); startAutoRotate(); });
        nextBtn?.addEventListener('click', () => { stopAutoRotate(); currentIndex = (currentIndex + 1) % cards.length; showCard(currentIndex); startAutoRotate(); });
        dots.forEach((dot, i) => { dot.addEventListener('click', () => { stopAutoRotate(); currentIndex = i; showCard(currentIndex); startAutoRotate(); }); });
        startAutoRotate();
    }

    // ==========================================
    // FORM HANDLING (with CSRF)
    // ==========================================
    function initForms() {
        const csrfToken = window.CSRF_TOKEN || '';

        // Quote Form
        const quoteForm = elements.quoteForm;
        if (quoteForm) {
            quoteForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (!validateForm(quoteForm)) return;

                const submitBtn = quoteForm.querySelector('button[type="submit"]');
                const originalText = submitBtn.innerHTML;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
                submitBtn.disabled = true;

                const formData = new FormData(quoteForm);
                const data = Object.fromEntries(formData.entries());
                delete data.csrf_token;

                try {
                    const response = await fetch('/api/quote', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken },
                        body: JSON.stringify(data)
                    });
                    const result = await response.json();
                    showToast(result.message, result.success ? 'success' : 'error');
                    if (result.success) quoteForm.reset();
                } catch (error) {
                    showToast('Failed to send request. Please try again.', 'error');
                }

                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            });
        }

        // Newsletter Form
        const newsletterForm = elements.newsletterForm;
        if (newsletterForm) {
            newsletterForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const emailInput = newsletterForm.querySelector('input[type="email"]');
                const email = emailInput.value;
                if (!email || !isValidEmail(email)) { showToast('Please enter a valid email address', 'error'); return; }

                const submitBtn = newsletterForm.querySelector('button[type="submit"]');
                const originalText = submitBtn.innerHTML;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                submitBtn.disabled = true;

                try {
                    const response = await fetch('/api/newsletter', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken },
                        body: JSON.stringify({ email })
                    });
                    const result = await response.json();
                    showToast(result.message, result.success ? 'success' : 'error');
                    if (result.success) newsletterForm.reset();
                } catch (error) {
                    showToast('Failed to subscribe. Please try again.', 'error');
                }

                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            });
        }
    }

    function validateForm(form) {
        let isValid = true;
        form.querySelectorAll('[required]').forEach(field => {
            const formGroup = field.closest('.form-group');
            const errorMessage = formGroup?.querySelector('.error-message');
            if (!field.value.trim()) {
                formGroup?.classList.add('error');
                if (errorMessage) errorMessage.textContent = 'This field is required';
                isValid = false;
            } else if (field.type === 'email' && !isValidEmail(field.value)) {
                formGroup?.classList.add('error');
                if (errorMessage) errorMessage.textContent = 'Please enter a valid email';
                isValid = false;
            } else {
                formGroup?.classList.remove('error');
            }
        });
        return isValid;
    }

    function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

    // ==========================================
    // TOAST NOTIFICATIONS
    // ==========================================
    function showToast(message, type = 'success') {
        const iconMap = { success: 'check', error: 'exclamation', info: 'info' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<div class="toast-icon"><i class="fas fa-${iconMap[type] || 'info'}"></i></div><span class="toast-message">${escapeHtml(message)}</span><button class="toast-close"><i class="fas fa-times"></i></button>`;
        elements.toastContainer?.appendChild(toast);
        toast.querySelector('.toast-close')?.addEventListener('click', () => removeToast(toast));
        setTimeout(() => removeToast(toast), 5000);
    }

    function removeToast(toast) {
        toast.style.animation = 'toastOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ==========================================
    // SMOOTH SCROLL
    // ==========================================
    function initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (href === '#') return;
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' });
                }
            });
        });
    }

    // ==========================================
    // SCROLL ANIMATIONS
    // ==========================================
    function initScrollAnimations() {
        const els = document.querySelectorAll('.section-header, .about-grid, .project-card-container, .process-step, .contact-grid');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) { entry.target.style.opacity = '1'; entry.target.style.transform = 'translateY(0)'; }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        els.forEach(el => {
            el.style.opacity = '0'; el.style.transform = 'translateY(30px)';
            el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(el);
        });
    }

    // ==========================================
    // MORPHING TEXT
    // ==========================================
    function initMorphingText() {
        const texts = ['Youssef Khamis', 'Frontend Dev', 'React Expert'];
        let currentIndex = 0;
        const morphingText = document.getElementById('morphing-name');
        if (!morphingText) return;

        setInterval(() => {
            morphingText.style.opacity = '0';
            morphingText.style.transform = 'translateY(-10px)';
            setTimeout(() => {
                currentIndex = (currentIndex + 1) % texts.length;
                morphingText.textContent = texts[currentIndex];
                morphingText.style.opacity = '1';
                morphingText.style.transform = 'translateY(0)';
            }, 300);
        }, 3000);

        morphingText.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    }

    function initAnimationsOnLoad() {
        document.querySelectorAll('.title-word').forEach(w => { w.style.animationPlayState = 'running'; });
    }

    // ==========================================
    // SCROLL PROGRESS
    // ==========================================
    function initScrollProgress() {
        const bar = document.createElement('div');
        bar.className = 'scroll-progress';
        document.body.prepend(bar);
        function update() {
            const scrollPercent = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
            bar.style.transform = `scaleX(${scrollPercent})`;
        }
        window.addEventListener('scroll', update, { passive: true });
        update();
    }

    // ==========================================
    // SCROLL REVEAL
    // ==========================================
    function initScrollReveal() {
        const revealEls = document.querySelectorAll('.section-header, .about-grid, .skills-container, .projects-grid-new, .contact-grid, .social-media-grid');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('reveal', 'active'); });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
        revealEls.forEach(el => { el.classList.add('reveal'); observer.observe(el); });
    }

    // ==========================================
    // RIPPLE EFFECT
    // ==========================================
    function initRippleEffect() {
        document.querySelectorAll('.btn').forEach(btn => {
            btn.classList.add('ripple');
            btn.addEventListener('click', function(e) {
                const rect = btn.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const ripple = document.createElement('span');
                ripple.className = 'ripple-effect';
                ripple.style.width = ripple.style.height = size + 'px';
                ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
                ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
                btn.appendChild(ripple);
                setTimeout(() => ripple.remove(), 600);
            });
        });
    }

    // ==========================================
    // TYPING EFFECT
    // ==========================================
    function initTypingEffect() {
        const heroTitle = document.querySelector('.hero-title .title-word[data-text]');
        if (!heroTitle) return;
        const text = heroTitle.getAttribute('data-text');
        heroTitle.textContent = '';
        heroTitle.style.borderRight = '3px solid var(--accent-primary)';
        let index = 0;
        function type() {
            if (index < text.length) {
                heroTitle.textContent += text.charAt(index); index++;
                setTimeout(type, 100);
            } else {
                setTimeout(() => { heroTitle.style.borderRight = 'none'; }, 3000);
            }
        }
        setTimeout(type, 1500);
    }

    // ==========================================
    // PARALLAX
    // ==========================================
    function initParallaxEffect() {
        const orbs = document.querySelectorAll('.gradient-orb');
        window.addEventListener('scroll', () => {
            const scrollY = window.scrollY;
            orbs.forEach((el, i) => { el.style.transform = `translateY(${scrollY * (0.5 + i * 0.1)}px)`; });
        }, { passive: true });

        const hero = document.querySelector('.hero');
        if (hero) {
            hero.addEventListener('mousemove', (e) => {
                const rect = hero.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                orbs.forEach((el, i) => { el.style.transform = `translate(${x * (20 + i * 10)}px, ${y * (20 + i * 10)}px)`; });
            });
        }
    }

    // ==========================================
    // ENHANCED FORM VALIDATION
    // ==========================================
    function initEnhancedForms() {
        document.querySelectorAll('form').forEach(form => {
            form.querySelectorAll('input, textarea, select').forEach(input => {
                input.addEventListener('blur', () => validateField(input));
                input.addEventListener('input', () => { if (input.classList.contains('error')) validateField(input); });
            });
        });
    }

    function validateField(field) {
        const formGroup = field.closest('.form-group');
        const errorMessage = formGroup?.querySelector('.error-message');
        let isValid = true, message = '';
        if (field.required && !field.value.trim()) { isValid = false; message = 'This field is required'; }
        else if (field.type === 'email' && field.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) { isValid = false; message = 'Please enter a valid email'; }
        if (formGroup) { formGroup.classList.toggle('error', !isValid); field.classList.toggle('error', !isValid); if (errorMessage) errorMessage.textContent = message; }
        return isValid;
    }

    // ==========================================
    // VERIFY PROFILE IMAGES
    // ==========================================
    function verifyProfileImages() {
        document.querySelectorAll('.profile-img, .about-profile-img, .nav-profile-img, .mobile-profile-img').forEach(img => {
            img.style.display = 'block'; img.style.visibility = 'visible'; img.style.opacity = '1';
            img.onerror = function() {
                this.style.display = 'none';
                if (this.parentElement) this.parentElement.style.background = 'linear-gradient(135deg, #6366f1, #a855f7)';
            };
        });
    }

    // ==========================================
    // INITIALIZE
    // ==========================================
    function init() {
        initLoadingScreen();
        initCustomCursor();
        initMagneticButtons();
        initNavbar();
        initThemeToggle();
        initParticles();
        initCounters();
        initSkillAnimations();
        initProjectFilters();
        initProjectCards();
        initInteractiveAboutImage();
        initTestimonialsCarousel();
        initForms();
        initSmoothScroll();
        initScrollAnimations();
        initMorphingText();
        initScrollProgress();
        initScrollReveal();
        initRippleEffect();
        initTypingEffect();
        initParallaxEffect();
        initEnhancedForms();
        verifyProfileImages();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
