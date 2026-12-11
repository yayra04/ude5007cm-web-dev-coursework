// Only librarians can use this page.
if (!getUser() || getUser().role !== 'librarian') {
  window.location.href = '/';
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

loadShelfOptions();