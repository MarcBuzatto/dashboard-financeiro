import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "./StatusBadge";
import { SALE_STATUSES, STATUS_META } from "@/lib/domain/status";

describe("StatusBadge", () => {
  it("renderiza o rótulo de cada status", () => {
    for (const status of SALE_STATUSES) {
      const { unmount } = render(<StatusBadge status={status} />);
      expect(screen.getByText(STATUS_META[status].label)).toBeInTheDocument();
      unmount();
    }
  });

  it("aplica a classe de cor do status", () => {
    render(<StatusBadge status="entregue" />);
    const badge = screen.getByText("Entregue");
    expect(badge.className).toContain("bg-green-100");
  });
});
