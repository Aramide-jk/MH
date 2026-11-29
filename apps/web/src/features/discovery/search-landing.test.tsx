import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SearchLanding } from "./search-landing";

describe("SearchLanding", () => {
  it("removes recent searches when cleared", () => {
    render(<SearchLanding firstMeal={undefined} />);

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.queryByRole("heading", { name: "Recent searches" })).not.toBeInTheDocument();
    expect(screen.queryByText("Jollof rice")).not.toBeInTheDocument();
  });
});
