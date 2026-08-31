import { useEffect } from "react";

import "../styles/toast.css";

interface ToastProps {
    message: string | null;
    type: "success" | "error";
    onClose?: () => void;
    duration?: number;
}

export default function Toast({
    message,
    type,
    onClose,
    duration = 3500,
}: ToastProps) {
    useEffect(() => {
        if (!message) return;

        const timeoutId = window.setTimeout(() => {
            onClose?.();
        }, duration);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [message, duration, onClose]);

    if (!message) return null;

    return (
        <div className={`toast toast-${type}`}>
            <span>{message}</span>

            <button
                type="button"
                className="toast-close"
                onClick={onClose}
                aria-label="Dismiss"
            >
                &times;
            </button>
        </div>
    );
}

