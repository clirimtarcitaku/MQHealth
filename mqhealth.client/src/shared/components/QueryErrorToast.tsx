import { useState } from "react";
import Toast from "./Toast";
import { errorMessage } from "../../api/request";

/** Shows a query's error once; a later, different error shows again. */
export default function QueryErrorToast({ error }: { error: unknown }) {
    const [dismissed, setDismissed] = useState<unknown>(null);

    if (!error || error === dismissed) {
        return null;
    }

    return (
        <Toast
            message={errorMessage(error, "Could not load data.")}
            type="error"
            onClose={() => setDismissed(error)}
        />
    );
}
