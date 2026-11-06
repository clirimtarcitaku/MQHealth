import Modal, { ModalActions, ModalBody } from "./Modal";
import { answer, useConfirmStore } from "./confirmDialogStore";

/** Mount once near the root. */
export default function ConfirmDialogHost() {
    const request = useConfirmStore((state) => state.request);

    return (
        <Modal
            open={request !== null}
            title={request?.title ?? "Are you sure?"}
            onClose={() => answer(false)}
        >
            <ModalBody>
                <p>{request?.message}</p>

                <ModalActions>
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() => answer(false)}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className={request?.danger ? "primary-button danger-button" : "primary-button"}
                        onClick={() => answer(true)}
                    >
                        {request?.confirmLabel ?? "Confirm"}
                    </button>
                </ModalActions>
            </ModalBody>
        </Modal>
    );
}
