// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useBrowserValue, useIsInBrowser } from './use-browser-value';

const readAddress = () => 'from the address';

function Probe() {
  const isInBrowser = useIsInBrowser();
  const address = useBrowserValue(readAddress, 'not known yet');

  return <p>{`${isInBrowser} ${address}`}</p>;
}

describe('useBrowserValue', () => {
  it('uses the stand-in while the page is built', () => {
    expect(renderToString(<Probe />)).toContain('false not known yet');
  });

  it('reads the real value in the browser', () => {
    render(<Probe />);

    expect(screen.getByText('true from the address')).toBeInTheDocument();
  });
});
