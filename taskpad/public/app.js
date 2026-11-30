const list = document.getElementById('list');
const status = document.getElementById('status');

function setStatus(message) {
  if (!status) return;
  status.textContent = message || '';
}

function clearStatus() {
  setStatus('');
}

document.getElementById('title').addEventListener('input', () => {
  clearStatus();
});

async function load() {
  const tasks = await (await fetch('/api/tasks')).json();
  list.innerHTML = '';
  tasks.forEach(t => {
    const li = document.createElement('li');
    li.textContent = t.title + ' ';
    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.onclick = async () => { await fetch('/api/tasks/' + t.id, { method: 'DELETE' }); load(); };
    li.appendChild(del);
    list.appendChild(li);
  });
}

document.getElementById('add').onclick = async () => {
  const trimmedTitle = (document.getElementById('title').value || '').trim();
  if (!trimmedTitle) {
    setStatus('Task title cannot be blank.');
    return; // IMPORTANT: do not POST
  }

  await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: trimmedTitle })
  });
  document.getElementById('title').value = '';
  clearStatus();
  load();
};

load();
