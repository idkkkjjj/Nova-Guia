const container = document.getElementById("containerTopo");
const searchInput = document.getElementById("searchInput");
const logo = document.getElementById("logoGoogle");
const audioController = document.querySelector(".audio-controller");
const customController = document.querySelector(".custom-controller");
const customBtn = document.getElementById("customBtn");
const fileInput = document.getElementById("fileInput");
const muteBtn = document.getElementById("muteBtn");
const bgMusic = document.getElementById("bgMusic");

const PADDING = 10;
const HITBOX_BOTAO = 20;
const STORAGE_KEY = "googleBarraPosicaoRel";
const STORAGE_MUTE = "musicaMutada";

let arrastando = false;
let offsetX = 0;
let offsetY = 0;
let ultimaPosicao = null;

let posRel = null;

let wpW = 0;
let wpH = 0;
let wpUrl = "";

// WALLPAPER

customBtn.addEventListener("click", function (e) {
	e.stopPropagation();
	fileInput.click();
});

fileInput.addEventListener("change", function () {
	const arquivo = fileInput.files[0];
	if (!arquivo) {
		return;
	}
	if (!arquivo.type.startsWith("image/")) {
		return;
	}
	const leitor = new FileReader();
	leitor.onload = function (e) {
		const imagem = e.target.result;
		document.body.style.backgroundImage = `url("${imagem}")`;
		lerWallpaper();
		try {
			localStorage.setItem("wallpaperPersonalizado", imagem);
		} catch (erro) {
			console.warn(
				"Não foi possível salvar a imagem no localStorage.",
				erro
			);
		}
	};
	leitor.readAsDataURL(arquivo);
});

function carregarWallpaper() {
	const salvo = localStorage.getItem("wallpaperPersonalizado");
	if (!salvo) {
		return;
	}
	document.body.style.backgroundImage = `url("${salvo}")`;
}

function lerWallpaper() {
	const m = /url\(["']?(.*?)["']?\)/.exec(
		getComputedStyle(document.body).backgroundImage
	);
	if (!m || m[1] === wpUrl) {
		return;
	}
	wpUrl = m[1];
	const img = new Image();
	img.onload = function () {
		wpW = img.naturalWidth;
		wpH = img.naturalHeight;
		aplicarPosicao();
		guardarUltimaPosicao();
	};
	img.src = wpUrl;
}

function rectWallpaper() {
	if (!wpW || !wpH) {
		return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
	}
	const s = Math.min(
		window.innerWidth / wpW,
		window.innerHeight / wpH
	);
	return {
		x: (window.innerWidth - wpW * s) / 2,
		y: (window.innerHeight - wpH * s) / 2,
		w: wpW * s,
		h: wpH * s
	};
}

function aplicarPosicao() {
	if (!posRel) {
		return;
	}
	const r = rectWallpaper();
	const w = container.offsetWidth;
	const h = container.offsetHeight;
	container.style.left = r.x + posRel.fx * r.w - w / 2 + "px";
	container.style.top = r.y + posRel.fy * r.h - h / 2 + "px";
	limitarBordas();
}

function atualizarPosRel() {
	const r = rectWallpaper();
	const w = container.offsetWidth;
	const h = container.offsetHeight;
	const left = parseFloat(container.style.left);
	const top = parseFloat(container.style.top);
	posRel = {
		fx: (left + w / 2 - r.x) / r.w,
		fy: (top + h / 2 - r.y) / r.h
	};
}

// ARRASTAR

container.addEventListener("pointerdown", function (e) {
	if (e.target.closest("input, button, .lens-panel, .sug-panel")) {
		return;
	}
	fecharLens();
	fecharSug();
	arrastando = true;
	const rect = container.getBoundingClientRect();
	offsetX = e.clientX - rect.left;
	offsetY = e.clientY - rect.top;
	guardarUltimaPosicao();
	container.setPointerCapture(e.pointerId);
	container.style.cursor = "grabbing";
});

container.addEventListener("pointermove", function (e) {
	if (!arrastando) {
		return;
	}
	const novoX = e.clientX - offsetX;
	const novoY = e.clientY - offsetY;
	container.style.left = novoX + "px";
	container.style.top = novoY + "px";
	atualizarLogo(e.clientX, e.clientY);
	limitarBordas();
	if (colideComBotoes()) {
		restaurarUltimaPosicao();
	} else {
		guardarUltimaPosicao();
		salvarPosicao();
	}
});

function pararArrasto(e) {
	if (!arrastando) {
		return;
	}
	arrastando = false;
	container.style.cursor = "grab";
	try {
		container.releasePointerCapture(e.pointerId);
	} catch (erro) {}
	limitarBordas();
	salvarPosicao();
}

container.addEventListener("pointerup", pararArrasto);
container.addEventListener("pointercancel", pararArrasto);

function atualizarLogo(mouseX, mouseY) {
	container.classList.remove(
		"logo-cima",
		"logo-baixo",
		"alinhamento-esquerda",
		"alinhamento-centro",
		"alinhamento-direita"
	);
	const largura = window.innerWidth;
	const altura = window.innerHeight;
	if (mouseX < largura * 0.25) {
		container.classList.add("alinhamento-esquerda");
	} else if (mouseX > largura * 0.75) {
		container.classList.add("alinhamento-direita");
	} else {
		container.classList.add("alinhamento-centro");
	}
	if (mouseY < altura * 0.5) {
		container.classList.add("logo-baixo");
	} else {
		container.classList.add("logo-cima");
	}
}

function limitarBordas() {
	const rect = container.getBoundingClientRect();
	let x = parseFloat(container.style.left);
	let y = parseFloat(container.style.top);
	const minimoX = PADDING;
	const maximoX = window.innerWidth - rect.width - PADDING;
	const minimoY = PADDING;
	const maximoY = window.innerHeight - rect.height - PADDING;
	x = Math.max(minimoX, Math.min(x, maximoX));
	y = Math.max(minimoY, Math.min(y, maximoY));
	container.style.left = x + "px";
	container.style.top = y + "px";
}

function colideComBotoes() {
	const conjunto = container.getBoundingClientRect();
	const botoes = [];
	if (audioController) {
		botoes.push(audioController);
	}
	if (customController) {
		botoes.push(customController);
	}
	for (const botao of botoes) {
		const rect = botao.getBoundingClientRect();
		const hitbox = {
			left: rect.left - HITBOX_BOTAO,
			right: rect.right + HITBOX_BOTAO,
			top: rect.top - HITBOX_BOTAO,
			bottom: rect.bottom + HITBOX_BOTAO
		};
		const colisao =
			conjunto.right > hitbox.left &&
			conjunto.left < hitbox.right &&
			conjunto.bottom > hitbox.top &&
			conjunto.top < hitbox.bottom;
		if (colisao) {
			return true;
		}
	}
	return false;
}

function guardarUltimaPosicao() {
	ultimaPosicao = {
		left: parseFloat(container.style.left),
		top: parseFloat(container.style.top),
		classes: container.className
	};
}

function restaurarUltimaPosicao() {
	if (!ultimaPosicao) {
		return;
	}
	container.style.left = ultimaPosicao.left + "px";
	container.style.top = ultimaPosicao.top + "px";
	container.className = ultimaPosicao.classes;
}

// SALVAR / CARREGAR

function salvarPosicao() {
	atualizarPosRel();
	const dados = {
		fx: posRel.fx,
		fy: posRel.fy,
		logo: container.classList.contains("logo-cima") ? "cima" : "baixo",
		alinhamento: container.classList.contains("alinhamento-esquerda")
			? "esquerda"
			: container.classList.contains("alinhamento-direita")
				? "direita"
				: "centro"
	};
	localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
}

function carregarPosicao() {
	const salvo = localStorage.getItem(STORAGE_KEY);

	if (!salvo) {
		// primeira vez: centro do wallpaper
		container.classList.add("logo-baixo", "alinhamento-centro");
		posRel = { fx: 0.5, fy: 0.5 };
		aplicarPosicao();
		guardarUltimaPosicao();
		salvarPosicao();
		return;
	}

	try {
		const dados = JSON.parse(salvo);
		container.classList.remove(
			"logo-cima",
			"logo-baixo",
			"alinhamento-esquerda",
			"alinhamento-centro",
			"alinhamento-direita"
		);
		container.classList.add(dados.logo === "cima" ? "logo-cima" : "logo-baixo");
		if (dados.alinhamento === "esquerda") {
			container.classList.add("alinhamento-esquerda");
		} else if (dados.alinhamento === "direita") {
			container.classList.add("alinhamento-direita");
		} else {
			container.classList.add("alinhamento-centro");
		}
		posRel = { fx: dados.fx, fy: dados.fy };
		aplicarPosicao();
		guardarUltimaPosicao();
	} catch (erro) {
		console.error("Erro ao carregar posição:", erro);
		localStorage.removeItem(STORAGE_KEY);
	}
}

function aoRedimensionar() {
	aplicarPosicao();
	guardarUltimaPosicao();
}

window.addEventListener("resize", function () {
	aoRedimensionar();
	// de novo no próximo frame, caso o tamanho ainda esteja assentando (tela cheia)
	requestAnimationFrame(aoRedimensionar);
});

container.addEventListener("dragstart", function (e) {
	e.preventDefault();
});

carregarWallpaper();
carregarPosicao();
lerWallpaper();

// MÚSICA

function atualizarEstadoMusica() {
	if (bgMusic.muted) {
		muteBtn.textContent = "DESMUTAR MUSICA";
	} else {
		muteBtn.textContent = "MUTAR MUSICA";
	}
}

function carregarEstadoMusica() {
	const salvo = localStorage.getItem(STORAGE_MUTE);
	if (salvo !== null) {
		bgMusic.muted = salvo === "true";
	}
	atualizarEstadoMusica();
}

carregarEstadoMusica();

function alternarMusica() {
	bgMusic.muted = !bgMusic.muted;
	localStorage.setItem(STORAGE_MUTE, bgMusic.muted);
	atualizarEstadoMusica();
}

muteBtn.addEventListener("click", function (e) {
	e.stopPropagation();
	alternarMusica();
});

document.addEventListener("keydown", function (e) {
	if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
		return;
	}
	if (e.key.toLowerCase() === "m") {
		alternarMusica();
	}
});

// GOOGLE LENS

const LENS_URL_BASE = "https://lens.google.com/uploadbyurl?url=";

const lensBtn = document.getElementById("lensBtn");
const lensDropdown = document.getElementById("lensDropdownMenu");
const lensUrlInput = document.getElementById("lensUrlInput");
const lensUrlBtn = document.getElementById("lensUrlBtn");
const lensDropZone = document.getElementById("lensDropZone");
const lensFileInput = document.getElementById("lensHiddenFileInput");
const lensForm = document.getElementById("lensHiddenForm");

function lensAberto() {
	return lensDropdown.classList.contains("active");
}

function abrirLens() {
	fecharSug();
	lensDropdown.classList.add("active");
	ajustarPainel(lensDropdown, 420);
	lensBtn.classList.add("ativo");
	lensUrlInput.focus();
}

function fecharLens() {
	if (lensAberto()) {
		limparPainel();
	}
	lensDropdown.classList.remove("active");
	lensBtn.classList.remove("ativo");
}

lensBtn.addEventListener("click", function (e) {
	e.stopPropagation();
	if (lensAberto()) {
		fecharLens();
		searchInput.focus();
	} else {
		abrirLens();
	}
});

document.addEventListener("click", function (e) {
	if (!lensAberto()) {
		return;
	}
	if (
		lensDropdown.contains(e.target) ||
		lensBtn.contains(e.target) ||
		e.target === lensFileInput
	) {
		return;
	}
	fecharLens();
});

document.addEventListener("keydown", function (e) {
	if (e.key === "Escape" && lensAberto()) {
		fecharLens();
		searchInput.focus();
	}
});

function enviarUrlLens() {
	let valor = lensUrlInput.value.trim();
	if (!valor) {
		return;
	}
	if (!/^https?:\/\//i.test(valor)) {
		valor = "https://" + valor;
	}
	window.open(LENS_URL_BASE + encodeURIComponent(valor), "_blank");
	lensUrlInput.value = "";
	fecharLens();
	searchInput.focus();
}

lensUrlBtn.addEventListener("click", enviarUrlLens);
lensUrlInput.addEventListener("keydown", function (e) {
	if (e.key === "Enter") {
		e.preventDefault();
		enviarUrlLens();
	}
});

function submeterLens() {
	let alvo = "_self";
	try {
		const aba = window.open("", "lensResultado");
		if (aba) {
			alvo = "lensResultado";
		}
	} catch (erro) {}
	lensForm.target = alvo;
	lensForm.submit();
}

function enviarArquivoLens(arquivo) {
	if (!arquivo || !arquivo.type.startsWith("image/")) {
		return;
	}
	const dt = new DataTransfer();
	dt.items.add(arquivo);
	lensFileInput.files = dt.files;
	submeterLens();
	fecharLens();
	searchInput.focus();
	setTimeout(function () {
		lensFileInput.value = "";
	}, 1000);
}

lensDropZone.addEventListener("click", function () {
	lensFileInput.click();
});

lensFileInput.addEventListener("change", function () {
	if (lensFileInput.files.length > 0) {
		submeterLens();
		fecharLens();
		searchInput.focus();
		setTimeout(function () {
			lensFileInput.value = "";
		}, 1000);
	}
});

["dragenter", "dragover"].forEach(function (nome) {
	lensDropZone.addEventListener(nome, function (e) {
		e.preventDefault();
		lensDropZone.classList.add("dragover");
	});
});

["dragleave", "drop"].forEach(function (nome) {
	lensDropZone.addEventListener(nome, function (e) {
		e.preventDefault();
		lensDropZone.classList.remove("dragover");
	});
});

lensDropZone.addEventListener("drop", function (e) {
	enviarArquivoLens(e.dataTransfer.files[0]);
});

document.addEventListener("paste", function (e) {
	if (!lensAberto()) {
		return;
	}
	const arquivos = e.clipboardData && e.clipboardData.files;
	if (arquivos && arquivos.length && arquivos[0].type.startsWith("image/")) {
		e.preventDefault();
		enviarArquivoLens(arquivos[0]);
	}
});

function focarBusca() {
	if (lensAberto()) {
		return;
	}
	if (document.activeElement !== searchInput) {
		searchInput.focus({ preventScroll: true });
	}
}

window.addEventListener("load", function () {
	focarBusca();
	setTimeout(focarBusca, 100);
	setTimeout(focarBusca, 400);
});
window.addEventListener("focus", focarBusca);
document.addEventListener("visibilitychange", function () {
	if (!document.hidden) {
		focarBusca();
	}
});

document.addEventListener("click", function (e) {
	if (e.target.closest("input, button, .lens-panel, .sug-panel")) {
		return;
	}
	focarBusca();
});

function ajustarPainel(el, alturaMax) {
	const rect = container.getBoundingClientRect();
	const acima = rect.top;
	const abaixo = window.innerHeight - rect.bottom;
	const logoH = logo.offsetHeight + 20;
	const cima = abaixo < acima;
	let sobPainel = false;
	let espaco;

	if (cima) {
		espaco = acima - 24 - logoH;
	} else if (acima >= logoH) {
		espaco = abaixo - 24;
	} else {
		sobPainel = true;
		espaco = abaixo - 24 - logoH;
	}

	container.classList.add("painel-aberto");
	container.classList.toggle("painel-cima", cima);
	container.classList.toggle("painel-baixo", !cima);
	container.classList.toggle("logo-sob-painel", sobPainel);

	el.style.maxHeight = Math.max(80, Math.min(espaco, alturaMax)) + "px";

	const empurrar = cima || sobPainel ? el.offsetHeight + 8 : 0;
	container.style.setProperty("--logo-push", empurrar + "px");
}

function limparPainel() {
	container.classList.remove(
		"painel-aberto",
		"painel-cima",
		"painel-baixo",
		"logo-sob-painel"
	);
	container.style.setProperty("--logo-push", "0px");
}

const sugPanel = document.getElementById("sugPanel");
const searchForm = document.getElementById("searchForm");
const HIST_KEY = "historicoBusca";
const HIST_MAX = 20;
const MAX_HIST = 3;
const MAX_WEB = 5;

const SVG_RELOGIO =
	'<svg class="sug-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const SVG_LUPA =
	'<svg class="sug-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';

let digitado = "";
let sugItens = [];
let sugSel = -1;
let sugWeb = [];
let sugAviso = false;
let sugTimer = null;
let sugReq = 0;
let jsonpN = 0;
let sugReceber = null;

function lerHistorico() {
	try {
		const h = JSON.parse(localStorage.getItem(HIST_KEY));
		return Array.isArray(h) ? h : [];
	} catch (erro) {
		return [];
	}
}

function gravarHistorico(h) {
	try {
		localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(0, HIST_MAX)));
	} catch (erro) {}
}

function salvarHistorico(texto) {
	texto = texto.trim();
	if (!texto) {
		return;
	}
	const h = lerHistorico().filter(function (x) {
		return x.toLowerCase() !== texto.toLowerCase();
	});
	h.unshift(texto);
	gravarHistorico(h);
}

function excluirHistorico(texto) {
	gravarHistorico(
		lerHistorico().filter(function (x) {
			return x !== texto;
		})
	);
}

function sugAberto() {
	return sugPanel.classList.contains("aberto");
}

function fecharSug() {
	if (sugAberto()) {
		sugPanel.classList.remove("aberto");
		limparPainel();
	}
	sugSel = -1;
	clearTimeout(sugTimer);
	sugReq++;
}

function marcarSug() {
	const itens = sugPanel.querySelectorAll(".sug-item");
	for (let i = 0; i < itens.length; i++) {
		itens[i].classList.toggle("sel", i === sugSel);
	}
	if (sugSel >= 0 && itens[sugSel]) {
		itens[sugSel].scrollIntoView({ block: "nearest" });
	}
}

function executarBusca(texto) {
	searchInput.value = texto;
	salvarHistorico(texto);
	searchForm.submit();
}

function montarLista() {
	const q = digitado.trim().toLowerCase();
	const hist = lerHistorico();
	const doHist = (
		q
			? hist.filter(function (t) {
					return t.toLowerCase().includes(q);
				})
			: hist
	).slice(0, MAX_HIST);
	const itens = doHist.map(function (t) {
		return { texto: t, hist: true };
	});
	const vistos = new Set(
		doHist.map(function (t) {
			return t.toLowerCase();
		})
	);
	let web = 0;
	for (const t of sugWeb) {
		if (web >= MAX_WEB) {
			break;
		}
		if (vistos.has(t.toLowerCase())) {
			continue;
		}
		vistos.add(t.toLowerCase());
		itens.push({ texto: t, hist: false });
		web++;
	}
	return itens;
}

function renderizarSug() {
	sugItens = montarLista();
	sugPanel.textContent = "";

	const temAviso = sugAviso && digitado.trim() && !sugWeb.length;
	if (!sugItens.length && !temAviso) {
		if (sugAberto()) {
			sugPanel.classList.remove("aberto");
			limparPainel();
		}
		return;
	}

	const q = digitado.trim();
	sugItens.forEach(function (it, i) {
		const el = document.createElement("div");
		el.className = "sug-item" + (i === sugSel ? " sel" : "");

		const ico = document.createElement("span");
		ico.innerHTML = it.hist ? SVG_RELOGIO : SVG_LUPA;
		el.appendChild(ico.firstChild);

		const txt = document.createElement("span");
		txt.className = "sug-txt";
		const negrito = document.createElement("b");
		if (q && it.texto.toLowerCase().startsWith(q.toLowerCase())) {
			txt.appendChild(document.createTextNode(it.texto.slice(0, q.length)));
			negrito.textContent = it.texto.slice(q.length);
		} else {
			negrito.textContent = it.texto;
		}
		txt.appendChild(negrito);
		el.appendChild(txt);

		if (it.hist) {
			const del = document.createElement("button");
			del.type = "button";
			del.className = "sug-del";
			del.textContent = "Excluir";
			del.addEventListener("click", function (e) {
				e.stopPropagation();
				excluirHistorico(it.texto);
				sugSel = -1;
				renderizarSug();
			});
			el.appendChild(del);
		}

		el.addEventListener("click", function () {
			executarBusca(it.texto);
		});
		sugPanel.appendChild(el);
	});

	if (temAviso) {
		const av = document.createElement("div");
		av.className = "sug-aviso";
		av.textContent = "sem resposta do Google (F12 > Console)";
		sugPanel.appendChild(av);
	}

	sugPanel.classList.add("aberto");
	ajustarPainel(sugPanel, 360);
}

window.google = window.google || {};
window.google.ac = window.google.ac || {};
window.google.ac.h = function (dados) {
	if (sugReceber) {
		sugReceber(dados);
	}
};

function buscarWeb(q) {
	const req = ++sugReq;
	const enc = encodeURIComponent(q);
	const nome = "__sugCb" + ++jsonpN;
	const tags = [];
	let feito = false;
	let timeout = null;
	let aviso = null;

	function limpar() {
		delete window[nome];
		tags.forEach(function (t) {
			t.remove();
		});
		clearTimeout(timeout);
		clearTimeout(aviso);
		if (sugReceber === receber) {
			sugReceber = null;
		}
	}

	function receber(dados) {
		if (feito || req !== sugReq) {
			return;
		}
		if (!Array.isArray(dados) || !Array.isArray(dados[1])) {
			return;
		}
		if (
			typeof dados[0] === "string" &&
			dados[0].trim().toLowerCase() !== q.toLowerCase()
		) {
			return;
		}
		const lista = dados[1]
			.map(function (i) {
				return Array.isArray(i) ? i[0] : i;
			})
			.filter(function (x) {
				return typeof x === "string";
			})
			.map(function (x) {
				return x.replace(/<[^>]+>/g, "");
			});
		if (!lista.length) {
			return;
		}
		feito = true;
		sugAviso = false;
		sugWeb = lista;
		if (
			searchInput.value.trim() === q &&
			document.activeElement === searchInput
		) {
			renderizarSug();
		}
	}

	sugReceber = receber;
	window[nome] = receber;
	timeout = setTimeout(limpar, 6000);

	aviso = setTimeout(function () {
		if (!feito && req === sugReq) {
			sugAviso = true;
			renderizarSug();
		}
	}, 2000);

	[
		"https://suggestqueries.google.com/complete/search?client=youtube&hl=pt-BR&q=" +
			enc +
			"&jsonp=" +
			nome +
			"&callback=" +
			nome,
		"https://www.google.com/complete/search?client=hp&hl=pt-BR&q=" +
			enc +
			"&callback=" +
			nome +
			"&jsonp=" +
			nome,
		"https://clients1.google.com/complete/search?client=youtube&hl=pt-BR&q=" +
			enc +
			"&callback=" +
			nome +
			"&jsonp=" +
			nome
	].forEach(function (url) {
		const tag = document.createElement("script");
		tag.src = url;
		tag.onerror = function () {
			console.warn("Sugestões: script bloqueado ou sem resposta:", url);
		};
		tags.push(tag);
		document.head.appendChild(tag);
	});

	fetch(
		"https://suggestqueries.google.com/complete/search?client=firefox&hl=pt-BR&q=" +
			enc
	)
		.then(function (r) {
			return r.json();
		})
		.then(receber)
		.catch(function (erro) {
			console.warn("Sugestões: fetch falhou:", erro);
		});
}

searchInput.addEventListener("input", function () {
	digitado = searchInput.value;
	sugSel = -1;
	sugAviso = false;
	fecharLens();
	clearTimeout(sugTimer);
	if (!digitado.trim()) {
		sugWeb = [];
		sugReq++;
		renderizarSug();
		return;
	}
	renderizarSug();
	sugTimer = setTimeout(function () {
		buscarWeb(digitado.trim());
	}, 120);
});

searchInput.addEventListener("click", function () {
	digitado = searchInput.value;
	sugAviso = false;
	fecharLens();
	renderizarSug();
	if (digitado.trim()) {
		buscarWeb(digitado.trim());
	}
});

searchInput.addEventListener("keydown", function (e) {
	if (e.key === "Escape" && sugAberto()) {
		fecharSug();
		return;
	}
	if (e.key !== "ArrowDown" && e.key !== "ArrowUp") {
		return;
	}
	if (!sugAberto()) {
		digitado = searchInput.value;
		renderizarSug();
		e.preventDefault();
		return;
	}
	e.preventDefault();
	const cima = container.classList.contains("painel-cima");
	let passo = e.key === "ArrowDown" ? 1 : -1;
	if (cima) {
		passo = -passo;
	}
	sugSel += passo;
	if (sugSel >= sugItens.length) {
		sugSel = -1;
	}
	if (sugSel < -1) {
		sugSel = sugItens.length - 1;
	}
	searchInput.value = sugSel === -1 ? digitado : sugItens[sugSel].texto;
	marcarSug();
});

sugPanel.addEventListener("mousedown", function (e) {
	e.preventDefault();
});

searchInput.addEventListener("blur", fecharSug);

searchForm.addEventListener("submit", function () {
	salvarHistorico(searchInput.value);
});