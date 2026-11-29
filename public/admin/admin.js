'use strict';

const ui = {
  loginScreen: document.querySelector('#login-screen'),
  dashboardScreen: document.querySelector('#dashboard-screen'),
  loginForm: document.querySelector('#login-form'),
  username: document.querySelector('#username'),
  password: document.querySelector('#password'),
  loginButton: document.querySelector('#login-button'),
  loginMessage: document.querySelector('#login-message'),
  logoutButton: document.querySelector('#logout-button'),
  refreshButton: document.querySelector('#refresh-button'),
  adminUsername: document.querySelector('#admin-username'),
  citiesTotal: document.querySelector('#cities-total'),
  pointsTotal: document.querySelector('#points-total'),
  vaccinesTotal: document.querySelector('#vaccines-total'),
  catalogTotal: document.querySelector('#catalog-total'),
  citySummaryBody: document.querySelector('#city-summary-body'),
  dashboardMessage: document.querySelector('#dashboard-message'),
  newVaccineButton: document.querySelector('#new-vaccine-button'),
  vaccineFormPanel: document.querySelector('#vaccine-form-panel'),
  vaccineForm: document.querySelector('#vaccine-form'),
  vaccineFormTitle: document.querySelector('#vaccine-form-title'),
  vaccineName: document.querySelector('#vaccine-name'),
  vaccineDescription: document.querySelector('#vaccine-description'),
  vaccineSaveButton: document.querySelector('#vaccine-save-button'),
  vaccineCancelButton: document.querySelector('#vaccine-cancel-button'),
  vaccineActionMessage: document.querySelector('#vaccine-action-message'),
  vaccineListMessage: document.querySelector('#vaccine-list-message'),
  vaccineSearch: document.querySelector('#vaccine-search'),
  vaccineTableBody: document.querySelector('#vaccine-table-body'),
  refreshVaccinesButton: document.querySelector('#refresh-vaccines-button'),
  newLinkButton: document.querySelector('#new-link-button'),
  linkFormPanel: document.querySelector('#link-form-panel'),
  linkFormTitle: document.querySelector('#link-form-title'),
  linkForm: document.querySelector('#link-form'),
  linkCity: document.querySelector('#link-city'),
  linkPoint: document.querySelector('#link-point'),
  linkVaccine: document.querySelector('#link-vaccine'),
  linkVerifiedAt: document.querySelector('#link-verified-at'),
  linkSourceUrl: document.querySelector('#link-source-url'),
  linkSaveButton: document.querySelector('#link-save-button'),
  linkCancelButton: document.querySelector('#link-cancel-button'),
  linkActionMessage: document.querySelector('#link-action-message'),
  linkListMessage: document.querySelector('#link-list-message'),
  linkTableBody: document.querySelector('#link-table-body'),
  linkSearch: document.querySelector('#link-search'),
  refreshLinksButton: document.querySelector('#refresh-links-button')
};

let vaccineCatalog = [];
let editingVaccineId = null;
let mutationInProgress = false;
let linkedRecords = [];
let citiesForLinks = [];
let pointsByCity = new Map();
let editingLink = null;
let linkMutationInProgress = false;

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('is-error', isError);
  element.hidden = !message;
}

async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Confira o servidor.');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true) {
    const error = new Error(body?.message || `Falha na solicitação (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }

  return body.data;
}

function resetVaccineForm() {
  editingVaccineId = null;
  ui.vaccineForm.reset();
  ui.vaccineFormPanel.hidden = true;
  ui.vaccineFormTitle.textContent = 'Cadastrar vacina';
  ui.vaccineSaveButton.textContent = 'Salvar vacina';
}

function showLogin() {
  ui.dashboardScreen.hidden = true;
  ui.loginScreen.hidden = false;
  ui.adminUsername.textContent = '';
  ui.password.value = '';
  vaccineCatalog = [];
  ui.vaccineTableBody.replaceChildren();
  ui.catalogTotal.textContent = '—';
  resetVaccineForm();
  resetLinkForm();
  linkedRecords = [];
  citiesForLinks = [];
  pointsByCity = new Map();
  ui.linkTableBody.replaceChildren();
}

function sessionExpired() {
  showLogin();
  showMessage(ui.loginMessage, 'Sua sessão expirou. Entre novamente.', true);
}

function showDashboard(user) {
  ui.adminUsername.textContent = user.username;
  ui.loginScreen.hidden = true;
  ui.dashboardScreen.hidden = false;
  ui.password.value = '';
  showMessage(ui.loginMessage, '');
}

function makeCell(value) {
  const td = document.createElement('td');
  td.textContent = String(value);
  return td;
}

async function loadSummary() {
  ui.refreshButton.disabled = true;
  ui.citiesTotal.textContent = '—';
  ui.pointsTotal.textContent = '—';
  ui.vaccinesTotal.textContent = '—';
  ui.citySummaryBody.replaceChildren();
  showMessage(ui.dashboardMessage, 'Carregando informações...');

  try {
    // Confirma a sessao antes de carregar os dados da area administrativa.
    await apiRequest('/admin/auth/me');

    const cities = await apiRequest('/cities');
    if (!Array.isArray(cities)) {
      throw new Error('Formato inválido na consulta de municípios.');
    }

    const results = await Promise.all(cities.map(async (city) => {
      const points = await apiRequest(`/vaccination-points/${encodeURIComponent(city.id)}`);
      if (!Array.isArray(points)) {
        throw new Error('Formato inválido na consulta das unidades.');
      }
      return { city, points };
    }));

    const vaccineNames = new Set();
    let totalPoints = 0;
    const fragment = document.createDocumentFragment();

    for (const { city, points } of results) {
      totalPoints += points.length;
      for (const point of points) {
        for (const vaccine of Array.isArray(point.vaccines) ? point.vaccines : []) {
          vaccineNames.add(String(vaccine).trim().toLocaleLowerCase('pt-BR'));
        }
      }
      const tr = document.createElement('tr');
      tr.append(makeCell(city.name), makeCell(points.length));
      fragment.appendChild(tr);
    }

    ui.citySummaryBody.replaceChildren(fragment);
    ui.citiesTotal.textContent = String(cities.length);
    ui.pointsTotal.textContent = String(totalPoints);
    ui.vaccinesTotal.textContent = String(vaccineNames.size);
    showMessage(ui.dashboardMessage, 'Dados atualizados com sucesso.');
  } catch (error) {
    if (error.status === 401) {
      sessionExpired();
      return;
    }
    showMessage(ui.dashboardMessage, error.message, true);
  } finally {
    ui.refreshButton.disabled = false;
  }
}

function renderVaccines() {
  const query = ui.vaccineSearch.value.trim().toLocaleLowerCase('pt-BR');
  const matching = vaccineCatalog.filter((vaccine) =>
    `${vaccine.name} ${vaccine.description || ''}`.toLocaleLowerCase('pt-BR').includes(query)
  );
  const fragment = document.createDocumentFragment();

  for (const vaccine of matching) {
    const tr = document.createElement('tr');
    const nameCell = makeCell(vaccine.name);
    nameCell.classList.add('vaccine-name-cell');
    const descriptionCell = makeCell(vaccine.description || 'Sem descrição');
    descriptionCell.classList.add('vaccine-description-cell');

    const actionCell = document.createElement('td');
    const actionContainer = document.createElement('div');
    actionContainer.className = 'vaccine-table-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'vaccine-edit-button';
    editButton.textContent = 'Editar';
    editButton.setAttribute('aria-label', `Editar ${vaccine.name}`);
    editButton.addEventListener('click', () => startEdit(vaccine));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'vaccine-delete-button';
    deleteButton.textContent = 'Excluir';
    deleteButton.setAttribute('aria-label', `Excluir ${vaccine.name}`);
    deleteButton.addEventListener('click', () => deleteVaccine(vaccine));

    actionContainer.append(editButton, deleteButton);
    actionCell.appendChild(actionContainer);
    tr.append(nameCell, descriptionCell, actionCell);
    fragment.appendChild(tr);
  }

  ui.vaccineTableBody.replaceChildren(fragment);
  if (vaccineCatalog.length === 0) {
    showMessage(ui.vaccineListMessage, 'Nenhuma vacina cadastrada. Clique em “Nova vacina” para começar.');
  } else if (matching.length === 0) {
    showMessage(ui.vaccineListMessage, 'Nenhuma vacina corresponde à busca.');
  } else {
    showMessage(ui.vaccineListMessage, `${matching.length} vacina(s) exibida(s) de ${vaccineCatalog.length} cadastrada(s).`);
  }
}

async function loadVaccines() {
  ui.refreshVaccinesButton.disabled = true;
  showMessage(ui.vaccineListMessage, 'Carregando vacinas...');
  try {
    const data = await apiRequest('/admin/vaccines');
    if (!Array.isArray(data)) {
      throw new Error('Formato inválido na consulta de vacinas.');
    }
    vaccineCatalog = data;
    ui.catalogTotal.textContent = String(data.length);
    renderVaccines();
    renderVaccineOptions();
    return true;
  } catch (error) {
    if (error.status === 401) {
      sessionExpired();
    } else {
      showMessage(ui.vaccineListMessage, error.message, true);
    }
    return false;
  } finally {
    ui.refreshVaccinesButton.disabled = false;
  }
}

function openCreateForm() {
  if (mutationInProgress) return;
  resetVaccineForm();
  showMessage(ui.vaccineActionMessage, '');
  ui.vaccineFormPanel.hidden = false;
  ui.vaccineName.focus();
}

function startEdit(vaccine) {
  if (mutationInProgress) return;
  editingVaccineId = vaccine.id;
  ui.vaccineFormTitle.textContent = `Editar vacina: ${vaccine.name}`;
  ui.vaccineName.value = vaccine.name;
  ui.vaccineDescription.value = vaccine.description || '';
  ui.vaccineSaveButton.textContent = 'Salvar alterações';
  ui.vaccineFormPanel.hidden = false;
  showMessage(ui.vaccineActionMessage, '');
  ui.vaccineFormPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  ui.vaccineName.focus();
}

async function saveVaccine(event) {
  event.preventDefault();
  if (mutationInProgress) return;

  const name = ui.vaccineName.value.trim().replace(/\s+/g, ' ');
  const description = ui.vaccineDescription.value.trim();
  if (name.length < 2 || name.length > 100 || description.length > 1000) {
    showMessage(ui.vaccineActionMessage, 'Verifique o nome (2 a 100 caracteres) e a descrição (até 1000).', true);
    return;
  }

  const isEditing = editingVaccineId !== null;
  const url = isEditing ? `/admin/vaccines/${encodeURIComponent(editingVaccineId)}` : '/admin/vaccines';
  mutationInProgress = true;
  ui.vaccineSaveButton.disabled = true;
  ui.vaccineCancelButton.disabled = true;
  showMessage(ui.vaccineActionMessage, 'Salvando informações...');

  try {
    await apiRequest(url, {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Vacina-Admin': '1' },
      body: JSON.stringify({ name, description: description || null })
    });
    resetVaccineForm();
    showMessage(ui.vaccineActionMessage, isEditing ? 'Vacina atualizada com sucesso.' : 'Vacina cadastrada com sucesso.');
    await loadVaccines();
  } catch (error) {
    if (error.status === 401) {
      sessionExpired();
    } else {
      showMessage(ui.vaccineActionMessage, error.message, true);
    }
  } finally {
    mutationInProgress = false;
    ui.vaccineSaveButton.disabled = false;
    ui.vaccineCancelButton.disabled = false;
  }
}

async function deleteVaccine(vaccine) {
  if (mutationInProgress) return;
  if (!window.confirm(`Deseja realmente excluir “${vaccine.name}”? Essa operação não poderá ser desfeita.`)) {
    return;
  }
  mutationInProgress = true;
  ui.refreshVaccinesButton.disabled = true;
  showMessage(ui.vaccineActionMessage, 'Excluindo vacina...');

  try {
    await apiRequest(`/admin/vaccines/${encodeURIComponent(vaccine.id)}`, {
      method: 'DELETE',
      headers: { 'X-Vacina-Admin': '1' }
    });
    if (editingVaccineId === vaccine.id) resetVaccineForm();
    showMessage(ui.vaccineActionMessage, 'Vacina excluída com sucesso.');
    await loadVaccines();
  } catch (error) {
    if (error.status === 401) {
      sessionExpired();
    } else {
      showMessage(ui.vaccineActionMessage, error.message, true);
    }
  } finally {
    mutationInProgress = false;
    ui.refreshVaccinesButton.disabled = false;
  }
}


function fillOptions(select, items, placeholder) {
  const previous = select.value;
  const frag = document.createDocumentFragment();
  const first = document.createElement('option');
  first.value = '';
  first.textContent = placeholder;
  frag.appendChild(first);
  for (const item of items) {
    const opt = document.createElement('option');
    opt.value = String(item.id);
    opt.textContent = item.name;
    frag.appendChild(opt);
  }
  select.replaceChildren(frag);
  if (items.some((item) => String(item.id) === previous)) select.value = previous;
}

function renderVaccineOptions() {
  fillOptions(ui.linkVaccine, vaccineCatalog, 'Selecione a vacina');
}

function renderPointOptions() {
  const points = pointsByCity.get(ui.linkCity.value) || [];
  fillOptions(ui.linkPoint, points, 'Selecione a unidade');
}

async function loadLinkOptions() {
  try {
    const cities = await apiRequest('/cities');
    if (!Array.isArray(cities)) throw new Error('Lista de municípios inválida.');
    citiesForLinks = cities;
    const values = await Promise.all(cities.map(async (city) => {
      const points = await apiRequest(`/vaccination-points/${encodeURIComponent(city.id)}`);
      if (!Array.isArray(points)) throw new Error('Lista de unidades inválida.');
      return [String(city.id), points];
    }));
    pointsByCity = new Map(values);
    fillOptions(ui.linkCity, cities, 'Selecione o município');
    renderPointOptions();
    renderVaccineOptions();
  } catch (error) {
    if (error.status === 401) sessionExpired();
    else showMessage(ui.linkListMessage, error.message, true);
  }
}

function resetLinkForm() {
  editingLink = null;
  ui.linkForm.reset();
  ui.linkFormPanel.hidden = true;
  ui.linkFormTitle.textContent = 'Cadastrar vínculo';
  ui.linkSaveButton.textContent = 'Salvar vínculo';
  ui.linkCity.disabled = false;
  ui.linkPoint.disabled = false;
  ui.linkVaccine.disabled = false;
}

function renderLinks() {
  const query = ui.linkSearch.value.trim().toLocaleLowerCase('pt-BR');
  const filtered = linkedRecords.filter((link) =>
    `${link.cityName} ${link.pointName} ${link.vaccineName}`.toLocaleLowerCase('pt-BR').includes(query)
  );
  const fragment = document.createDocumentFragment();
  for (const link of filtered) {
    const tr = document.createElement('tr');
    const place = document.createElement('td');
    place.className = 'link-point-name';
    place.textContent = `${link.cityName} — ${link.pointName}`;
    const vaccine = makeCell(link.vaccineName);
    const evidence = document.createElement('td');
    evidence.className = 'link-evidence';
    const date = document.createElement('div');
    // Formato ISO vem do backend, evitando interpretar fuso do navegador.
    const iso = String(link.verifiedAt || '');
    date.textContent = /^\d{4}-\d{2}-\d{2}$/.test(iso)
      ? `Conferido em ${iso.slice(8,10)}/${iso.slice(5,7)}/${iso.slice(0,4)}`
      : 'Data não informada';
    evidence.appendChild(date);
    if (typeof link.sourceUrl === 'string' && /^https:\/\//i.test(link.sourceUrl)) {
      const source = document.createElement('a');
      source.href = link.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'Abrir fonte';
      evidence.appendChild(source);
    }
    const actions = document.createElement('td');
    const wrapper = document.createElement('div');
    wrapper.className = 'vaccine-table-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'vaccine-edit-button';
    edit.textContent = 'Editar fonte/data';
    edit.addEventListener('click', () => editLink(link));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'vaccine-delete-button';
    remove.textContent = 'Remover vínculo';
    remove.addEventListener('click', () => removeLink(link));
    wrapper.append(edit, remove);
    actions.appendChild(wrapper);
    tr.append(place, vaccine, evidence, actions);
    fragment.appendChild(tr);
  }
  ui.linkTableBody.replaceChildren(fragment);
  showMessage(ui.linkListMessage,
    linkedRecords.length === 0
      ? 'Nenhum vínculo cadastrado. As vacinas do catálogo ainda não estão associadas a unidades.'
      : `${filtered.length} vínculo(s) exibido(s) de ${linkedRecords.length}.`);
}

async function loadLinks() {
  ui.refreshLinksButton.disabled = true;
  showMessage(ui.linkListMessage, 'Carregando vínculos...');
  try {
    const data = await apiRequest('/admin/vaccination-links');
    if (!Array.isArray(data)) throw new Error('Formato inválido na lista de vínculos.');
    linkedRecords = data;
    renderLinks();
  } catch (error) {
    if (error.status === 401) sessionExpired();
    else showMessage(ui.linkListMessage, error.message, true);
  } finally {
    ui.refreshLinksButton.disabled = false;
  }
}

function openLinkForm() {
  if (linkMutationInProgress) return;
  resetLinkForm();
  renderVaccineOptions();
  fillOptions(ui.linkCity, citiesForLinks, 'Selecione o município');
  renderPointOptions();
  showMessage(ui.linkActionMessage, '');
  ui.linkFormPanel.hidden = false;
  ui.linkCity.focus();
}

function editLink(link) {
  if (linkMutationInProgress) return;
  resetLinkForm();
  editingLink = link;
  const city = citiesForLinks.find((c) => c.name === link.cityName);
  if (city) ui.linkCity.value = String(city.id);
  renderPointOptions();
  ui.linkPoint.value = String(link.pointId);
  ui.linkVaccine.value = String(link.vaccineId);
  ui.linkVerifiedAt.value = link.verifiedAt || '';
  ui.linkSourceUrl.value = link.sourceUrl || '';
  ui.linkCity.disabled = true;
  ui.linkPoint.disabled = true;
  ui.linkVaccine.disabled = true;
  ui.linkFormTitle.textContent = `Corrigir fonte e data: ${link.vaccineName}`;
  ui.linkSaveButton.textContent = 'Salvar correção';
  ui.linkFormPanel.hidden = false;
  showMessage(ui.linkActionMessage, '');
  ui.linkFormPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  ui.linkSourceUrl.focus();
}

async function saveLink(event) {
  event.preventDefault();
  if (linkMutationInProgress) return;
  const pointId = ui.linkPoint.value;
  const vaccineId = ui.linkVaccine.value;
  const sourceUrl = ui.linkSourceUrl.value.trim();
  const verifiedAt = ui.linkVerifiedAt.value;
  if (!pointId || !vaccineId || !sourceUrl.startsWith('https://') || !verifiedAt) {
    showMessage(ui.linkActionMessage, 'Preencha unidade, vacina, fonte HTTPS e data de conferência.', true);
    return;
  }
  linkMutationInProgress = true;
  ui.linkSaveButton.disabled = true;
  ui.linkCancelButton.disabled = true;
  try {
    const isEditing = Boolean(editingLink);
    const url = isEditing
      ? `/admin/vaccination-links/${encodeURIComponent(editingLink.pointId)}/${encodeURIComponent(editingLink.vaccineId)}`
      : '/admin/vaccination-links';
    await apiRequest(url, {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Vacina-Admin': '1' },
      body: JSON.stringify({ pointId, vaccineId, sourceUrl, verifiedAt })
    });
    resetLinkForm();
    showMessage(ui.linkActionMessage, isEditing ? 'Fonte e data atualizadas.' : 'Vínculo cadastrado com sucesso.');
    await Promise.all([loadLinks(), loadSummary()]);
  } catch (error) {
    if (error.status === 401) sessionExpired();
    else showMessage(ui.linkActionMessage, error.message, true);
  } finally {
    linkMutationInProgress = false;
    ui.linkSaveButton.disabled = false;
    ui.linkCancelButton.disabled = false;
  }
}

async function removeLink(link) {
  if (linkMutationInProgress) return;
  if (!window.confirm(`Remover o vínculo entre “${link.vaccineName}” e “${link.pointName}”?`)) return;
  linkMutationInProgress = true;
  ui.refreshLinksButton.disabled = true;
  try {
    await apiRequest(`/admin/vaccination-links/${encodeURIComponent(link.pointId)}/${encodeURIComponent(link.vaccineId)}`, {
      method: 'DELETE',
      headers: { 'X-Vacina-Admin': '1' }
    });
    if (editingLink && editingLink.pointId === link.pointId && editingLink.vaccineId === link.vaccineId) resetLinkForm();
    showMessage(ui.linkActionMessage, 'Vínculo removido. A vacina continua no catálogo.');
    await Promise.all([loadLinks(), loadSummary()]);
  } catch (error) {
    if (error.status === 401) sessionExpired();
    else showMessage(ui.linkActionMessage, error.message, true);
  } finally {
    linkMutationInProgress = false;
    ui.refreshLinksButton.disabled = false;
  }
}

ui.linkCity.addEventListener('change', renderPointOptions);
ui.newLinkButton.addEventListener('click', openLinkForm);
ui.linkCancelButton.addEventListener('click', resetLinkForm);
ui.linkForm.addEventListener('submit', saveLink);
ui.linkSearch.addEventListener('input', renderLinks);
ui.refreshLinksButton.addEventListener('click', loadLinks);

ui.loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  ui.loginButton.disabled = true;
  showMessage(ui.loginMessage, 'Validando credenciais...');
  try {
    const data = await apiRequest('/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: ui.username.value.trim(),
        password: ui.password.value
      })
    });
    showDashboard(data.user);
    await Promise.all([loadSummary(), loadVaccines(), loadLinkOptions(), loadLinks()]);
  } catch (error) {
    ui.password.value = '';
    showMessage(ui.loginMessage, error.message, true);
  } finally {
    ui.loginButton.disabled = false;
  }
});

ui.logoutButton.addEventListener('click', async () => {
  ui.logoutButton.disabled = true;
  try {
    await apiRequest('/admin/auth/logout', { method: 'POST' });
    showLogin();
    showMessage(ui.loginMessage, 'Sessão encerrada.');
  } catch (error) {
    showMessage(ui.dashboardMessage, `Não foi possível sair: ${error.message}`, true);
  } finally {
    ui.logoutButton.disabled = false;
  }
});

ui.refreshButton.addEventListener('click', loadSummary);
ui.newVaccineButton.addEventListener('click', openCreateForm);
ui.vaccineCancelButton.addEventListener('click', resetVaccineForm);
ui.vaccineForm.addEventListener('submit', saveVaccine);
ui.vaccineSearch.addEventListener('input', renderVaccines);
ui.refreshVaccinesButton.addEventListener('click', loadVaccines);

async function initialize() {
  try {
    const data = await apiRequest('/admin/auth/me');
    showDashboard(data.user);
    await Promise.all([loadSummary(), loadVaccines(), loadLinkOptions(), loadLinks()]);
  } catch (error) {
    showLogin();
    if (error.status !== 401) {
      showMessage(ui.loginMessage, error.message, true);
    }
  }
}

initialize();
