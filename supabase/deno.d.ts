/** Minimal host declarations for offline TypeScript validation.
 * Hosted Edge Functions execute in Deno, not in the frontend bundle.
 */
declare namespace Deno {
  const env: { get(name: string): string | undefined }
  function serve(handler: (request: Request) => Response | Promise<Response>): void
}
