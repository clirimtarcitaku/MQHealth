import { useEffect, useRef } from "react";
import toastStyles from "../styles/toast.module.css";
import { moduleClasses } from "../utils/cx";

const cx = moduleClasses(toastStyles);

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
    // Keep the latest callback without restarting the timer when a parent
    // passes a new inline function on every render.
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!message) return;

        const timeoutId = window.setTimeout(() => {
            onCloseRef.current?.();
        }, duration);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [message, duration]);

    if (!message) return null;

    return (
        <div
            className={cx(`toast toast-${type}`)}
            role={type === "error" ? "alert" : "status"}
            aria-live={type === "error" ? "assertive" : "polite"}
        >
            <span>{message}</span>

            <button
                type="button"
                className={cx("toast-close")}
                onClick={onClose}
                aria-label="Dismiss"
            >
                &times;
            </button>
        </div>
    );
}

