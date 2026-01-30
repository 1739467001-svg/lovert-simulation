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

        if (!url) {
            setImage(undefined);
            setStatus('failed');
            return;
        }

        const loadImage = () => {
            const img = document.createElement('img');

            const onLoad = () => {
                if (isMountedRef.current) {
                    setImage(img);
                    setStatus('loaded');
                }
            };

            const onError = () => {
                if (!isMountedRef.current) return;

                // Retry logic for transient failures
                if (retryCountRef.current < maxRetries) {
                    retryCountRef.current++;
                    console.warn(`[useImage] Retrying image load (${retryCountRef.current}/${maxRetries}): ${url}`);
                    setTimeout(loadImage, 500 * retryCountRef.current);
                } else {
                    console.error(`[useImage] Failed to load image after ${maxRetries} retries: ${url}`);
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

