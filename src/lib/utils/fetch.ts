import { ApiError } from "$lib/api/api";

interface FetchOptions {
	signal?: AbortSignal;
	credentials?: RequestCredentials;
	headers?: HeadersInit;
	cache?: RequestCache;
	redirect?: RequestRedirect;
	timeoutMs?: number;
}

async function fetchWithJson(method: "GET" | "POST" | "DELETE", input: RequestInfo | URL, body?: unknown, options: FetchOptions = {}) {
	const headers = new Headers(options.headers);
	if (body !== undefined) headers.set("Content-Type", "application/json");
	const res = await fetch(input, {
		method,
		signal: options.signal,
		cache: options.cache,
		redirect: options.redirect,
		headers,
		body: body === undefined ? null : JSON.stringify(body),
		credentials: options.credentials ?? "include",
	});
	if (!res.ok) {
		let payload: unknown;
		try {
			payload = await res.json();
		} catch {
			/* A proxy can return HTML or an empty error response. */
		}
		const data = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
		const retry = Number(res.headers.get("Retry-After"));
		throw new ApiError(
			typeof data.msg === "string" ? data.msg : "Не удалось выполнить запрос. Попробуйте позже.",
			res.status,
			typeof data.code === "string" ? data.code : undefined,
			Number.isFinite(retry) && retry > 0 ? retry : undefined,
		);
	}
	return res;
}

export function fetchGet(input: RequestInfo | URL) {
	return fetchWithJson("GET", input);
}

export function fetchPost(input: RequestInfo | URL, body?: unknown) {
	return fetchWithJson("POST", input, body);
}

export function fetchDelete(input: RequestInfo | URL, body?: unknown) {
	return fetchWithJson("DELETE", input, body);
}

async function fetchData<T>(
	method: "GET" | "POST" | "DELETE",
	input: RequestInfo | URL,
	body?: unknown,
	options?: FetchOptions,
	read: (response: Response) => Promise<T> = (response) => response.json(),
) {
	const controller = options?.timeoutMs ? new AbortController() : null;
	let timedOut = false;
	const abort = () => controller?.abort();
	if (options?.signal?.aborted) abort();
	options?.signal?.addEventListener("abort", abort, { once: true });
	const timer = controller
		? setTimeout(() => {
				timedOut = true;
				controller.abort();
			}, options?.timeoutMs)
		: undefined;
	try {
		const res = await fetchWithJson(method, input, body, controller ? { ...options, signal: controller.signal } : options);
		return await read(res);
	} catch (err) {
		if (timedOut && !options?.signal?.aborted) throw new ApiError("Сервер не ответил вовремя.", 0, "request_timeout");
		throw err;
	} finally {
		clearTimeout(timer);
		options?.signal?.removeEventListener("abort", abort);
	}
}

export function fetchBlobGet(input: RequestInfo | URL, options?: FetchOptions) {
	return fetchData("GET", input, undefined, options, (response) => response.blob());
}

export function fetchJsonGet<T>(input: RequestInfo | URL, options?: FetchOptions) {
	return fetchData<T>("GET", input, undefined, options);
}

export function fetchJsonPost<T>(input: RequestInfo | URL, body?: unknown, options?: FetchOptions) {
	return fetchData<T>("POST", input, body, options);
}

export function fetchJsonDelete<T>(input: RequestInfo | URL, body?: unknown) {
	return fetchData<T>("DELETE", input, body);
}
