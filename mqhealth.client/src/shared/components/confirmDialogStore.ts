import { create } from "zustand";

interface ConfirmOptions {
    title?: string;
    message: string;
    confirmLabel?: string;
    /** Styles the confirm button as destructive. */
    danger?: boolean;
}

interface ConfirmState {
    request: (ConfirmOptions & { resolve: (confirmed: boolean) => void }) | null;
}

export const useConfirmStore = create<ConfirmState>(() => ({ request: null }));

/**
 * In-app replacement for window.confirm: resolves true when the user
 * confirms, false when they cancel, press Escape or click the backdrop.
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
        // A dialog still open is answered "no" before the new one replaces it.
        useConfirmStore.getState().request?.resolve(false);
        useConfirmStore.setState({ request: { ...options, resolve } });
    });
}

export function answer(confirmed: boolean) {
    const { request } = useConfirmStore.getState();
    useConfirmStore.setState({ request: null });
    request?.resolve(confirmed);
}
