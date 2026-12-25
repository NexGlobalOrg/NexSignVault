import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { StartupSkeleton } from "@/app/components/StartupSkeleton.js";

it("announces startup once and keeps placeholder controls noninteractive", () => {
  const label = "Starting application";
  const { container } = render(<StartupSkeleton label={label} />);

  expect(screen.getByRole("status")).toHaveTextContent(label);
  expect(screen.getByRole("region", { name: label })).toHaveAttribute(
    "aria-busy",
    "true",
  );
  expect(container.querySelector("button, a, input, [tabindex]")).toBeNull();
});
