/** Public files use the same build-time prefix as Next.js chunks and fonts. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function publicAsset(path: string): string {
  return `${basePath}/${path.replace(/^\/+/, "")}`;
}
