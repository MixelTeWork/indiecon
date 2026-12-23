import { ApiError } from "../api/api";
import { validOrderStatus, type Cart, type OrderIntent, type OrderStatus, type SalesConfig } from "../api/sales";

interface SessionKeys {
	version: 1;
	paymentRequestId: string;
}

export interface PendingCheckoutSession extends SessionKeys {
	savedAt: number;
	intent: OrderIntent;
	order: null;
}

export interface ReservedCheckoutSession extends SessionKeys {
	intent: Pick<OrderIntent, "accessToken">;
	order: OrderStatus;
	paymentStarted: boolean;
	retryAfter: number;
}

export type CheckoutSession = PendingCheckoutSession | ReservedCheckoutSession;

export class CheckoutStorageError extends Error {
	constructor(message = "Браузер не смог сохранить заказ. Разрешите хранение данных для этого сайта и повторите попытку.") {
		super(message);
		this.name = "CheckoutStorageError";
	}
}

class DamagedOrder extends CheckoutStorageError {
	constructor() {
		super("Не удалось прочитать сохранённый заказ. Если вы уже начали оплату, обратитесь к организатору перед повторной покупкой.");
	}
}

function storageKey(config: SalesConfig): string {
	return `indiecon.checkout.v1:${config.apiUrl}:${config.saleKey}`;
}

// Serialize read-modify-write operations across tabs. Never hold a lock during a request.
export async function updateCheckout<T>(config: SalesConfig, write: () => T): Promise<T> {
	if (!navigator.locks) return write();
	return navigator.locks.request(storageKey(config), write);
}

export function watchCheckout(config: SalesConfig, reload: () => void) {
	const key = storageKey(config);
	function changed(event: StorageEvent) {
		if (event.key === null || event.key === key || event.key.startsWith(key + ":order:")) reload();
	}
	window.addEventListener("storage", changed);
	return () => window.removeEventListener("storage", changed);
}

function archiveKey(config: SalesConfig, orderRef: string): string {
	return `${storageKey(config)}:order:${orderRef}`;
}

function saveAt(storage: Storage, key: string, session: CheckoutSession): void {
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

function readAt(storage: Storage, key: string): CheckoutSession | null {
	let raw: string | null;
	try {
		raw = storage.getItem(key);
	} catch {
		throw new CheckoutStorageError();
	}
	if (raw === null) return null;
	let session: CheckoutSession | null;
	try {
		if (raw.length > 65536) throw new Error();
		session = parseSession(JSON.parse(raw));
		if (!session) throw new Error();
	} catch {
		throw new DamagedOrder();
	}
	try {
		// Only discard the browser copy. The server owns the hold and its expiration.
		const deadline = session.order ? Date.parse(session.order.accessExpiresAt) : session.savedAt + 86_400_000;
		if (deadline <= Date.now()) {
			if (storage.getItem(key) === raw) storage.removeItem(key);
			return null;
		}
		return session;
	} catch {
		throw new CheckoutStorageError();
	}
}

export function readSession(storage: Storage, config: SalesConfig): CheckoutSession | null {
	return readAt(storage, storageKey(config));
}

export function readArchivedOrder(storage: Storage, config: SalesConfig, orderRef: string): ReservedCheckoutSession | null {
	const entry = readAt(storage, archiveKey(config, orderRef));
	if (!entry) return null;
	if (!entry.order || entry.order.orderRef !== orderRef) throw new DamagedOrder();
	return entry;
}

export function archivedOrders(storage: Storage, config: SalesConfig) {
	const prefix = archiveKey(config, "");
	try {
		const orders: ReservedCheckoutSession[] = [];
		let incomplete = false;
		for (let index = storage.length - 1; index >= 0; index--) {
			const key = storage.key(index);
			if (!key?.startsWith(prefix)) continue;
			try {
				const entry = readArchivedOrder(storage, config, key.slice(prefix.length));
				if (entry) orders.push(entry);
			} catch (error) {
				if (!(error instanceof DamagedOrder)) throw error;
				incomplete = true;
			}
		}
		orders.sort((a, b) => Date.parse(b.order.expiresAt) - Date.parse(a.order.expiresAt));
		return { orders, incomplete };
	} catch {
		throw new CheckoutStorageError();
	}
}

export function clearSession(storage: Storage, config: SalesConfig, expected: PendingCheckoutSession): void {
	const current = readSession(storage, config);
	if (!current || current.order || current.paymentRequestId !== expected.paymentRequestId) return;
	const key = storageKey(config);
	try {
		storage.removeItem(key);
		if (storage.getItem(key) !== null) throw new CheckoutStorageError();
	} catch {
		throw new CheckoutStorageError();
	}
}

export function createSession(storage: Storage, config: SalesConfig, cart: Cart, quoteHash: string): PendingCheckoutSession {
	const previous = readSession(storage, config);
	if (previous && !canStartNewOrder(previous.order)) throw new ApiError("Сначала завершите предыдущий заказ.");
	if (!hexSecret(quoteHash)) throw new ApiError("Не удалось проверить расчёт заказа. Рассчитайте стоимость ещё раз.");
	const crypto = globalThis.crypto;
	if (typeof crypto?.getRandomValues !== "function")
		throw new ApiError("В этом браузере не удалось безопасно оформить заказ. Обновите браузер или откройте сайт в другом браузере.");
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	const token = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
	const session: PendingCheckoutSession = {
		version: 1,
		savedAt: Date.now(),
		intent: {
			...cart,
			requestId: randomUuid(crypto),
			accessToken: token,
			quoteHash,
		},
		paymentRequestId: randomUuid(crypto),
		order: null,
	};
	if (previous?.order) saveAt(storage, archiveKey(config, previous.order.orderRef), previous);
	saveAt(storage, storageKey(config), session);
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

export function attachOrder(
	storage: Storage,
	config: SalesConfig,
	session: CheckoutSession,
	order: OrderStatus,
	archived = false,
): ReservedCheckoutSession {
	if (session.order && (session.order.orderRef !== order.orderRef || session.order.total !== order.total))
		throw new ApiError("Не удалось проверить состояние заказа. Попробуйте ещё раз.");

	const current = archived ? null : readSession(storage, config);
	const active = current?.paymentRequestId === session.paymentRequestId;
	const latest = active ? current : readArchivedOrder(storage, config, order.orderRef);
	if (!latest || latest.paymentRequestId !== session.paymentRequestId)
		throw new ApiError("Заказ больше не сохранён. Вернитесь к списку билетов.");
	// A slower tab must not undo payment or replace a finished order with an earlier status.
	if (latest.order && ((latest.order.paymentState === "paid" && order.paymentState !== "paid" && !order.attentionCode)
		|| (latest.order.refundState && !order.attentionCode && !order.refundState)
		|| (latest.order.refundState === "full" && order.refundState === "partial")
		|| (latest.order.attentionCode !== session.order?.attentionCode && latest.order.attentionCode && !order.attentionCode && order.paymentState !== "paid")
		|| (latest.order.reservationState !== "held" && order.reservationState === "held")
		|| (latest.order.deliveryState === "sent" && order.deliveryState === "pending" && !order.attentionCode)))
		return latest;
	const updated: ReservedCheckoutSession = {
		version: 1,
		intent: { accessToken: session.intent.accessToken },
		paymentRequestId: session.paymentRequestId,
		paymentStarted: ("paymentStarted" in latest && latest.paymentStarted) || order.paymentState !== "not_started",
		retryAfter: latest.order ? latest.retryAfter : 0,
		order: {
			orderRef: order.orderRef,
			orderNumber: order.orderNumber,
			expiresAt: order.expiresAt,
			accessExpiresAt: order.accessExpiresAt,
			total: order.total,
			currency: order.currency,
			reservationState: order.reservationState,
			paymentState: order.paymentState,
			fulfillmentState: order.fulfillmentState,
			deliveryState: order.deliveryState,
			attentionCode: order.attentionCode,
			refundState: order.refundState,
		},
	};
	const key = active ? storageKey(config) : archiveKey(config, order.orderRef);
	saveAt(storage, key, updated);
	return updated;
}

export function markPaymentStarted(storage: Storage, config: SalesConfig, session: ReservedCheckoutSession, retryAfter = 0): ReservedCheckoutSession {
	const current = readSession(storage, config);
	if (!current?.order || current.order.orderRef !== session.order.orderRef || current.paymentRequestId !== session.paymentRequestId)
		throw new ApiError("В браузере уже открыт другой заказ. Вернитесь к списку билетов.");
	if (!retryAfter && (current.retryAfter > Date.now() || canStartNewOrder(current.order) || current.order.attentionCode || current.order.paymentState === "manual_review"))
		throw new ApiError("Состояние заказа изменилось. Нажмите «Обновить статус».");
	const updated = { ...current, paymentStarted: true, retryAfter };
	saveAt(storage, storageKey(config), updated);
	return updated;
}

export function hasCatalogConflict(error: unknown): boolean {
	return error instanceof ApiError && error.status === 409
		&& ["sales_closed", "ticket_unavailable", "insufficient_capacity"].includes(error.code ?? "");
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
	if (order === null) {
		const savedAt = value.savedAt;
		return validIntent(intent) && typeof savedAt === "number" && Number.isSafeInteger(savedAt)
			? { version: 1, intent, paymentRequestId, savedAt, order: null } : null;
	}
	if (!validOrderStatus(order) || !object(intent) || !hexSecret(intent.accessToken)) return null;

	return {
		version: 1,
		intent: { accessToken: intent.accessToken },
		paymentRequestId,
		order,
		paymentStarted: value.paymentStarted === true || order.paymentState !== "not_started",
		retryAfter: typeof value.retryAfter === "number" && Number.isSafeInteger(value.retryAfter) ? value.retryAfter : 0,
	};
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

export function isExpired(order: OrderStatus, now = Date.now()): boolean {
	return order.reservationState === "held" && order.paymentState !== "paid" && Date.parse(order.expiresAt) <= now;
}

export function canStartNewOrder(order: OrderStatus | null, now = Date.now()): boolean {
	return !!order && (order.paymentState === "paid" || order.reservationState === "released" || isExpired(order, now));
}

export function needsPaymentVerification(session: ReservedCheckoutSession): boolean {
	const { order } = session;
	return session.paymentStarted && order.paymentState !== "paid" && order.paymentState !== "closed"
		&& order.reservationState !== "consumed"
		&& (order.reservationState !== "released" || order.paymentState === "manual_review");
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
