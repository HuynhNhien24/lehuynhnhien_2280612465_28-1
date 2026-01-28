// Tác giả: Lê Huỳnh Nhiên

class Product {
  constructor({ id, title, slug, price, description, categoryName, imageUrl }) {
    this.id = id;
    this.title = title;
    this.slug = slug;
    this.price = price;
    this.description = description;
    this.categoryName = categoryName;
    this.imageUrl = imageUrl;
  }

  static fromApiJson(p) {
    const img = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : "";
    return new Product({
      id: p.id,
      title: p.title,
      slug: p.slug ?? "",
      price: p.price,
      description: p.description,
      categoryName: p.category?.name ?? "Unknown",
      imageUrl: img,
    });
  }
}

const API_URL = "https://api.escuelajs.co/api/v1/products";
const FALLBACK_IMG = "https://placehold.co/600x400?text=No+Image";

const els = {
  grid: document.getElementById("grid"),
  status: document.getElementById("statusText"),
  btnLocal: document.getElementById("btnUseLocal"),
  btnApi: document.getElementById("btnFetchApi"),
  modal: document.getElementById("modal"),
  modalImg: document.getElementById("modalImg"),
  modalId: document.getElementById("modalId"),
  modalTitle: document.getElementById("modalTitle"),
  modalSlug: document.getElementById("modalSlug"),
  modalPrice: document.getElementById("modalPrice"),
  modalCategory: document.getElementById("modalCategory"),
  modalDesc: document.getElementById("modalDesc"),
};

function setStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("error", isError);
}

function formatPriceUSD(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function render(products) {
  if (!products || products.length === 0) {
    els.grid.innerHTML = "";
    setStatus("Không có dữ liệu để hiển thị.", true);
    return;
  }

  els.grid.innerHTML = products
    .map((p) => {
      const img = p.imageUrl || FALLBACK_IMG;
      return `
        <div class="tr">
          <div class="td--id"><span class="badge">${escapeHtml(p.id)}</span></div>
          <div class="td--title titleCell">${escapeHtml(p.title)}</div>
          <div class="td--slug slug">${escapeHtml(p.slug)}</div>
          <div class="td--price priceCell">${escapeHtml(formatPriceUSD(p.price))}</div>
          <div class="td--desc descCell">${escapeHtml(p.description)}</div>
          <div class="td--cat catCell">${escapeHtml(p.categoryName)}</div>
          <div class="td--img">
            <button
              class="thumbBtn"
              type="button"
              data-open="1"
              data-id="${escapeHtml(p.id)}"
              data-title="${escapeHtml(p.title)}"
              data-slug="${escapeHtml(p.slug)}"
              data-price="${escapeHtml(formatPriceUSD(p.price))}"
              data-category="${escapeHtml(p.categoryName)}"
              data-desc="${escapeHtml(p.description)}"
              data-img="${escapeHtml(img)}"
              aria-label="Xem ảnh và thông tin sản phẩm"
            >
              <img class="thumbSm" src="${escapeHtml(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" />
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function convertJsonToObjects(jsonArray) {
  return (jsonArray ?? []).map(Product.fromApiJson);
}

function openModalFromDataset(ds) {
  els.modalImg.src = ds.img || FALLBACK_IMG;
  els.modalImg.alt = ds.title || "";
  els.modalId.textContent = ds.id || "";
  els.modalTitle.textContent = ds.title || "";
  els.modalSlug.textContent = ds.slug || "";
  els.modalPrice.textContent = ds.price || "";
  els.modalCategory.textContent = ds.category || "";
  els.modalDesc.textContent = ds.desc || "";

  els.modal.classList.add("is-open");
  els.modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  els.modal.classList.remove("is-open");
  els.modal.setAttribute("aria-hidden", "true");
  els.modalImg.src = "";
}

async function loadFromApi() {
  setStatus("Đang fetch từ API...");
  const res = await fetch(API_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const objects = convertJsonToObjects(data);
  render(objects);
  setStatus(`Đã fetch API: ${objects.length} sản phẩm.`);
}

function loadFromLocal() {
  const data = window.PRODUCTS_JSON ?? [];
  const objects = convertJsonToObjects(data);
  render(objects);
  setStatus(`Đang dùng data local: ${objects.length} sản phẩm.`);
}

els.btnLocal.addEventListener("click", () => loadFromLocal());
els.btnApi.addEventListener("click", async () => {
  try {
    await loadFromApi();
  } catch (e) {
    console.error(e);
    setStatus("Fetch API lỗi. Đã fallback sang data local.", true);
    loadFromLocal();
  }
});

// Event delegation: open modal
document.addEventListener("click", (e) => {
  const openBtn = e.target?.closest?.("[data-open='1']");
  if (openBtn) {
    openModalFromDataset(openBtn.dataset);
    return;
  }
  const closeBtn = e.target?.closest?.("[data-close='1']");
  if (closeBtn) closeModal();
});

// Auto fallback khi ảnh lỗi (thumbnail + modal)
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.fallbackApplied === "1") return;
    img.dataset.fallbackApplied = "1";
    img.src = FALLBACK_IMG;
  },
  true
);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && els.modal.classList.contains("is-open")) closeModal();
});

// Auto load: local trước (nhanh, chắc chắn) - có thể bấm nút để fetch API
loadFromLocal();

