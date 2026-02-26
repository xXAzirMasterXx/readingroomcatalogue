const shelfSelect = document.getElementById("shelf");
const searchInput = document.getElementById("search");
const bookList = document.getElementById("bookList");
const countDiv = document.getElementById("count");

let books = [];

// Robust CSV parser: supports quotes + commas inside fields
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  // Normalize line endings
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1];

    if (c === '"' && inQuotes && next === '"') {
      // Escaped quote ""
      field += '"';
      i++;
      continue;
    }

    if (c === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (c === "," && !inQuotes) {
      row.push(field);
      field = "";
      continue;
    }

    if (c === "\n" && !inQuotes) {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }

    field += c;
  }

  // last field
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // First row is header
  const header = rows.shift() || [];
  // Find indices by header name (more reliable)
  const idxTitle = header.findIndex(h => h.replace("\uFEFF", "").trim() === "Book Title");
  const idxAuthor = header.findIndex(h => h.trim() === "Author");
  const idxShelf = header.findIndex(h => h.trim() === "Shelf");

  if (idxTitle === -1 || idxAuthor === -1 || idxShelf === -1) {
    throw new Error("CSV headers must include: Book Title, Author, Shelf");
  }

  return rows
    .filter(r => r.some(cell => (cell || "").trim() !== ""))
    .map(r => ({
      title: (r[idxTitle] ?? "").replace("\uFEFF", "").trim(),
      author: (r[idxAuthor] ?? "").trim(),
      shelf: (r[idxShelf] ?? "").trim()
    }))
    .filter(b => b.title || b.author || b.shelf);
}

function getUniqueShelves(data) {
  return [...new Set(data.map(b => b.shelf).filter(Boolean))].sort();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"
  }[s]));
}

function renderBooks() {
  const selectedShelf = shelfSelect.value;
  const query = searchInput.value.trim().toLowerCase();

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
      <strong>${escapeHtml(b.title)}</strong>
      <div class="author">${escapeHtml(b.author)}</div>
      <div class="shelf">Shelf: ${escapeHtml(b.shelf)}</div>
    </div>
  `).join("");

  // Update shareable URL params
  const url = new URL(window.location);
  if (selectedShelf) url.searchParams.set("shelf", selectedShelf);
  else url.searchParams.delete("shelf");

  if (query) url.searchParams.set("q", query);
  else url.searchParams.delete("q");

  history.replaceState({}, "", url);
}

async function init() {
  const response = await fetch("books.csv", { cache: "no-store" });
  const text = await response.text();
  books = parseCSV(text);

  const shelves = getUniqueShelves(books);

  shelfSelect.innerHTML =
    `<option value="">All Shelves</option>` +
    shelves.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");

  // Apply URL filters if present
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