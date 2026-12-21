const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const inquiryPanel = document.getElementById("inquiryPanel");
const inquiryTitle = document.getElementById("inquiryTitle");
const inquiryDraft = document.getElementById("inquiryDraft");
const copyStatus = document.getElementById("copyStatus");

let currentCategory = "all";
let currentKeyword = "";
let draftRevision = 0;
let activeDraftButton = null;

const categoryMap = {
  all: "全部",
  full: "全罩",
  open: "3/4",
  offroad: "越野",
  retro: "復古"
};

function clearDraft(restoreFocus = false) {
  draftRevision++;
  inquiryPanel.hidden = true;
  inquiryTitle.textContent = "詢價草稿";
  inquiryDraft.value = "";
  copyStatus.textContent = "";
  const previousButton = activeDraftButton;
  activeDraftButton = null;
  if (restoreFocus && previousButton) previousButton.focus();
}

function openDraft(productName, button) {
  draftRevision++;
  activeDraftButton = button;
  inquiryTitle.textContent = "詢價草稿：" + productName;
  inquiryDraft.value = "您好，我想詢問 " + productName +
    " 的確切型號／版本、尺寸、台灣檢驗標識、現貨及價格，謝謝。";
  copyStatus.textContent = "";
  inquiryPanel.hidden = false;
  inquiryDraft.focus();
}

function selectDraft() {
  if (inquiryPanel.hidden) return;
  inquiryDraft.focus();
  inquiryDraft.select();
  inquiryDraft.setSelectionRange(0, inquiryDraft.value.length);
  copyStatus.textContent = "已嘗試選取全文；可長按文字手動複製。";
}

async function copyDraft() {
  if (inquiryPanel.hidden) return;
  if (!inquiryDraft.value.trim()) {
    copyStatus.textContent = "草稿是空白，請先輸入詢價內容。";
    inquiryDraft.focus();
    return;
  }
  const revision = ++draftRevision;
  const text = inquiryDraft.value;
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      throw new Error("Clipboard unavailable");
    }
    await navigator.clipboard.writeText(text);
    if (revision === draftRevision && inquiryDraft.value === text && !inquiryPanel.hidden) {
      copyStatus.textContent = "已複製草稿；尚未發送。";
    }
  } catch {
    if (revision !== draftRevision || inquiryDraft.value !== text || inquiryPanel.hidden) return;
    selectDraft();
    copyStatus.textContent = "無法自動複製，請長按或選取全文後手動複製。";
  }
}

document.getElementById("copyDraftBtn").addEventListener("click", copyDraft);
document.getElementById("selectDraftBtn").addEventListener("click", selectDraft);
document.getElementById("closeDraftBtn").addEventListener("click", () => clearDraft(true));
inquiryDraft.addEventListener("input", () => {
  draftRevision++;
  copyStatus.textContent = "";
});

searchInput.addEventListener("input", (e) => {
  currentKeyword = e.target.value.trim().toLowerCase();
  clearDraft();
  renderProducts();
});

function setCategory(category, btn) {
  currentCategory = category;
  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.classList.remove("active");
    button.setAttribute("aria-pressed", "false");
  });
  if (btn) {
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");
  }
  clearDraft();
  renderProducts();
}

function resetFilters() {
  searchInput.value = "";
  currentKeyword = "";
  const allButton = document.querySelectorAll(".filter-btn")[0];
  setCategory("all", allButton);
  allButton.focus();
}

function getFilteredProducts() {
  return products.filter((product) => {
    const name = (product.name || "").toLowerCase();
    const description = (product.description || "").toLowerCase();
    const category = product.category || "";
    const categoryLabel = categoryMap[category] || "";
    return (currentCategory === "all" || category === currentCategory) &&
      (currentKeyword === "" || name.includes(currentKeyword) ||
       description.includes(currentKeyword) || categoryLabel.toLowerCase().includes(currentKeyword));
  });
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderProducts() {
  productGrid.replaceChildren();
  const filteredProducts = getFilteredProducts();
  if (filteredProducts.length === 0) {
    const empty = node("div", "empty-products");
    empty.appendChild(node("p", "", "找不到符合條件的示例商品。"));
    const reset = node("button", "draft-secondary", "清除搜尋與分類");
    reset.type = "button";
    reset.addEventListener("click", resetFilters);
    empty.appendChild(reset);
    productGrid.appendChild(empty);
    return;
  }

  for (const product of filteredProducts) {
    const name = product.name || "未命名商品";
    const card = node("article", "product-card");
    const media = node("div", "product-media");
    const img = node("img", "product-img");
    img.src = product.image || "";
    img.alt = name + "（示意圖）";
    media.appendChild(img);
    card.appendChild(media);

    const body = node("div", "product-body");
    body.appendChild(node("span", "product-category", categoryMap[product.category] || "安全帽"));
    body.appendChild(node("h3", "product-name", name));
    body.appendChild(node("p", "product-desc", product.description || ""));
    body.appendChild(node("p", "price",
      product.price !== undefined && product.price !== null ? "示例 NT$ " + product.price : "價格待核實"));
    body.appendChild(node("p", "sample-note", "示意圖、型號版本、價格與庫存均未核實。"));
    const button = node("button", "line-btn", "建立詢價草稿");
    button.type = "button";
    button.setAttribute("aria-label", "建立 " + name + " 詢價草稿");
    button.addEventListener("click", () => openDraft(name, button));
    body.appendChild(button);
    card.appendChild(body);
    productGrid.appendChild(card);
  }
}

document.querySelectorAll(".filter-btn").forEach((button, index) => {
  button.setAttribute("aria-pressed", String(index === 0));
});
renderProducts();
