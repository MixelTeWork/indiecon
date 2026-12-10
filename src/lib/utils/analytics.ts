import * as publicEnv from "$env/static/public";

interface Metrica {
	(...args: unknown[]): void;
	a?: unknown[][];
	l?: number;
}

let initialized = false;

export function enableMetrica(): void {
	const env = publicEnv as Record<string, string | undefined>;
	// A sales build keeps third-party scripts off every page, including SPA navigation.
	if (env.PUBLIC_SALES_KEY?.trim() || typeof window === "undefined" || initialized) return;
	const target = window as Window & { ym?: Metrica };
	if (!target.ym) {
		const queue: Metrica = (...args) => {
			(queue.a ??= []).push(args);
		};
		queue.l = Date.now();
		target.ym = queue;
	}
	const script = document.createElement("script");
	script.async = true;
	script.src = "https://mc.yandex.ru/metrika/tag.js?id=110787663";
	document.head.appendChild(script);
	target.ym(110787663, "init", {
		ssr: true,
		webvisor: true,
		clickmap: true,
		ecommerce: "dataLayer",
		referrer: document.referrer,
		url: location.href,
		accurateTrackBounce: true,
		trackLinks: true,
	});
	initialized = true;
}
