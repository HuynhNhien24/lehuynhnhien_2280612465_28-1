// Tác giả: Lê Huỳnh Nhiên

class Product {
  constructor({ id, title, slug, price, description, categoryName, imageUrl, isDeleted = false }) {
    this.id = id;
    this.title = title;
    this.slug = slug;
    this.price = price;
    this.description = description;
    this.categoryName = categoryName;
    this.imageUrl = imageUrl;
    this.isDeleted = isDeleted;
  }

  static fromApiJson(p) {
    const img = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : "";
    return new Product({
      id: String(p.id),
      title: p.title,
      slug: p.slug ?? "",
      price: p.price,
      description: p.description,
      categoryName: p.category?.name ?? "Unknown",
      imageUrl: img,
      isDeleted: Boolean(p.isDeleted),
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
  formMode: document.getElementById("formMode"),
  postForm: document.getElementById("postForm"),
  postId: document.getElementById("postId"),
  postTitle: document.getElementById("postTitle"),
  postSlug: document.getElementById("postSlug"),
  postPrice: document.getElementById("postPrice"),
  postCategory: document.getElementById("postCategory"),
  postImage: document.getElementById("postImage"),
  postDesc: document.getElementById("postDesc"),
  btnResetForm: document.getElementById("btnResetForm"),
  modal: document.getElementById("modal"),
  modalImg: document.getElementById("modalImg"),
  modalId: document.getElementById("modalId"),
  modalTitle: document.getElementById("modalTitle"),
  modalSlug: document.getElementById("modalSlug"),
  modalPrice: document.getElementById("modalPrice"),
  modalCategory: document.getElementById("modalCategory"),
  modalDesc: document.getElementById("modalDesc"),
  commentsCount: document.getElementById("commentsCount"),
  commentsList: document.getElementById("commentsList"),
  commentForm: document.getElementById("commentForm"),
  commentId: document.getElementById("commentId"),
  commentAuthor: document.getElementById("commentAuthor"),
  commentContent: document.getElementById("commentContent"),
  btnResetComment: document.getElementById("btnResetComment"),
};

let posts = [];
let commentsByPostId = {};
let currentPostId = null;

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function getMaxId(list) {
  return list.reduce((max, item) => {
    const n = Number(item.id);
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
}

function setFormMode(mode) {
  els.formMode.textContent = mode === "edit" ? "Edit" : "Create";
  els.formMode.classList.toggle("badge--ghost", true);
}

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
      const deletedClass = p.isDeleted ? "row--deleted" : "";
      const textClass = p.isDeleted ? "is-deleted" : "";
      const deleteDisabled = p.isDeleted ? "disabled" : "";
      return `
        <div class="tr ${deletedClass}">
          <div class="td--id"><span class="badge ${textClass}">${escapeHtml(p.id)}</span></div>
          <div class="td--title titleCell ${textClass}">${escapeHtml(p.title)}</div>
          <div class="td--slug slug ${textClass}">${escapeHtml(p.slug)}</div>
          <div class="td--price priceCell ${textClass}">${escapeHtml(formatPriceUSD(p.price))}</div>
          <div class="td--desc descCell ${textClass}">${escapeHtml(p.description)}</div>
          <div class="td--cat catCell ${textClass}">${escapeHtml(p.categoryName)}</div>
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
          <div class="td--actions actionsCell">
            <button class="btn btn--ghost btn--xs" type="button" data-action="edit" data-id="${escapeHtml(p.id)}">Edit</button>
            <button class="btn btn--danger btn--xs" type="button" data-action="delete" data-id="${escapeHtml(p.id)}" ${deleteDisabled}>Delete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function convertJsonToObjects(jsonArray) {
  return (jsonArray ?? []).map(Product.fromApiJson);
}

function setFormValues(post) {
  els.postId.value = post?.id ?? "";
  els.postTitle.value = post?.title ?? "";
  els.postSlug.value = post?.slug ?? "";
  els.postPrice.value = post?.price ?? "";
  els.postCategory.value = post?.categoryName ?? "";
  els.postImage.value = post?.imageUrl ?? "";
  els.postDesc.value = post?.description ?? "";
}

function resetPostForm() {
  setFormValues(null);
  setFormMode("create");
}

function upsertPostFromForm() {
  const title = els.postTitle.value.trim();
  const slug = els.postSlug.value.trim();
  const price = toNumber(els.postPrice.value);
  const categoryName = els.postCategory.value.trim();
  const imageUrl = els.postImage.value.trim();
  const description = els.postDesc.value.trim();
  const id = els.postId.value.trim();

  if (!title || !categoryName || !description) return false;

  if (id) {
    const existing = posts.find((p) => p.id === id);
    if (!existing) return false;
    existing.title = title;
    existing.slug = slug;
    existing.price = price;
    existing.categoryName = categoryName;
    existing.imageUrl = imageUrl;
    existing.description = description;
    render(posts);
    setStatus(`Đã cập nhật post ${id}.`);
    return true;
  }

  const nextId = String(getMaxId(posts) + 1);
  posts.unshift(
    new Product({
      id: nextId,
      title,
      slug,
      price,
      description,
      categoryName,
      imageUrl,
      isDeleted: false,
    })
  );
  render(posts);
  setStatus(`Đã tạo post ${nextId}.`);
  return true;
}

function openModalFromDataset(ds) {
  currentPostId = ds.id || null;
  els.modalImg.src = ds.img || FALLBACK_IMG;
  els.modalImg.alt = ds.title || "";
  els.modalId.textContent = ds.id || "";
  els.modalTitle.textContent = ds.title || "";
  els.modalSlug.textContent = ds.slug || "";
  els.modalPrice.textContent = ds.price || "";
  els.modalCategory.textContent = ds.category || "";
  els.modalDesc.textContent = ds.desc || "";

  resetCommentForm();
  renderComments(currentPostId);

  els.modal.classList.add("is-open");
  els.modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  els.modal.classList.remove("is-open");
  els.modal.setAttribute("aria-hidden", "true");
  els.modalImg.src = "";
  resetCommentForm();
  currentPostId = null;
}

async function loadFromApi() {
  setStatus("Đang fetch từ API...");
  const res = await fetch(API_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  posts = convertJsonToObjects(data);
  render(posts);
  setStatus(`Đã fetch API: ${posts.length} sản phẩm.`);
}

function loadFromLocal() {
  const data = window.PRODUCTS_JSON ?? [];
  posts = convertJsonToObjects(data);
  render(posts);
  setStatus(`Đang dùng data local: ${posts.length} sản phẩm.`);
}

function ensureCommentList(postId) {
  if (!postId) return [];
  if (!commentsByPostId[postId]) commentsByPostId[postId] = [];
  return commentsByPostId[postId];
}

function renderComments(postId) {
  const list = ensureCommentList(postId);
  els.commentsCount.textContent = String(list.length);
  if (!list.length) {
    els.commentsList.innerHTML = "<div class=\"status\">Chưa có comment.</div>";
    return;
  }
  els.commentsList.innerHTML = list
    .map((c) => {
      return `
        <div class="comment">
          <div class="comment__meta">
            <span>${escapeHtml(c.author)}</span>
            <span>#${escapeHtml(c.id)}</span>
          </div>
          <p class="comment__content">${escapeHtml(c.content)}</p>
          <div class="comment__actions">
            <button class="btn btn--ghost btn--xs" type="button" data-comment-action="edit" data-id="${escapeHtml(c.id)}">Edit</button>
            <button class="btn btn--danger btn--xs" type="button" data-comment-action="delete" data-id="${escapeHtml(c.id)}">Delete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function resetCommentForm() {
  els.commentId.value = "";
  els.commentAuthor.value = "";
  els.commentContent.value = "";
}

function upsertCommentFromForm() {
  if (!currentPostId) return false;
  const author = els.commentAuthor.value.trim();
  const content = els.commentContent.value.trim();
  if (!author || !content) return false;
  const list = ensureCommentList(currentPostId);
  const id = els.commentId.value.trim();
  if (id) {
    const existing = list.find((c) => c.id === id);
    if (!existing) return false;
    existing.author = author;
    existing.content = content;
    renderComments(currentPostId);
    return true;
  }
  const nextId = String(getMaxId(list) + 1);
  list.unshift({ id: nextId, postId: currentPostId, author, content });
  renderComments(currentPostId);
  return true;
}

els.btnLocal.addEventListener("click", () => {
  loadFromLocal();
  resetPostForm();
});
els.btnApi.addEventListener("click", async () => {
  try {
    await loadFromApi();
  } catch (e) {
    console.error(e);
    setStatus("Fetch API lỗi. Đã fallback sang data local.", true);
    loadFromLocal();
  }
  resetPostForm();
});

els.postForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (upsertPostFromForm()) {
    resetPostForm();
  }
});

els.btnResetForm.addEventListener("click", () => resetPostForm());

els.commentForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (upsertCommentFromForm()) {
    resetCommentForm();
  }
});

els.btnResetComment.addEventListener("click", () => resetCommentForm());

// Event delegation: open modal
document.addEventListener("click", (e) => {
  const openBtn = e.target?.closest?.("[data-open='1']");
  if (openBtn) {
    openModalFromDataset(openBtn.dataset);
    return;
  }
  const closeBtn = e.target?.closest?.("[data-close='1']");
  if (closeBtn) closeModal();

  const actionBtn = e.target?.closest?.("[data-action]");
  if (actionBtn) {
    const id = actionBtn.dataset.id;
    const action = actionBtn.dataset.action;
    const post = posts.find((p) => p.id === id);
    if (!post) return;
    if (action === "edit") {
      setFormValues(post);
      setFormMode("edit");
      return;
    }
    if (action === "delete") {
      post.isDeleted = true;
      render(posts);
      setStatus(`Đã xoá mềm post ${id}.`);
      return;
    }
  }

  const commentActionBtn = e.target?.closest?.("[data-comment-action]");
  if (commentActionBtn && currentPostId) {
    const id = commentActionBtn.dataset.id;
    const action = commentActionBtn.dataset.commentAction;
    const list = ensureCommentList(currentPostId);
    const comment = list.find((c) => c.id === id);
    if (!comment) return;
    if (action === "edit") {
      els.commentId.value = comment.id;
      els.commentAuthor.value = comment.author;
      els.commentContent.value = comment.content;
      return;
    }
    if (action === "delete") {
      commentsByPostId[currentPostId] = list.filter((c) => c.id !== id);
      renderComments(currentPostId);
      return;
    }
  }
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
resetPostForm();

