import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ConfirmDialogHost from "./ConfirmDialog";
import { confirmDialog } from "./confirmDialogStore";

describe("confirmDialog", () => {
    afterEach(cleanup);

    it("resolves true when confirmed", async () => {
        render(<ConfirmDialogHost />);

        let answer!: Promise<boolean>;
        act(() => {
            answer = confirmDialog({ message: "Delete room 12?", confirmLabel: "Delete", danger: true });
        });

        expect(screen.getByText("Delete room 12?")).toBeTruthy();
        fireEvent.click(screen.getByText("Delete"));

        await expect(answer).resolves.toBe(true);
        expect(screen.queryByText("Delete room 12?")).toBeNull();
    });

    it("resolves false on cancel and on Escape", async () => {
        render(<ConfirmDialogHost />);

        let first!: Promise<boolean>;
        act(() => {
            first = confirmDialog({ message: "First?" });
        });
        fireEvent.click(screen.getByText("Cancel"));
        await expect(first).resolves.toBe(false);

        let second!: Promise<boolean>;
        act(() => {
            second = confirmDialog({ message: "Second?" });
        });
        fireEvent.keyDown(window, { key: "Escape" });
        await expect(second).resolves.toBe(false);
    });
});
