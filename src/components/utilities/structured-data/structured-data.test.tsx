// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import StructuredData from './structured-data';

describe('StructuredData', () => {
  it('writes the data so that it can be read back, and cannot end the script', () => {
    const data = { name: '</script><b>Kings</b>' };
    const { container } = render(<StructuredData data={data} />);
    const written = container.querySelector('script')?.innerHTML ?? '';

    expect(written).not.toContain('<');
    expect(JSON.parse(written)).toEqual(data);
  });
});
