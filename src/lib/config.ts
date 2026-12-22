import { festival, type TicketSales } from "./content/festival";

const mode = import.meta.env.MODE;

export const siteUrl = ["stage", "pages", "e2e"].includes(mode) ? import.meta.env.PUBLIC_BASE_URL : festival.domain;

// Only an ordinary production build may use the festival's live checkout.
function ticketSales(): TicketSales | null {
	if (mode === "production") return festival.sales;
	if (mode !== "stage" && mode !== "e2e") return null;
	return {
		saleKey: import.meta.env.PUBLIC_SALES_KEY ?? "",
		eventId: Number(import.meta.env.PUBLIC_SALES_EVENT_ID),
		paymentOrigins: [mode === "stage" ? "https://uatpayment2way.com" : "https://bank.test"],
	};
}

export const eventPlatformUrl = import.meta.env.PUBLIC_API_URL?.trim().replace(/\/+$/, "");
export const timetableUrl = import.meta.env.PUBLIC_TIMETABLE_API?.trim();
export const sales = ticketSales();
export const salesApiUrl =
	mode === "production" ? (import.meta.env.PUBLIC_SALES_API_URL ?? "").trim().replace(/\/+$/, "") : "/api/public/sales/v1";

if (sales && mode === "production" && (!salesApiUrl || new URL(salesApiUrl).protocol !== "https:"))
	throw new Error("Set PUBLIC_SALES_API_URL to the HTTPS sales API URL before enabling ticket sales");
