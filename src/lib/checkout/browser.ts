import { ApiError } from "$lib/api/api";
import type { OrderStatus } from "$lib/api/sales";
import { CheckoutStorageError } from "./session";

export function orderPath(order: OrderStatus) {
	return `/tickets/result?order=${encodeURIComponent(order.orderRef)}` as const;
}

export function paymentTimeLeft(order: OrderStatus, now: number): string {
	const seconds = Math.max(0, Math.ceil((Date.parse(order.expiresAt) - now) / 1000));
	return [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, "0")).join(":");
}

export function watchReservationDeadline(order: OrderStatus | null | undefined, update: (now: number) => void) {
	if (order?.reservationState !== "held" || order.paymentState === "paid") {
		update(Date.now());
		return;
	}

	const deadline = Date.parse(order.expiresAt);
	let timeout: ReturnType<typeof setTimeout>;
	function tick() {
		clearTimeout(timeout);
		const now = Date.now();
		update(now);
		const remaining = deadline - now;
		if (remaining > 0) timeout = setTimeout(tick, remaining % 1000 || 1000);
	}

	tick();
	document.addEventListener("visibilitychange", tick);
	return () => {
		clearTimeout(timeout);
		document.removeEventListener("visibilitychange", tick);
	};
}

export function checkoutError(error: unknown, fallback: string) {
	if (error instanceof DOMException && error.name === "AbortError") return null;
	const storage = error instanceof CheckoutStorageError;
	const contextual = error instanceof ApiError && ["request_timeout", "invalid_sales_response"].includes(error.code ?? "");
	return { storage, message: storage || (error instanceof ApiError && !contextual) ? error.message : fallback };
}
