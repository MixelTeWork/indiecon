interface Metrica {
	(...args: unknown[]): void;
	a?: unknown[][];
	l?: number;
}

const counter = 110787663;
let lastPage = "";

function loadMetrica(): Metrica {
	const target = window as Window & { ym?: Metrica };
	if (!target.ym) {
		const queue: Metrica = (...args) => {
			(queue.a ??= []).push(args);
		};
		queue.l = Date.now();
		target.ym = queue;
		const script = document.createElement("script");
		script.async = true;
		script.referrerPolicy = "no-referrer";
		script.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
		document.head.appendChild(script);
	}
	return target.ym;
}

export function updateMetrica(allowed: boolean): void {
	if (import.meta.env.MODE !== "production") return;
	if (!allowed) {
		if (lastPage) loadMetrica()(counter, "destruct");
		lastPage = "";
		return;
	}

	// Bank redirects and links from the order history contain private query parameters.
	const url = location.origin + location.pathname;
	if (url === lastPage) return;
	const referer = lastPage || (document.referrer ? new URL(document.referrer).origin : "");
	const ym = loadMetrica();
	if (!lastPage) {
		ym(counter, "init", {
			defer: true,
			ssr: true,
			webvisor: true,
			clickmap: true,
			ecommerce: "dataLayer",
			referrer: referer,
			url,
			accurateTrackBounce: true,
			trackLinks: true,
		});
	}
	ym(counter, "hit", url, { referer, title: document.title });
	lastPage = url;
}
