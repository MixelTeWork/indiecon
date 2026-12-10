import { ApiError } from "../api/api";
import { validOrderStatus, type Cart, type OrderIntent, type OrderStatus, type SalesConfig } from "../api/sales";

interface SessionKeys {
	version: 1;
	paymentRequestId: string;
}

export interface PendingCheckoutSession extends SessionKeys {
	intent: OrderIntent;
	order: null;
}

interface ReservedCheckoutSession extends SessionKeys {
	intent: Pick<OrderIntent, "accessToken">;
	order: OrderStatus;
}

export type CheckoutSession = PendingCheckoutSession | ReservedCheckoutSession;

export class CheckoutStorageError extends Error {
	constructor() {
		super("Браузер не смог сохранить заказ. Разрешите хранение данных для этого сайта и повторите попытку.");
		this.name = "CheckoutStorageError";
	}
}

function storageKey(config: SalesConfig): string {
	return `indiecon.checkout.v1:${config.apiUrl}:${config.saleKey}`;
}

function saveSession(storage: Storage, config: SalesConfig, session: CheckoutSession): void {
	const key = storageKey(config);
	try {
		const value = JSON.stringify(session);
		if (value.length > 65536) throw new CheckoutStorageError();
		if (storage.getItem(key) === value) return;
		storage.setItem(key, value);
		if (storage.getItem(key) !== value) throw new CheckoutStorageError();
	} catch {
		throw new CheckoutStorageError();
	}
}

export function readSession(storage: Storage, config: SalesConfig): CheckoutSession | null {
	let raw: string | null;
	try {
		raw = storage.getItem(storageKey(config));
	} catch {
		throw new CheckoutStorageError();
	}
	if (raw === null) return null;
	try {
		if (raw.length > 65536) throw new Error();
		const session = parseSession(JSON.parse(raw));
		if (!session) throw new Error();
		// Keep an unknown intent even after this tab has been open a long time.
		// Expiration is decided by the server, never inferred by deleting a local ledger.
		return session;
	} catch {
		throw new CheckoutStorageError();
	}
}

export function clearSession(storage: Storage, config: SalesConfig): void {
	const key = storageKey(config);
	try {
		storage.removeItem(key);
		if (storage.getItem(key) !== null) throw new CheckoutStorageError();
	} catch {
		throw new CheckoutStorageError();
	}
}

export function createSession(storage: Storage, config: SalesConfig, cart: Cart, quoteHash: string): PendingCheckoutSession {
	if (readSession(storage, config)) throw new ApiError("Сначала завершите предыдущий заказ.");
	if (!hexSecret(quoteHash)) throw new ApiError("Не удалось проверить расчёт заказа. Рассчитайте стоимость ещё раз.");
	const crypto = globalThis.crypto;
	if (typeof crypto?.getRandomValues !== "function")
		throw new ApiError("В этом браузере не удалось безопасно оформить заказ. Обновите браузер или откройте сайт в другом браузере.");
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	const token = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
	const session: PendingCheckoutSession = {
		version: 1,
		intent: {
			...cart,
			requestId: randomUuid(crypto),
			accessToken: token,
			quoteHash,
		},
		paymentRequestId: randomUuid(crypto),
		order: null,
	};
	saveSession(storage, config, session);
	return session;
}

function randomUuid(crypto: Crypto): string {
	if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function attachOrder(storage: Storage, config: SalesConfig, session: CheckoutSession, order: OrderStatus): ReservedCheckoutSession {
	if (session.order && (session.order.orderRef !== order.orderRef || session.order.total !== order.total))
		throw new ApiError("Не удалось проверить состояние заказа. Попробуйте ещё раз.");

	const updated: ReservedCheckoutSession = {
		version: 1,
		intent: { accessToken: session.intent.accessToken },
		paymentRequestId: session.paymentRequestId,
		order: {
			orderRef: order.orderRef,
			orderNumber: order.orderNumber,
			expiresAt: order.expiresAt,
			total: order.total,
			currency: order.currency,
			reservationState: order.reservationState,
			paymentState: order.paymentState,
			fulfillmentState: order.fulfillmentState,
			deliveryState: order.deliveryState,
			attentionCode: order.attentionCode,
		},
	};
	saveSession(storage, config, updated);
	return updated;
}

function object(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

const uuid = (value: unknown): value is string =>
	typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
const hexSecret = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

function parseSession(value: unknown): CheckoutSession | null {
	if (!object(value) || value.version !== 1 || !uuid(value.paymentRequestId)) return null;

	const { intent, order, paymentRequestId } = value;
	if (order === null) return validIntent(intent) ? { version: 1, intent, paymentRequestId, order: null } : null;
	if (!validOrderStatus(order) || !object(intent) || !hexSecret(intent.accessToken)) return null;

	return { version: 1, intent: { accessToken: intent.accessToken }, paymentRequestId, order };
}

function validIntent(intent: unknown): intent is OrderIntent {
	if (
		!object(intent) ||
		!uuid(intent.requestId) ||
		!hexSecret(intent.accessToken) ||
		!hexSecret(intent.quoteHash) ||
		typeof intent.buyerEmail !== "string" ||
		typeof intent.promoCode !== "string" ||
		!Array.isArray(intent.items) ||
		!intent.items.length
	)
		return false;
	const ids = new Set<string>();
	for (const item of intent.items) {
		if (
			!object(item) ||
			typeof item.clientItemId !== "string" ||
			!/^[A-Za-z0-9_-]{1,64}$/.test(item.clientItemId) ||
			ids.has(item.clientItemId) ||
			typeof item.typeId !== "number" ||
			!Number.isSafeInteger(item.typeId) ||
			item.typeId < 1 ||
			typeof item.personName !== "string" ||
			typeof item.personLink !== "string"
		)
			return false;
		ids.add(item.clientItemId);
	}
	return true;
}

export function canStartNewOrder(order: OrderStatus | null): boolean {
	return (
		!!order &&
		((order.paymentState === "closed" && order.reservationState === "released") ||
			(order.fulfillmentState === "issued" && order.deliveryState === "sent"))
	);
}

export function isRejectedReservation(status: number, code: string | undefined): boolean {
	// Existing-order replay precedes repricing on the backend. Only these exact
	// conflicts therefore establish that this intent did not create a reservation.
	return (
		status === 409 &&
		!!code &&
		["quote_changed", "sales_closed", "ticket_unavailable", "insufficient_capacity", "promo_unavailable"].includes(code)
	);
}
