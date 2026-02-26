const shelfSelect = document.getElementById("shelf");
const searchInput = document.getElementById("search");
const bookList = document.getElementById("bookList");
const countDiv = document.getElementById("count");

let books = [];

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const rows = lines.slice(1);

  return rows.map(line => {
    const cols = line.split(",");
    return {
      title: (cols[0] || "").replace("\uFEFF", "").trim(),
      author: (cols[1] || "").trim(),
      shelf: (cols[2] || "").trim()
    };
  });
}

function getUniqueShelves(data) {
  return [...new Set(data.map(b => b.shelf).filter(Boolean))].sort();
}

function renderBooks() {
  const selectedShelf = shelfSelect.value;
  const query = searchInput.value.toLowerCase();

  const filtered = books.filter(b => {
    const matchShelf = !selectedShelf || b.shelf === selectedShelf;
    const matchSearch =
      !query ||
      b.title.toLowerCase().includes(query) ||
      b.author.toLowerCase().includes(query);

    return matchShelf && matchSearch;
  });

  countDiv.textContent = `${filtered.length} book(s) found`;

  bookList.innerHTML = filtered.map(b => `
    <div class="book">
      <strong>${b.title}</strong>
      <div class="author">${b.author}</div>
      <div class="shelf">Shelf: ${b.shelf}</div>
    </div>
  `).join("");

  const url = new URL(window.location);
  if (selectedShelf) url.searchParams.set("shelf", selectedShelf);
  else url.searchParams.delete("shelf");

  if (query) url.searchParams.set("q", query);
  else url.searchParams.delete("q");

  history.replaceState({}, "", url);
}

async function init() {
  const response = await fetch("books.csv");
  const text = await response.text();
  books = parseCSV(text);

  const shelves = getUniqueShelves(books);

  shelfSelect.innerHTML =
    `<option value="">All Shelves</option>` +
    shelves.map(s => `<option value="${s}">${s}</option>`).join("");

  const url = new URL(window.location);
  const shelfParam = url.searchParams.get("shelf");
  const qParam = url.searchParams.get("q");

  if (shelfParam) shelfSelect.value = shelfParam;
  if (qParam) searchInput.value = qParam;

  renderBooks();

  shelfSelect.addEventListener("change", renderBooks);
  searchInput.addEventListener("input", renderBooks);
}

init();
