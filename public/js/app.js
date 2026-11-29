
'use strict';

// Elementos da interface
const elements = {
  citySearch: document.querySelector('#city-search'),
  cityList: document.querySelector('#city-list'),
  cityStatus: document.querySelector('#city-status'),
  cityCount: document.querySelector('#city-count'),
  cityListCount: document.querySelector('#city-list-count'),

  selectedCity: document.querySelector('#selected-city'),
  pointSearch: document.querySelector('#point-search'),
  pointsList: document.querySelector('#points-list'),
  pointsStatus: document.querySelector('#points-status'),
  pointsCount: document.querySelector('#points-count')
};

// Estado atual da interface
const state = {
  cities: [],
  points: [],
  selectedCity: null,
  requestId: 0,
  abortController: null
};

// Normaliza palavras para pesquisar sem acentos
function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

// Cria elementos sem inserir HTML nao confiavel
function createTextElement(tag, text, className = '') {
  const element = document.createElement(tag);

  element.textContent = String(text);
  element.className = className;

  return element;
}

// Atualiza mensagens informativas ou de erro
function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.hidden = !message;

  element.classList.toggle('is-error', isError);
}

// Consulta a API REST
async function fetchData(endpoint, signal) {
  const response = await fetch(endpoint, {
    headers: {
      Accept: 'application/json'
    },
    signal
  });

  let body;

  try {
    body = await response.json();
  } catch {
    throw new Error('A API não retornou um JSON válido.');
  }

  if (!response.ok || body?.success !== true) {
    throw new Error(
      body?.message ||
      `Falha na consulta. HTTP ${response.status}`
    );
  }

  return body.data;
}

// Lista as cidades e aplica o filtro de pesquisa
function renderCities() {
  const search = normalizeText(
    elements.citySearch.value.trim()
  );

  const filteredCities = state.cities.filter((city) => {
    return normalizeText(city.name).includes(search);
  });

  const fragment = document.createDocumentFragment();

  for (const city of filteredCities) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'city-button';
    button.dataset.cityId = String(city.id);

    button.setAttribute(
      'aria-pressed',
      String(state.selectedCity?.id === city.id)
    );

    button.append(
      createTextElement('strong', city.name),
      createTextElement(
        'span',
        `Código IBGE: ${city.ibgeCode}`,
        'muted-text'
      )
    );

    button.addEventListener('click', () => {
      selectCity(city);
    });

    fragment.appendChild(button);
  }

  elements.cityList.replaceChildren(fragment);

  elements.cityListCount.textContent =
    `${filteredCities.length} de ${state.cities.length}`;

  if (state.cities.length === 0) {
    setMessage(
      elements.cityStatus,
      'Nenhum município está cadastrado na API.'
    );
  } else if (filteredCities.length === 0) {
    setMessage(
      elements.cityStatus,
      'Nenhuma cidade encontrada para essa pesquisa.'
    );
  } else {
    setMessage(elements.cityStatus, '');
  }
}

// Busca os municipios no PostgreSQL por meio da API
async function loadCities() {
  try {
    setMessage(
      elements.cityStatus,
      'Carregando municípios...'
    );

    const cities = await fetchData('/cities');

    if (!Array.isArray(cities)) {
      throw new Error('Formato de cidades inválido.');
    }

    state.cities = cities;

    elements.cityCount.textContent = String(
      cities.length
    );

    renderCities();

  } catch (error) {
    console.error('Falha ao buscar cidades:', error);

    elements.cityCount.textContent = '—';
    elements.cityList.replaceChildren();

    setMessage(
      elements.cityStatus,
      'Não foi possível carregar os municípios. ' +
      'Verifique a conexão com a API e recarregue a página.',
      true
    );
  }
}

// Exibe datas no formato brasileiro
function formatDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return 'Não informada';
  }

  const [year, month, day] = value.split('-');

  return `${day}/${month}/${year}`;
}

// Adiciona um campo aos detalhes da unidade
function addDetail(list, label, value) {
  const container = document.createElement('div');

  const dt = createTextElement('dt', label);
  const dd = document.createElement('dd');

  if (typeof value === 'string') {
    dd.textContent = value || 'Não informado';
  } else {
    dd.appendChild(value);
  }

  container.append(dt, dd);
  list.appendChild(container);
}

// Cria um link de fonte somente para HTTPS
function createSourceLink(sourceUrl) {
  let url;

  try {
    url = new URL(sourceUrl);

    if (url.protocol !== 'https:') {
      throw new Error('Protocolo não permitido');
    }
  } catch {
    return createTextElement(
      'span',
      'Fonte não informada'
    );
  }

  const link = document.createElement('a');

  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'source-link';
  link.textContent = 'Consultar fonte cadastrada';

  return link;
}

// Cria um card com as informacoes de um ponto
function createPointCard(point) {
  const card = document.createElement('article');

  card.className = 'point-card';

  card.append(
    createTextElement(
      'span',
      'UNIDADE CADASTRADA',
      'point-kicker'
    ),
    createTextElement('h4', point.name),
    createTextElement(
      'p',
      point.neighborhood || 'Bairro não informado'
    )
  );

  const details = document.createElement('details');

  const summary = createTextElement(
    'summary',
    'Ver detalhes da unidade'
  );

  const list = document.createElement('dl');

  list.className = 'point-details';

  addDetail(
    list,
    'Endereço',
    point.address || 'Não informado'
  );

  addDetail(
    list,
    'Bairro',
    point.neighborhood || 'Não informado'
  );

  addDetail(
    list,
    'Telefone',
    point.phone || 'Não informado'
  );

  addDetail(
    list,
    'Horário de funcionamento',
    point.openingHours || 'Não informado'
  );

  const vaccines =
    Array.isArray(point.vaccines) &&
    point.vaccines.length > 0
      ? point.vaccines.join(', ')
      : 'Sem informação cadastrada';

  addDetail(list, 'Vacinas cadastradas', vaccines);

  addDetail(
    list,
    'Última verificação',
    formatDate(point.verifiedAt)
  );

  addDetail(
    list,
    'Fonte das informações',
    createSourceLink(point.sourceUrl)
  );

  details.append(summary, list);
  card.appendChild(details);

  return card;
}

// Aplica o filtro de pesquisa dos pontos
function renderPoints() {
  const search = normalizeText(
    elements.pointSearch.value.trim()
  );

  if (state.points.length === 0) {
    elements.pointsList.replaceChildren();

    elements.pointsCount.textContent = '0 pontos';

    setMessage(
      elements.pointsStatus,
      'Ainda não há pontos de vacinação cadastrados ' +
      'para esta cidade.'
    );

    return;
  }

  const filteredPoints = state.points.filter((point) => {
    const name = normalizeText(point.name);

    const neighborhood = normalizeText(
      point.neighborhood
    );

    return (
      name.includes(search) ||
      neighborhood.includes(search)
    );
  });

  const fragment = document.createDocumentFragment();

  for (const point of filteredPoints) {
    fragment.appendChild(createPointCard(point));
  }

  elements.pointsList.replaceChildren(fragment);

  elements.pointsCount.textContent =
    `${filteredPoints.length} de ${state.points.length}`;

  if (filteredPoints.length === 0) {
    setMessage(
      elements.pointsStatus,
      'Nenhum ponto encontrado para essa pesquisa.'
    );
  } else {
    setMessage(elements.pointsStatus, '');
  }
}

// Consulta os pontos da cidade escolhida
async function selectCity(city) {
  // Cancela consultas anteriores ainda pendentes
  if (state.abortController) {
    state.abortController.abort();
  }

  const controller = new AbortController();

  state.abortController = controller;
  state.requestId += 1;

  const currentRequest = state.requestId;

  state.selectedCity = city;
  state.points = [];

  elements.selectedCity.textContent = city.name;
  elements.pointSearch.value = '';
  elements.pointSearch.disabled = true;
  elements.pointsCount.textContent = '';

  elements.pointsList.replaceChildren();

  // Atualiza visualmente a cidade selecionada
  const buttons = elements.cityList.querySelectorAll(
    '.city-button'
  );

  for (const button of buttons) {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.cityId === String(city.id))
    );
  }

  setMessage(
    elements.pointsStatus,
    'Consultando os pontos de vacinação...'
  );

  try {
    const points = await fetchData(
      `/vaccination-points/${encodeURIComponent(city.id)}`,
      controller.signal
    );

    // Ignora resultados de solicitacoes antigas
    if (currentRequest !== state.requestId) {
      return;
    }

    if (!Array.isArray(points)) {
      throw new Error('Formato dos pontos inválido.');
    }

    state.points = points;

    elements.pointSearch.disabled = points.length === 0;

    renderPoints();

  } catch (error) {
    // Uma consulta cancelada nao representa uma falha
    if (
      error.name === 'AbortError' ||
      currentRequest !== state.requestId
    ) {
      return;
    }

    console.error(
      'Falha ao buscar pontos de vacinação:',
      error
    );

    setMessage(
      elements.pointsStatus,
      'Não foi possível consultar os pontos desta cidade. ' +
      'Selecione a cidade novamente para tentar.',
      true
    );
  }
}

// Pesquisa de municipios
elements.citySearch.addEventListener('input', () => {
  renderCities();
});

// Pesquisa de pontos de vacinacao
elements.pointSearch.addEventListener('input', () => {
  renderPoints();
});

// Inicia a aplicacao consultando os municipios
loadCities();
