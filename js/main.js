// ========================== main.js ==========================

// ===== 1 Toast Notification =====
function showToast(message, type = "success") {
  const toastEl = document.getElementById("toastMsg");
  const toastBody = document.getElementById("toastBody");

  toastEl.className = "toast align-items-center text-white border-0";
  toastEl.classList.add(
    type === "success" ? "bg-success" :
    type === "danger" ? "bg-danger" :
    "bg-info"
  );

  toastBody.textContent = message;

  const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
  toast.show();
}

// ===== 2 Fetch Products =====
async function fetchProducts() {
  try {
    const res = await fetch("http://localhost:3000/products");
    if (!res.ok) throw new Error("Fetch failed");
    return await res.json();
  } catch (err) {
    console.error(err);
    showToast("Failed to load products", "danger");
    return [];
  }
}

// ===== 3 Add Product =====
async function addProduct(product) {
  try {
    const res = await fetch("http://localhost:3000/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(product)
    });
    return await res.json();
  } catch (err) {
    showToast("Failed to add product", "danger");
    return null;
  }
}

// ===== 4 Image Helper (Handles file upload as path, or URL input) =====
function getImageSrc(fileInput, urlInput) {
  if (fileInput.files && fileInput.files[0]) {
    const fileName = fileInput.files[0].name;
    return Promise.resolve("./images/" + fileName);
  }
  // Otherwise, use the URL/path from the text input
  return Promise.resolve(urlInput.value.trim() || "./images/default.svg");
}

// ===== 5 Fetch Orders (New) =====
async function fetchOrders() {
  try {
    const res = await fetch("http://localhost:3000/orders");
    if (!res.ok) throw new Error("Fetch failed");
    return await res.json();
  } catch (err) {
    console.error(err);
    showToast("Failed to load orders", "danger");
    return [];
  }
}


// ===== 6 Edit Product =====
async function editProduct(id, updatedProduct) {
  try {
    const res = await fetch(`http://localhost:3000/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedProduct)
    });
    return await res.json();
  } catch (err) {
    showToast("Failed to edit product", "danger");
    return null;
  }
}

// ===== 7 Delete Product =====
async function deleteProduct(id) {
  try {
    const res = await fetch(`http://localhost:3000/products/${id}`, {
      method: "DELETE"
    });
    return res.ok;
  } catch (err) {
    showToast("Failed to delete product", "danger");
    return false;
  }
}

// ===== 8 Add Order (New) =====
async function addOrder(order) {
  try {
    const res = await fetch("http://localhost:3000/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order)
    });
    return await res.json();
  } catch (err) {
    showToast("Failed to save order", "danger");
    return null;
  }
}

// ========================== DOMContentLoaded ==========================
document.addEventListener("DOMContentLoaded", async () => {

  // ===== Elements =====
  const loginWrapper = document.querySelector(".wrapper");
  const loginBtnForm = loginWrapper.querySelector(".btn-primary");
  const addProductBtn = document.getElementById("addProductBtn");
  const userRoleSpan = document.getElementById("userRole");
  const profileMenu = document.getElementById("profileMenu");

  const productsGrid = document.getElementById("productsGrid");
  const categoryFilter = document.getElementById("categoryFilter");

  const cartIcon = document.querySelector(".bx-shopping-bag");
  const cartModal = new bootstrap.Modal(document.getElementById("cartModal"));
  const cartItemsList = document.getElementById("cartItems");
  const cartTotalSpan = document.getElementById("cartTotal");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const addProductForm = document.getElementById("addProductForm");
  const closeBtn = document.querySelector(".close-form");

  let cart = []; 
  let allProducts = [];

  addProductBtn.style.display = "none";

  // ========================== Render Products ==========================
function renderProducts(products) {
  productsGrid.innerHTML = "";

  products.forEach(product => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.category = product.category;

    // Check if admin to show edit/delete buttons
    const isAdmin = localStorage.getItem("role") === "admin";
    const adminButtons = isAdmin ? `
      <div class="admin-actions mt-2 d-flex justify-content-center gap-2">
        <button class="btn btn-sm btn-warning edit-btn" data-id="${product.id}">Edit</button>
        <button class="btn btn-sm btn-danger delete-btn" data-id="${product.id}">Delete</button>
      </div>
    ` : "";

    card.innerHTML = `
      <div class="card-img">
        <img src="${product.image}" alt="${product.name}">
      </div>
      <div class="card-body">
        <h5>${product.name}</h5>
        <p class="price">PKR ${product.price}</p>
        <button class="btn-add-cart">Add to Cart</button>
        ${adminButtons}
      </div>
    `;

    productsGrid.appendChild(card);
  });

  attachCartButtons();
  attachAdminButtons(); 
}

  // ========================== Cart ==========================
  function attachCartButtons() {
    document.querySelectorAll(".btn-add-cart").forEach(btn => {
      btn.onclick = () => {
        const role = localStorage.getItem("role");
        if (!role) {
          showToast("Please sign in to add items", "info");
          return;
        }

        const card = btn.closest(".card");
        const name = card.querySelector("h5").innerText;
        const priceText = card.querySelector(".price").innerText;
        const price = parseFloat(priceText.replace(/[^\d]/g, ""));

        // Check if item already in cart
        const existingItem = cart.find(item => item.name === name);
        if (existingItem) {
          existingItem.quantity += 1;
        } else {
          cart.push({ name, price, quantity: 1 });
        }

        updateCartUI();
        renderCart();
        showToast(`${name} added to cart`, "success");
      };
    });
  }

  // ========================== Admin Actions ==========================
function attachAdminButtons() {
  // Edit Button
  document.querySelectorAll(".edit-btn").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const product = allProducts.find(p => p.id == id);
      if (!product) return;

      // Pre-fill the add product modal
      document.getElementById("productName").value = product.name;
      document.getElementById("productCategory").value = product.category;
      document.getElementById("productPrice").value = product.price;
      document.getElementById("productImageUrl").value = product.image; // Assuming URL input

      // Store the ID for editing 
      document.getElementById("addProductForm").dataset.editId = id;

      // Open the modal
      const modal = new bootstrap.Modal(document.getElementById("addProductModal"));
      modal.show();
    };
  });

  // Delete Button
  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm("Are you sure you want to delete this product?")) {
        const success = await deleteProduct(id);
        if (success) {
          allProducts = allProducts.filter(p => p.id != id);
          renderProducts(allProducts);
          showToast("Product deleted", "success");
        }
      }
    };
  });
}

  function updateCartUI() {
    const cartCount = document.getElementById("cartCount");
    if (!cartCount) return;

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (!localStorage.getItem("role") || totalItems === 0) {
      cartCount.style.display = "none";
    } else {
      cartCount.style.display = "inline-block";
      cartCount.textContent = totalItems;
    }
  }

  function renderCart() {
    cartItemsList.innerHTML = "";
    let total = 0;

    cart.forEach((item, i) => {
      const itemTotal = item.price * item.quantity;
      total += itemTotal;

      const li = document.createElement("li");
      li.className = "list-group-item d-flex justify-content-between align-items-center";
      li.innerHTML = `
        <span>${item.name} (x${item.quantity}) - PKR ${item.price} each</span>
        <button class="btn btn-sm btn-danger remove-item" data-i="${i}">Remove</button>
      `;
      cartItemsList.appendChild(li);
    });

    cartTotalSpan.textContent = `PKR ${total}`;
  }

  cartItemsList.onclick = e => {
    if (e.target.classList.contains("remove-item")) {
      const i = e.target.dataset.i;
      cart[i].quantity -= 1;
      if (cart[i].quantity <= 0) {
        cart.splice(i, 1);
      }
      updateCartUI();
      renderCart();
    }
  };

  cartIcon.onclick = () => {
    renderCart();
    cartModal.show();
  };

  checkoutBtn.onclick = () => {
    if (!cart.length) {
      showToast("Cart is empty", "info");
      return;
    }
    cartModal.hide(); // Hide cart modal
    const checkoutModal = new bootstrap.Modal(document.getElementById("checkoutDetailsModal"));
    checkoutModal.show(); // Show details modal
  };

// Handle checkout details form submission (UPDATED: Now saves to db.json)
const checkoutDetailsForm = document.getElementById("checkoutDetailsForm");
checkoutDetailsForm.onsubmit = async e => {
  e.preventDefault();
  const name = document.getElementById("customerName").value.trim(); // New: Get name
  const phone = document.getElementById("customerPhone").value.trim();
  const address = document.getElementById("customerAddress").value.trim();

  if (!name || !phone || !address) { // Updated validation
    showToast("Please fill all details", "danger");
    return;
  }

  // Calculate total
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // Prepare order data (UPDATED: Include name)
  const order = {
    name, // New: Customer name
    phone,
    address,
    items: [...cart], // Copy cart items
    total,
    timestamp: new Date().toISOString() // Add timestamp for reference
  };

  // Save to db.json
  const savedOrder = await addOrder(order);
  if (savedOrder) {
    cart = []; // Clear cart
    updateCartUI();
    bootstrap.Modal.getInstance(document.getElementById("checkoutDetailsModal")).hide();
    showToast("Order placed successfully! Details saved.", "success");
  }
};
  // ========================== Profile & Login ==========================
 function updateProfileUI(role) {
  profileMenu.innerHTML = "";

  if (role === "admin") {
    userRoleSpan.textContent = "Admin";
    addProductBtn.style.display = "inline-flex";
    profileMenu.innerHTML = `
      <li><button class="dropdown-item" id="ordersBtn">Orders</button></li>
      <li><button class="dropdown-item text-danger" id="logoutBtn">Logout</button></li>
    `;
  } else if (role === "user") {
    userRoleSpan.textContent = "Customer";
    addProductBtn.style.display = "none";
    profileMenu.innerHTML = `<li><button class="dropdown-item text-danger" id="logoutBtn">Logout</button></li>`;
  } else {
    userRoleSpan.textContent = "Sign In";
    addProductBtn.style.display = "none";
    profileMenu.innerHTML = `<li><button class="dropdown-item" id="loginBtnDropdown">Sign In</button></li>`;
  }

  attachProfileEvents();
  updateCartUI();
  renderProducts(allProducts); // <-- ADD THIS: Re-render products to show/hide admin buttons
}
  function attachProfileEvents() {
    const logoutBtn = document.getElementById("logoutBtn");
    const loginBtnDropdown = document.getElementById("loginBtnDropdown");
    const ordersBtn = document.getElementById("ordersBtn"); // New

    if (logoutBtn) {
      logoutBtn.onclick = () => {
        localStorage.removeItem("role");
        updateProfileUI(null);
        showToast("Logged out", "success");
      };
    }

    if (loginBtnDropdown) {
      loginBtnDropdown.onclick = () => {
        loginWrapper.classList.remove("d-none");
      };
    }

    // Handle Orders button for admins
    if (ordersBtn) {
      ordersBtn.onclick = async () => {
        const orders = await fetchOrders();
        renderOrdersTable(orders);
        const ordersModal = new bootstrap.Modal(document.getElementById("ordersModal"));
        ordersModal.show();
      };
    }
  }

// Render Orders Table 
function renderOrdersTable(orders) {
  const tbody = document.getElementById("ordersTableBody");
  tbody.innerHTML = ""; // Clear existing rows

  orders.forEach(order => {
    const row = document.createElement("tr");
    const itemsText = order.items.map(item => `${item.name} (x${item.quantity})`).join(", ");
    const date = new Date(order.timestamp).toLocaleString(); // Format timestamp

    row.innerHTML = `
      <td>${order.id}</td>
      <td>${order.name}</td> <!-- New: Customer Name -->
      <td>${order.phone}</td>
      <td>${order.address}</td>
      <td>${itemsText}</td>
      <td>PKR ${order.total}</td>
      <td>${date}</td>
    `;
    tbody.appendChild(row);
  });
}

  // ===== Login Submit  =====
  loginBtnForm.onclick = e => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (email === "admin" && password === "admin") {
      localStorage.setItem("role", "admin");
      updateProfileUI("admin");
      loginWrapper.classList.add("d-none");
      showToast("Logged in as Admin");
      return;
    }

    if (email === "user" && password === "user") {
      localStorage.setItem("role", "user");
      updateProfileUI("user");
      loginWrapper.classList.add("d-none");
      showToast("Logged in as Customer");
      return;
    }

    showToast("Invalid credentials", "danger");
  };

  closeBtn.onclick = () => loginWrapper.classList.add("d-none");

  // ========================== Add Product ==========================
addProductForm.onsubmit = async e => {
  e.preventDefault();

  const name = productName.value.trim();
  const category = productCategory.value;
  const price = Number(productPrice.value);
  const image = await getImageSrc(productImage, productImageUrl);

  if (!name || !category || !price) {
    showToast("Fill all fields", "danger");
    return;
  }

  const editId = addProductForm.dataset.editId; // Check if editing
  if (editId) {
    // Edit existing product
    const updated = await editProduct(editId, { name, category, price, image });
    if (updated) {
      const index = allProducts.findIndex(p => p.id == editId);
      allProducts[index] = updated;
      renderProducts(allProducts);
      addProductForm.reset();
      delete addProductForm.dataset.editId; 
      bootstrap.Modal.getInstance(addProductModal).hide();
      showToast("Product updated");
    }
  } else {
    // Add new product 
    const added = await addProduct({ name, category, price, image });
    if (added) {
      allProducts.push(added);
      renderProducts(allProducts);
      addProductForm.reset();
      bootstrap.Modal.getInstance(addProductModal).hide();
      showToast("Product added");
    }
  }
};
  // ========================== Init ==========================
  allProducts = await fetchProducts();
  renderProducts(allProducts);

  categoryFilter.onchange = () => {
    const v = categoryFilter.value.toLowerCase();
    renderProducts(v === "all" ? allProducts : allProducts.filter(p => p.category.toLowerCase() === v));
  };

  updateProfileUI(localStorage.getItem("role"));

  // Active link highlighting on scroll
  const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
  const sections = document.querySelectorAll('section[id]'); 

  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 100; 
      if (pageYOffset >= sectionTop) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  });
});