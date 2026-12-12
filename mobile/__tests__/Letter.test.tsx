import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Letter } from '../src/components/Letter';

test('renders the message text', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(
      <Letter>Elena, happy birthday.</Letter>,
    );
  });
  const json = JSON.stringify(tree!.toJSON());
  expect(json).toContain('Elena, happy birthday.');
});
