const API_URL = '';

async function register() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  const res = await fetch(`${API_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  showAlert(data.message || data.error, res.ok);
}

async function login() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (res.ok) {
    localStorage.setItem('token', data.token);
    window.location.href = 'dashboard.html';
  } else {
    showAlert(data.error, false);
  }
}

// ========== DASHBOARD ==========

async function fetchDevices() {
  const token = localStorage.getItem('token');
  if (!token) return (window.location.href = 'index.html');

  const res = await fetch(`${API_URL}/devices`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  const devices = await res.json();
  const tbody = document.getElementById('deviceTable');
  tbody.innerHTML = '';

  devices.forEach(d => {
    const row = `
      <tr>
        <td>${d.deviceName}</td>
        <td>${d.status}</td>
        <td>${d.temperature}</td>
        <td>${new Date(d.lastUpdated).toLocaleString()}</td>
        <td>
          <button class="btn btn-sm btn-warning" onclick="toggleStatus('${d._id}', '${d.status}')">Toggle</button>
          <button class="btn btn-sm btn-danger" onclick="deleteDevice('${d._id}')">Delete</button>
        </td>
      </tr>`;
    tbody.innerHTML += row;
  });
}

async function toggleStatus(id, currentStatus) {
  const token = localStorage.getItem('token');
  const newStatus = currentStatus === 'online' ? 'offline' : 'online';

  await fetch(`${API_URL}/devices/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status: newStatus })
  });

  fetchDevices();
}

async function deleteDevice(id) {
  const token = localStorage.getItem('token');
  await fetch(`${API_URL}/devices/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  fetchDevices();
}

const deviceForm = document.getElementById('deviceForm');
if (deviceForm) {
  deviceForm.addEventListener('submit', async e => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    const body = {
      deviceName: document.getElementById('deviceName').value,
      status: document.getElementById('status').value,
      temperature: parseFloat(document.getElementById('temperature').value)
    };

    await fetch(`${API_URL}/devices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    e.target.reset();
    fetchDevices();
  });
}

function logout() {
  localStorage.removeItem('token');
  window.location.href = 'index.html';
}

function showAlert(message, success) {
  const alert = document.getElementById('alert');
  alert.className = `alert alert-${success ? 'success' : 'danger'}`;
  alert.textContent = message;
  alert.classList.remove('d-none');
}

if (window.location.pathname.endsWith('dashboard.html')) {
  fetchDevices();
}
