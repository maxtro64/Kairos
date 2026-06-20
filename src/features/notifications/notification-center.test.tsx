import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotificationCenter } from "@/features/notifications/notification-center";

describe("NotificationCenter", () => {
  it("shows a quiet empty state when no action matters", () => {
    render(<NotificationCenter data={{ notifications: [], unreadCount: 0 }} />);
    expect(screen.getByText(/No notifications yet/i)).toBeInTheDocument();
  });

  it("renders unread notifications with their action", () => {
    render(
      <NotificationCenter
        data={{
          unreadCount: 1,
          notifications: [
            {
              id: "notification-1",
              userId: "user-1",
              type: "revision_due",
              channel: "in_app",
              title: "Revision due",
              body: "Start with gradients.",
              actionHref: "/flashcards",
              dedupeKey: "revision_due:today",
              readAt: null,
              emailedAt: null,
              scheduledFor: new Date(),
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ],
        }}
      />,
    );

    expect(screen.getAllByText("Revision due")).toHaveLength(2);
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "/flashcards",
    );
  });
});
