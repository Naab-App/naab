export async function uploadFileToS3PresignedUrl(
  uploadUrl: string,
  file: Blob,
  contentType: string
): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType || 'application/octet-stream'
    },
    body: file
  });

  if (!response.ok) {
    const err = new Error(
      `S3 presigned upload failed: ${response.status} ${response.statusText}`
    ) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
}
