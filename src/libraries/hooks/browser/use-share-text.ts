'use client';

import { useState } from 'react';

/**
 * Hands a text to the share sheet of a phone, or copies it where there is none. `isCopied` is true
 * after copying, so that the button can say so.
 */
export function useShareText() {
  const [isCopied, setIsCopied] = useState(false);

  const share = async (text: string, link: string) => {
    // Computers have a share sheet too, but there people expect to paste the text somewhere.
    const isPhone = window.matchMedia('(pointer: coarse)').matches;

    try {
      if (isPhone && typeof navigator.share === 'function') {
        await navigator.share({ text, url: link });

        return;
      }

      const separator = text.includes('\n') ? '\n' : ' ';
      await navigator.clipboard.writeText(`${text}${separator}${link}`);
      setIsCopied(true);
    } catch {
      // Closing the share sheet is not an error, and a browser may refuse to copy.
    }
  };

  return { isCopied, share };
}
