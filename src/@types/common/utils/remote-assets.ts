export interface RemoteAssetClientOptions {
  queryClient?: unknown;
}

export interface FetchCachedImageDataUriOptions extends RemoteAssetClientOptions {
  grayscale?: boolean;
}
