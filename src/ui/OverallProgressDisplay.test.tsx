import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OverallProgressDisplay } from "@/ui/OverallProgressDisplay";

describe("OverallProgressDisplay", () => {
  it("shows dash when there are no items", () => {
    render(<OverallProgressDisplay summary={{ current: null, previous: null, deltaLabel: null }} />);
    expect(screen.getByText("全体 —")).toBeInTheDocument();
  });

  it("shows current only without previous line", () => {
    render(
      <OverallProgressDisplay
        summary={{ current: 30, previous: null, deltaLabel: null }}
        testId="op"
      />,
    );
    const block = screen.getByTestId("op");
    expect(block).toHaveTextContent("全体 30%");
    expect(block).not.toHaveTextContent("前回");
  });

  it("does not show delta when deltaLabel is missing even if previous is set", () => {
    render(
      <OverallProgressDisplay
        summary={{ current: 30, previous: 10, deltaLabel: null }}
        testId="op"
      />,
    );
    expect(screen.getByTestId("op")).not.toHaveTextContent("前回");
  });

  it("does not show delta when previous is missing even if deltaLabel is set", () => {
    render(
      <OverallProgressDisplay
        summary={{ current: 30, previous: null, deltaLabel: "+5" }}
        testId="op"
      />,
    );
    expect(screen.getByTestId("op")).not.toHaveTextContent("前回");
  });

  it("shows delta line when previous exists", () => {
    render(
      <OverallProgressDisplay
        summary={{ current: 30, previous: 10, deltaLabel: "+20" }}
        testId="op"
      />,
    );
    expect(screen.getByTestId("op")).toHaveTextContent("前回 10% → 今日 30%（+20）");
  });
});