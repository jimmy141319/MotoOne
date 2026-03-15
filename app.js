const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");

let currentCategory = "all";
let currentKeyword = "";

// 類型中文名稱
const categoryMap = {
  all: "全部",
  full: "全罩",
  open: "3/4",
  offroad: "越野",
  retro: "復古"
};

// 初始化
renderProducts(products);

// 搜尋事件
searchInput.addEventListener("input", (e) => {
  currentKeyword = e.target.value.trim().toLowerCase();
  renderProducts(products);
});

// 分類切換
function setCategory(category, btn) {
  currentCategory = category;

  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.classList.remove("active");
  });

  if (btn) {
    btn.classList.add("active");
  }

  renderProducts(products);
}

// 過濾商品
function getFilteredProducts() {
  return products.filter((product) => {
    const name = (product.name || "").toLowerCase();
    const description = (product.description || "").toLowerCase();
    const category = product.category || "";
    const categoryLabel = categoryMap[category] || "";

    const matchCategory =
      currentCategory === "all" || category === currentCategory;

    const matchKeyword =
      currentKeyword === "" ||
      name.includes(currentKeyword) ||
      description.includes(currentKeyword) ||
      categoryLabel.toLowerCase().includes(currentKeyword);

    return matchCategory && matchKeyword;
  });
}

// 渲染商品
function renderProducts(productList) {
  const filteredProducts = getFilteredProducts();

  productGrid.innerHTML = "";

  if (filteredProducts.length === 0) {
    productGrid.innerHTML = `
      <div style="
        grid-column: 1 / -1;
        background: #0c1655;
        border-radius: 24px;
        padding: 32px 24px;
        text-align: center;
        color: #d7deff;
        font-size: 18px;
      ">
        找不到符合條件的商品，請換個關鍵字試試看。
      </div>
    `;
    return;
  }

  filteredProducts.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";

    const categoryLabel = categoryMap[product.category] || "安全帽";
    const productName = product.name || "未命名商品";
    const productDesc =
      product.description || "歡迎 LINE 詢問現貨、尺寸與價格。";
    const productPrice =
      product.price !== undefined && product.price !== null
        ? `NT$ ${product.price}`
        : "價格請詢問";
    const productImage = product.image || "";
    const lineMessage = encodeURIComponent(
      `你好，我想詢問 ${productName} 的現貨、尺寸與價格。`
    );
    const lineLink = `https://line.me/R/ti/p/~jimmy141319`;

    card.innerHTML = `
      <div class="product-media">
        <img src="${productImage}" alt="${productName}" class="product-img">
      </div>
      <div class="product-body">
        <span class="product-category">${categoryLabel}</span>
        <h3 class="product-name">${productName}</h3>
        <p class="product-desc">${productDesc}</p>
        <p class="price">${productPrice}</p>
        <a
          href="${lineLink}"
          target="_blank"
          rel="noopener"
          class="line-btn"
          aria-label="用 LINE 詢問 ${productName}"
        >
          LINE 詢問
        </a>
      </div>
    `;

    productGrid.appendChild(card);
  });
}
