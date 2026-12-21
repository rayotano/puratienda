// ── DATOS DE PRODUCTOS ──────────────────────────
// ✏️ EDITA AQUÍ para añadir o cambiar productos
// El campo "stock" es el valor por defecto (se sobreescribe con Supabase)
const FALLBACK = [
  {
    id: 1,
    name: "Auriculares Bluetooth Pro",
    category: "electronica",
    categoryLabel: "Electrónica",
    price: 1800,
    badge: "Popular",
    desc: "Sonido envolvente 360°, cancelación de ruido activa, batería de 30 horas. Compatibles con todos los dispositivos.",
    img: "Imagenes/dcu-tecnologic_auriculares-anc-bt-diadema-jack-neg_1.jpg",
    stock: 10
  },
  {
    id: 2,
    name: "Cafetera Espresso Italiana",
    category: "hogar",
    categoryLabel: "Hogar",
    price: 3200,
    badge: null,
    desc: "Prepara un café auténtico en minutos. Acero inoxidable, fácil limpieza, para 6 tazas.",
    img: "Imagenes/222q1037_1.jpg",
    stock: 10
  },
  {
    id: 3,
    name: "Camiseta Premium Cotton",
    category: "ropa",
    categoryLabel: "Ropa",
    price: 650,
    badge: "Nuevo",
    desc: "100% algodón peinado, corte moderno. Disponible en tallas S, M, L, XL.",
    img: "Imagenes/Camiseta-verde-silueta-centro-foto-683x1024.jpg",
    stock: 10
  },
  {
    id: 4,
    name: "Aceite de Oliva Extra Virgen",
    category: "alimentos",
    categoryLabel: "Alimentos",
    price: 950,
    badge: null,
    desc: "Importado de España. 500ml. Primera prensada en frío, ideal para cocinar y aderezos.",
    img: "Imagenes/aceite_900_ml.jpg",
    stock: 10
  },
  {
    id: 5,
    name: "Serum Vitamina C",
    category: "belleza",
    categoryLabel: "Belleza",
    price: 1200,
    badge: "Oferta",
    desc: "Ilumina y unifica el tono. Formula con 20% Vitamina C estabilizada y ácido hialurónico.",
    img: "Imagenes/1736855753-captura-de-pantalla-2025-01-14-125948-678650ba92a79.jpg",
    stock: 10
  },
  {
    id: 6,
    name: "Lámpara LED de Escritorio",
    category: "hogar",
    categoryLabel: "Hogar",
    price: 1450,
    badge: null,
    desc: "Luz cálida y fría ajustable, intensidad regulable, puerto USB integrado para cargar.",
    img: "Imagenes/61A9bee+w3L._AC_UF894,1000_QL80_.jpg",
    stock: 10
  },
  {
    id: 7,
    name: "Sneakers Urbanos",
    category: "ropa",
    categoryLabel: "Ropa",
    price: 2800,
    badge: "Nuevo",
    desc: "Diseño moderno, suela de goma antideslizante. Tallas del 36 al 45.",
    img: "Imagenes/Tenis-con-gamuza-para-hombre-e1731683674564.jpg",
    stock: 10
  },
  {
    id: 8,
    name: "Power Bank 20000mAh",
    category: "electronica",
    categoryLabel: "Electrónica",
    price: 2100,
    badge: null,
    desc: "Carga rápida 22W, doble puerto USB-A + USB-C. Indicador LED. Ideal para viajes.",
    img: "Imagenes/powerbank-1hora-20000mAh.jpg",
    stock: 10
  }
];

let loadError = false;
let PRODUCTS = [], loaded = false;  // el catálogo real llega de Supabase (FALLBACK solo si no hay conexión configurada)

// ── CONFIGURACIÓN SUPABASE ───────────────────────
// ✏️ Pega aquí la URL y la "anon public key" de tu proyecto Supabase
// (Project Settings → API). Crea antes la tabla "products" (ver instrucciones
// en el archivo SUPABASE_SETUP.md incluido).
const SUPABASE_URL = "https://srfolakklrvsirpuwrwp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_BXUCQjzZxXQrvkk62yHsgg_wRHVRiNJ";

// El acceso de administrador ahora se valida con Supabase Auth (ver
// SUPABASE_SETUP.md): crea un usuario admin desde el panel de Supabase,
// no hace falta guardar ninguna contraseña aquí.

let supabaseClient = null;
if (typeof supabase !== 'undefined' && SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('TU-PROYECTO')) {
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ── CONFIGURACIÓN EMAILJS ─────────────────────────
// ✏️ Pega aquí tus datos de https://dashboard.emailjs.com
// (ver instrucciones en EMAILJS_SETUP.md)
const WHATSAPP = "5352676182"; // número de la tienda con código de país
const EMAILJS_PUBLIC_KEY  = "A-SSQpFBnx-n5pMG6";
const EMAILJS_SERVICE_ID  = "service_f0cbiuj";
const EMAILJS_TEMPLATE_ID = "template_lmgdusb";
// ✏️ Correo donde quieres recibir los pedidos
const ORDER_NOTIFICATION_EMAIL = "ray.cerutte2005@gmail.com";

const emailjsReady = typeof emailjs !== 'undefined'
  && !EMAILJS_PUBLIC_KEY.startsWith('TU-');
if (emailjsReady) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

// ✏️ CAMBIA ESTA URL por la imagen real de tu QR
let QR_IMAGE_URL = "Imagenes/descarga.jpg"; // Ej: "img/qr-tarjeta.png"

// ── ESTADO ──────────────────────────────────────
let cart = [];
try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch (e) {}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
}
let currentProduct = null;
let currentQty = 1;
let activeCategory = 'todos';

// ── RENDER PRODUCTOS ─────────────────────────────
const money = n => Number(n).toLocaleString('es-CU');
let searchT;
function onSearch(v) { clearTimeout(searchT); searchT = setTimeout(() => { searchTerm = v; renderProducts(); }, 150); }
function resetFilters() {
  searchTerm = ''; sortMode = ''; activeCategory = 'todos';
  $('searchBox').value = ''; document.querySelector('.toolbar select').value = '';
  buildCategories(); renderProducts();
}
function cardHtml(p) {
  const agotado = (p.stock ?? 0) <= 0;
  return `
    <article class="product-card ${agotado ? 'out-of-stock' : ''}" onclick="openProduct(${p.id})">
      <div class="product-img">
        <img src="${esc(p.img)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=PLACEHOLDER" />
        ${agotado ? '<span class="product-badge badge-agotado">Agotado</span>' : (p.badge ? `<span class="product-badge">${esc(p.badge)}</span>` : '')}
      </div>
      <div class="product-info">
        <div class="product-category">${esc(p.categoryLabel)}</div>
        <h3 class="product-name"><button type="button" class="card-open">${esc(p.name)}</button></h3>
        <p class="product-desc">${esc(p.desc)}</p>
        <div class="product-footer">
          <div class="product-price">${money(p.price)} <span class="currency">CUP</span></div>
          <button class="add-btn" ${agotado ? 'disabled' : ''} aria-label="Agregar ${esc(p.name)} al carrito" onclick="event.stopPropagation(); quickAdd(${p.id})">+</button>
        </div>
      </div>
    </article>`;
}
function renderProducts(filter = activeCategory) {
  const grid = $('productsGrid');
  if (!loaded && !PRODUCTS.length) { grid.innerHTML = '<div class="skel"></div>'.repeat(6); $('resultCount').textContent = ''; return; }
  let filtered = filter === 'todos' ? PRODUCTS : PRODUCTS.filter(p => p.category === filter);
  const q = slug(searchTerm || '');
  if (q) filtered = filtered.filter(p => slug(p.name + ' ' + p.categoryLabel + ' ' + p.desc).includes(q));
  if (sortMode === 'asc') filtered = [...filtered].sort((a, b) => a.price - b.price);
  if (sortMode === 'desc') filtered = [...filtered].sort((a, b) => b.price - a.price);
  if (sortMode === 'az') filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  $('resultCount').textContent = PRODUCTS.length ? `${filtered.length} ${filtered.length === 1 ? 'producto' : 'productos'}` : '';
  grid.innerHTML = filtered.length ? filtered.map(cardHtml).join('')
    : `<div class="empty-msg">${PRODUCTS.length ? 'No hay productos que coincidan.' : loadError ? 'No pudimos cargar el catálogo.' : 'Pronto publicaremos nuestros productos.'}<br><button class="btn-ghost" onclick="${PRODUCTS.length ? 'resetFilters()' : 'loadProducts()'}">${PRODUCTS.length ? 'Ver todo el catálogo' : 'Reintentar'}</button></div>`;
  renderHeroPicks();
}
function renderHeroPicks() {
  const el = $('heroPicks');
  const list = PRODUCTS.filter(p => !p.sold_out && (p.stock ?? 0) > 0 && p.img !== PLACEHOLDER)
    .sort((a, b) => (b.badge ? 1 : 0) - (a.badge ? 1 : 0)).slice(0, 3);
  el.hidden = !list.length;
  el.innerHTML = list.map(p => `<button type="button" class="hero-pick" onclick="openProduct(${p.id})" aria-label="Ver ${esc(p.name)}">
    <img src="${esc(p.img)}" alt="" onerror="this.onerror=null;this.src=PLACEHOLDER" /><span>${esc(p.name)}<b>${money(p.price)} CUP</b></span></button>`).join('');
}

function filterCategory(cat, btn) {
  activeCategory = cat;
  document.querySelectorAll('#categoriesBar .cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderProducts(cat);
}

// ── MODAL PRODUCTO ───────────────────────────────
function openProduct(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  if ((p.stock ?? 0) <= 0) {
    showToast('⚠ Producto agotado');
    return;
  }
  currentProduct = p;
  currentQty = 1;
  $('modalImg').onerror = function () { this.onerror = null; this.src = PLACEHOLDER; };
  document.getElementById('modalImg').src = p.img;
  document.getElementById('modalImg').alt = p.name;
  document.getElementById('modalCategory').textContent = p.categoryLabel;
  document.getElementById('modalName').textContent = p.name;
  document.getElementById('modalDesc').textContent = p.desc;
  document.getElementById('modalPrice').textContent = p.price.toLocaleString('es-CU') + ' CUP';
  document.getElementById('qtyNum').textContent = 1;
  $('modalAdd').textContent = `Agregar · ${money(p.price)} CUP`;
  document.getElementById('productModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('productModal').classList.remove('open');
  document.body.style.overflow = '';
}

function closeProductModal(e) {
  if (e.target === document.getElementById('productModal')) closeModal();
}

function changeQty(delta) {
  currentQty = Math.max(1, Math.min(20, currentQty + delta));
  document.getElementById('qtyNum').textContent = currentQty;
  $('modalAdd').textContent = `Agregar · ${money(currentProduct.price * currentQty)} CUP`;
}

function addToCartFromModal() {
  addToCart(currentProduct, currentQty);
  closeModal();
}

// ── CARRITO ──────────────────────────────────────
function quickAdd(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  if ((p.stock ?? 0) <= 0) {
    showToast('⚠ Producto agotado');
    return;
  }
  addToCart(p, 1);
}

function addToCart(product, qty) {
  const existing = cart.find(i => i.id === product.id);
  if (existing) existing.qty = Math.min(20, existing.qty + qty);
  else cart.push({ ...product, qty: Math.min(20, qty) });
  updateCartCount();
  saveCart();
  showToast(`${product.name} agregado al carrito ✓`);
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  updateCartCount();
  saveCart();
  renderCart();
}

function updateCartCount() {
  const total = cart.reduce((sum, i) => sum + i.qty, 0);
  const c = document.getElementById('cartCount');
  c.textContent = total;
  document.querySelector('.cart-btn').setAttribute('aria-label', `Ver pedido, ${total} ${total === 1 ? 'artículo' : 'artículos'}`);
  c.classList.remove('bump'); void c.offsetWidth; if (total) c.classList.add('bump');
}

function getTotal() {
  return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}

// ── PROVINCIAS Y MUNICIPIOS ──────────────────────
const CUBA = {
  'Pinar del Río': 'Consolación del Sur,Guane,La Palma,Los Palacios,Mantua,Minas de Matahambre,Pinar del Río,San Juan y Martínez,San Luis,Sandino,Viñales',
  'Artemisa': 'Alquízar,Artemisa,Bahía Honda,Bauta,Caimito,Candelaria,Guanajay,Güira de Melena,Mariel,San Antonio de los Baños,San Cristóbal',
  'La Habana': 'Arroyo Naranjo,Boyeros,Centro Habana,Cerro,Cotorro,Diez de Octubre,Guanabacoa,Habana del Este,Habana Vieja,La Lisa,Marianao,Playa,Plaza de la Revolución,Regla,San Miguel del Padrón',
  'Mayabeque': 'Batabanó,Bejucal,Güines,Jaruco,Madruga,Melena del Sur,Nueva Paz,Quivicán,San José de las Lajas,San Nicolás,Santa Cruz del Norte',
  'Matanzas': 'Calimete,Cárdenas,Ciénaga de Zapata,Colón,Jagüey Grande,Jovellanos,Limonar,Los Arabos,Martí,Matanzas,Pedro Betancourt,Perico,Unión de Reyes',
  'Cienfuegos': 'Abreus,Aguada de Pasajeros,Cienfuegos,Cruces,Cumanayagua,Lajas,Palmira,Rodas',
  'Villa Clara': 'Caibarién,Camajuaní,Cifuentes,Corralillo,Encrucijada,Manicaragua,Placetas,Quemado de Güines,Ranchuelo,Remedios,Sagua la Grande,Santa Clara,Santo Domingo',
  'Sancti Spíritus': 'Cabaiguán,Fomento,Jatibonico,La Sierpe,Sancti Spíritus,Taguasco,Trinidad,Yaguajay',
  'Ciego de Ávila': 'Baraguá,Bolivia,Chambas,Ciego de Ávila,Ciro Redondo,Florencia,Majagua,Morón,Primero de Enero,Venezuela',
  'Camagüey': 'Camagüey,Carlos Manuel de Céspedes,Esmeralda,Florida,Guáimaro,Jimaguayú,Minas,Najasa,Nuevitas,Santa Cruz del Sur,Sibanicú,Sierra de Cubitas,Vertientes',
  'Las Tunas': 'Amancio,Colombia,Jesús Menéndez,Jobabo,Las Tunas,Majibacoa,Manatí,Puerto Padre',
  'Holguín': 'Antilla,Báguanos,Banes,Cacocum,Calixto García,Cueto,Frank País,Gibara,Holguín,Mayarí,Moa,Rafael Freyre,Sagua de Tánamo,Urbano Noris',
  'Granma': 'Bartolomé Masó,Bayamo,Buey Arriba,Campechuela,Cauto Cristo,Guisa,Jiguaní,Manzanillo,Media Luna,Niquero,Pilón,Río Cauto,Yara',
  'Santiago de Cuba': 'Contramaestre,Guamá,Mella,Palma Soriano,San Luis,Santiago de Cuba,Segundo Frente,Songo-La Maya,Tercer Frente',
  'Guantánamo': 'Baracoa,Caimanera,El Salvador,Guantánamo,Imías,Maisí,Manuel Tames,Niceto Pérez,San Antonio del Sur,Yateras',
  'Isla de la Juventud': 'Isla de la Juventud',
};
const opciones = lista => lista.map(x => `<option value="${x}">${x}</option>`).join('');

function cargarMunicipios(provincia) {
  const sel = document.getElementById('clientAddress2');
  sel.innerHTML = '<option value="">Selecciona tu municipio</option>' + (provincia ? opciones(CUBA[provincia].split(',')) : '');
  sel.disabled = !provincia;
}

function mostrarComprobante(input) {
  const file = input.files[0];
  const box = input.closest('.upload-box');
  const img = box.querySelector('img');
  if (img.src) URL.revokeObjectURL(img.src);
  if (file) img.src = URL.createObjectURL(file); else img.removeAttribute('src');
  box.classList.toggle('has-file', !!file);
  box.querySelector('strong').textContent = file ? file.name : 'Subir comprobante';
  box.querySelector('small').textContent = file ? 'Toca para cambiarlo' : 'Foto o captura de la transferencia';
}

// ── MODAL CARRITO ────────────────────────────────
function openCart() {
  cartStep = 1;
  document.querySelector('#cartModal .cart-title').textContent = 'Tu pedido';
  renderCart();
  document.getElementById('cartModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartModal').classList.remove('open');
  document.body.style.overflow = '';
}

function closeCartModal(e) {
  if (e.target === document.getElementById('cartModal')) closeCart();
}

let cartStep = 1;
const stepsHtml = n => `<ol class="steps" aria-label="Progreso del pedido"><li class="${n === 1 ? 'on' : 'ok'}">1 · Pedido</li><li class="${n === 2 ? 'on' : ''}">2 · Pago</li></ol>`;
function goStep(n) { if (n === 2 && !cart.length) return;
  if (n === 2 && !profile && !isAdmin) { closeCart(); openGate(); pendingCheckout = true; return; } cartStep = n; renderCart(); document.querySelector('#cartModal .cart-modal').scrollTop = 0; }
function changeCartQty(id, d) {
  const i = cart.find(x => x.id === id); if (!i) return;
  i.qty = Math.min(20, i.qty + d);
  if (i.qty < 1) return removeFromCart(id);
  saveCart(); updateCartCount(); renderCart();
}
function copyTotal() {
  (navigator.clipboard?.writeText(String(getTotal())) || Promise.reject()).then(() => showToast('Monto copiado ✓'), () => showToast('Copia el monto a mano: ' + getTotal()));
}

function renderCart() {
  const content = document.getElementById('cartContent');
  if (cart.length === 0) {
    content.innerHTML = `
      <div class="empty-cart">
        <div class="empty-icon"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8zm4 0V6a3 3 0 0 1 6 0v2"/></svg></div>
        <p>Tu carrito está vacío.<br>Agrega algo del catálogo.</p>
        <button class="btn-primary" onclick="closeCart()">Ver catálogo</button>
      </div>`;
    return;
  }
  const total = `<div class="cart-total"><span class="cart-total-label">Total a pagar</span><span class="cart-total-amount">${money(getTotal())} CUP</span></div>`;
  if (cartStep === 1) {
    content.innerHTML = stepsHtml(1) + `<div class="cart-items">${cart.map(i => `
      <div class="cart-item">
        <div class="cart-item-img"><img src="${esc(i.img)}" alt="" onerror="this.onerror=null;this.src=PLACEHOLDER" /></div>
        <div class="cart-item-info">
          <div class="cart-item-name">${esc(i.name)}</div>
          <div class="cart-item-qty">${money(i.price)} CUP c/u</div>
          <div class="stepper"><button aria-label="Quitar uno" onclick="changeCartQty(${i.id}, -1)">−</button><b>${i.qty}</b><button aria-label="Agregar uno" onclick="changeCartQty(${i.id}, 1)">+</button></div>
        </div>
        <div class="cart-item-price">${money(i.price * i.qty)} CUP</div>
        <button class="cart-item-remove" aria-label="Quitar ${esc(i.name)}" onclick="removeFromCart(${i.id})">✕</button>
      </div>`).join('')}</div>
      <hr class="cart-divider" />${total}
      <button class="send-order-btn" onclick="goStep(2)">Continuar al pago</button>
      <button class="btn-ghost" onclick="closeCart()">Seguir comprando</button>`;
    return;
  }
  const qrHtml = QR_IMAGE_URL
    ? `<img src="${esc(QR_IMAGE_URL)}" alt="QR de pago" />`
    : `<div class="qr-placeholder"><span class="qr-icon">📷</span><span>QR no disponible</span></div>`;
  content.innerHTML = stepsHtml(2) + `
    <button class="back-link" onclick="goStep(1)">← Volver al pedido</button>
    <div class="qr-section">
      <div class="qr-title">Transfiere ${money(getTotal())} CUP</div>
      <div class="qr-img-wrap">${qrHtml}</div>
      <p class="qr-instructions">Escanea el código QR con tu app bancaria y transfiere el monto exacto.</p>
      <button class="admin-btn" onclick="copyTotal()">Copiar monto</button>
    </div>
    <div class="comprobante-form">
      ${profile ? `<p class="saved-data"><b>Entrega a ${esc(profile.full_name)}</b><br>${esc(profile.address)}, ${esc(profile.town)}, ${esc(profile.province)}<br>${esc(profile.phone)}</p>` : `
      <label class="form-label">Nombre y apellidos</label>
      <input class="form-input" type="text" placeholder="Nombre completo" id="clientName" autocomplete="name" />
      <label class="form-label">Provincia</label>
      <select class="form-input form-select" id="clientAddress" onchange="cargarMunicipios(this.value)">
        <option value="">Selecciona tu provincia</option>${opciones(Object.keys(CUBA))}
      </select>
      <label class="form-label">Municipio</label>
      <select class="form-input form-select" id="clientAddress2" disabled><option value="">Primero elige la provincia</option></select>
      <label class="form-label">Dirección</label>
      <input class="form-input" type="text" placeholder="Calle y número de la casa" id="clientAddress3" autocomplete="street-address" />
      <label class="form-label">Teléfono de contacto</label>
      <input class="form-input" type="tel" placeholder="+53 5XXX XXXX" id="clientPhone" autocomplete="tel" />`}
      <label class="form-label">Foto del comprobante de pago</label>
      <label class="upload-box">
        <input type="file" accept="image/*" id="clientReceipt" onchange="mostrarComprobante(this)" />
        <span class="upload-icon">⬆</span>
        <img alt="Vista previa del comprobante" />
        <span class="upload-text"><strong>Subir comprobante</strong><small>Foto o captura de la transferencia</small></span>
      </label>
    </div>
    <button class="send-order-btn" id="confirmBtn" onclick="sendOrder()">Confirmar pedido ✓</button>`;
}

async function sendOrder() {
  const v = id => document.getElementById(id).value.trim();
  const name = profile ? profile.full_name : v('clientName'), province = profile ? profile.province : v('clientAddress'),
    town = profile ? profile.town : v('clientAddress2'), address = profile ? profile.address : v('clientAddress3'),
    phone = profile ? profile.phone : v('clientPhone');
  const file = document.getElementById('clientReceipt').files[0];
  if (!name || !province || !town || !address || !phone) { showToast('⚠ Completa todos los campos'); return; }
  if (!file) { showToast('⚠ Sube la foto del comprobante'); return; }
  if (!file.type.startsWith('image/') || file.size > 15e6) { showToast('⚠ El comprobante debe ser una imagen de menos de 15 MB'); return; }
  if (phone.replace(/\D/g, '').length < 8) { showToast('⚠ Revisa el teléfono: faltan dígitos'); return; }
  const btn = $('confirmBtn');
  btn.disabled = true; btn.textContent = 'Enviando...';
  const total = getTotal();
  const items = cart.map(i => ({ id: i.id, name: i.name, qty: i.qty, price: i.price }));
  const itemsText = items.map(i => `• ${i.name} x${i.qty} — ${(i.price * i.qty).toLocaleString('es-CU')} CUP`).join('\n');
  let receiptUrl = '', orderId = null;
  try {
    if (!supabaseClient) throw new Error('sin conexión');
    {
      const { data: { session } } = await supabaseClient.auth.getSession();
      if (!session) throw new Error('Pedido inválido: vuelve a iniciar sesión');
      const path = `${session.user.id}/${Date.now()}.jpg`, body = await compress(file);
      const bad = imagenOk(body); if (bad) throw Object.assign(new Error(bad), { bad: true });
      const up = await supabaseClient.storage.from('comprobantes').upload(path, body, { contentType: body.type });
      if (up.error) throw up.error;
      receiptUrl = 'comprobantes:' + path;
      const { data: ord, error } = await supabaseClient.from('orders').insert({ client_name: name, province, town, address, phone, items, total, receipt_url: receiptUrl }).select('id').single();
      if (error) throw error;
      orderId = ord?.id ?? null;
    }
  } catch (e) {
    console.error(e); showToast(e.bad || /^(Pedido|Producto)/.test(e.message) ? '⚠ ' + e.message : '⚠ No se pudo enviar. Intenta de nuevo');
    btn.disabled = false; btn.textContent = 'Confirmar pedido ✓'; return;
  }
  if (emailjsReady) {
    emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: ORDER_NOTIFICATION_EMAIL, client_name: name,
      client_province: province, client_town: town, client_address: address, client_phone: phone, order_items: itemsText,
      order_total: total.toLocaleString('es-CU') + ' CUP', order_date: new Date().toLocaleString('es-CU'), receipt_url: location.origin + location.pathname })
      .catch(err => console.error('Error enviando email del pedido:', err));
  }
  const msg = `Hola, soy ${name}. Hice el pedido${orderId ? ' n.º ' + orderId : ''} en PuraTienda:\n${itemsText}\nTotal: ${total.toLocaleString('es-CU')} CUP\nEntrega: ${address}, ${town}, ${province}\nTel: ${phone}`;
  document.getElementById('cartContent').innerHTML = `
    <div class="done">
      <div class="done-mark" aria-hidden="true">✓</div>
      <h3>¡Pedido recibido!</h3>
      ${orderId ? `<p class="order-no">Pedido n.º ${orderId}</p>` : ''}
      <p>Gracias ${esc(name)}. Confirmamos tu pedido en menos de 2 horas. Para ir más rápido, avísanos por WhatsApp.</p>
      <a class="btn-whatsapp" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}">Enviar por WhatsApp</a>
      <button class="btn-ghost" onclick="closeCart()">Seguir comprando</button>
    </div>`;
  cart = []; updateCartCount(); saveCart();
}

// ── TOAST ────────────────────────────────────────
let toastT;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

// ── SCROLL HEADER ────────────────────────────────
window.addEventListener('scroll', () => {
  document.getElementById('mainHeader').classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// ── SUPABASE: PRODUCTOS (tabla "products") ───────
const BUCKET = 'tienda';
const PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%231E1E1E'/%3E%3C/svg%3E";
const $ = id => document.getElementById(id);
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, '-');

function fromRow(r) {
  return { id: r.id, name: r.name, category: slug(r.category), categoryLabel: r.category,
    price: Number(r.price), badge: r.badge, desc: r.description || '', img: r.image_url || PLACEHOLDER,
    stock: r.sold_out ? 0 : 1, sold_out: r.sold_out, _row: r };
}

function buildCategories() {
  const cats = [...new Map(PRODUCTS.map(p => [p.category, p.categoryLabel]))];
  if (!cats.some(([k]) => k === activeCategory)) activeCategory = 'todos';
  $('categoriesBar').innerHTML = [['todos', 'Todos'], ...cats].map(([k, l]) =>
    `<button class="cat-btn ${k === activeCategory ? 'active' : ''}" data-k="${esc(k)}" onclick="filterCategory(this.dataset.k, this)">${esc(l)}</button>`).join('');
}

function syncCart() {
  if (!loaded) return;  // sin catálogo real todavía: no tocar el carrito
  const antes = cart.length;
  cart = cart.filter(i => PRODUCTS.some(p => p.id === i.id && !p.sold_out))
             .map(i => ({ ...PRODUCTS.find(p => p.id === i.id), qty: i.qty }));
  saveCart(); updateCartCount();
  if (cart.length < antes) showToast('Quitamos del carrito lo que ya no está disponible');
}

function refreshAll() {
  buildCategories(); renderProducts(); syncCart();
  if ($('adminPanelModal').classList.contains('open')) renderAdminProductsList();
}

async function loadProducts() {
  if (!supabaseClient) { if (!PRODUCTS.length) PRODUCTS = FALLBACK.slice(); loaded = true; refreshAll(); return; }
  const { data, error } = await supabaseClient.from('products').select('*').order('sort_order').order('id');
  if (error) { console.error('Error cargando productos:', error); loaded = true; loadError = true; renderProducts(); return; }
  loadError = false;
  localStorage.setItem('pt_products', JSON.stringify(data));
  PRODUCTS = data.map(fromRow); loaded = true;
  const { data: s } = await supabaseClient.from('settings').select('value').eq('key', 'qr_url').maybeSingle();
  if (s?.value) QR_IMAGE_URL = s.value;
  refreshAll();
}

let reloadTimer;
function subscribeToChanges() {
  if (!supabaseClient) return;
  const cb = () => { clearTimeout(reloadTimer); reloadTimer = setTimeout(() => { loadProducts(); if (isAdmin) loadOrders(); }, 400); };
  supabaseClient.channel('tienda-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, cb)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, cb)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, cb)
    .subscribe();
}

// ── ADMIN: SESIÓN ────────────────────────────────
let isAdmin = false;
function openAdminLogin() {
  if (isAdmin) return openAdminPanel();
  $('adminEmail').value = ''; $('adminPassword').value = ''; $('adminLoginError').textContent = '';
  $('adminLoginModal').classList.add('open'); document.body.style.overflow = 'hidden';
}
function closeAdminLogin() { $('adminLoginModal').classList.remove('open'); document.body.style.overflow = ''; }
function closeAdminLoginModal(e) { if (e.target === $('adminLoginModal')) closeAdminLogin(); }

async function checkAdminPassword() {
  const email = $('adminEmail').value.trim(), password = $('adminPassword').value, err = $('adminLoginError');
  if (!supabaseClient) { err.textContent = '⚠ Supabase no está configurado'; return; }
  if (!email || !password) { err.textContent = '⚠ Completa correo y contraseña'; return; }
  err.textContent = 'Verificando...';
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) { err.textContent = '⚠ Correo o contraseña incorrectos'; return; }
  const { data: ok } = await supabaseClient.rpc('is_admin');
  if (!ok) { await supabaseClient.auth.signOut(); err.textContent = '⚠ Esta cuenta no es administradora'; return; }
  closeAdminLogin(); await enter((await supabaseClient.auth.getUser()).data.user); openAdminPanel();
}
const adminLogout = () => logout();
function openAdminPanel() {
  if (!isAdmin) return openAdminLogin();
  setStatus(''); $('adminQrPreview').src = QR_IMAGE_URL;
  renderAdminProductsList(); loadOrders(); loadUsers();
  $('adminPanelModal').classList.add('open'); document.body.style.overflow = 'hidden';
}
function closeAdminPanel() { $('adminPanelModal').classList.remove('open'); document.body.style.overflow = ''; }
function closeAdminPanelModal(e) { if (e.target === $('adminPanelModal')) closeAdminPanel(); }
const setStatus = t => { $('adminStatus').textContent = t; };

// ── ADMIN: PRODUCTOS ─────────────────────────────
function renderAdminProductsList() {
  $('adminProductsList').innerHTML = PRODUCTS.length ? PRODUCTS.map(p => `
    <div class="admin-product-row ${p.sold_out ? 'is-sold' : ''}">
      <img src="${esc(p.img)}" alt="" />
      <div class="admin-product-name">${esc(p.name)}
        <small>${esc(p.categoryLabel)} · ${p.price.toLocaleString('es-CU')} CUP${p.sold_out ? ' · <b class="tag-sold">Agotado</b>' : ''}</small>
      </div>
      <div class="admin-actions">
        <button class="admin-btn" onclick="openProductForm(${p.id})">Editar</button>
        <button class="admin-btn ${p.sold_out ? '' : 'warn'}" onclick="toggleSold(${p.id})">${p.sold_out ? 'Disponible' : 'Agotado'}</button>
        <button class="admin-btn danger" onclick="deleteProduct(${p.id})">Eliminar</button>
      </div>
    </div>`).join('') : '<p class="admin-status">Aún no hay productos. Pulsa "+ Nuevo producto".</p>';
}

async function run(query, okMsg) {
  setStatus('Guardando...');
  const { error } = await query;
  if (error) { setStatus('⚠ ' + (error.code === '42501' ? 'Sin permisos: tu correo no está en la tabla admins.' : error.message)); return false; }
  setStatus('✓ ' + okMsg); await loadProducts(); return true;
}
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'], MAX_MB = 5;
const imagenOk = f => !TIPOS.includes(f.type) ? 'Usa una imagen JPG, PNG o WebP' : f.size > MAX_MB * 1048576 ? `La imagen pesa más de ${MAX_MB} MB` : '';
async function compress(file, max = 1200) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(bl => r(bl || file), 'image/jpeg', 0.82));
  } catch (e) { return file; }
}
async function uploadImage(file, folder) {
  const raw = folder === 'qr';  // el QR se sube sin comprimir para que siga escaneando bien
  const body = raw ? file : await compress(file);
  const bad = imagenOk(body); if (bad) throw new Error(bad);
  const ext = raw ? (file.name.split('.').pop() || 'png').toLowerCase() : 'jpg';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await supabaseClient.storage.from(BUCKET).upload(path, body, { cacheControl: '31536000', contentType: body.type || undefined });
  if (error) throw error;
  return supabaseClient.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
const toggleSold = id => { const p = PRODUCTS.find(x => x.id === id);
  run(supabaseClient.from('products').update({ sold_out: !p.sold_out }).eq('id', id), p.sold_out ? 'Producto disponible' : 'Producto marcado como agotado'); };
function deleteProduct(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (confirm(`¿Eliminar "${p.name}"? No se puede deshacer.`)) run(supabaseClient.from('products').delete().eq('id', id), 'Producto eliminado');
}

let editingId = null;
function openProductForm(id) {
  const p = id ? PRODUCTS.find(x => x.id === id) : null;
  editingId = id || null;
  $('pfTitle').textContent = p ? 'Editar producto' : 'Nuevo producto';
  $('pfName').value = p?.name || ''; $('pfCategory').value = p?.categoryLabel || '';
  $('pfPrice').value = p?.price ?? ''; $('pfBadge').value = p?.badge || '';
  $('pfDesc').value = p?.desc || ''; $('pfSold').checked = !!p?.sold_out;
  $('pfImage').value = ''; $('pfError').textContent = '';
  $('pfPreview').src = p?.img || ''; $('pfPreview').hidden = !p;
  $('pfCats').innerHTML = [...new Set(PRODUCTS.map(x => x.categoryLabel))].map(c => `<option value="${esc(c)}">`).join('');
  $('productFormModal').classList.add('open');
}
function closeProductForm() { $('productFormModal').classList.remove('open'); }
function previewPf(inp) {
  if (inp.files[0]) { $('pfPreview').src = URL.createObjectURL(inp.files[0]); $('pfPreview').hidden = false; }
}
async function saveProduct() {
  const name = $('pfName').value.trim(), category = $('pfCategory').value.trim(), price = parseFloat($('pfPrice').value);
  const file = $('pfImage').files[0], err = $('pfError');
  if (!name || !category || isNaN(price) || price < 0) { err.textContent = '⚠ Nombre, categoría y precio son obligatorios'; return; }
  if (!editingId && !file) { err.textContent = '⚠ Sube una foto del producto'; return; }
  $('pfSave').disabled = true; err.textContent = 'Guardando...';
  try {
    const row = { name, category, price, badge: $('pfBadge').value.trim() || null,
      description: $('pfDesc').value.trim(), sold_out: $('pfSold').checked };
    if (file) row.image_url = await uploadImage(file, 'products');
    const q = editingId ? supabaseClient.from('products').update(row).eq('id', editingId) : supabaseClient.from('products').insert(row);
    if (await run(q, 'Producto guardado')) closeProductForm();
    else err.textContent = $('adminStatus').textContent;
  } catch (e) { err.textContent = '⚠ ' + (e.message || 'Error al subir la foto'); }
  $('pfSave').disabled = false;
}

// ── ADMIN: QR DEL CARRITO ────────────────────────
async function saveQr() {
  const file = $('qrFile').files[0];
  if (!file) { setStatus('⚠ Elige primero la imagen del QR'); return; }
  try {
    setStatus('Subiendo QR...');
    const url = await uploadImage(file, 'qr');
    if (await run(supabaseClient.from('settings').upsert({ key: 'qr_url', value: url }), 'QR actualizado')) {
      QR_IMAGE_URL = url; $('adminQrPreview').src = url; $('qrFile').value = '';
    }
  } catch (e) { setStatus('⚠ ' + e.message); }
}

// ── ADMIN: PEDIDOS ───────────────────────────────
let searchTerm = '', sortMode = '', ORDERS = [], orderFilter = 'todos';
async function loadOrders() {
  if (!supabaseClient || !isAdmin) return;
  const { data, error } = await supabaseClient.from('orders').select('*').order('created_at', { ascending: false }).limit(50);
  if (error) { $('adminOrders').innerHTML = '<p class="admin-status">⚠ ' + esc(error.message) + '</p>'; return; }
  ORDERS = data; renderOrders();
}
function renderOrders() {
  const pend = ORDERS.filter(o => o.status === 'pendiente').length;
  $('ordersTitle').textContent = pend ? `Pedidos recientes · ${pend} pendiente${pend > 1 ? 's' : ''}` : 'Pedidos recientes';
  const list = orderFilter === 'todos' ? ORDERS : ORDERS.filter(o => o.status === orderFilter);
  $('adminOrders').innerHTML = !list.length ? '<p class="admin-status">No hay pedidos en este estado.</p>' :
    list.map(o => `<div class="order-row st-${esc(o.status)}"><div><b>${esc(o.client_name)}</b> · ${money(o.total)} CUP
      <small>${new Date(o.created_at).toLocaleString('es-CU')} · <a href="https://wa.me/${o.phone.replace(/\D/g, '').replace(/^(\d{8})$/, '53$1')}" target="_blank" rel="noopener">${esc(o.phone)}</a></small>
      <small>${esc(o.items.map(i => i.name + ' x' + i.qty).join(', '))}</small><small>${esc(o.address)}, ${esc(o.town)}, ${esc(o.province)}</small></div>
      <div class="order-ctrl">${o.receipt_url?.startsWith('comprobantes:') ? `<button class="admin-btn" onclick="verComprobante('${esc(o.receipt_url.slice(13))}')">Comprobante</button>` : ''}${o.receipt_url?.startsWith('https://') ? `<a class="admin-btn" href="${esc(o.receipt_url)}" target="_blank" rel="noopener">Comprobante</a>` : ''}
      <select class="form-input" aria-label="Estado del pedido" onchange="setOrderStatus(${o.id}, this.value)">${['pendiente', 'pagado', 'entregado', 'cancelado'].map(x => `<option ${x === o.status ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>`).join('');
}
async function verComprobante(path) {
  const w = window.open('', '_blank');
  const { data, error } = await supabaseClient.storage.from('comprobantes').createSignedUrl(path, 300);
  if (error) { w?.close(); return setStatus('⚠ ' + error.message); }
  if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
}
async function openMyOrders() {
  openCart();
  document.querySelector('#cartModal .cart-title').textContent = 'Mis pedidos';
  const box = $('cartContent');
  box.innerHTML = '<p class="admin-status">Cargando…</p>';
  const { data, error } = await supabaseClient.from('orders').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(20);
  box.innerHTML = error ? '<p class="admin-status">No pudimos cargar tus pedidos. Cierra e intenta de nuevo.</p>'
    : !data.length ? '<p class="admin-status">Aún no tienes pedidos.</p>'
    : data.map(o => `<div class="order-row st-${esc(o.status)}"><div><b>${money(o.total)} CUP</b> · ${esc(o.status)}
      <small>${new Date(o.created_at).toLocaleString('es-CU')}</small><small>${esc(o.items.map(i => i.name + ' x' + i.qty).join(', '))}</small></div></div>`).join('');
}
async function setOrderStatus(id, status) {
  const { error } = await supabaseClient.from('orders').update({ status }).eq('id', id);
  setStatus(error ? '⚠ ' + error.message : '✓ Pedido ' + status); loadOrders();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// ── INIT ─────────────────────────────────────────
try { const c = JSON.parse(localStorage.getItem('pt_products') || 'null'); if (c) { PRODUCTS = c.map(fromRow); loaded = true; } } catch (e) {}
if (!supabaseClient) { PRODUCTS = FALLBACK.slice(); loaded = true; }
buildCategories(); renderProducts(); syncCart();
loadProducts(); subscribeToChanges(); initAuth();
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('#adminLoginModal input')) checkAdminPassword();
  if (e.key === 'Escape') { const o = topOv(); if (o) o.classList.remove('open'); else closeGate(); } });

// ── ACCESIBILIDAD: diálogos, foco y bloqueo de scroll ─────────
const OVS = [...document.querySelectorAll('.modal-overlay, .cart-modal-overlay')];
const FOC = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled])';
let lastFocus = null;
const topOv = () => OVS.filter(o => o.classList.contains('open')).sort((a, b) => getComputedStyle(b).zIndex - getComputedStyle(a).zIndex)[0];
OVS.forEach((o, n) => {
  const box = o.firstElementChild; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  const t = o.querySelector('.cart-title, .modal-name'); if (t) { t.id = t.id || 'ttl' + n; box.setAttribute('aria-labelledby', t.id); }
  new MutationObserver(() => {
    const open = o.classList.contains('open');
    if (open && !o._o) { lastFocus = document.activeElement; setTimeout(() => (o.querySelector('.modal-close') || o.querySelector(FOC))?.focus(), 60); }
    if (!open && o._o && !topOv()) lastFocus?.focus?.();
    o._o = open;
    document.body.style.overflow = OVS.some(x => x.classList.contains('open')) ? 'hidden' : '';
  }).observe(o, { attributes: true, attributeFilter: ['class'] });
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const o = topOv(); if (!o) return;
  const f = [...o.querySelectorAll(FOC)].filter(x => x.offsetParent !== null); if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (!o.contains(document.activeElement) || (e.shiftKey && document.activeElement === first)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
addEventListener('offline', () => showToast('Sin conexión: algunas acciones no funcionarán'));
addEventListener('online', () => { showToast('Conexión restablecida ✓'); loadProducts(); });
