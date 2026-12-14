// Bookshelf page: loads shelves and books from our API and draws them as glowing book spines.
// Each genre is one bookcase inside a Bootstrap carousel.
const SPINE_COLOURS = ['#4b2a6b', '#2f2350', '#5a2f4f', '#3d2b5c', '#6b4c8a', '#2b3a55', '#5c3a2e', '#4a1f3a'];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let shelvesById = {};
let myLoansByBook = {};
let selectedBook = null;
let carousel = null;
// Our API may return a plain list or an object with a list inside.
function asList(data) {

    if (Array.isArray(data)) return data;

    if (!data) return [];

    return data.shelves || data.books || data.loans || [];
}
function readingTime(minutes) {

    const hours = Math.floor(minutes / 60);

    const rest = minutes % 60;

    return hours > 0 ? `about ${hours} h ${rest} min` : `about ${rest} min`;
}
// Creates an element with optional class and text (textContent keeps us safe from XSS).
function el(tag, className, text) {

    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined) node.textContent = text;

    return node;
}
function infoRow(label, value) {

    const row = el('div', 'info-row');

    row.append(el('span', 'info-label', label), el('span', 'info-value', value));

    return row;
}
function progressBlock(book) {

    const loan = myLoansByBook[book.id];

    if (!loan || loan.status !== 'active') return null;

    const page = loan.current_page || 0;

    const percent = Math.min(100, Math.round((page / book.pages) * 100));

    const box = el('div', 'mt-2');

    box.append(el('div', 'info-label', `Progress: ${percent}% · ${page} / ${book.pages} pages`));

    const bar = el('div', 'progress magic-progress');

    const fill = el('div', 'progress-bar');

    fill.style.width = percent + '%';

    bar.append(fill);

    box.append(bar);

    return box;
}
function bookStatus(book) {

    const loan = myLoansByBook[book.id];

    if (loan) return loan.status === 'pending' ? 'Waiting for approval' : 'Currently reading';

    return book.available_copies > 0 ? 'On the shelf' : 'All copies borrowed';
}
// Fills a card or the modal body with the book information.
function fillBookInfo(container, book, withTitle) {

    container.replaceChildren();

    if (withTitle) {

        container.append(el('div', 'card-title-magic', book.title));

    }

    container.append(el('div', 'card-author', book.author));

    const shelf = shelvesById[book.shelf_id];

    container.append(

        infoRow('Genre', shelf ? shelf.name : '—'),

        infoRow('Pages', String(book.pages)),

        infoRow('Reading time', readingTime(book.reading_minutes || book.pages * 2)),

        infoRow('Copies', `${book.available_copies} of ${book.total_copies} available`),

        infoRow('Status', bookStatus(book)),

    );

    const progress = progressBlock(book);

    if (progress) container.append(progress);
}
// ---------- Hover card ----------
const card = document.getElementById('book-card');
function showCard(spine, book) {

    fillBookInfo(card, book, true);

    const rect = spine.getBoundingClientRect();

    const cardWidth = 280;

    let left = rect.right + 14;

    if (left + cardWidth > window.innerWidth - 10) {

        left = rect.left - cardWidth - 14; // not enough room on the right: show on the left

    }

    card.style.left = Math.max(10, left) + 'px';

    card.style.top = Math.max(70, Math.min(rect.top, window.innerHeight - 280)) + 'px';

    card.classList.add('visible');

    card.setAttribute('aria-hidden', 'false');
}
function hideCard() {

    card.classList.remove('visible');

    card.setAttribute('aria-hidden', 'true');
}
// ---------- Drawing the bookcases ----------
function makeSpine(book) {

    const spine = el('button', 'book-spine');

    spine.type = 'button';

    // All books have the same height; thicker books get wider spines.

    spine.style.width = Math.min(44, Math.max(24, Math.round(20 + book.pages / 40))) + 'px';

    spine.style.setProperty('--spine', SPINE_COLOURS[book.id % SPINE_COLOURS.length]);

    spine.setAttribute('aria-label', `${book.title} by ${book.author}`);

    // Soft glow, each book starts breathing at a different moment.

    const glow = el('span', 'spine-glow');

    glow.style.animationDelay = -Math.random() * 4 + 's';

    spine.append(glow, el('span', 'spine-title', book.title));

    spine.addEventListener('mouseenter', () => showCard(spine, book));

    spine.addEventListener('mouseleave', hideCard);

    spine.addEventListener('focus', () => showCard(spine, book));

    spine.addEventListener('blur', hideCard);

    spine.addEventListener('click', () => {

        hideCard();

        openBook(book);

    });

    return spine;
}
function drawShelves(shelves, books) {

    const inner = document.getElementById('shelves-inner');

    const nav = document.getElementById('shelf-nav');

    if (carousel) {

        carousel.dispose();

        carousel = null;

    }

    inner.replaceChildren();

    nav.replaceChildren();

    const filled = shelves.filter((shelf) => books.some((book) => book.shelf_id === shelf.id));

    if (filled.length === 0) {

        inner.append(el('p', 'text-center text-lavender py-5', 'No books found. Try another search.'));

        return;

    }

    filled.forEach((shelf, index) => {

        const item = el('div', 'carousel-item' + (index === 0 ? ' active' : ''));

        item.append(el('h3', 'shelf-name', shelf.name));

        const bookcase = el('div', 'bookcase');

        books.filter((book) => book.shelf_id === shelf.id).forEach((book) => bookcase.append(makeSpine(book)));

        item.append(bookcase);

        inner.append(item);

        const link = el('button', 'shelf-link' + (index === 0 ? ' active' : ''), shelf.name);

        link.type = 'button';

        link.addEventListener('click', () => carousel.to(index));

        nav.append(link);

    });

    carousel = bootstrap.Carousel.getOrCreateInstance(document.getElementById('shelves'), {

        interval: false,

        wrap: false,

        keyboard: false,

        touch: false,

    });

    centerShelfNav();
}
// The strip of shelf names slides together with the shelves, keeping the current name in the middle.
function centerShelfNav() {

    const nav = document.getElementById('shelf-nav');

    const active = nav.querySelector('.shelf-link.active');

    if (!active) return;

    const middle = nav.parentElement.clientWidth / 2;

    const offset = middle - (active.offsetLeft + active.offsetWidth / 2);

    nav.style.transform = `translateX(${offset}px)`;
}
window.addEventListener('resize', centerShelfNav);
function currentIndex() {

    const items = [...document.querySelectorAll('#shelves-inner .carousel-item')];

    return Math.max(0, items.findIndex((item) => item.classList.contains('active')));
}
function shelfCount() {

    return document.querySelectorAll('#shelves-inner .carousel-item').length;
}
async function loadLibrary() {

    const query = document.getElementById('search').value.trim();

    const booksPath = query ? '/api/books?search=' + encodeURIComponent(query) : '/api/books';

    try {

        const [shelvesData, booksData] = await Promise.all([api('/api/shelves'), api(booksPath)]);

        const shelves = asList(shelvesData);

        shelvesById = {};

        shelves.forEach((shelf) => { shelvesById[shelf.id] = shelf; });

        myLoansByBook = {};

        if (getUser()) {

            const loans = asList(await api('/api/loans/my').catch(() => []));

            loans.filter((loan) => loan.status === 'pending' || loan.status === 'active').forEach((loan) => { myLoansByBook[loan.book_id] = loan; });

        }

        drawShelves(shelves, asList(booksData));

    } catch (error) {

        showMessage('message', error.message);

    }
}
// ---------- Walking between shelves ----------
// "Forward" = next shelf, it slides in from the left.
function walk(forward) {

    if (!carousel) return false;

    const index = currentIndex();

    if (forward && index >= shelfCount() - 1) return false;

    if (!forward && index === 0) return false;

    hideCard();

    if (forward) carousel.next(); else carousel.prev();

    return true;
}
document.getElementById('shelf-next').addEventListener('click', () => walk(true));
document.getElementById('shelf-prev').addEventListener('click', () => walk(false));
// Touchpad swipe left/right changes the shelf. Scrolling up/down just scrolls the page.
let wheelLocked = false;
document.getElementById('shelves').addEventListener('wheel', (event) => {

    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);

    if (!horizontal || Math.abs(event.deltaX) < 4) return;

    event.preventDefault();

    if (wheelLocked) return;

    wheelLocked = true;

    setTimeout(() => { wheelLocked = false; }, 1000);

    walk(event.deltaX < 0);
}, { passive: false });

// Phone swipe: the shelves follow the finger.
// Finger moves right -> next shelf comes in from the left; finger moves left -> previous shelf.
let touchStartX = null;
let touchStartY = null;
const shelvesBox = document.getElementById('shelves');
shelvesBox.addEventListener('touchstart', (event) => {
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
}, { passive: true });
shelvesBox.addEventListener('touchend', (event) => {
    if (touchStartX === null) return;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    // Ignore small moves and up/down scrolling.
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    walk(dx > 0);
});

// Keyboard: left arrow = next shelf, right arrow = previous (not while typing in search).
document.addEventListener('keydown', (event) => {

    if (event.target.matches('input, textarea')) return;

    if (document.querySelector('.modal.show')) return;

    if (event.key === 'ArrowLeft') walk(true);

    if (event.key === 'ArrowRight') walk(false);
});
// When a new shelf starts sliding in, the shelf names slide too, at the same time.
document.getElementById('shelves').addEventListener('slide.bs.carousel', (event) => {

    document.querySelectorAll('.shelf-link').forEach((link, i) => link.classList.toggle('active', i === event.to));

    centerShelfNav();
});
// ---------- Details window and borrowing ----------
const modal = new bootstrap.Modal(document.getElementById('book-modal'));
function openBook(book) {

    selectedBook = book;

    document.getElementById('modal-title').textContent = book.title;

    fillBookInfo(document.getElementById('modal-body'), book, false);

    document.getElementById('modal-message').className = 'd-none';

    const loggedIn = !!getUser();

    const canBorrow = loggedIn && book.available_copies > 0 && !myLoansByBook[book.id];

    document.getElementById('modal-login').classList.toggle('d-none', loggedIn);

    document.getElementById('modal-borrow').classList.toggle('d-none', !canBorrow);

    modal.show();
}
document.getElementById('modal-borrow').addEventListener('click', async () => {

    try {

        await api('/api/loans', { method: 'POST', body: JSON.stringify({ book_id: selectedBook.id }) });

        showMessage('modal-message', 'Request sent! Collect the book at the desk once the librarian approves it.', 'success');

        document.getElementById('modal-borrow').classList.add('d-none');

        loadLibrary();

    } catch (error) {

        showMessage('modal-message', error.message);

    }
});
// ---------- Search (waits 300 ms after typing stops) ----------
let searchTimer;
document.getElementById('search').addEventListener('input', () => {

    clearTimeout(searchTimer);

    searchTimer = setTimeout(loadLibrary, 300);
});
// ---------- Entering the library ----------
// The library comes closer when it scrolls into view, like stepping forward.
function watchReveal() {

    const items = document.querySelectorAll('.reveal:not(.visible)');

    if (reduceMotion || !('IntersectionObserver' in window)) {

        items.forEach((item) => item.classList.add('visible'));

        return;

    }

    const observer = new IntersectionObserver((entries) => {

        entries.forEach((entry) => {

            if (entry.isIntersecting) {

                entry.target.classList.add('visible');

                observer.unobserve(entry.target);

            }

        });

    }, { threshold: 0.1 });

    items.forEach((item) => observer.observe(item));
}
// While scrolling down, the night garden grows and the title fades: like walking towards the doors.
function heroParallax() {

    const hero = document.getElementById('hero');

    const world = document.getElementById('hero-world');

    const content = document.getElementById('hero-content');

    window.addEventListener('scroll', () => {

        const progress = Math.min(1, window.scrollY / hero.offsetHeight);

        world.style.transform = `scale(${1 + progress * 0.35})`;

        content.style.transform = `translateY(${progress * 120}px) scale(${1 + progress * 0.15})`;

        content.style.opacity = String(1 - progress * 1.3);

    }, { passive: true });
}
if (!reduceMotion) heroParallax();
watchReveal();
loadLibrary();
