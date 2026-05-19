export async function uploadFileToS3PresignedUrl(
  uploadUrl: string,
  file: Blob,
  contentType: string,
  uploadHeaders?: Record<string, string>
): Promise<void> {
  const headers = new Headers(uploadHeaders);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', contentType || 'application/octet-stream');
  }

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers,
    body: file
  });

  if (!response.ok) {
    throw new Error(
      `S3 presigned upload failed: ${response.status} ${response.statusText}`
    );
  }
}
