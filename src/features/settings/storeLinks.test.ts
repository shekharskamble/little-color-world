import { reviewUrl } from './storeLinks';

describe('reviewUrl', () => {
  it('opens the App Store review page for the app', () => {
    expect(reviewUrl('6740000000')).toBe('https://apps.apple.com/app/id6740000000?action=write-review');
  });
});
