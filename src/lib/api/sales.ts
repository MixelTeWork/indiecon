import { sales, salesApiUrl } from "$lib/config";
import type { TicketSales } from "$lib/content/festival";
import { fetchBlobGet, fetchJsonGet, fetchJsonPost } from "$lib/utils/fetch";
import { ApiError } from "./api";

export interface SalesConfig extends TicketSales {
	apiUrl: string;
	catalogUrl: string;
}

type TicketAvailability = "available" | "temporarily_reserved" | "sold_out" | "sales_closed";
export interface SaleTicketType {
	typeId: number;
	name: string;
	category: { id: number; name: string };
	validDates: string[];
	price: number;
	status: TicketAvailability;
}
export interface SaleCatalog {
	schemaVersion: 1;
	event: { id: number; name: string; date: string; endDate: string };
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
	promoLimited: boolean;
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
	ticketFiles?: PurchasedTickets;
	refundState?: "full" | "partial";
	orderRef: string;
	orderNumber: string;
	expiresAt: string;
	accessExpiresAt: string;
	retryAttempt?: number;
	total: number;
	currency: string;
	reservationState: (typeof reservationStates)[number];
	paymentState: (typeof paymentStates)[number];
	fulfillmentState: (typeof fulfillmentStates)[number];
	deliveryState: (typeof deliveryStates)[number];
	attentionCode: string | null;
}
interface Payment {
	retryAttempt?: number;
	orderRef: string;
	paymentState: OrderStatus["paymentState"];
	paymentUrl: string | null;
	attentionCode: string | null;
}

function readSalesConfig(): { config: SalesConfig | null; configError?: true } {
	if (!sales) return { config: null };
	const { saleKey, eventId, paymentOrigins } = sales;
	if (
		!/^[0-9a-f]{32}$/.test(saleKey) ||
		!Number.isSafeInteger(eventId) ||
		eventId < 1 ||
		!paymentOrigins.length ||
		paymentOrigins.some((value) => !canonicalHttpsOrigin(value))
	)
		return { config: null, configError: true };
	return {
		config: {
			...sales,
			apiUrl: salesApiUrl,
			catalogUrl: `/ticketshop/catalog/${saleKey}.json`,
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
		typeof data.event.date !== "string" ||
		typeof data.event.endDate !== "string" ||
		!Number.isSafeInteger(data.maxTickets) ||
		data.maxTickets < 1 ||
		!Array.isArray(data.ticketTypes) ||
		!data.ticketTypes.every(
			(type) =>
				type &&
				Number.isSafeInteger(type.typeId) &&
				type.typeId > 0 &&
				typeof type.name === "string" &&
				Number.isSafeInteger(type.category?.id) &&
				type.category.id > 0 &&
				typeof type.category.name === "string" &&
				Number.isSafeInteger(type.price) &&
				type.price > 0 &&
				Array.isArray(type.validDates) &&
				type.validDates.length > 0 &&
				type.validDates.every((date) => typeof date === "string" && Number.isFinite(Date.parse(date))) &&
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
		typeof result.promoLimited !== "boolean" ||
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

export interface PurchasedTickets {
	expiresAt: string;
	total: number;
	tickets: { position: number; personName: string; typeName: string; file: string }[];
}

export function validTicketFiles(files: PurchasedTickets | undefined) {
	return (
		files &&
		Number.isFinite(Date.parse(files.expiresAt)) &&
		Number.isSafeInteger(files.total) &&
		files.total > 0 &&
		Array.isArray(files.tickets) &&
		files.tickets.length > 0 &&
		files.tickets.every(
			(ticket, index, items) =>
				Number.isSafeInteger(ticket?.position) &&
				ticket.position > (items[index - 1]?.position ?? 0) &&
				ticket.position <= files.total &&
				typeof ticket.personName === "string" &&
				typeof ticket.typeName === "string" &&
				typeof ticket.file === "string" &&
				/^[a-f0-9]{64}\.png$/.test(ticket.file),
		)
	);
}

export async function loadTicketPng(file: string, signal: AbortSignal) {
	const png = await fetchBlobGet(`/ticketshop/catalog/tickets/${file}`, options(signal));
	if (png.type !== "image/png" || !png.size) throw protocolError();
	return png;
}

export async function checkPayment(config: SalesConfig, orderRef: string, token: string, signal?: AbortSignal) {
	const result = await fetchJsonPost<unknown>(
		`${config.apiUrl}/orders/${encodeURIComponent(orderRef)}/payment-check`,
		undefined,
		options(signal, token),
	);
	if (!validOrderStatus(result) || result.orderRef !== orderRef) throw protocolError();
	return result;
}

export async function startPayment(
	config: SalesConfig,
	orderRef: string,
	token: string,
	requestId: string,
	resume: boolean,
	retryAttempt: number,
	signal?: AbortSignal,
) {
	const result = await fetchJsonPost<Payment>(
		`${config.apiUrl}/orders/${encodeURIComponent(orderRef)}/payment`,
		{ requestId, resume, retryAttempt },
		options(signal, token),
	);
	if (
		result?.orderRef !== orderRef ||
		!paymentStates.some((state) => state === result.paymentState) ||
		(result.paymentUrl !== null && typeof result.paymentUrl !== "string") ||
		(result.retryAttempt !== undefined &&
			(!Number.isSafeInteger(result.retryAttempt) || result.retryAttempt < 1 || result.paymentUrl !== null)) ||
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
		typeof order.accessExpiresAt === "string" &&
		Number.isFinite(Date.parse(order.accessExpiresAt)) &&
		(order.retryAttempt === undefined ||
			(typeof order.retryAttempt === "number" && Number.isSafeInteger(order.retryAttempt) && order.retryAttempt > 0)) &&
		typeof order.total === "number" &&
		Number.isSafeInteger(order.total) &&
		order.total > 0 &&
		order.currency === "RUB" &&
		reservationStates.some((state) => state === order.reservationState) &&
		paymentStates.some((state) => state === order.paymentState) &&
		fulfillmentStates.some((state) => state === order.fulfillmentState) &&
		deliveryStates.some((state) => state === order.deliveryState) &&
		(order.refundState === undefined || order.refundState === "full" || order.refundState === "partial") &&
		(order.attentionCode === null || typeof order.attentionCode === "string")
	);
}

const protocolError = () => new ApiError("Не удалось проверить ответ сервера.", 0, "invalid_sales_response");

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
export function ticketCaption(event: SaleCatalog["event"], type: SaleTicketType) {
	const title = event.date === event.endDate ? type.name : type.category.name;
	const variant = type.validDates.length > 1 ? "Все дни" : ticketDates(type.validDates);
	return { title, variant, label: `${title}, ${variant}` };
}

export const availabilityText: Record<TicketAvailability, string> = {
	available: "В продаже",
	temporarily_reserved: "Все места временно забронированы",
	sold_out: "Распродано",
	sales_closed: "Продажа закрыта",
};
