import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import modalStyles from "../styles/modal.module.css";
import { moduleClasses } from "../utils/cx";

const cx = moduleClasses(modalStyles);

interface ModalProps {
    open: boolean;
    title: ReactNode;
    description?: ReactNode;
    wide?: boolean;
    /** Disables closing (backdrop, Escape and the close button), e.g. while saving. */
    busy?: boolean;
    onClose: () => void;
    children: ReactNode;
}

/**
 * The app's standard dialog: backdrop, card, header with title/description
 * and a close button. Put a <ModalForm> or <ModalBody> inside.
 */
export default function Modal({
    open,
    title,
    description,
    wide,
    busy,
    onClose,
    children,
}: ModalProps) {
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    const dialogRef = useRef<HTMLDivElement>(null);

    // Focus moves into the dialog on open and back to what opened it on close.
    useEffect(() => {
        if (!open) {
            return;
        }

        const opener = document.activeElement as HTMLElement | null;

        if (!dialogRef.current?.contains(document.activeElement)) {
            dialogRef.current?.focus();
        }

        return () => opener?.focus?.();
    }, [open]);

    useEffect(() => {
        if (!open || busy) {
            return;
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onCloseRef.current();
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [open, busy]);

    if (!open) {
        return null;
    }

    return (
        <div
            className={cx("backdrop")}
            onClick={() => {
                if (!busy) {
                    onClose();
                }
            }}
        >
            <div
                className={cx("modal", wide && "wide")}
                ref={dialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                onClick={(event) => event.stopPropagation()}
            >
                <div className={cx("header")}>
                    <div>
                        <h2>{title}</h2>

                        {description && <p>{description}</p>}
                    </div>

                    <button
                        type="button"
                        className={cx("close")}
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </div>

                {children}
            </div>
        </div>
    );
}

interface ModalSectionProps {
    className?: string;
    children: ReactNode;
}

export function ModalBody({ className, children }: ModalSectionProps) {
    return <div className={cx("body", className)}>{children}</div>;
}

interface ModalFormProps extends ModalSectionProps {
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function ModalForm({ className, onSubmit, children }: ModalFormProps) {
    return (
        <form className={cx("body", className)} onSubmit={onSubmit}>
            {children}
        </form>
    );
}

export function ModalActions({ children }: { children: ReactNode }) {
    return <div className={cx("actions")}>{children}</div>;
}
