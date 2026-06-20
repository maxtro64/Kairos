import { describe, expect, it } from "vitest";

import { validateNoteImageFile } from "@/features/notes/storage";

function fileFromBytes(name: string, type: string, bytes: number[]) {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe("note image upload validation", () => {
  it("accepts a PNG with a matching extension and file signature", async () => {
    const png = fileFromBytes("proof.png", "image/png", [
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    await expect(validateNoteImageFile(png)).resolves.toBeUndefined();
  });

  it("rejects executable content disguised as an image", async () => {
    const fakeImage = fileFromBytes("proof.png", "image/png", [
      0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00,
    ]);

    await expect(validateNoteImageFile(fakeImage)).rejects.toThrow(
      "Unsupported or invalid image file",
    );
  });

  it("rejects supported MIME types with unsafe extensions", async () => {
    const fakeExtension = fileFromBytes("proof.exe", "image/png", [
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    await expect(validateNoteImageFile(fakeExtension)).rejects.toThrow(
      "Image file extension does not match supported types",
    );
  });

  it("rejects oversized images", async () => {
    const largePng = new File(
      [
        new Uint8Array([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
          ...Array.from({ length: 4 * 1024 * 1024 + 1 }, () => 0),
        ]),
      ],
      "large.png",
      { type: "image/png" },
    );

    await expect(validateNoteImageFile(largePng)).rejects.toThrow(
      "Image must be smaller than 4MB",
    );
  });
});
