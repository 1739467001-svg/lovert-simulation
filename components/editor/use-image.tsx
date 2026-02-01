import { useState, useEffect, useRef } from 'react';

type ImageStatus = 'loading' | 'loaded' | 'failed';

export default function useImage(url: string, crossOrigin?: string): [HTMLImageElement | undefined, ImageStatus] {
    const [image, setImage] = useState<HTMLImageElement | undefined>(undefined);
    const [status, setStatus] = useState<ImageStatus>('loading');
    const isMountedRef = useRef(true);
    const retryCountRef = useRef(0);
    const maxRetries = 2;

    useEffect(() => {
        isMountedRef.current = true;
        retryCountRef.current = 0;

        // 检查 URL 是否有效
        if (!url || url.trim() === '') {
            console.warn('[useImage] Empty or invalid URL provided');
            setImage(undefined);
            setStatus('failed');
            return;
        }

        // 检查 URL 格式（支持相对路径和绝对路径）
        if (!url.startsWith('/') && !url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('data:')) {
            try {
                new URL(url);
            } catch (e) {
                console.error('[useImage] Invalid URL format:', url);
                setImage(undefined);
                setStatus('failed');
                return;
            }
        }

        const loadImage = () => {
            const img = document.createElement('img');

            const onLoad = () => {
                if (isMountedRef.current) {
                    setImage(img);
                    setStatus('loaded');
                }
            };

            const onError = (e: Event) => {
                if (!isMountedRef.current) return;

                // Retry logic for transient failures
                if (retryCountRef.current < maxRetries) {
                    retryCountRef.current++;
                    console.warn(`[useImage] Retrying image load (${retryCountRef.current}/${maxRetries}): ${url}`);
                    setTimeout(loadImage, 500 * retryCountRef.current);
                } else {
                    console.error(`[useImage] Failed to load image after ${maxRetries} retries`);
                    console.error(`[useImage] URL: ${url}`);
                    console.error(`[useImage] Error:`, e);
                    setImage(undefined);
                    setStatus('failed');
                }
            };

            img.addEventListener('load', onLoad);
            img.addEventListener('error', onError);

            if (crossOrigin) {
                img.crossOrigin = crossOrigin;
            }

            // Set src after event listeners to ensure we catch the events
            img.src = url;

            return () => {
                img.removeEventListener('load', onLoad);
                img.removeEventListener('error', onError);
            };
        };

        setStatus('loading');
        const cleanup = loadImage();

        return () => {
            isMountedRef.current = false;
            if (cleanup) cleanup();
        };
    }, [url, crossOrigin]);

    return [image, status];
}

