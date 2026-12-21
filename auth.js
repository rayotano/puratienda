// ── CUENTAS DE CLIENTE ───────────────────────────
// Supabase Auth pide un correo: se crea uno interno a partir del usuario.
const DOMINIO = '@clientes.puratienda.app';
const CAMPOS = ['full_name', 'province', 'town', 'address', 'phone'];
let profile = null, users = [], editingUser = null;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normUser = s => s.trim().toLowerCase();
const userOk = u => /^[a-z0-9_]{3,20}$/.test(u);
const REGLA = 'Usuario: 3 a 20 letras sin tilde, números o _ (sin espacios)';

function llenarMunicipios(selId, provincia, actual = '') {
  $(selId).innerHTML = '<option value="">Municipio</option>' + (CUBA[provincia] ? opciones(CUBA[provincia].split(',')) : '');
  $(selId).value = actual;
}

function setTab(registro) {
  $('authGate').classList.toggle('registro', registro);
  $('tabLogin').classList.toggle('active', !registro);
  $('tabReg').classList.toggle('active', registro);
  $('authBtn').textContent = registro ? 'Crear cuenta' : 'Iniciar sesión';
  $('authPass').autocomplete = registro ? 'new-password' : 'current-password';
  $('authError').textContent = '';
}

let pendingCheckout = false;
function syncHeader() {
  $('logoutBtn').hidden = !(profile || isAdmin);
  $('accountBtn').textContent = profile ? 'Mis pedidos' : isAdmin ? 'Panel' : 'Entrar';
}
function guest() {
  profile = null; isAdmin = false;
  localStorage.removeItem('pt_profile');
  closeGate(); syncHeader();
}
function closeGate() { pendingCheckout = false; hideGate(); }
function openGate() {
  $('authGate').classList.remove('hidden');
  document.body.classList.add('locked');
}
function hideGate() {
  $('authGate').classList.add('hidden');
  document.body.classList.remove('locked');
}

async function enter(user) {
  const admin = await supabaseClient.rpc('is_admin');
  isAdmin = admin.data === true;
  const { data, error } = await supabaseClient.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (data) { profile = data; localStorage.setItem('pt_profile', JSON.stringify(data)); }
  else if (error) { // sin conexión: se usan los datos guardados
    const c = JSON.parse(localStorage.getItem('pt_profile') || 'null');
    profile = c?.id === user.id ? c : null;
  } else profile = null;
  // cuenta eliminada por el administrador
  if (!profile && !isAdmin && !error && !admin.error) { await supabaseClient.auth.signOut(); return guest(); }
  hideGate(); syncHeader();
  if (pendingCheckout) { pendingCheckout = false; openCart(); goStep(2); }
}

async function initAuth() {
  $('regProvince').innerHTML = '<option value="">Provincia</option>' + opciones(Object.keys(CUBA));
  if (!supabaseClient) return guest();
  const { data } = await supabaseClient.auth.getSession();
  if (data?.session) await enter(data.session.user); else guest();
  supabaseClient.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') guest(); });
}

async function submitAuth(e) {
  e.preventDefault();
  const err = $('authError'), registro = $('authGate').classList.contains('registro');
  const username = normUser($('authUser').value), password = $('authPass').value;
  if (!supabaseClient) { err.textContent = '⚠ Sin conexión. Recarga la página.'; return; }
  if (!userOk(username)) { err.textContent = '⚠ ' + REGLA; return; }
  if (password.length < 6) { err.textContent = '⚠ La contraseña necesita al menos 6 caracteres'; return; }
  const meta = { username, full_name: $('regName').value.trim(), province: $('regProvince').value,
    town: $('regTown').value, address: $('regAddress').value.trim(), phone: $('regPhone').value.trim() };
  if (registro && CAMPOS.some(k => !meta[k])) { err.textContent = '⚠ Completa todos los campos'; return; }
  if (registro && meta.phone.replace(/\D/g, '').length < 8) { err.textContent = '⚠ Revisa el teléfono: faltan dígitos'; return; }
  $('authBtn').disabled = true; err.textContent = 'Un momento...';
  const email = username + DOMINIO;
  try {
    const { data, error } = registro
      ? await supabaseClient.auth.signUp({ email, password, options: { data: meta } })
      : await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      err.textContent = /already/i.test(error.message) ? '⚠ Ese nombre de usuario ya existe, elige otro'
        : /invalid login/i.test(error.message) ? '⚠ Usuario o contraseña incorrectos'
        : '⚠ ' + error.message;
    } else if (!data.session) {
      err.textContent = '⚠ Falta desactivar "Confirm email" en Supabase';
    } else {
      $('authForm').reset(); err.textContent = '';
      await enter(data.user);
    }
  } catch (ex) { err.textContent = '⚠ Sin conexión. Intenta de nuevo'; }
  $('authBtn').disabled = false;
}

async function logout() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  cart = []; saveCart(); updateCartCount(); closeCart(); closeAdminPanel();
  setTab(false); guest();
}

// ── ADMIN: USUARIOS ──────────────────────────────
async function loadUsers() {
  const { data, error } = await supabaseClient.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) { $('adminUsers').innerHTML = `<p class="admin-status">⚠ ${esc(error.message)}</p>`; return; }
  users = data; renderUsers();
}
function renderUsers() {
  const q = $('userSearch').value.toLowerCase();
  const list = users.filter(u => [u.username, u.full_name, u.phone].join(' ').toLowerCase().includes(q));
  $('adminUsers').innerHTML = list.length ? list.map(u => `
    <div class="order-row"><div><b>${esc(u.username)}</b> · ${esc(u.full_name)}
      <small>${esc(u.phone)}</small><small>${esc(u.address)}, ${esc(u.town)}, ${esc(u.province)}</small></div>
      <div class="order-ctrl"><button class="admin-btn" onclick="openUserForm('${u.id}')">Editar</button>
      <button class="admin-btn danger" onclick="deleteUser('${u.id}')">Eliminar</button></div></div>`).join('')
    : '<p class="admin-status">No hay usuarios.</p>';
}
function openUserForm(id) {
  const u = users.find(x => x.id === id);
  editingUser = id;
  $('ufUsername').value = u.username; $('ufName').value = u.full_name;
  $('ufProvince').innerHTML = opciones(Object.keys(CUBA)); $('ufProvince').value = u.province;
  llenarMunicipios('ufTown', u.province, u.town);
  $('ufAddress').value = u.address; $('ufPhone').value = u.phone;
  $('ufPass').value = ''; $('ufError').textContent = '';
  $('userModal').classList.add('open');
}
function closeUserForm() { $('userModal').classList.remove('open'); }
async function saveUser() {
  const username = normUser($('ufUsername').value), pass = $('ufPass').value;
  if (!userOk(username)) { $('ufError').textContent = '⚠ ' + REGLA; return; }
  if (pass && pass.length < 6) { $('ufError').textContent = '⚠ Contraseña: mínimo 6 caracteres'; return; }
  const { error } = await supabaseClient.rpc('admin_update_user', { p_id: editingUser, p_username: username,
    p_full_name: $('ufName').value.trim(), p_province: $('ufProvince').value, p_town: $('ufTown').value,
    p_address: $('ufAddress').value.trim(), p_phone: $('ufPhone').value.trim(), p_password: pass || null });
  if (error) { $('ufError').textContent = error.code === '23505' ? '⚠ Ese nombre de usuario ya existe' : '⚠ ' + error.message; return; }
  closeUserForm(); setStatus('✓ Usuario actualizado'); loadUsers();
}
async function deleteUser(id) {
  const u = users.find(x => x.id === id);
  if (!confirm(`¿Eliminar al usuario "${u.username}"? No se puede deshacer.`)) return;
  const { error } = await supabaseClient.rpc('admin_delete_user', { p_id: id });
  setStatus(error ? '⚠ ' + error.message : '✓ Usuario eliminado'); loadUsers();
}
