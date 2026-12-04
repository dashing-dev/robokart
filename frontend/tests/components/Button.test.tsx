import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";

describe("Button", () => {
  it("renders an internal href as a link", () => {
    render(<Button href="/shop">Shop components</Button>);
    expect(screen.getByRole("link", { name: "Shop components" })).toHaveAttribute("href", "/shop");
  });

  it("renders external links with safe rel", () => {
    render(<Button href="https://example.test/x">Official site</Button>);
    expect(screen.getByRole("link", { name: "Official site" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  it("renders a real button that defaults to type=button", () => {
    render(<Button>Try again</Button>);
    expect(screen.getByRole("button", { name: "Try again" })).toHaveAttribute("type", "button");
  });
});

describe("states", () => {
  it("EmptyState says what is missing", () => {
    render(<EmptyState title="No events are listed at the moment." />);
    expect(screen.getByText("No events are listed at the moment.")).toBeInTheDocument();
  });

  it("ErrorState announces itself as a status", () => {
    render(<ErrorState />);
    expect(screen.getByRole("status")).toHaveTextContent("couldn't load this right now");
  });
});
