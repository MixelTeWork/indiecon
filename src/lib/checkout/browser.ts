import { ApiError } from "$lib/api/api";
import { CheckoutStorageError } from "./session";

export function onCheckoutVisibility(visible: () => void, hidden: () => void): () => void {
	const change = () => (document.hidden ? hidden() : visible());
	document.addEventListener("visibilitychange", change);
	return () => document.removeEventListener("visibilitychange", change);
}

export function checkoutError(error: unknown, fallback: string) {
	if (error instanceof DOMException && error.name === "AbortError") return null;
	const storage = error instanceof CheckoutStorageError;
	return { storage, message: storage || error instanceof ApiError ? error.message : fallback };
}
