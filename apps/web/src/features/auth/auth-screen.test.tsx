import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { asAreaId } from "@mealhrs/domain";
import { CustomerContextProvider } from "@/lib/customer-context";
import { AuthScreen } from "./auth-screen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("auth screen document structure", () => {
  it("keeps the account title as the first and only heading", () => {
    render(
      <CustomerContextProvider initialAreas={[{ id: asAreaId("area-ikotun"), name: "Ikotun", state: "Lagos" }]}>
        <AuthScreen />
      </CustomerContextProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Welcome back" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });

  it("submits credentials to the real sign-in endpoint", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ role: "customer", destination: "/discover" }), { status: 200 }));
    render(<CustomerContextProvider initialAreas={[{ id: asAreaId("area-ikotun"), name: "Ikotun", state: "Lagos" }]}><AuthScreen /></CustomerContextProvider>);
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "securepass" } });
    fireEvent.submit(screen.getByRole("button", { name: "Continue" }).closest("form")!);
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-in", expect.objectContaining({ method: "POST" })));
    fetchSpy.mockRestore();
  });

  it("includes vendor registration details when a kitchen account is selected", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ role: "vendor", destination: "/vendor" }), { status: 201 }));
    render(<CustomerContextProvider initialAreas={[{ id: asAreaId("area-ikotun"), name: "Ikotun", state: "Lagos" }]}><AuthScreen /></CustomerContextProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Ada Okafor" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "ada@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "securepass" } });
    fireEvent.change(screen.getByLabelText("Account type"), { target: { value: "vendor" } });
    fireEvent.change(screen.getByLabelText("Kitchen name (vendors only)"), { target: { value: "Ada's Kitchen" } });
    fireEvent.submit(screen.getByRole("button", { name: "Continue" }).closest("form")!);
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-up", expect.objectContaining({ method: "POST" })));
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({ role: "vendor", kitchenName: "Ada's Kitchen" });
    fetchSpy.mockRestore();
  });
});
