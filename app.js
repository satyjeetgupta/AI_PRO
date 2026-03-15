/* ============================================================
   AI Service Hub — Application Logic
   ============================================================ */

// ---- Storage Helpers ----
function saveToStorage(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } 
  catch (e) { console.error('Storage save error:', e); }
}

function loadFromStorage(key) {
  try { const d = localStorage.getItem(key); return d ? JSON.parse(d) : null; } 
  catch (e) { console.error('Storage load error:', e); return null; }
}

// ---- Toast Notifications ----
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('removing'); setTimeout(() => toast.remove(), 300); }, 3000);
}

// ---- Unique ID Generator ----
function generateId() { return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5); }

// ---- Date Formatter ----
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// ---- Form Validation ----
function validateField(input, errorId, message) {
  const errEl = document.getElementById(errorId);
  if (!input.value.trim()) {
    input.classList.add('invalid');
    if (errEl) errEl.textContent = message;
    return false;
  }
  if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
    input.classList.add('invalid');
    if (errEl) errEl.textContent = 'Please enter a valid email';
    return false;
  }
  if (input.minLength > 0 && input.value.trim().length < input.minLength) {
    input.classList.add('invalid');
    if (errEl) errEl.textContent = `Minimum ${input.minLength} characters required`;
    return false;
  }
  input.classList.remove('invalid');
  if (errEl) errEl.textContent = '';
  return true;
}

function clearFormErrors(form) {
  form.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
  form.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
}

// ============================================================
// AUTH SYSTEM
// ============================================================
function initAuth() {
  const session = loadFromStorage('session');
  if (session) {
    showApp(session);
    return;
  }
  document.getElementById('auth-page').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');

  document.getElementById('show-signup').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('login-form').classList.remove('active');
    document.getElementById('signup-form').classList.add('active');
  });
  document.getElementById('show-login').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('signup-form').classList.remove('active');
    document.getElementById('login-form').classList.add('active');
  });

  document.getElementById('signup-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('signup-name');
    const email = document.getElementById('signup-email');
    const pass = document.getElementById('signup-password');
    let valid = true;
    if (!validateField(name, 'signup-name-error', 'Name is required')) valid = false;
    if (!validateField(email, 'signup-email-error', 'Email is required')) valid = false;
    if (!validateField(pass, 'signup-password-error', 'Password is required')) valid = false;
    if (!valid) return;

    const users = loadFromStorage('users') || [];
    if (users.find(u => u.email === email.value.trim())) {
      document.getElementById('signup-email-error').textContent = 'Email already registered';
      return;
    }
    const user = { name: name.value.trim(), email: email.value.trim(), password: pass.value, role: document.getElementById('signup-role').value };
    users.push(user);
    saveToStorage('users', users);
    showToast('Account created! Please sign in.', 'success');
    document.getElementById('signup-form').classList.remove('active');
    document.getElementById('login-form').classList.add('active');
    document.getElementById('signup-form').reset();
  });

  document.getElementById('login-form').addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('login-email');
    const pass = document.getElementById('login-password');
    let valid = true;
    if (!validateField(email, 'login-email-error', 'Email is required')) valid = false;
    if (!validateField(pass, 'login-password-error', 'Password is required')) valid = false;
    if (!valid) return;

    const users = loadFromStorage('users') || [];
    const user = users.find(u => u.email === email.value.trim() && u.password === pass.value);
    if (!user) {
      document.getElementById('login-password-error').textContent = 'Invalid email or password';
      return;
    }
    const session = { name: user.name, email: user.email, role: user.role, loggedInAt: new Date().toISOString() };
    saveToStorage('session', session);
    showToast('Welcome back, ' + user.name + '!', 'success');
    showApp(session);
  });
}

function showApp(session) {
  document.getElementById('auth-page').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  document.getElementById('sidebar-user-name').textContent = session.name;
  document.getElementById('sidebar-user-role').textContent = session.role;
  document.getElementById('sidebar-avatar').textContent = session.name.charAt(0).toUpperCase();
  document.getElementById('settings-name').value = session.name;
  document.getElementById('settings-email').value = session.email;
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.checked = (loadFromStorage('theme') || 'dark') === 'dark';
  initApp();
}

function logout() {
  localStorage.removeItem('session');
  showToast('Logged out successfully', 'info');
  location.reload();
}

// ============================================================
// NAVIGATION
// ============================================================
function initNavigation() {
  const pageTitles = { dashboard:'Dashboard', tickets:'Tickets', chatbot:'AI Chatbot', faq:'FAQ Management', customers:'Customers', feedback:'Feedback', analytics:'Analytics', automation:'Automation Rules', settings:'Settings' };

  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const page = item.dataset.page;
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      document.getElementById('page-' + page).classList.add('active');
      document.getElementById('page-title').textContent = pageTitles[page] || page;
      if (page === 'dashboard') updateDashboardStats();
      if (page === 'analytics') renderAllCharts();
      if (page === 'chatbot') { const msgs = document.getElementById('chat-messages'); msgs.scrollTop = msgs.scrollHeight; }
      document.getElementById('sidebar').classList.remove('open');
    });
  });

  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.getElementById('logout-btn').addEventListener('click', logout);
}

// ============================================================
// SAMPLE DATA (only on first run)
// ============================================================
function seedSampleData() {
  if (loadFromStorage('seeded')) return;

  if (!loadFromStorage('users') || loadFromStorage('users').length === 0) {
    saveToStorage('users', [{ name:'Admin User', email:'admin@demo.com', password:'admin123', role:'admin' }]);
  }

  const tickets = [
    { id: generateId(), subject:'Login page not loading', customer:'Alice Johnson', description:'The login page shows a blank screen on Chrome.', status:'open', priority:'high', createdAt: new Date(Date.now() - 86400000*2).toISOString() },
    { id: generateId(), subject:'Billing discrepancy', customer:'Bob Smith', description:'Charged twice for the monthly subscription.', status:'in-progress', priority:'urgent', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { id: generateId(), subject:'Feature request: Dark mode', customer:'Carol White', description:'Would love a dark mode option.', status:'open', priority:'low', createdAt: new Date(Date.now() - 86400000*5).toISOString() },
    { id: generateId(), subject:'Password reset not working', customer:'David Lee', description:'Password reset emails are not arriving.', status:'resolved', priority:'medium', createdAt: new Date(Date.now() - 86400000*3).toISOString() },
    { id: generateId(), subject:'App crashes on upload', customer:'Eve Davis', description:'App crashes when uploading files >10MB.', status:'open', priority:'high', createdAt: new Date(Date.now() - 86400000*4).toISOString() },
  ];
  saveToStorage('tickets', tickets);

  const customers = [
    { id: generateId(), name:'Alice Johnson', email:'alice@example.com', phone:'+1 555-0101', company:'TechCorp' },
    { id: generateId(), name:'Bob Smith', email:'bob@example.com', phone:'+1 555-0102', company:'FinanceInc' },
    { id: generateId(), name:'Carol White', email:'carol@example.com', phone:'+1 555-0103', company:'DesignStudio' },
    { id: generateId(), name:'David Lee', email:'david@example.com', phone:'+1 555-0104', company:'DataSystems' },
    { id: generateId(), name:'Eve Davis', email:'eve@example.com', phone:'+1 555-0105', company:'CloudNet' },
  ];
  saveToStorage('customers', customers);

  const faqs = [
    { id: generateId(), question:'How do I reset my password?', answer:'Go to the login page and click "Forgot Password". Enter your email and follow the instructions sent to your inbox.', keywords:['password','reset','forgot','login'] },
    { id: generateId(), question:'What are your support hours?', answer:'Our support team is available Monday to Friday, 9 AM to 6 PM EST. For emergencies, we offer 24/7 support via our premium plan.', keywords:['hours','support','availability','time','schedule'] },
    { id: generateId(), question:'How do I upgrade my plan?', answer:'Navigate to Settings > Billing and select the plan you want to upgrade to. You can also contact our sales team for custom enterprise plans.', keywords:['upgrade','plan','billing','subscription','pricing'] },
    { id: generateId(), question:'How can I contact support?', answer:'You can reach us via email at support@aiservicehub.com, by phone at 1-800-SUPPORT, or through this chatbot.', keywords:['contact','support','email','phone','help'] },
  ];
  saveToStorage('faqs', faqs);

  const feedbacks = [
    { id: generateId(), name:'Alice Johnson', rating:5, comment:'Excellent support! My issue was resolved in minutes.', createdAt: new Date(Date.now() - 86400000*3).toISOString() },
    { id: generateId(), name:'Bob Smith', rating:4, comment:'Good service, but the wait time could be shorter.', createdAt: new Date(Date.now() - 86400000*2).toISOString() },
    { id: generateId(), name:'Carol White', rating:3, comment:'Decent experience overall.', createdAt: new Date(Date.now() - 86400000).toISOString() },
  ];
  saveToStorage('feedbacks', feedbacks);

  const rules = [
    { id: generateId(), name:'Escalate High Priority', conditionField:'priority', conditionValue:'high', actionField:'priority', actionValue:'urgent', active: true },
  ];
  saveToStorage('automationRules', rules);

  saveToStorage('seeded', true);
}

// ============================================================
// DASHBOARD
// ============================================================
function updateDashboardStats() {
  const tickets = loadFromStorage('tickets') || [];
  const customers = loadFromStorage('customers') || [];
  const feedbacks = loadFromStorage('feedbacks') || [];

  document.getElementById('stat-total-tickets').textContent = tickets.length;
  document.getElementById('stat-open-tickets').textContent = tickets.filter(t => t.status === 'open' || t.status === 'in-progress').length;
  document.getElementById('stat-customers').textContent = customers.length;

  const avgSat = feedbacks.length ? (feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length).toFixed(1) : '0.0';
  document.getElementById('stat-satisfaction').textContent = avgSat;

  // Recent tickets
  const tbody = document.getElementById('dashboard-recent-tickets');
  const recent = tickets.slice(-5).reverse();
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">No tickets yet</td></tr>';
  } else {
    tbody.innerHTML = recent.map(t => `<tr>
      <td>${t.id.substr(-5)}</td>
      <td>${escHtml(t.subject)}</td>
      <td><span class="badge badge-${t.status}">${t.status}</span></td>
      <td><span class="badge badge-${t.priority}">${t.priority}</span></td>
    </tr>`).join('');
  }

  renderDashboardChart(tickets);
}

function renderDashboardChart(tickets) {
  const canvas = document.getElementById('dashboard-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * dpr;
  canvas.height = canvas.offsetHeight * dpr;
  ctx.scale(dpr, dpr);
  const w = canvas.offsetWidth, h = canvas.offsetHeight;
  ctx.clearRect(0, 0, w, h);

  const statuses = ['open','in-progress','resolved','closed'];
  const colors = ['#3b82f6','#f59e0b','#10b981','#64748b'];
  const counts = statuses.map(s => tickets.filter(t => t.status === s).length);
  const max = Math.max(...counts, 1);

  const barW = 50, gap = 30, startX = (w - (barW * 4 + gap * 3)) / 2;
  const chartH = h - 60;

  statuses.forEach((s, i) => {
    const x = startX + i * (barW + gap);
    const barH = (counts[i] / max) * (chartH - 20);
    const y = chartH - barH;

    const grad = ctx.createLinearGradient(x, y, x, chartH);
    grad.addColorStop(0, colors[i]);
    grad.addColorStop(1, colors[i] + '44');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]);
    ctx.fill();

    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim();
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.replace('-', ' '), x + barW / 2, chartH + 18);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim();
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText(counts[i], x + barW / 2, y - 8);
  });
}

// ============================================================
// TICKETS — CRUD
// ============================================================
function createTicket(data) {
  const tickets = loadFromStorage('tickets') || [];
  const ticket = { id: generateId(), ...data, createdAt: new Date().toISOString() };
  const processed = applyAutomationRules(ticket);
  tickets.push(processed);
  saveToStorage('tickets', tickets);
  renderTickets();
  updateDashboardStats();
  showToast('Ticket created successfully', 'success');
  return processed;
}

function updateTicket(id, data) {
  const tickets = loadFromStorage('tickets') || [];
  const idx = tickets.findIndex(t => t.id === id);
  if (idx === -1) return;
  tickets[idx] = { ...tickets[idx], ...data };
  tickets[idx] = applyAutomationRules(tickets[idx]);
  saveToStorage('tickets', tickets);
  renderTickets();
  updateDashboardStats();
  showToast('Ticket updated successfully', 'success');
}

function deleteTicket(id) {
  let tickets = loadFromStorage('tickets') || [];
  tickets = tickets.filter(t => t.id !== id);
  saveToStorage('tickets', tickets);
  renderTickets();
  updateDashboardStats();
  showToast('Ticket deleted', 'info');
}

function renderTickets() {
  const tickets = loadFromStorage('tickets') || [];
  const statusFilter = document.getElementById('ticket-filter-status').value;
  const priorityFilter = document.getElementById('ticket-filter-priority').value;

  let filtered = tickets;
  if (statusFilter !== 'all') filtered = filtered.filter(t => t.status === statusFilter);
  if (priorityFilter !== 'all') filtered = filtered.filter(t => t.priority === priorityFilter);

  const tbody = document.getElementById('tickets-tbody');
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row">No tickets found</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.reverse().map(t => `<tr>
    <td>${t.id.substr(-5)}</td>
    <td>${escHtml(t.subject)}</td>
    <td>${escHtml(t.customer)}</td>
    <td><span class="badge badge-${t.status}">${t.status}</span></td>
    <td><span class="badge badge-${t.priority}">${t.priority}</span></td>
    <td>${formatDate(t.createdAt)}</td>
    <td>
      <button class="btn-icon" onclick="openEditTicket('${t.id}')" title="Edit">✏️</button>
      <button class="btn-icon danger" onclick="confirmDeleteTicket('${t.id}')" title="Delete">🗑️</button>
    </td>
  </tr>`).join('');
}

function initTickets() {
  const modal = document.getElementById('ticket-modal');
  const form = document.getElementById('ticket-form');

  document.getElementById('btn-new-ticket').addEventListener('click', () => {
    document.getElementById('ticket-modal-title').textContent = 'New Ticket';
    document.getElementById('ticket-edit-id').value = '';
    form.reset();
    clearFormErrors(form);
    modal.classList.add('show');
  });

  [document.getElementById('ticket-modal-close'), document.getElementById('ticket-cancel')].forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('show'));
  });

  document.getElementById('ticket-filter-status').addEventListener('change', renderTickets);
  document.getElementById('ticket-filter-priority').addEventListener('change', renderTickets);

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;
    if (!validateField(document.getElementById('ticket-subject'), 'ticket-subject-error', 'Subject is required')) valid = false;
    if (!validateField(document.getElementById('ticket-customer'), 'ticket-customer-error', 'Customer is required')) valid = false;
    if (!valid) return;

    const data = {
      subject: document.getElementById('ticket-subject').value.trim(),
      customer: document.getElementById('ticket-customer').value.trim(),
      description: document.getElementById('ticket-description').value.trim(),
      status: document.getElementById('ticket-status').value,
      priority: document.getElementById('ticket-priority').value,
    };
    const editId = document.getElementById('ticket-edit-id').value;
    if (editId) updateTicket(editId, data);
    else createTicket(data);
    modal.classList.remove('show');
  });

  renderTickets();
}

window.openEditTicket = function(id) {
  const tickets = loadFromStorage('tickets') || [];
  const t = tickets.find(x => x.id === id);
  if (!t) return;
  document.getElementById('ticket-modal-title').textContent = 'Edit Ticket';
  document.getElementById('ticket-edit-id').value = t.id;
  document.getElementById('ticket-subject').value = t.subject;
  document.getElementById('ticket-customer').value = t.customer;
  document.getElementById('ticket-description').value = t.description || '';
  document.getElementById('ticket-status').value = t.status;
  document.getElementById('ticket-priority').value = t.priority;
  clearFormErrors(document.getElementById('ticket-form'));
  document.getElementById('ticket-modal').classList.add('show');
};

window.confirmDeleteTicket = function(id) {
  if (confirm('Are you sure you want to delete this ticket?')) deleteTicket(id);
};

// ============================================================
// CHATBOT
// ============================================================
function chatbotResponse(message) {
  const msg = message.toLowerCase();
  const faqs = loadFromStorage('faqs') || [];

  // Check FAQ keywords first
  for (const faq of faqs) {
    const keywords = faq.keywords || [];
    if (keywords.some(kw => msg.includes(kw.toLowerCase()))) {
      return faq.answer;
    }
    if (msg.includes(faq.question.toLowerCase().split(' ').slice(0, 3).join(' '))) {
      return faq.answer;
    }
  }

  // Built-in keyword detection
  const responses = {
    'hello|hi|hey|greetings': 'Hello! How can I assist you today? I can help with tickets, billing, account issues, and more.',
    'ticket|issue|problem|bug': 'I can help with ticket-related queries! To create a new ticket, go to the Tickets section. You can track, update, or resolve tickets from there.',
    'billing|payment|charge|invoice|price': 'For billing inquiries, please check your billing settings or contact our finance team. You can also upgrade or change your plan in Settings.',
    'account|profile|settings': 'You can manage your account in the Settings page. There you can update your profile, change themes, and manage data.',
    'password|login|access|authentication': 'For password issues, use the "Forgot Password" option on the login page. If you still have trouble, contact support.',
    'status|track|update': 'You can check the status of your tickets in the Tickets section. Use the filters to find specific tickets quickly.',
    'thank|thanks|awesome|great': 'You\'re welcome! Is there anything else I can help you with?',
    'help|support|assist': 'I\'m here to help! You can ask me about tickets, billing, account settings, FAQs, or any other service-related questions.',
    'bye|goodbye|see you': 'Goodbye! Feel free to come back anytime you need assistance. Have a great day!',
    'refund|return|money back': 'For refund requests, please create a support ticket with the subject "Refund Request" and include your order details. Our team will process it within 3-5 business days.',
    'cancel|cancellation|unsubscribe': 'To cancel your subscription, go to Settings > Billing. Please note that cancellations take effect at the end of your billing cycle.',
  };

  for (const [keys, resp] of Object.entries(responses)) {
    if (keys.split('|').some(k => msg.includes(k))) return resp;
  }

  return "I'm not sure I understand that. Could you rephrase your question? I can help with tickets, billing, password issues, account settings, and more. You can also check our FAQ section for common questions.";
}

function initChatbot() {
  const chatMessages = document.getElementById('chat-messages');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');

  // Load chat history
  const history = loadFromStorage('chatHistory') || [];
  history.forEach(msg => appendChatBubble(msg.text, msg.sender, msg.time, false));

  chatForm.addEventListener('submit', e => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    const now = new Date().toISOString();
    appendChatBubble(text, 'user', now, true);

    chatInput.value = '';

    // Simulate AI thinking delay
    setTimeout(() => {
      const reply = chatbotResponse(text);
      const replyTime = new Date().toISOString();
      appendChatBubble(reply, 'bot', replyTime, true);
    }, 500 + Math.random() * 800);
  });
}

function appendChatBubble(text, sender, time, save) {
  const chatMessages = document.getElementById('chat-messages');
  const session = loadFromStorage('session') || { name: 'You' };

  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${sender}`;
  bubble.innerHTML = `
    <div class="bubble-avatar">${sender === 'bot' ? 'AI' : session.name.charAt(0).toUpperCase()}</div>
    <div class="bubble-content">
      <p>${escHtml(text)}</p>
      <span class="bubble-time">${formatTime(time)}</span>
    </div>`;
  chatMessages.appendChild(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  if (save) {
    const history = loadFromStorage('chatHistory') || [];
    history.push({ text, sender, time });
    saveToStorage('chatHistory', history);
  }
}

// ============================================================
// FAQ
// ============================================================
function initFAQ() {
  const modal = document.getElementById('faq-modal');
  const form = document.getElementById('faq-form');

  document.getElementById('btn-new-faq').addEventListener('click', () => {
    form.reset(); clearFormErrors(form); modal.classList.add('show');
  });
  [document.getElementById('faq-modal-close'), document.getElementById('faq-cancel')].forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('show'));
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;
    if (!validateField(document.getElementById('faq-question'), 'faq-question-error', 'Question is required')) valid = false;
    if (!validateField(document.getElementById('faq-answer'), 'faq-answer-error', 'Answer is required')) valid = false;
    if (!valid) return;

    const faqs = loadFromStorage('faqs') || [];
    faqs.push({
      id: generateId(),
      question: document.getElementById('faq-question').value.trim(),
      answer: document.getElementById('faq-answer').value.trim(),
      keywords: document.getElementById('faq-keywords').value.split(',').map(k => k.trim()).filter(Boolean),
    });
    saveToStorage('faqs', faqs);
    renderFAQs();
    modal.classList.remove('show');
    showToast('FAQ added successfully', 'success');
  });

  renderFAQs();
}

function renderFAQs() {
  const faqs = loadFromStorage('faqs') || [];
  const list = document.getElementById('faq-list');
  if (faqs.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No FAQ items yet. Add one to get started!</p></div>';
    return;
  }
  list.innerHTML = faqs.map(f => `
    <div class="faq-item">
      <div class="faq-item-header">
        <div>
          <h4>${escHtml(f.question)}</h4>
          <p>${escHtml(f.answer)}</p>
          ${f.keywords && f.keywords.length ? `<div class="faq-keywords">${f.keywords.map(k => `<span>${escHtml(k)}</span>`).join('')}</div>` : ''}
        </div>
        <button class="btn-icon danger" onclick="deleteFAQ('${f.id}')" title="Delete">🗑️</button>
      </div>
    </div>`).join('');
}

window.deleteFAQ = function(id) {
  if (!confirm('Delete this FAQ?')) return;
  let faqs = loadFromStorage('faqs') || [];
  faqs = faqs.filter(f => f.id !== id);
  saveToStorage('faqs', faqs);
  renderFAQs();
  showToast('FAQ deleted', 'info');
};

// ============================================================
// CUSTOMERS
// ============================================================
function initCustomers() {
  const modal = document.getElementById('customer-modal');
  const form = document.getElementById('customer-form');

  document.getElementById('btn-new-customer').addEventListener('click', () => {
    document.getElementById('customer-modal-title').textContent = 'Add Customer';
    document.getElementById('customer-edit-id').value = '';
    form.reset(); clearFormErrors(form); modal.classList.add('show');
  });
  [document.getElementById('customer-modal-close'), document.getElementById('customer-cancel')].forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('show'));
  });

  document.getElementById('customer-search').addEventListener('input', renderCustomers);

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;
    if (!validateField(document.getElementById('customer-name'), 'customer-name-error', 'Name is required')) valid = false;
    if (!validateField(document.getElementById('customer-email'), 'customer-email-error', 'Email is required')) valid = false;
    if (!valid) return;

    const data = {
      name: document.getElementById('customer-name').value.trim(),
      email: document.getElementById('customer-email').value.trim(),
      phone: document.getElementById('customer-phone').value.trim(),
      company: document.getElementById('customer-company').value.trim(),
    };
    const editId = document.getElementById('customer-edit-id').value;
    const customers = loadFromStorage('customers') || [];
    if (editId) {
      const idx = customers.findIndex(c => c.id === editId);
      if (idx !== -1) customers[idx] = { ...customers[idx], ...data };
      showToast('Customer updated', 'success');
    } else {
      customers.push({ id: generateId(), ...data });
      showToast('Customer added', 'success');
    }
    saveToStorage('customers', customers);
    renderCustomers();
    updateDashboardStats();
    modal.classList.remove('show');
  });

  renderCustomers();
}

function renderCustomers() {
  const customers = loadFromStorage('customers') || [];
  const search = (document.getElementById('customer-search').value || '').toLowerCase();
  const filtered = search ? customers.filter(c => c.name.toLowerCase().includes(search) || c.email.toLowerCase().includes(search) || (c.company || '').toLowerCase().includes(search)) : customers;

  const tbody = document.getElementById('customers-tbody');
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No customers found</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.map(c => `<tr>
    <td>${c.id.substr(-5)}</td>
    <td>${escHtml(c.name)}</td>
    <td>${escHtml(c.email)}</td>
    <td>${escHtml(c.phone || '—')}</td>
    <td>${escHtml(c.company || '—')}</td>
    <td>
      <button class="btn-icon" onclick="openEditCustomer('${c.id}')" title="Edit">✏️</button>
      <button class="btn-icon danger" onclick="confirmDeleteCustomer('${c.id}')" title="Delete">🗑️</button>
    </td>
  </tr>`).join('');
}

window.openEditCustomer = function(id) {
  const customers = loadFromStorage('customers') || [];
  const c = customers.find(x => x.id === id);
  if (!c) return;
  document.getElementById('customer-modal-title').textContent = 'Edit Customer';
  document.getElementById('customer-edit-id').value = c.id;
  document.getElementById('customer-name').value = c.name;
  document.getElementById('customer-email').value = c.email;
  document.getElementById('customer-phone').value = c.phone || '';
  document.getElementById('customer-company').value = c.company || '';
  clearFormErrors(document.getElementById('customer-form'));
  document.getElementById('customer-modal').classList.add('show');
};

window.confirmDeleteCustomer = function(id) {
  if (!confirm('Delete this customer?')) return;
  let customers = loadFromStorage('customers') || [];
  customers = customers.filter(c => c.id !== id);
  saveToStorage('customers', customers);
  renderCustomers();
  updateDashboardStats();
  showToast('Customer deleted', 'info');
};

// ============================================================
// FEEDBACK
// ============================================================
function initFeedback() {
  const form = document.getElementById('feedback-form');
  const stars = document.querySelectorAll('#star-rating .star');

  stars.forEach(star => {
    star.addEventListener('click', () => {
      const val = parseInt(star.dataset.value);
      document.getElementById('feedback-rating').value = val;
      stars.forEach(s => s.classList.toggle('active', parseInt(s.dataset.value) <= val));
    });
    star.addEventListener('mouseenter', () => {
      const val = parseInt(star.dataset.value);
      stars.forEach(s => s.style.color = parseInt(s.dataset.value) <= val ? '#f59e0b' : '');
    });
    star.addEventListener('mouseleave', () => {
      stars.forEach(s => s.style.color = '');
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;
    if (!validateField(document.getElementById('feedback-name'), 'feedback-name-error', 'Name is required')) valid = false;
    const rating = parseInt(document.getElementById('feedback-rating').value);
    if (!rating || rating < 1) {
      document.getElementById('feedback-rating-error').textContent = 'Please select a rating';
      valid = false;
    } else {
      document.getElementById('feedback-rating-error').textContent = '';
    }
    if (!valid) return;

    const feedbacks = loadFromStorage('feedbacks') || [];
    feedbacks.push({
      id: generateId(),
      name: document.getElementById('feedback-name').value.trim(),
      rating: rating,
      comment: document.getElementById('feedback-comment').value.trim(),
      createdAt: new Date().toISOString(),
    });
    saveToStorage('feedbacks', feedbacks);
    renderFeedback();
    updateDashboardStats();
    form.reset();
    stars.forEach(s => s.classList.remove('active'));
    document.getElementById('feedback-rating').value = '0';
    showToast('Feedback submitted! Thank you.', 'success');
  });

  renderFeedback();
}

function renderFeedback() {
  const feedbacks = loadFromStorage('feedbacks') || [];
  const avg = feedbacks.length ? (feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length) : 0;

  document.getElementById('avg-score-badge').textContent = avg.toFixed(1) + ' / 5.0';
  document.getElementById('satisfaction-meter-fill').style.width = (avg / 5 * 100) + '%';
  document.getElementById('feedback-count').textContent = feedbacks.length;

  const list = document.getElementById('feedback-list');
  if (feedbacks.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No feedback yet</p></div>';
    return;
  }
  list.innerHTML = feedbacks.slice().reverse().map(f => `
    <div class="feedback-item">
      <div class="feedback-item-stars">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</div>
      <div class="feedback-item-content">
        <div class="feedback-item-name">${escHtml(f.name)}</div>
        ${f.comment ? `<div class="feedback-item-comment">${escHtml(f.comment)}</div>` : ''}
        <div class="feedback-item-date">${formatDate(f.createdAt)}</div>
      </div>
    </div>`).join('');
}

// ============================================================
// ANALYTICS (Canvas Charts)
// ============================================================
function renderAllCharts() {
  const tickets = loadFromStorage('tickets') || [];
  renderBarChart('chart-status', ['Open','In Progress','Resolved','Closed'],
    ['open','in-progress','resolved','closed'].map(s => tickets.filter(t => t.status === s).length),
    ['#3b82f6','#f59e0b','#10b981','#64748b']);

  renderBarChart('chart-priority', ['Low','Medium','High','Urgent'],
    ['low','medium','high','urgent'].map(p => tickets.filter(t => t.priority === p).length),
    ['#10b981','#3b82f6','#f59e0b','#ef4444']);

  renderLineChart('chart-trends', tickets);
}

function renderBarChart(canvasId, labels, data, colors) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * dpr;
  canvas.height = canvas.offsetHeight * dpr;
  ctx.scale(dpr, dpr);
  const w = canvas.offsetWidth, h = canvas.offsetHeight;
  ctx.clearRect(0, 0, w, h);

  const max = Math.max(...data, 1);
  const barW = Math.min(60, (w - 80) / labels.length - 20);
  const chartH = h - 50;
  const startX = (w - (barW + 20) * labels.length) / 2;

  labels.forEach((label, i) => {
    const x = startX + i * (barW + 20);
    const barH = (data[i] / max) * (chartH - 30);
    const y = chartH - barH;

    const grad = ctx.createLinearGradient(x, y, x, chartH);
    grad.addColorStop(0, colors[i]);
    grad.addColorStop(1, colors[i] + '44');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]);
    ctx.fill();

    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim();
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + barW / 2, chartH + 18);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim();
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText(data[i], x + barW / 2, y - 8);
  });
}

function renderLineChart(canvasId, tickets) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * dpr;
  canvas.height = canvas.offsetHeight * dpr;
  ctx.scale(dpr, dpr);
  const w = canvas.offsetWidth, h = canvas.offsetHeight;
  ctx.clearRect(0, 0, w, h);

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthlyCounts = new Array(12).fill(0);
  tickets.forEach(t => { const m = new Date(t.createdAt).getMonth(); monthlyCounts[m]++; });

  const max = Math.max(...monthlyCounts, 1);
  const chartH = h - 50;
  const chartW = w - 60;
  const stepX = chartW / 11;
  const startX = 40;

  // Grid lines
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) {
    const y = 15 + ((chartH - 15) / 4) * i;
    ctx.beginPath(); ctx.moveTo(startX, y); ctx.lineTo(w - 20, y); ctx.stroke();
  }

  // Line
  ctx.strokeStyle = '#6C63FF';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const points = [];
  months.forEach((_, i) => {
    const x = startX + i * stepX;
    const y = chartH - (monthlyCounts[i] / max) * (chartH - 30);
    points.push({ x, y });
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Fill area
  ctx.lineTo(points[points.length - 1].x, chartH);
  ctx.lineTo(points[0].x, chartH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, chartH);
  grad.addColorStop(0, 'rgba(108, 99, 255, 0.3)');
  grad.addColorStop(1, 'rgba(108, 99, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Points & labels
  points.forEach((p, i) => {
    ctx.fillStyle = '#6C63FF';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim();
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(months[i], p.x, chartH + 18);
  });
}

// ============================================================
// AUTOMATION RULES
// ============================================================
function applyAutomationRules(ticket) {
  const rules = loadFromStorage('automationRules') || [];
  const result = { ...ticket };

  rules.filter(r => r.active).forEach(rule => {
    let match = false;
    if (rule.conditionField === 'subject') {
      match = result.subject && result.subject.toLowerCase().includes(rule.conditionValue.toLowerCase());
    } else {
      match = result[rule.conditionField] && result[rule.conditionField].toLowerCase() === rule.conditionValue.toLowerCase();
    }
    if (match) {
      result[rule.actionField] = rule.actionValue;
    }
  });

  return result;
}

function initAutomation() {
  const modal = document.getElementById('rule-modal');
  const form = document.getElementById('rule-form');

  document.getElementById('btn-new-rule').addEventListener('click', () => {
    form.reset(); clearFormErrors(form);
    document.getElementById('rule-active').checked = true;
    modal.classList.add('show');
  });
  [document.getElementById('rule-modal-close'), document.getElementById('rule-cancel')].forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('show'));
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;
    if (!validateField(document.getElementById('rule-name'), 'rule-name-error', 'Rule name is required')) valid = false;
    if (!validateField(document.getElementById('rule-condition-value'), 'rule-condition-value-error', 'Condition value is required')) valid = false;
    if (!validateField(document.getElementById('rule-action-value'), 'rule-action-value-error', 'Action value is required')) valid = false;
    if (!valid) return;

    const rules = loadFromStorage('automationRules') || [];
    rules.push({
      id: generateId(),
      name: document.getElementById('rule-name').value.trim(),
      conditionField: document.getElementById('rule-condition-field').value,
      conditionValue: document.getElementById('rule-condition-value').value.trim(),
      actionField: document.getElementById('rule-action-field').value,
      actionValue: document.getElementById('rule-action-value').value.trim(),
      active: document.getElementById('rule-active').checked,
    });
    saveToStorage('automationRules', rules);
    renderRules();
    modal.classList.remove('show');
    showToast('Automation rule created', 'success');
  });

  renderRules();
}

function renderRules() {
  const rules = loadFromStorage('automationRules') || [];
  const list = document.getElementById('rules-list');
  if (rules.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No automation rules yet. Create one to automate your workflows!</p></div>';
    return;
  }
  list.innerHTML = rules.map(r => `
    <div class="rule-card">
      <div class="rule-info">
        <h4>${escHtml(r.name)}</h4>
        <span class="rule-condition">IF ${escHtml(r.conditionField)} = "${escHtml(r.conditionValue)}" → SET ${escHtml(r.actionField)} = "${escHtml(r.actionValue)}"</span>
      </div>
      <div class="rule-actions">
        <span class="rule-status ${r.active ? 'active' : 'inactive'}">${r.active ? 'Active' : 'Inactive'}</span>
        <button class="btn-icon" onclick="toggleRule('${r.id}')" title="Toggle">⚡</button>
        <button class="btn-icon danger" onclick="deleteRule('${r.id}')" title="Delete">🗑️</button>
      </div>
    </div>`).join('');
}

window.toggleRule = function(id) {
  const rules = loadFromStorage('automationRules') || [];
  const r = rules.find(x => x.id === id);
  if (r) { r.active = !r.active; saveToStorage('automationRules', rules); renderRules(); showToast(`Rule ${r.active ? 'activated' : 'deactivated'}`, 'info'); }
};

window.deleteRule = function(id) {
  if (!confirm('Delete this rule?')) return;
  let rules = loadFromStorage('automationRules') || [];
  rules = rules.filter(r => r.id !== id);
  saveToStorage('automationRules', rules);
  renderRules();
  showToast('Rule deleted', 'info');
};

// ============================================================
// SETTINGS
// ============================================================
function initSettings() {
  // Theme
  const theme = loadFromStorage('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.checked = theme === 'dark';

  themeToggle.addEventListener('change', () => {
    const newTheme = themeToggle.checked ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    saveToStorage('theme', newTheme);
    // Re-render charts for new theme colors
    const activePage = document.querySelector('.page.active');
    if (activePage && activePage.id === 'page-analytics') renderAllCharts();
    if (activePage && activePage.id === 'page-dashboard') updateDashboardStats();
  });

  // Profile
  document.getElementById('profile-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('settings-name').value.trim();
    if (!name) return;
    const session = loadFromStorage('session');
    if (session) {
      session.name = name;
      saveToStorage('session', session);
      document.getElementById('sidebar-user-name').textContent = name;
      document.getElementById('sidebar-avatar').textContent = name.charAt(0).toUpperCase();
      const users = loadFromStorage('users') || [];
      const u = users.find(x => x.email === session.email);
      if (u) { u.name = name; saveToStorage('users', users); }
    }
    showToast('Profile updated', 'success');
  });

  // Export
  document.getElementById('btn-export-data').addEventListener('click', () => {
    const data = { tickets: loadFromStorage('tickets'), customers: loadFromStorage('customers'), faqs: loadFromStorage('faqs'), feedbacks: loadFromStorage('feedbacks'), automationRules: loadFromStorage('automationRules'), chatHistory: loadFromStorage('chatHistory') };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ai-service-hub-export.json';
    a.click();
    showToast('Data exported successfully', 'success');
  });

  // Reset
  document.getElementById('btn-reset-data').addEventListener('click', () => {
    if (!confirm('This will delete ALL application data. Are you sure?')) return;
    const keysToKeep = ['session', 'users', 'theme'];
    const kept = {};
    keysToKeep.forEach(k => { const v = localStorage.getItem(k); if (v) kept[k] = v; });
    localStorage.clear();
    Object.entries(kept).forEach(([k, v]) => localStorage.setItem(k, v));
    seedSampleData();
    renderTickets(); renderCustomers(); renderFAQs(); renderFeedback(); renderRules(); updateDashboardStats();
    showToast('All data has been reset', 'warning');
  });
}

// ---- Clock ----
function updateClock() {
  const el = document.getElementById('current-time');
  if (el) el.textContent = new Date().toLocaleString('en-US', { weekday:'short', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
}

// ---- HTML Escape ----
function escHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ============================================================
// INIT
// ============================================================
function initApp() {
  seedSampleData();
  initNavigation();
  initTickets();
  initChatbot();
  initFAQ();
  initCustomers();
  initFeedback();
  initAutomation();
  initSettings();
  updateDashboardStats();
  updateClock();
  setInterval(updateClock, 30000);
}

// Start
document.addEventListener('DOMContentLoaded', initAuth);
