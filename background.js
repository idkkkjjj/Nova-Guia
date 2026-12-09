chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
	if (request.action === "abrirGoogleLensNativo") {
		chrome.tabs.search({
			query: ""
		}, () => {
			chrome.tabs.executeScript ?
				console.log("Iniciando...") :
				chrome.tabs.captureVisibleTab(null, {
					format: "png"
				}, () => {});
		});
		if (chrome.sidePanel) {
			chrome.sidePanel.open({
				tabId: sender.tab.id
			});
		}
		sendResponse({
			status: "sucesso"
		});
	}
});