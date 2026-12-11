// Only librarians can use this page.
if (!getUser() || getUser().role !== 'librarian') {

  window.location.href = '/';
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
// A small button that calls our API and then reloads the page data.
function actionButton(text, className, path, doneMessage) {

  const button = el('button', 'btn btn-sm ' + className, text);

  button.type = 'button';

  button.addEventListener('click', async () => {

    try {

      await api(path, { method: 'POST' });

      showMessage('message', doneMessage, 'success');

      loadDesk();

    } catch (error) {

      showMessage('message', error.message);

    }

  });

  return button;
}
function emptyRow(tbody, columns, text) {

  const row = el('tr');

  const cell = el('td', 'text-lavender', text);

  cell.colSpan = columns;

  row.append(cell);

  tbody.append(row);
}
// Fill the shelf list in the form with shelves from the database.
async function loadShelfOptions() {

  const shelves = await api('/api/shelves');

  const select = document.getElementById('shelf');

  shelves.forEach((shelf) => {

    const option = document.createElement('option');

    option.value = shelf.id;

    option.textContent = shelf.name;

    select.append(option);

  });
}
// Requests: the librarian approves (gives the book out) or rejects.
function drawRequests(requests) {

  const tbody = document.getElementById('requests');

  tbody.replaceChildren();

  if (requests.length === 0) return emptyRow(tbody, 4, 'No new requests.');

  requests.forEach((loan) => {

    const row = el('tr');

    const buttons = el('td', 'text-end text-nowrap');

    buttons.append(

      actionButton('Approve', 'btn-magic me-2', `/api/loans/${loan.id}/approve`, `"${loan.title}" given to ${loan.reader}.`),

      actionButton('Reject', 'btn-outline-light', `/api/loans/${loan.id}/reject`, 'Request rejected.'),

    );

    row.append(el('td', '', loan.reader), el('td', '', loan.title), el('td', '', formatDate(loan.borrowed_at)), buttons);

    tbody.append(row);

  });
}
// Who has which book: overdue loans are shown in red.
function drawLoans(loans) {

  const tbody = document.getElementById('loans');

  tbody.replaceChildren();

  if (loans.length === 0) return emptyRow(tbody, 5, 'No books on loan.');

  loans.forEach((loan) => {

    const row = el('tr', loan.overdue ? 'overdue-row' : '');

    const due = el('td', '', formatDate(loan.due_date) + (loan.overdue ? ` (late, fine £${loan.fine.toFixed(2)})` : ''));

    const buttons = el('td', 'text-end');

    buttons.append(actionButton('Mark returned', 'btn-outline-light', `/api/loans/${loan.id}/return`, `"${loan.title}" is back on the shelf.`));

    row.append(el('td', '', loan.reader), el('td', '', loan.title), el('td', '', formatDate(loan.borrowed_at)), due, buttons);

    tbody.append(row);

  });
}
// Books with no free copies: the library may need to order more.
function drawToOrder(books) {

  const list = document.getElementById('to-order');

  list.replaceChildren();

  const empty = books.filter((book) => book.available_copies === 0);

  if (empty.length === 0) {

    list.append(el('li', 'text-lavender', 'Every book has a free copy.'));

    return;

  }

  empty.forEach((book) => list.append(el('li', '', `${book.title} by ${book.author} (${book.total_copies === 1 ? 'the only copy is' : `all ${book.total_copies} copies are`} out)`)));
}
async function loadDesk() {

  try {

    const [requests, loans, books] = await Promise.all([

      api('/api/loans/requests'), api('/api/loans'), api('/api/books'),

    ]);

    document.getElementById('stat-books').textContent = books.length;

    document.getElementById('stat-requests').textContent = requests.length;

    document.getElementById('stat-loans').textContent = loans.length;

    document.getElementById('stat-overdue').textContent = loans.filter((loan) => loan.overdue).length;

    drawRequests(requests);

    drawLoans(loans);

    drawToOrder(books);

  } catch (error) {

    showMessage('message', error.message);

  }
}
// Add a new book (client-side validation first, the server checks again).
document.getElementById('book-form').addEventListener('submit', async (event) => {

  event.preventDefault();

  const form = event.target;

  form.classList.add('was-validated');

  if (!form.checkValidity()) return;

  const copies = Number(document.getElementById('copies').value);

  try {

    await api('/api/books', {

      method: 'POST',

      body: JSON.stringify({

        title: document.getElementById('title').value.trim(),

        author: document.getElementById('author').value.trim(),

        pages: Number(document.getElementById('pages').value),

        shelf_id: Number(document.getElementById('shelf').value),

        total_copies: copies,

        available_copies: copies,

      }),

    });

    showMessage('message', 'The book is on the shelf now.', 'success');

    form.reset();

    form.classList.remove('was-validated');

    loadDesk();

    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (error) {

    showMessage('message', error.message);

  }
});
loadShelfOptions();
loadDesk();
