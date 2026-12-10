import * as publicEnv from "$env/static/public";
import { fetchJsonGet, fetchJsonPost } from "$lib/utils/fetch";
import { ApiError } from "./api";

export interface SalesConfig {
	saleKey: string;
	eventId: number;
	apiUrl: string;
	catalogUrl: string;
	paymentOrigins: string[];
	supportEmail: string;
}

type TicketAvailability = "available" | "temporarily_reserved" | "sold_out" | "sales_closed";
interface SaleTicketType {
	typeId: number;
	name: string;
	category: { name: string };
	validDates: string[];
	price: number;
	status: TicketAvailability;
}
export interface SaleCatalog {
	schemaVersion: 1;
	event: { id: number; name: string };
	maxTickets: number;
	ticketTypes: SaleTicketType[];
}
export interface CartItem {
	clientItemId: string;
	typeId: number;
	personName: string;
	personLink: string;
}
export interface Cart {
	buyerEmail: string;
	items: CartItem[];
	promoCode: string;
}
interface QuotedItem {
	clientItemId: string;
	typeId: number;
	basePrice: number;
	discountAmount: number;
	finalPrice: number;
	promoApplied: boolean;
}
export interface Quote {
	items: QuotedItem[];
	total: number;
	discountedCount: number;
	quoteHash: string;
}
export interface OrderIntent extends Cart {
	requestId: string;
	accessToken: string;
	quoteHash: string;
}
const reservationStates = ["held", "consumed", "released"] as const;
const paymentStates = ["not_started", "registering", "pending", "unknown", "paid", "closed", "manual_review"] as const;
const fulfillmentStates = ["pending", "issued", "manual_review"] as const;
const deliveryStates = ["pending", "partial", "sent", "failed"] as const;

export interface OrderStatus {
	orderRef: string;
	orderNumber: string;
	expiresAt: string;
	total: number;
	currency: string;
	reservationState: (typeof reservationStates)[number];
	paymentState: (typeof paymentStates)[number];
	fulfillmentState: (typeof fulfillmentStates)[number];
	deliveryState: (typeof deliveryStates)[number];
	attentionCode: string | null;
}
interface Payment {
	orderRef: string;
	paymentState: OrderStatus["paymentState"];
	paymentUrl: string | null;
	attentionCode: string | null;
}

const env = publicEnv as Record<string, string | undefined>;

function readSalesConfig(): { config: SalesConfig | null; configError?: true } {
	const saleKey = env.PUBLIC_SALES_KEY?.trim();
	if (!saleKey) return { config: null };
	const eventId = Number(env.PUBLIC_SALES_EVENT_ID);
	const apiUrl = (env.PUBLIC_SALES_API_URL || "/api/public/sales/v1").replace(/\/+$/, "");
	const catalogUrl = env.PUBLIC_SALES_CATALOG_URL || `/ticketshop/catalog/${saleKey}.json`;
	const paymentOrigins = (env.PUBLIC_SALES_PAYMENT_ORIGINS ?? "").split(",").map((value) => value.trim());
	if (
		!/^[0-9a-f]{32}$/.test(saleKey) ||
		!Number.isSafeInteger(eventId) ||
		eventId < 1 ||
		!validPublicUrl(apiUrl) ||
		!validPublicUrl(catalogUrl) ||
		paymentOrigins.some((value) => !canonicalHttpsOrigin(value))
	)
		return { config: null, configError: true };
	return {
		config: {
			saleKey,
			eventId,
			apiUrl,
			catalogUrl,
			paymentOrigins,
			supportEmail: env.PUBLIC_SALES_SUPPORT_EMAIL?.trim() || "",
		},
	};
}

export const salesConfiguration = readSalesConfig();

function canonicalHttpsOrigin(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === "https:" && url.origin === value;
	} catch {
		return false;
	}
}

function validPublicUrl(value: string): boolean {
	if (value.startsWith("/") && !value.startsWith("//")) return !/[\\\s?#]/.test(value);
	try {
		const url = new URL(value);
		return url.protocol === "https:" && !url.username && !url.password && !url.hash && !url.search;
	} catch {
		return false;
	}
}

function options(signal?: AbortSignal, token?: string) {
	return {
		signal,
		credentials: "omit" as const,
		cache: "no-store" as const,
		redirect: "error" as const,
		timeoutMs: 15000,
		headers: token ? { Authorization: `Bearer ${token}` } : undefined,
	};
}

export async function loadCatalog(config: SalesConfig, signal?: AbortSignal): Promise<SaleCatalog> {
	const data = await fetchJsonGet<SaleCatalog>(config.catalogUrl, options(signal));
	if (
		data?.schemaVersion !== 1 ||
		data.event?.id !== config.eventId ||
		typeof data.event.name !== "string" ||
		!Number.isSafeInteger(data.maxTickets) ||
		data.maxTickets < 1 ||
		!Array.isArray(data.ticketTypes) ||
		!data.ticketTypes.every(
			(type) =>
				type &&
				Number.isSafeInteger(type.typeId) &&
				type.typeId > 0 &&
				typeof type.name === "string" &&
				typeof type.category?.name === "string" &&
				Number.isSafeInteger(type.price) &&
				type.price > 0 &&
				Array.isArray(type.validDates) &&
				type.validDates.every((date) => typeof date === "string") &&
				Object.prototype.hasOwnProperty.call(availabilityText, type.status),
		) ||
		new Set(data.ticketTypes.map((type) => type.typeId)).size !== data.ticketTypes.length
	)
		throw new ApiError("Каталог временно недоступен. Обновите страницу позже.");
	return data;
}

export async function quoteCart(config: SalesConfig, cart: Cart, signal?: AbortSignal) {
	const result = await fetchJsonPost<Quote>(`${config.apiUrl}/${config.saleKey}/quotes`, cart, options(signal));
	if (
		typeof result?.quoteHash !== "string" ||
		!/^[0-9a-f]{64}$/.test(result.quoteHash) ||
		!Number.isSafeInteger(result.total) ||
		!Number.isSafeInteger(result.discountedCount) ||
		!Array.isArray(result.items) ||
		result.items.length !== cart.items.length ||
		result.items.some(
			(item, index) =>
				item?.clientItemId !== cart.items[index].clientItemId ||
				item.typeId !== cart.items[index].typeId ||
				!Number.isSafeInteger(item.basePrice) ||
				!Number.isSafeInteger(item.discountAmount) ||
				!Number.isSafeInteger(item.finalPrice),
		)
	)
		throw protocolError();
	return result;
}

export async function reserveOrder(config: SalesConfig, intent: OrderIntent, signal?: AbortSignal): Promise<OrderStatus> {
	const result = await fetchJsonPost<OrderStatus & Pick<Quote, "quoteHash">>(
		`${config.apiUrl}/${config.saleKey}/orders`,
		intent,
		options(signal),
	);
	if (!validOrderStatus(result) || result.quoteHash !== intent.quoteHash) throw protocolError();
	return result;
}

export async function loadOrder(config: SalesConfig, orderRef: string, token: string, signal?: AbortSignal) {
	const result = await fetchJsonGet<unknown>(`${config.apiUrl}/orders/${encodeURIComponent(orderRef)}`, options(signal, token));
	if (!validOrderStatus(result) || result.orderRef !== orderRef) throw protocolError();
	return result;
}

export async function startPayment(config: SalesConfig, orderRef: string, token: string, requestId: string, signal?: AbortSignal) {
	const result = await fetchJsonPost<Payment>(
		`${config.apiUrl}/orders/${encodeURIComponent(orderRef)}/payment`,
		{ requestId },
		options(signal, token),
	);
	if (
		result?.orderRef !== orderRef ||
		!paymentStates.some((state) => state === result.paymentState) ||
		(result.paymentUrl !== null && typeof result.paymentUrl !== "string") ||
		(result.attentionCode !== null && typeof result.attentionCode !== "string")
	)
		throw protocolError();
	return result;
}

export function validOrderStatus(value: unknown): value is OrderStatus {
	if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
	const order = value as Record<string, unknown>;
	return (
		typeof order.orderRef === "string" &&
		/^[A-Za-z0-9_-]{1,128}$/.test(order.orderRef) &&
		typeof order.orderNumber === "string" &&
		typeof order.expiresAt === "string" &&
		Number.isFinite(Date.parse(order.expiresAt)) &&
		typeof order.total === "number" &&
		Number.isSafeInteger(order.total) &&
		order.total > 0 &&
		order.currency === "RUB" &&
		reservationStates.some((state) => state === order.reservationState) &&
		paymentStates.some((state) => state === order.paymentState) &&
		fulfillmentStates.some((state) => state === order.fulfillmentState) &&
		deliveryStates.some((state) => state === order.deliveryState) &&
		(order.attentionCode === null || typeof order.attentionCode === "string")
	);
}

const protocolError = () => new ApiError("Не удалось проверить ответ сервера. Обновите состояние заказа.");

export function trustedPaymentUrl(value: string, config: SalesConfig): string {
	try {
		const url = new URL(value);
		if (url.protocol === "https:" && !url.username && !url.password && !url.hash && config.paymentOrigins.includes(url.origin))
			return url.href;
	} catch {
		/* The backend must provide an allowlisted HTTPS payment URL. */
	}
	throw new ApiError("Не удалось открыть оплату. Обратитесь к организатору с номером заказа.");
}

const rubles = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
const ticketDateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
export const money = (value: number) => rubles.format(value);
export const ticketDates = (values: string[]) =>
	values.map((value) => (Number.isFinite(Date.parse(value)) ? ticketDateFormat.format(new Date(value)) : value)).join(", ");
export const availabilityText: Record<TicketAvailability, string> = {
	available: "В продаже",
	temporarily_reserved: "Все места временно забронированы",
	sold_out: "Распродано",
	sales_closed: "Продажа закрыта",
};
