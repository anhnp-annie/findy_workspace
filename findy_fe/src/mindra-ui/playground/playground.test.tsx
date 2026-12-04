import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Playground } from './playground';

const getItems = (regionName: string) =>
  within(screen.getByRole('region', { name: regionName })).getAllByRole('listitem');

describe('Playground', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it.each([
    ['Primitives', 82],
    ['Semantic colors', 41],
    ['Spacing', 15],
    ['Radius', 6],
    ['Border width', 4],
    ['Typography', 20],
    ['Shadows', 5],
    ['Icons', 53],
  ])('shows every token of the %s section', (section, count) => {
    render(<Playground />);
    expect(getItems(section)).toHaveLength(count);
  });

  it('paints semantic swatches with the token so overriding a primitive repaints them', () => {
    render(<Playground />);
    const [lightSwatch] = within(screen.getByRole('listitem', { name: 'primary' })).getAllByRole(
      'img',
    );
    // jsdom cannot compute var() inside the background shorthand, so read the declared style.
    expect(lightSwatch).toHaveAttribute('style', 'background: var(--mindra-primary);');
  });

  it('shows Light and Dark swatches side by side', () => {
    render(<Playground />);
    const row = screen.getByRole('listitem', { name: 'primary' });
    expect(within(row).getByText('#0f6396')).toBeInTheDocument();
    expect(within(row).getByText('#73bbf2')).toBeInTheDocument();
  });

  it('shows every Button variant and size in the Components section', () => {
    render(<Playground />);
    const components = screen.getByRole('region', { name: 'Components' });
    expect(within(components).getAllByRole('button', { name: /^Button / })).toHaveLength(18);
  });

  it('opens the sample dialog from the Components section', async () => {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    render(<Playground />);
    await userEvent.click(screen.getByRole('button', { name: 'Mở dialog' }));
    expect(screen.getByRole('dialog', { name: 'Xoá chứng từ?' })).toBeInTheDocument();
  });

  it('shows a sample voucher form built from the entry inputs', () => {
    render(<Playground />);
    const components = screen.getByRole('region', { name: 'Components' });
    expect([
      within(components).getByRole('combobox', { name: 'Đối tượng' }),
      within(components).getByRole('textbox', { name: 'Ngày hạch toán' }),
      within(components).getByRole('textbox', { name: 'Số tiền' }),
    ]).toHaveLength(3);
  });

  it('labels each icon with its component name', () => {
    render(<Playground />);
    expect(screen.getByText('BanknoteIcon')).toBeInTheDocument();
  });

  it('switches the page theme with the theme button', async () => {
    const user = userEvent.setup();
    render(<Playground />);
    await user.click(screen.getByRole('button', { name: 'Dark theme' }));
    const afterDark = document.documentElement.dataset.theme;
    await user.click(screen.getByRole('button', { name: 'Dark theme' }));
    expect([afterDark, document.documentElement.dataset.theme]).toEqual(['dark', 'light']);
  });
});
