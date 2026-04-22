/**
 * Upload a file to a URL from `ctx.storage.generateUploadUrl()` and return the
 * `_storage` id from the JSON response (Convex file storage).
 */
export async function uploadFileToConvexStorage(
  uploadUrl: string,
  file: Blob,
  contentType: string
): Promise<string> {
  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Type': contentType || 'application/octet-stream'
    },
    body: file
  });

  if (!response.ok) {
    const err = new Error(
      `Convex storage upload failed: ${response.status} ${response.statusText}`
    ) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  const data = (await response.json()) as { storageId?: unknown };
  if (typeof data.storageId !== 'string' || data.storageId.length === 0) {
    throw new Error('Convex storage upload returned no storageId');
  }

  return data.storageId;
}
