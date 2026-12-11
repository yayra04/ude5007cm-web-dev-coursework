// "My books" page: shows the reader's loans, lets them update progress and return books.
// Only logged-in users can see this page.
if (!getToken()) {

    window.location.href = '/login';
}
function el(tag, className, text) {

    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined) node.textContent = text;

    return node;
}
function formatDate(value) {

    if (!value) return '—';

    return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function daysLeft(dueDate) {

    const msPerDay = 24 * 60 * 60 * 1000;

    return Math.ceil((new Date(dueDate) - new Date()) / msPerDay);
}
function asList(data) {

    if (Array.isArray(data)) return data;

    return (data && data.loans) || [];
}
// One card for a book the reader has now.
function loanCard(loan) {

    const pages = loan.pages || 1;

    const page = loan.current_page || 0;

    const percent = Math.min(100, Math.round((page / pages) * 100));

    const left = daysLeft(loan.due_date);

    const col = el('div', 'col-md-6 col-lg-4');

    const panel = el('div', 'magic-panel p-3 h-100 d-flex flex-column');

    panel.append(el('div', 'card-title-magic', loan.title || 'Book #' + loan.book_id));

    panel.append(el('div', 'card-author', loan.author || ''));

    const due = el('div', 'small mb-2', `Due ${formatDate(loan.due_date)} · `);

    const badge = el('span', left < 0 ? 'badge bg-danger' : 'badge badge-gold',

        left < 0 ? `${-left} days late` : `${left} days left`);

    due.append(badge);

    panel.append(due);

    panel.append(el('div', 'info-label', `Progress: ${percent}% · ${page} / ${pages} pages`));

    const bar = el('div', 'progress magic-progress mb-3');

    const fill = el('div', 'progress-bar');

    fill.style.width = percent + '%';

    bar.append(fill);

    panel.append(bar);

    // Form to update the current page (client-side validation: 0..pages).

    const form = el('form', 'd-flex gap-2 mb-2');

    form.noValidate = true;

    const input = el('input', 'form-control form-control-sm magic-input');

    input.type = 'number';

    input.min = '0';

    input.max = String(pages);

    input.required = true;

    input.value = page;

    input.setAttribute('aria-label', 'Current page');

    const save = el('button', 'btn btn-sm btn-magic text-nowrap', 'Save page');

    save.type = 'submit';

    form.append(input, save);

    form.addEventListener('submit', async (event) => {

        event.preventDefault();

        if (!input.checkValidity()) {

            showMessage('message', `Please enter a page between 0 and ${pages}.`);

            return;

        }

        try {

            await api(`/api/loans/${loan.id}/progress`, {

                method: 'PATCH',

                body: JSON.stringify({ current_page: Number(input.value) }),

            });

            showMessage('message', 'Progress saved. Keep reading!', 'success');

            loadLoans();

        } catch (error) {

            showMessage('message', error.message);

        }

    });

    panel.append(form);

    panel.append(el('div', 'small text-lavender mt-auto', 'Bring the book to the desk to return it.'));

    col.append(panel);

    return col;
}
// A request that the librarian has not approved yet.
function pendingCard(loan) {

    const col = el('div', 'col-md-6 col-lg-4');

    const panel = el('div', 'magic-panel p-3 h-100');

    panel.append(el('div', 'card-title-magic', loan.title || 'Book #' + loan.book_id));

    panel.append(el('div', 'card-author', loan.author || ''));

    panel.append(el('span', 'badge badge-gold', 'Waiting for approval'));

    panel.append(el('div', 'small text-lavender mt-2', `Requested on ${formatDate(loan.borrowed_at)}`));

    col.append(panel);

    return col;
}
function historyRow(loan) {

    const row = el('tr');

    row.append(

        el('td', '', loan.title || 'Book #' + loan.book_id),

        el('td', '', formatDate(loan.borrowed_at)),

        el('td', '', loan.status === 'rejected' ? 'Request rejected' : formatDate(loan.returned_at)),

        el('td', '', Number(loan.fine) > 0 ? '£' + Number(loan.fine).toFixed(2) : '—'),

    );

    return row;
}
async function loadLoans() {

    const activeBox = document.getElementById('active-loans');

    const history = document.getElementById('history');

    try {

        const loans = asList(await api('/api/loans/my'));

        const active = loans.filter((loan) => loan.status === 'active');

        const pending = loans.filter((loan) => loan.status === 'pending');

        const returned = loans.filter((loan) => loan.status === 'returned' || loan.status === 'rejected');

        activeBox.replaceChildren();

        pending.forEach((loan) => activeBox.append(pendingCard(loan)));

        if (active.length === 0 && pending.length === 0) {

            const empty = el('p', 'text-lavender', 'No books yet. ');

            const link = el('a', '', 'Visit the shelves');

            link.href = '/#library';

            empty.append(link);

            activeBox.append(empty);

        } else {

            active.forEach((loan) => activeBox.append(loanCard(loan)));

        }

        history.replaceChildren();

        if (returned.length === 0) {

            const row = el('tr');

            row.append(el('td', 'text-lavender', 'Nothing returned yet.'));

            history.append(row);

        } else {

            returned.forEach((loan) => history.append(historyRow(loan)));

        }

    } catch (error) {

        showMessage('message', error.message);

    }
}
loadLoans();
